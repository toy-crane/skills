// One headless judge call, for every grader here. A grader writes the prompt and reads the verdict;
// what a call must do, and what makes its answer unusable, is decided once.
import { spawn } from 'node:child_process';
import { subscriptionLimit } from './api-access.mjs';
import { judgeFlags, judgeFolder } from './claude.mjs';

// Never blocks the event loop: while a judge ran synchronously, other trials' timeouts fired late and
// answered trials were recorded as timed out.
// The prompt goes in through stdin. On the command line it held whole transcripts, so anything on the machine
// that ends programs by name could match a judge, and two were ended by a signal from elsewhere.
function run(prompt, args, env, bin) {
  return new Promise((settle) => {
    const child = spawn(bin, args, { cwd: judgeFolder(), env, stdio: ['pipe', 'pipe', 'pipe'] });
    child.stdin.on('error', () => {}); // it ended before reading; its exit is reported below
    child.stdin.end(prompt);
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    const finish = (status) => { clearTimeout(timer); settle({ status, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') }); };
    const timer = setTimeout(() => child.kill('SIGKILL'), 600_000);
    child.on('close', finish);
    child.on('error', (error) => { err.push(Buffer.from(String(error))); finish(null); });
  });
}

// Returns { data, usage, model, cost } with the structured answer, or { error, cost }: a call that gave no
// usable answer drew too, and its cost is known once the stream holds a result. With read, the judge may
// open files the prompt names, such as captures.
export async function askJudge(prompt, schema, { env, model, read = false, bin = 'claude' }) {
  const args = ['-p', ...judgeFlags, '--output-format', 'stream-json', '--verbose', '--json-schema', JSON.stringify(schema),
    ...(read ? ['--tools', 'Read', '--allowedTools', 'Read'] : ['--tools', '']), ...(model ? ['--model', model] : [])];
  const { status, stdout, stderr } = await run(prompt, args, env, bin);
  const events = stdout.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
  const out = events.findLast((e) => e.type === 'result');
  const failed = (error) => ({ error, cost: out?.total_cost_usd ?? null });
  const metered = env.ANTHROPIC_API_KEY && events.map(subscriptionLimit).find(Boolean);
  if (metered) return failed(`judge served on a subscription, metered by ${metered}`);
  if (!out) return failed(`judge exit ${status} without a result: ${(stderr || stdout).slice(0, 500)}`);
  if (out.is_error) return failed(`judge API error ${out.api_error_status ?? ''}: ${String(out.result).slice(0, 300)}`);
  if (status !== 0) return failed(`judge exit ${status}: ${(stderr || stdout).slice(0, 500)}`);
  let data = out.structured_output;
  if (!data && typeof out.result === 'string') {
    try { data = JSON.parse(out.result.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* handled below */ }
  }
  if (!data || typeof data !== 'object') return failed(`judge gave no verdict: ${String(out.result).slice(0, 500)}`);
  return { data, usage: out.usage ?? null, model: Object.keys(out.modelUsage ?? {})[0] ?? null, cost: out.total_cost_usd ?? null };
}

// Asks for one verdict per expectation: { verdicts, data, usage, model, cost } or { error }. `extra` adds
// fields of the grader's own to the answer, all required.
export async function judgeExpectations(prompt, expectations, options, extra = {}) {
  const answer = await askJudge(prompt, {
    type: 'object',
    properties: {
      expectations: {
        // The count bounds the array: without it an answer that stops after the first verdict is valid.
        type: 'array', minItems: expectations.length, maxItems: expectations.length,
        items: {
          type: 'object',
          properties: { index: { type: 'integer' }, met: { type: 'boolean' }, evidence: { type: 'string' } },
          required: ['index', 'met', 'evidence'],
        },
      },
      ...extra,
    },
    required: ['expectations', ...Object.keys(extra)],
  }, options);
  if (answer.error) return answer;
  const given = answer.data.expectations;
  if (!Array.isArray(given)) return { error: `judge gave no verdicts: ${JSON.stringify(answer.data).slice(0, 500)}`, cost: answer.cost };
  // A judge that skips an expectation failed before a scorable output; never score that as unmet.
  const verdicts = expectations.map((text, i) => { const v = given.find((x) => x.index === i); return { text, met: v?.met, evidence: v?.evidence }; });
  const missing = verdicts.flatMap((v, i) => (typeof v.met === 'boolean' ? [] : [i]));
  if (missing.length) return { error: `judge gave no verdict for expectations ${missing.join(', ')}`, cost: answer.cost };
  return { ...answer, verdicts };
}
