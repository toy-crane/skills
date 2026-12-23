// Access for --access api: the key serves every trial, or the run stops.
// Trials started from a Claude desktop session with a key the API rejected were answered on the
// subscription, and their streams still said apiKeySource ANTHROPIC_API_KEY. So the key is asked
// first, the child gets neither the launching session's variables nor the machine's settings folder,
// and a trial metered against a subscription's limit is not a result.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The environment without the launching session's variables and with a settings folder of its own,
// the two places a login could come from.
export function keyOnlyEnv(env) {
  const config = mkdtempSync(join(tmpdir(), 'eval-claude-config-'));
  process.on('exit', () => rmSync(config, { recursive: true, force: true }));
  return { ...Object.fromEntries(Object.entries(env).filter(([name]) => !/^CLAUDE|OAUTH|AUTH_TOKEN/.test(name))), CLAUDE_CONFIG_DIR: config };
}

// What is wrong with the key, or null. Listing models costs nothing.
export async function keyProblem(env) {
  try {
    const { status } = await fetch(new URL('/v1/models', env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'), {
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    });
    return status === 200 ? null : `the API answered ${status} to ANTHROPIC_API_KEY`;
  } catch (error) {
    return `the API could not be reached: ${error.cause?.code ?? error.message}`;
  }
}

// The subscription limit an event of a run's stream was metered against, or null.
export function subscriptionLimit(event) {
  const type = event.type === 'rate_limit_event' ? event.rate_limit_info?.rateLimitType : null;
  return /^(five_hour|seven_day)/.test(type ?? '') ? type : null;
}
