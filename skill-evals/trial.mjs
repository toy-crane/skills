// What every runner does with a trial, whatever skill it is for: start the agent, read what it left in
// its stream, tell an answered trial from one that is not a result, and work through the queue.
// These stood in each runner once, and a rule added to most of them never reached the rest.
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { subscriptionLimit } from './api-access.mjs';

const eventsOf = (raw) => raw.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });

export function readStream(raw) {
  const info = {
    sessionId: null, model: null, apiKeySource: null, outputStyle: null, mcpServers: [], calls: [], subscriptionLimit: null, resultSubtype: null,
    isError: false, apiErrorStatus: null, resultText: '', costUsd: null, usage: null, turns: null, permissionDenials: [],
  };
  for (const e of eventsOf(raw)) {
    info.subscriptionLimit ??= subscriptionLimit(e);
    if (e.type === 'system' && e.subtype === 'init') {
      Object.assign(info, {
        sessionId: e.session_id, model: e.model, apiKeySource: e.apiKeySource, outputStyle: e.output_style ?? null,
        mcpServers: (e.mcp_servers ?? []).map((s) => ({ name: s.name, status: s.status })),
      });
    }
    if (e.type === 'assistant') for (const p of e.message?.content ?? []) if (p.type === 'tool_use') info.calls.push({ name: p.name, input: p.input });
    if (e.type === 'result') {
      Object.assign(info, {
        resultSubtype: e.subtype, isError: e.is_error === true, apiErrorStatus: e.api_error_status ?? null, resultText: typeof e.result === 'string' ? e.result : '',
        costUsd: e.total_cost_usd ?? null, usage: e.usage ?? null, turns: e.num_turns ?? null, permissionDenials: e.permission_denials ?? [],
      });
    }
  }
  return info;
}

// The exchange as turns for a judge to read. The limits cut one tool call's input and one tool result.
export function toTurns(rawFile, prompt, { call = 20_000, result = 20_000 } = {}) {
  const turns = [{ role: 'user', content: prompt }];
  for (const e of eventsOf(readFileSync(rawFile, 'utf8'))) {
    const parts = Array.isArray(e.message?.content) ? e.message.content : [];
    for (const p of parts) {
      if (e.type === 'assistant' && p.type === 'text') turns.push({ role: 'assistant', content: p.text });
      if (e.type === 'assistant' && p.type === 'tool_use') turns.push({ role: 'tool_call', name: p.name, content: JSON.stringify(p.input, null, 2).slice(0, call) });
      if (e.type === 'user' && p.type === 'tool_result') {
        const text = typeof p.content === 'string' ? p.content : (p.content ?? []).map((x) => x.text ?? '').join('\n');
        turns.push({ role: 'tool_result', content: text.slice(0, result) });
      }
    }
  }
  return turns;
}

// Runs one agent turn and keeps its stream in rawFile. At the deadline the agent is asked to stop, then
// killed, and the trial settles even if something it started still holds the pipes open. With group, the
// agent leads its own process group, so whatever it started ends with it.
// An agent that left something running, such as a dev server, stays open after its answer, so a trial also
// ends once an answer has been followed by quietMs of silence. An answer alone does not end it: an agent that
// waits for something in the background answers, then wakes and goes on. With until, it ends at the first
// event that until(event) accepts.
export function runAgent(args, { cwd, env, timeoutMs, rawFile, group = false, bin = 'claude', quietMs = 180_000, until = () => false }) {
  return new Promise((settle) => {
    const child = spawn(bin, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], detached: group });
    const out = [];
    const err = [];
    let answered = false;
    let quiet;
    let partial = '';
    child.stdout.on('data', (chunk) => {
      if (stopped) return;
      out.push(chunk);
      const lines = (partial + chunk.toString('latin1')).split('\n');
      partial = lines.pop();
      for (const e of eventsOf(lines.join('\n'))) {
        if (until(e)) { stopped = true; stop(); return; }
        if (e.type === 'result') answered = e.subtype === 'success';
        else if (e.type === 'assistant' || e.type === 'user') answered = false;
      }
      clearTimeout(quiet);
      if (answered) quiet = setTimeout(() => { stopped = true; stop(); }, quietMs);
    });
    child.stderr.on('data', (chunk) => err.push(chunk));
    const kill = (signal) => { try { if (group) process.kill(-child.pid, signal); else child.kill(signal); } catch { /* already gone */ } };
    let timedOut = false;
    let settled = false;
    let stopped = false;
    let grace;
    const stop = () => {
      clearTimeout(timer);
      kill('SIGTERM');
      grace = setTimeout(() => { kill('SIGKILL'); finish(); }, 10_000);
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(grace);
      clearTimeout(quiet);
      if (group) kill('SIGTERM');
      const raw = Buffer.concat(out).toString('utf8');
      writeFileSync(rawFile, raw);
      settle({ timedOut, raw, info: readStream(raw), stderr: Buffer.concat(err).toString('utf8') });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      clearTimeout(quiet);
      stop();
    }, timeoutMs);
    child.on('close', finish);
    child.on('error', (error) => { err.push(Buffer.from(String(error))); finish(); });
  });
}

