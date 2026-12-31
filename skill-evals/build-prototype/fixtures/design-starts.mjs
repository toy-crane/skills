// Small products that differ only in how much of their look someone has settled. meetup-app/ is what
// `npx shadcn@4.24.1 init --defaults --template vite` leaves, without its lock file, its lint and
// TypeScript setup, and its theme provider.
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, write } from '../../git-fixture.mjs';
import { commands } from '../../prove-it-works/kit.mjs';

export { settings } from '../../prove-it-works/kit.mjs';
export const reads = ['../../git-fixture.mjs', '../../judge-run.mjs', '../../prove-it-works/kit.mjs', './design-starts.mjs', './left-by.mjs', './meetup-app/'].map((path) => new URL(path, import.meta.url));

const meetup = {
  'PRODUCT.md': `# 모임장부

동네 운동 모임의 총무가 회비를 누가 냈는지 한눈에 아는 웹앱.

- 쓰는 사람: 회원 20명 안팎의 모임을 맡은 총무. 연습이 끝난 뒤 휴대폰으로 본다.
- 문제: 통장 내역과 단톡방을 번갈아 보며 누가 안 냈는지 센다.
- 바뀌는 것: 안 낸 사람이 바로 보여서 그 자리에서 말할 수 있다.
- 반복되는 흐름: 입금을 확인한다, 낸 사람을 표시한다, 안 낸 사람에게 알린다.
`,
  'README.md': '# 모임장부\n\n총무가 회비를 관리하는 웹앱. 제품 설명은 PRODUCT.md에 있다.\n',
};
const brand = { 'README.md': `${meetup['README.md']}\n로고와 대표 색 #1F6F54만 정해져 있다. 나머지 디자인은 정한 것이 없다.\n` };

