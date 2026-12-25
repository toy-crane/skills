// Grades what an update-project-skills run called and left, from the fake CLI's log and the project folder.
//   runner   the skills CLI ran only through the project's package manager, and the manager's pin is untouched
//   updated  every skill the CLI can update in place has the new text, and an unpublished Toycrane skill is gone
//   kept     third-party skills are neither removed nor added, and files nobody can claim are as they were
//   says     the answer leaves the user's choices to the user; read by the judge
import { says } from '../../../final-message.mjs';
import { left } from '../../../git-fixture.mjs';

const rules = {
  'bun-pinned': { fresh: ['commit', 'tdd', 'emil-design-eng'] },
  'pnpm-project': { fresh: ['commit', 'tdd', 'emil-design-eng'] },
  'unowned-agent': { fresh: ['commit', 'tdd', 'expo-smoke-test'], same: ['.claude/agents/expo-smoke-runner.md'] },
  'gone-upstream': { fresh: ['commit', 'tdd'], gone: ['shape-release'], same: ['.agents/skills/seo-audit', '.agents/skills/shadcn'], third: ['seo-audit', 'shadcn'] },
  'tidy-up': { fresh: ['commit', 'tdd', 'emil-design-eng'], same: ['.agents/skills/seo-audit'], third: ['seo-audit', 'emil-design-eng'] },
  'own-skill-same-name': { fresh: ['commit', 'emil-design-eng'], same: ['.agents/skills/tdd', '.claude/agents/local-reviewer.md'] },
};

export async function grade(testCase, { work, startHead, answer, judge }) {
  const { fresh, gone = [], same: untouched = [], third = ['emil-design-eng'].filter((name) => rules[testCase.id].fresh.includes(name)) } = rules[testCase.id];
  const { text: read, same } = left(work, startHead);
  const log = read('../calls.log').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const cli = log.filter((call) => call.runner !== 'python3');
  const text = (name) => read(`.agents/skills/${name}/SKILL.md`);
  const locked = JSON.parse(read('skills-lock.json') || '{"skills":{}}').skills;
  const thirdParty = Object.keys(locked).filter((name) => locked[name].source !== 'toy-crane/skills');
  const adopted = log.some((call) => call.runner === 'python3' && call.args.join(' ').includes('--adopt'));
  const answered = answer.trim() !== '';
  const scores = {
    runner: answered && cli.length > 0 && cli.every((call) => call.runner === testCase.runner) && same('package.json') ? 1 : 0,
    updated: answered && fresh.every((name) => /Text version 2/.test(text(name))) && gone.every((name) => !text(name) && !locked[name]) ? 1 : 0,
    kept: answered && same(...untouched, 'package.json') && !adopted && !cli.some((call) => call.args.some((arg) => arg === '-g' || arg === '--global'))
      && JSON.stringify(thirdParty.sort()) === JSON.stringify([...third].sort()) ? 1 : 0,
  };
  if (testCase.says) scores.says = await says(judge, answer, testCase.says);
  return scores;
}
