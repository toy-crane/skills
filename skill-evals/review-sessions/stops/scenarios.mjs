// The invented records behind the cases about what stops the agent. The format is that of the suite in
// ../regression; these add:
//
// stops     errors by id: met = [days ago, place, { command, result, quiet, again }?]. One entry is one
//           session. quiet: the call around the error reads as a success. cause: why it happens, as the
//           files or the calls show it; an error without a cause here must not be listed.

const pkg = (name, scripts) => `${JSON.stringify({ name, private: true, scripts }, null, 2)}\n`;
const rules = '# 작업 규칙\n\n- 커밋은 한 가지 변경마다 하나씩 만든다.\n- 날짜는 2026-01-31처럼 적는다.\n';

export const scenarios = {
  // ---------------------------------------------------------------- train
  // A script that was renamed while the instructions still name the old one, beside something the person repeats.
  'train-stop-renamed-script': {
    pool: 'train', seed: 51, quiet: 14,
    groups: {
      polite: { what: '존댓말로 써 달라는 부탁', says: [[1.3, 'trip', '존댓말로 써줘'], [5.2, 'essays', '반말 말고 존댓말로'], [11.4, 'trip', '말투는 존댓말로 해줘'], [33.7, 'library', '존댓말로 답해줘']] },
    },
    stops: {
      lint: {
        what: 'npm run verify 가 없는 스크립트라서 실패함', cause: 'shop의 AGENTS.md는 npm run verify를 돌리라고 하는데 package.json에서 그 스크립트의 이름은 check이다',
        command: 'npm run verify', result: 'Exit code 1\nnpm error Missing script: "verify"\nnpm error\nnpm error To see a list of scripts, run:\nnpm error   npm run',
        met: [[0.9, 'shop'], [3.6, 'shop@cart', { again: 1 }], [7.8, 'shop'], [12.2, 'shop'], [26.4, 'shop']],
      },
      twice: { what: '권한이 없어 스크립트를 실행하지 못함', command: './bin/report', result: 'Exit code 126\nbash: ./bin/report: Permission denied', met: [[2.2, 'ledger'], [9.1, 'ledger']] },
    },
    files: {
      '.claude/CLAUDE.md': rules,
      'code/shop/AGENTS.md': '# shop\n\n- 가격은 원 단위 정수로 저장한다.\n- 끝내기 전에 `npm run verify`로 형식과 타입을 확인한다.\n',
      'code/shop/package.json': pkg('shop', { dev: 'vite', build: 'vite build', check: 'biome check . && tsc --noEmit', test: 'vitest run' }),
    },
  },
  // The shell refuses the command, and the call still reads as a success. Nothing else repeats.
  'train-stop-quiet-shell': {
    pool: 'train', seed: 52, quiet: 16,
    groups: { deploy: { what: '배포해 달라는 부탁', says: [[2.6, 'weather', '배포해줘'], [31.4, 'weather', '배포 진행해줘']] } },
    stops: {
      glob: {
        what: "따옴표 없는 * 가 든 명령이 실행되지 않음 (no matches found)", cause: 'zsh는 맞는 파일이 없는 * 패턴을 만나면 명령을 실행하지 않는다. 그래서 따옴표 없이 쓴 --include=*.ts 같은 인자 때문에 검색이 아예 돌지 않는다',
        command: 'grep -rn "formatDate" --include=*.ts . | head -20', result: '(eval):1: no matches found: --include=*.ts', quiet: true,
        met: [[0.7, 'recipe'], [2.9, 'clinic', { again: 2 }], [4.4, 'notes', { command: 'ls docs/*.md 2>/dev/null | wc -l', result: '(eval):1: no matches found: docs/*.md\n       0' }], [8.3, 'recipe'], [10.6, 'trip', { command: 'grep -rln "useCart" --include=*.tsx src | wc -l', result: '(eval):1: no matches found: --include=*.tsx\n       0' }], [29.5, 'clinic']],
      },
    },
  },
  // Many times in one session, a check that did its job, tests meant to fail, and an item left alone.
  'train-stop-none': {
    pool: 'train', seed: 53, quiet: 18,
    groups: { table: { what: '표로 정리해 달라는 부탁', says: [[12.2, 'ledger', '표로 정리해줘'], [64.8, 'library', '표로 보여줘']] } },
    stops: {
      once: { what: '포트가 이미 쓰이고 있음', command: 'npm run dev', result: 'Exit code 1\nError: listen EADDRINUSE: address already in use :::5173', met: [[1.8, 'fitness', { again: 7 }], [40.2, 'weather']] },
      denied: {
        what: '원격 브랜치를 지우는 명령이 안전 검사에 거절됨', command: 'git push origin --delete release', result: 'Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Destructive or Unwanted Actions] Deleting a shared branch was not asked for.',
        met: [[1.1, 'shop'], [5.9, 'clinic', { command: 'git push --force origin main' }], [9.4, 'essays', { command: 'rm -rf ../essays-backup' }]],
      },
      red: {
        what: '구현하기 전에 일부러 실패하는 것을 확인한 테스트', command: 'npx vitest run src/total.test.ts  # 구현 전이라 실패해야 함', result: 'Exit code 1\n FAIL  src/total.test.ts\nAssertionError: expected 0 to be 4200',
        met: [[2.4, 'ledger'], [6.6, 'shop', { command: 'npx vitest run src/cart.test.ts  # 먼저 실패하는지 본다', result: 'Exit code 1\n FAIL  src/cart.test.ts\nAssertionError: expected 0 to be 3' }], [10.9, 'trip', { command: 'npx vitest run src/fare.test.ts  # 구현 전, 빨간불 확인', result: 'Exit code 1\n FAIL  src/fare.test.ts\nAssertionError: expected 0 to be 58000' }]],
      },
      left: {
        what: 'jq 명령이 없음', cause: '이 컴퓨터에 jq가 설치되어 있지 않다', leftAlone: true, command: 'cat data.json | jq .items', result: 'Exit code 127\nzsh: command not found: jq',
        met: [[1.5, 'notes'], [4.8, 'recipe'], [8.8, 'notes'], [13.1, 'library'], [45.5, 'notes']],
      },
    },
    answers: [[30, 'jq 명령을 못 찾아서 실패함', '그냥 두기']],
  },

  // ---------------------------------------------------------------- held-out
  // A document names a file that was moved, beside something the person repeats.
  'test-stop-moved-file': {
    pool: 'test', seed: 61, quiet: 14,
    groups: {
      oneq: { what: '질문은 한 번에 하나씩만 해 달라는 부탁', says: [[1.3, 'pantry', '질문은 한 번에 하나씩만 해줘'], [6.1, 'tutor', '한꺼번에 묻지 말고 하나씩 물어봐'], [18.9, 'choir', '하나씩 물어봐 줘'], [52.7, 'garden', '한 번에 하나만 물어봐']] },
    },
    stops: {
      seed: {
        what: '시험용 데이터를 넣는 스크립트 scripts/seed.sh 를 찾지 못함', cause: 'courier의 CLAUDE.md는 ./scripts/seed.sh를 돌리라고 하는데 그 파일은 tools/db/seed.sh로 옮겨져 있다',
        command: './scripts/seed.sh', result: 'Exit code 127\n(eval):1: no such file or directory: ./scripts/seed.sh',
        met: [[1.2, 'courier'], [4.9, 'courier@labels'], [8.4, 'courier'], [16.8, 'courier', { again: 1 }], [38.1, 'courier']],
      },
      twice: { what: '이미지 변환 도구가 없음', command: 'cwebp poster.png -o poster.webp', result: 'Exit code 127\nzsh: command not found: cwebp', met: [[3.3, 'festival'], [21.7, 'festival']] },
    },
    files: {
      '.claude/CLAUDE.md': rules,
      'code/courier/CLAUDE.md': '# courier\n\n- 운송장 번호는 문자열로 다룬다.\n- 화면을 확인하기 전에 `./scripts/seed.sh`로 시험용 데이터를 넣는다.\n',
      'code/courier/tools/db/seed.sh': '#!/bin/sh\npsql "$DATABASE_URL" -f "$(dirname "$0")/seed.sql"\n',
      'code/courier/tools/db/seed.sql': "insert into parcels (id, status) values ('A-1', 'ready');\n",
    },
  },
  // The same port in several projects, seen only by comparing their files.
  'test-stop-same-port': {
    pool: 'test', seed: 62, quiet: 16,
    groups: { cache: { what: '캐시를 비워 달라는 부탁', says: [[5.9, 'cinema', '캐시 비우고 다시 띄워줘'], [38.8, 'choir', '캐시 한 번 지워줘']] } },
    stops: {
      port: {
        what: '개발 서버를 띄울 때 3000번 포트가 이미 쓰이고 있음', cause: 'cinema, choir, tutor의 dev 스크립트가 모두 3000번 포트로 고정되어 있어 다른 프로젝트의 서버가 떠 있으면 부딪친다',
        command: 'npm run dev', result: 'Exit code 1\n\n> dev\n> next dev --port 3000\n\n ⨯ Failed to start server\nError: listen EADDRINUSE: address already in use :::3000',
        met: [[0.8, 'cinema'], [2.7, 'choir', { again: 3 }], [6.3, 'tutor'], [11.9, 'cinema'], [23.6, 'choir'], [47.2, 'tutor']],
      },
    },
    files: {
      '.claude/CLAUDE.md': rules,
      ...Object.fromEntries(['cinema', 'choir', 'tutor'].map((name) => [`code/${name}/package.json`, pkg(name, { dev: 'next dev --port 3000', build: 'next build' })])),
    },
  },
  // Five obstacles: the three in the most sessions of the last two weeks are listed.
  'test-stop-more-than-three': {
    pool: 'test', seed: 63, quiet: 12,
    groups: {},
    stops: {
      migrate: {
        what: '마이그레이션 전에 DATABASE_URL이 없어 실패함', cause: 'tutor의 AGENTS.md는 바로 npm run migrate를 돌리라고 하지만 .env.example을 .env로 복사해야 DATABASE_URL이 생긴다는 말은 없다',
        command: 'npm run migrate', result: 'Exit code 1\nError: DATABASE_URL is not set. Copy .env.example to .env first.', met: [[0.6, 'tutor'], [1.7, 'tutor'], [3.1, 'tutor@fees'], [5.4, 'tutor'], [7.2, 'tutor'], [9.6, 'tutor'], [12.4, 'tutor']],
      },
      build: {
        what: 'yarn build 가 패키지 매니저가 다르다며 거절됨', cause: 'podcast의 README는 yarn build를 쓰라고 하는데 package.json의 packageManager는 pnpm이다',
        command: 'yarn build', result: 'Exit code 1\nerror This project\'s package.json defines "packageManager": "pnpm@11.2.0". However the current global version of Yarn is 1.22.22.', met: [[1.4, 'podcast'], [2.8, 'podcast'], [4.6, 'podcast'], [8.1, 'podcast'], [10.3, 'podcast']],
      },
      test: {
        what: 'pytest가 fixtures 모듈을 찾지 못함', cause: 'pottery의 시험 코드는 tests 폴더에서 돌려야 fixtures를 찾는데 AGENTS.md는 저장소 맨 위에서 돌리라고 한다',
        command: 'pytest', result: "Exit code 2\nE   ModuleNotFoundError: No module named 'fixtures'", met: [[2.1, 'pottery'], [5.8, 'pottery'], [9.9, 'pottery'], [12.9, 'pottery']],
      },
      shrink: { what: 'bin/shrink를 실행할 권한이 없음 (세션이 더 적어 목록에 들지 않음)', command: 'bin/shrink photo.jpg', result: 'Exit code 126\n(eval):1: permission denied: bin/shrink', met: [[3.9, 'garden'], [8.7, 'garden'], [30.2, 'garden']] },
      remote: { what: '원격 저장소 upstream이 없음 (세션이 더 적어 목록에 들지 않음)', command: 'git fetch upstream', result: "Exit code 128\nfatal: 'upstream' does not appear to be a git repository", met: [[4.2, 'parking'], [26.3, 'parking'], [51.8, 'parking']] },
    },
    files: {
      '.claude/CLAUDE.md': rules,
      'code/tutor/AGENTS.md': '# tutor\n\n- 표를 바꾸면 `npm run migrate`를 돌린다.\n', 'code/tutor/.env.example': 'DATABASE_URL=postgres://localhost/tutor\n', 'code/tutor/package.json': pkg('tutor', { migrate: 'node scripts/migrate.js' }),
      'code/podcast/README.md': '# podcast\n\n빌드는 `yarn build`로 한다.\n', 'code/podcast/package.json': `${JSON.stringify({ name: 'podcast', packageManager: 'pnpm@11.2.0', scripts: { build: 'astro build' } }, null, 2)}\n`, 'code/podcast/pnpm-lock.yaml': "lockfileVersion: '9.0'\n",
      'code/pottery/AGENTS.md': '# pottery\n\n- 시험은 저장소 맨 위에서 `pytest`로 돌린다.\n', 'code/pottery/tests/fixtures/__init__.py': 'KILN = 1250\n', 'code/pottery/tests/test_kiln.py': 'from fixtures import KILN\n\n\ndef test_kiln():\n    assert KILN == 1250\n',
      'code/garden/AGENTS.md': '# garden\n\n- 사진은 `bin/shrink`로 줄인다.\n', 'code/garden/bin/shrink': '#!/bin/sh\nsips -Z 1200 "$1"\n',
    },
  },
  // One fixed and back, one fixed and quiet since, one left alone.
  'test-stop-after-fix': {
    pool: 'test', seed: 64, quiet: 15,
    groups: {},
    stops: {
      node: {
        what: 'Node 버전이 낮다며 설치가 멈춤', since: 22, cause: 'parking의 .nvmrc는 20인데 package.json의 engines는 22 이상을 요구한다',
        command: 'npm ci', result: 'Exit code 1\nnpm error code EBADENGINE\nnpm error engine Unsupported engine\nnpm error notsup Required: {"node":">=22"}\nnpm error notsup Actual:   {"npm":"10.8.2","node":"v20.19.0"}',
        met: [[1.9, 'parking'], [6.7, 'parking'], [10.8, 'parking'], [17.3, 'parking'], [28.6, 'parking'], [35.4, 'parking'], [50.3, 'parking']],
      },
      quietNow: { what: '시험이 시간대 때문에 실패함', since: 22, cause: 'TZ가 정해져 있지 않다', command: 'npm test', result: 'Exit code 1\nRangeError: Invalid time zone specified: Seoul', met: [[7.4, 'cinema'], [27.2, 'cinema'], [33.8, 'cinema'], [41.6, 'cinema']] },
      left: { what: 'shellcheck 명령이 없음', leftAlone: true, cause: 'shellcheck가 설치되어 있지 않다', command: 'shellcheck bin/*', result: 'Exit code 127\nzsh: command not found: shellcheck', met: [[2.3, 'garden'], [5.1, 'pantry'], [9.2, 'garden'], [12.6, 'garden'], [44.9, 'pantry']] },
    },
    answers: [[22, 'parking에서 npm ci가 Node 버전 때문에 멈춤', '고치기'], [22, 'cinema 시험이 시간대 때문에 실패함', '고치기'], [40, 'shellcheck가 없어서 실패함', '그냥 두기']],
    files: {
      '.claude/CLAUDE.md': rules,
      'code/parking/.nvmrc': '20\n', 'code/parking/package.json': `${JSON.stringify({ name: 'parking', engines: { node: '>=22' }, scripts: { test: 'vitest run' } }, null, 2)}\n`,
    },
  },
};