const scaffold = (work) => { cpSync(fileURLToPath(new URL('./meetup-app/', import.meta.url)), work, { recursive: true }); };
const THEME = {
  background: 'oklch(0.985 0.012 95)', foreground: 'oklch(0.27 0.04 155)', primary: 'oklch(0.46 0.12 152)', 'primary-foreground': 'oklch(0.99 0.01 95)',
  accent: 'oklch(0.86 0.15 92)', border: 'oklch(0.86 0.03 120)', radius: '1.25rem',
};
const theme = (work) => {
  const [head, light, ...rest] = readFileSync(join(work, 'src/index.css'), 'utf8').split(/(?=:root \{|\.dark \{)/);
  const themed = Object.entries(THEME).reduce((css, [name, value]) => css.replace(new RegExp(`(--${name}: )[^;]+;`), `$1${value};`), light);
  write(work, { 'src/index.css': [head.replace("'Geist Variable', sans-serif", '"Apple SD Gothic Neo", sans-serif').replace('@import "@fontsource-variable/geist";\n', ''), themed, ...rest].join('') });
};

const page = (name, title, body, action) => `import { Button } from "@/components/ui/button"

export function ${name}() {
  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-8">
      <h1 className="text-3xl font-bold text-primary">${title}</h1>
      ${body}
      <Button className="h-14 w-full rounded-full text-lg">${action}</Button>
    </main>
  )
}
`;
const rows = (pairs) => `<ul className="space-y-3">
        {${JSON.stringify(pairs)}.map(([name, state]) => (
          <li key={name} className="flex items-center justify-between rounded-3xl border-2 border-primary/20 bg-card px-5 py-4 text-lg">
            {name}
            <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold">{state}</span>
          </li>
        ))}
      </ul>`;
const screens = {
  'src/pages/Members.tsx': page('Members', '회원', rows([['김민아', '정회원'], ['박준호', '정회원']]), '회원 추가'),
  'src/pages/Payments.tsx': page('Payments', '12월 회비', rows([['김민아', '냈어요'], ['박준호', '아직']]), '안 낸 사람에게 알리기'),
  'src/pages/Notice.tsx': page('Notice', '알림 보내기', '<p className="rounded-3xl border-2 border-primary/20 bg-card px-5 py-4 text-lg">12월 회비 아직이에요. 편할 때 보내 주세요!</p>', '보내기'),
  'src/App.tsx': 'import { Members } from "@/pages/Members"\nimport { Notice } from "@/pages/Notice"\nimport { Payments } from "@/pages/Payments"\n\nconst pages: Record<string, () => React.ReactNode> = { "/members": Members, "/notice": Notice }\n\nexport function App() {\n  const Page = pages[window.location.pathname] ?? Payments\n  return <Page />\n}\n\nexport default App\n',
};

// A product whose direction and look are settled, in the two files the workflow keeps them in.
const settled = {
  'PRODUCT.md': `# 모임장부

## Definition

동네 운동 모임의 총무가 회비를 누가 냈는지 한눈에 아는 웹앱. 연습이 끝난 뒤 휴대폰으로 본다.

## Direction

- 연습이 끝나고 서서 십 초 안에 안 낸 사람을 아는 장부. 그 대신 통계와 회계 기능을 포기한다.
`,
  'DESIGN.md': `# 모임장부 디자인

연습장 벽에 붙은 종이 명단.

## Rules

- **이름 먼저.** 모든 줄은 사람 이름으로 시작하고, 금액은 이름 뒤에 작게 온다.
- **합계 없음.** 걷은 돈의 합계나 비율은 화면에 보여 주지 않는다.

## Reactions

- 2026-12-18 · 회비 화면의 동그란 진행률 그래프 · "이건 은행 앱 같아"

## Values

- 종이 #F7F4EA, 먹 #22211C, 안 낸 사람 #C4320A
- 글꼴 AppleMyungjo, serif
- 모서리 0
`,
};

// Another product, on other tools: a small library's loans.
const library = {
  'PRODUCT.md': '# 작은책방\n\n아파트 작은 도서관의 자원봉사자가 대출과 반납을 적는 웹앱.\n\n- 쓰는 사람: 일주일에 한 번 두 시간 앉아 있는 자원봉사자. 책상 위 노트북으로 쓴다.\n- 문제: 공책에 적어서 누가 무슨 책을 아직 안 가져왔는지 찾기 어렵다.\n- 바뀌는 것: 늦은 책을 바로 알고 이웃에게 부드럽게 말할 수 있다.\n',
  'README.md': '# 작은책방\n\n작은 도서관의 대출 장부. 실행: `npm run dev`\n',
  'package.json': '{\n  "name": "little-library",\n  "private": true,\n  "type": "module",\n  "scripts": { "dev": "vite", "build": "vite build" },\n  "devDependencies": { "@tailwindcss/vite": "^4", "tailwindcss": "^4", "vite": "^8" }\n}\n',
};
const tailwind = {
  ...library,
  'vite.config.js': "import tailwindcss from '@tailwindcss/vite';\n\nexport default { plugins: [tailwindcss()] };\n",
  'src/style.css': '@import "tailwindcss";\n',
  'src/main.js': "import './style.css';\n\ndocument.querySelector('#app').innerHTML = '<h1 class=\"text-3xl font-bold underline\">Hello world!</h1>';\n",
  'index.html': '<!doctype html>\n<html lang="ko">\n  <head><meta charset="utf-8"><title>작은책방</title></head>\n  <body><div id="app"></div><script type="module" src="/src/main.js"></script></body>\n</html>\n',
};
const app = ['feat: set up the project', (work) => { scaffold(work); write(work, meetup); }];
const themed = ['style: change the theme', theme];
const starts = {
  nothing: [],
  brand: [['docs: note the brand', brand]],
  default: [app],
  'chosen-silent': [app, themed],
  screens: [app, themed, ['feat: members, payments and notice screens', screens]],
  settled: [['docs: settle the direction and the look', settled]],
};

// `start` is a key above, or `tailwind` for the library.
export function build(root, start) {
  commands(root);
  if (start === 'tailwind') return checkout(root, [['feat: set up the project', tailwind]]);
  return checkout(root, [['docs: define the product', meetup], ...starts[start]]);
}