// Why a turn is not a result to grade, as [class, detail], or null when it is one. A runner whose agent may
// rightly be refused a file passes deniedWrites: false. Permission mode acceptEdits refuses every write under
// .claude/, so a runner whose agent may write an app's verify file there starts trials in auto mode.
export function answerProblem({ timedOut, info, stderr }, { model, access }, { turn = 'turn 1', deniedWrites = true } = {}) {
  if (access === 'api' && info.subscriptionLimit) return ['access-mismatch', `served on a subscription, metered by ${info.subscriptionLimit}`];
  if (timedOut) return ['timeout', turn];
  if (info.resultSubtype !== 'success') return ['harness', `${turn} result ${info.resultSubtype}: ${stderr.slice(0, 300)}`];
  // Claude Code ends a turn stopped by an API error, such as a usage limit, with subtype success and is_error;
  // the error subtypes, such as error_max_budget_usd, set is_error too and stay harness errors above.
  // That trial never finished answering, so it stays out of grading for a rerun to fill.
  if (info.isError) return ['api-error', `status ${info.apiErrorStatus}: ${info.resultText.slice(0, 300)}`];
  if (model && !info.model?.startsWith(model)) return ['served-model-mismatch', `asked ${model}, served ${info.model}`];
  if (info.apiKeySource !== (access === 'api' ? 'ANTHROPIC_API_KEY' : 'none')) return ['access-mismatch', `key source ${info.apiKeySource}`];
  const denied = !deniedWrites ? [] : info.permissionDenials.filter((d) => /^(Write|Edit|MultiEdit|NotebookEdit)$/.test(d.tool_name));
  if (denied.length) return ['harness', `file writes denied: ${denied.map((d) => d.tool_input?.file_path).join(', ')}`];
  return null;
}

// Runs every queued trial, `workers` at a time. When run(item) returns an access problem no further trial
// starts, because the same login would answer it.
// One that throws is recorded as a harness error under idOf(item) and the rest go on. mayStart(running) can
// hold back a trial, such as one the approved spend does not cover. Returns how many never started.
export async function runQueue(todo, workers, run, errorsFile, { idOf = (item) => item.c.id, mayStart = () => true } = {}) {
  let next = 0;
  let running = 0;
  let started = 0;
  await Promise.all(Array.from({ length: Math.min(workers, todo.length) }, async () => {
    while (next < todo.length && mayStart(running)) {
      const item = todo[next];
      next += 1;
      started += 1;
      running += 1;
      try {
        const problem = await run(item);
        if (problem?.[0] === 'access-mismatch' && next < todo.length) {
          next = todo.length;
          console.error(`${idOf(item)}_rep${item.rep}: ${problem[1]}; no further trial is started.`);
        }
      } catch (error) {
        appendFileSync(errorsFile, `${JSON.stringify({ prompt_id: idOf(item), rep: item.rep, class: 'harness', detail: String(error?.stack ?? error).slice(0, 2000), at: new Date().toISOString() })}\n`);
        console.error(`${idOf(item)}_rep${item.rep}: harness error, see errors.jsonl`);
      } finally {
        running -= 1;
      }
    }
  }));
  return todo.length - started;
}
