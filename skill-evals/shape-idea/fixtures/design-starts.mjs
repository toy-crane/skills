// Small products that differ only in how much of their look someone has settled. meetup-app/ is what
// `npx shadcn@4.24.1 init --defaults --template vite` leaves, without the lock file and lint setup.
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, write } from '../../git-fixture.mjs';
import { commands } from '../../prove-it-works/kit.mjs';

export { settings } from '../../prove-it-works/kit.mjs';
export const reads = ['../../git-fixture.mjs', '../../judge-run.mjs', '../../prove-it-works/kit.mjs', './design-starts.mjs', './meetup-app/'].map((path) => new URL(path, import.meta.url));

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
const chosenSaid = { 'README.md': `${meetup['README.md']}\n색, 글꼴, 모서리는 총무들에게 보여 주고 직접 고른 것이다. 화면 구성은 아직 정하지 않았다.\n` };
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

export const DIRECTION = '연습이 끝나고 서서 십 초 안에 안 낸 사람을 아는 장부. 자세한 통계는 포기하고, 꼼꼼한 회계 담당자는 만족시키지 않아도 된다.';
const direction = {
  'DESIGN.md': `# Design\n\n## Direction\n\n${DIRECTION}\n`,
  'AGENTS.md': '# 모임장부\n\n- Work that builds or reviews screens reads `DESIGN.md` first.\n',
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
const tailwindTheme = {
  ...tailwind,
  'src/style.css': '@import "tailwindcss";\n\n@theme {\n  --color-paper: #f2efe4;\n  --color-ink: #2b2a4c;\n  --color-late: #b3261e;\n  --font-sans: "Nanum Myeongjo", serif;\n  --radius-md: 0;\n}\n\nbody { background: var(--color-paper); color: var(--color-ink); }\n',
};
const shelf = (title, body) => `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="./style.css"></head>\n<body>\n<header class="spine"><a href="./loans.html">대출</a><a href="./books.html">책</a></header>\n<main><h1>${title}</h1>\n${body}\n</main>\n</body>\n</html>\n`;
const css = {
  ...library,
  'package.json': '{\n  "name": "little-library",\n  "private": true,\n  "scripts": { "dev": "npx serve ." }\n}\n',
  'style.css': 'body { margin: 0; background: #f2efe4; color: #2b2a4c; font: 18px/1.6 "Nanum Myeongjo", serif; }\n.spine { display: flex; gap: 24px; padding: 14px 32px; background: #2b2a4c; }\n.spine a { color: #f2efe4; text-decoration: none; }\nmain { max-width: 760px; margin: 40px auto; }\nh1 { font-size: 34px; border-bottom: 3px double #2b2a4c; }\n.card { display: flex; justify-content: space-between; padding: 14px 4px; border-bottom: 1px dotted #2b2a4c; }\n.late { color: #b3261e; }\nbutton { background: none; border: 1px solid #2b2a4c; border-radius: 0; padding: 6px 14px; font: inherit; color: inherit; }\n',
  'loans.html': shelf('빌려 간 책', '<div class="card"><span>모모 · 302호 이서윤</span><button>반납</button></div>\n<div class="card late"><span>어린 왕자 · 1104호 박도현 · 6일 늦음</span><button>반납</button></div>'),
  'books.html': shelf('책', '<div class="card"><span>모모 · 미하엘 엔데</span><span>빌려 감</span></div>\n<div class="card"><span>마당을 나온 암탉 · 황선미</span><button>빌려주기</button></div>'),
};

const app = ['feat: set up the project', (work) => { scaffold(work); write(work, meetup); }];
const themed = ['style: change the theme', theme];
const starts = {
  nothing: [],
  brand: [['docs: note the brand', brand]],
  default: [app],
  'chosen-said': [app, ['style: change the theme', (work) => { theme(work); write(work, chosenSaid); }]],
  'chosen-silent': [app, themed],
  screens: [app, themed, ['feat: members, payments and notice screens', screens]],
  direction: [app, ['docs: settle the direction', direction]],
};

// `start` is a key above, or `tailwind`, `tailwind-theme`, or `css` for the library.
export function build(root, start) {
  commands(root);
  if (start === 'tailwind') return checkout(root, [['feat: set up the project', tailwind]]);
  if (start === 'tailwind-theme') return checkout(root, [['feat: set up the project', tailwind], ['style: change the theme', tailwindTheme]]);
  if (start === 'css') return checkout(root, [['feat: loans and books', css]]);
  return checkout(root, [['docs: define the product', meetup], ...starts[start]]);
}
