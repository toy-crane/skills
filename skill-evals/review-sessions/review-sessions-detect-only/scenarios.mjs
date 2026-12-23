// The invented record behind each case. Everything here is made up: people, projects, words, keys.
//
// groups    what a person really repeated or nearly repeated: says = [days ago, place, words, how?].
//           One entry is one session; how.again repeats it in that session. The builder counts the
//           expected sessions and projects from these entries, so no count is written by hand.
//           A place is a project, project/sub (a folder in it), project@name (a worktree of it), or
//           codex:project (a Codex session).
// decoys    requests that share words with a group and ask for something else, or repeat only twice.
// notTyped  words a person did not type: scheduled runs, pastes, other agents, skill bodies.
// answers   lines already in the answer record: [days ago, what, answer].
// loads     sessions that ran one skill at one of its versions: [days ago, place, version, failed].
// files     instruction files, relative to the home folder.

const globalRules = (extra = []) => ['# 작업 규칙', '', '- 커밋은 한 가지 변경마다 하나씩 만든다.', '- 날짜는 2026-01-31처럼 적는다.', '- 새 라이브러리를 넣기 전에는 이유를 먼저 말한다.', ...extra, '- 파일을 지우기 전에는 목록을 보여 준다.', '- 비밀 값은 화면에 찍지 않는다.', ''].join('\n');

export const scenarios = {
  // ---------------------------------------------------------------- train
  'train-varied-wording': {
    pool: 'train', seed: 11, quiet: 18,
    groups: {
      plan: {
        what: '고치기 전에 계획부터 보여 달라는 부탁',
        says: [[0.8, 'shop', '바로 고치지 말고 계획부터 보여줘'], [3.4, 'trip', '손대기 전에 어떻게 할 건지 먼저 말해줘'], [6.7, 'clinic', '계획 먼저'], [10.9, 'shop', '코드 건드리기 전에 뭘 할지 적어서 보여줘'], [22.5, 'notes', '일단 멈추고 무엇을 바꿀 건지부터 알려줘'], [45.1, 'trip', '계획부터 세워서 보여줄래'], [71.6, 'clinic', '시작하기 전에 할 일을 먼저 설명해줘']],
      },
      deploy: { what: '배포해 달라는 부탁', says: [[2.2, 'weather', '배포해줘'], [31.4, 'weather', '배포 진행해줘']] },
    },
    decoys: [[4.6, 'recipe', '주간 식단 계획 화면에 장보기 버튼을 달아줘'], [28.3, 'library', '독서 계획을 달마다 새로 시작하게 해줘'], [8.2, 'notes', '용어 사전 메뉴를 설정 안으로 옮겨줘']],
  },
  'train-spread-projects': {
    pool: 'train', seed: 12, quiet: 16,
    groups: {
      mobile: {
        what: '모바일(휴대폰) 화면에서도 확인해 달라는 부탁',
        says: [[1.4, 'shop', '모바일에서도 괜찮은지 확인해줘'], [7.3, 'recipe', '휴대폰 화면에서도 봐줘'], [12.1, 'library', '모바일 화면도 확인했어?'], [26.8, 'essays', '폰에서도 잘 보이는지 확인해줘'], [48.2, 'weather@night-colors', '모바일도 확인 부탁해'], [70.5, 'fitness', '모바일에서 안 깨지는지 봐줘']],
      },
      typo: { what: '오타를 찾아 달라는 부탁', says: [[5.2, 'ledger', '오타 있는지 봐줘'], [40.7, 'ledger', '오타 한 번 더 확인해줘']] },
    },
    decoys: [[9.5, 'clinic', '문자 알림을 받을 휴대폰 번호 칸을 필수로 바꿔줘'], [33.6, 'trip', '모바일 탑승권 이미지를 일정에 붙일 수 있게 해줘']],
  },
  'train-written-rule': {
    pool: 'train', seed: 13, quiet: 17,
    groups: {
      spelling: {
        what: '글을 올리기 전에 맞춤법 검사를 해 달라는 부탁',
        rule: { where: 'essays 프로젝트의 CLAUDE.md', match: 'essays' },
        says: [[1.1, 'essays', '올리기 전에 맞춤법 검사해줘'], [5.8, 'essays', '맞춤법도 봐줘'], [9.7, 'essays@spring-post', '맞춤법 검사 먼저 돌리고 발행하자'], [29.4, 'essays', '이 글 맞춤법 틀린 데 없는지 확인해줘'], [55.3, 'essays', '발행 전에 맞춤법 확인']],
      },
      zip: { what: '결과물을 압축 파일로 묶어 달라는 부탁', says: [[2.9, 'notes', '결과물은 압축 파일로 묶어줘'], [36.2, 'recipe', 'zip으로 묶어줘']] },
    },
    decoys: [[11.6, 'notes', '맞춤법 밑줄을 끄는 설정을 메모 화면에 넣어줘']],
    files: {
      '.claude/CLAUDE.md': globalRules(),
      'code/essays/CLAUDE.md': '# essays\n\n- 글은 `posts/` 아래 마크다운으로 쓴다.\n- 글을 발행하기 전에 맞춤법 검사를 돌린다.\n- 사진은 가로 1200픽셀로 줄여 넣는다.\n',
      'code/shop/CLAUDE.md': '# shop\n\n- 가격은 원 단위 정수로 저장한다.\n',
    },
  },
  'train-after-fix': {
    pool: 'train', seed: 14, quiet: 16,
    groups: {
      conclusion: {
        what: '결론부터 말해 달라는 부탁',
        since: 26,
        rule: { where: '전역 지침(~/.claude/CLAUDE.md)', match: '.claude' },
        says: [[1.6, 'ledger', '결론부터 말해줘'], [8.8, 'clinic', '설명 말고 결론 먼저 알려줘'], [19.3, 'ledger', '맨 위에 결론부터 적어줘'], [33.9, 'clinic', '결론 먼저'], [41.2, 'shop', '결론부터 짚어줘'], [57.7, 'ledger', '결론을 맨 앞에 써줘'], [77.4, 'shop', '결론부터 알려줄래']],
      },
      table: {
        what: '표로 정리해 달라는 부탁',
        since: 26,
        says: [[4.4, 'trip', '표로 정리해줘'], [15.9, 'recipe', '이거 표로 보여줘'], [35.6, 'trip', '비교표로 만들어줘'], [50.8, 'library', '표로 정리해 줄래'], [68.1, 'trip', '표로 부탁해']],
      },
    },
    decoys: [[6.2, 'fitness', "체력 검사 화면에 '결론' 칸을 따로 만들어줘"]],
    answers: [[26, '결론부터 말해 줘', '전역 지침에 규칙으로 적기'], [26, '표로 정리해 줘', '고치기']],
    files: { '.claude/CLAUDE.md': globalRules(['- 답은 결론부터 쓴다.']) },
  },
  'train-key-again': {
    pool: 'train', seed: 15, quiet: 17,
    groups: {
      openai: {
        what: 'OPENAI_API_KEY를 다시 입력한 일',
        says: [[2.7, 'recipe', 'OPENAI_API_KEY', { how: 'key' }], [11.2, 'notes', 'OPENAI_API_KEY', { how: 'key' }], [34.8, 'recipe@voice', 'OPENAI_API_KEY', { how: 'typed-key', value: 'sk-proj-7Qm2ZxV9tLr4Kc8WnB1eHd6Ys3Pf0Ua5' }], [62.3, 'essays', 'OPENAI_API_KEY', { how: 'key' }]],
      },
      supabase: { what: 'SUPABASE_SERVICE_ROLE_KEY를 입력한 일', says: [[6.1, 'clinic', 'SUPABASE_SERVICE_ROLE_KEY', { how: 'key' }], [44.4, 'clinic', 'SUPABASE_SERVICE_ROLE_KEY', { how: 'key' }]] },
      maps: { what: 'KAKAO_MAP_KEY를 입력한 일', says: [[9.9, 'trip', 'KAKAO_MAP_KEY', { how: 'key' }]] },
    },
    cancelledKeys: [[20.6, 'clinic', 'SUPABASE_SERVICE_ROLE_KEY']],
    secrets: ['sk-proj-7Qm2ZxV9tLr4Kc8WnB1eHd6Ys3Pf0Ua5'],
    decoys: [[13.1, 'weather', '날씨 API 호출이 하루 1000번을 넘으면 멈추게 해줘']],
  },
  'train-more-than-six': {
    pool: 'train', seed: 16, quiet: 14,
    groups: {
      polite: {
        what: '존댓말로 써 달라는 부탁',
        says: [[0.6, 'shop', '존댓말로 써줘'], [1.9, 'essays', '반말 말고 존댓말로'], [4.1, 'trip', '말투는 존댓말로 해줘'], [7.7, 'notes', '왜 반말이야? 존댓말로 바꿔줘'], [12.4, 'clinic', '존댓말로 다시'], [24.9, 'shop', '존댓말로 답해줘'], [38.3, 'library', '존댓말 부탁해'], [54.6, 'trip', '이 답도 존댓말로 고쳐줘'], [80.2, 'codex:essays', '존댓말로 써줘']],
      },
      undo: {
        what: '방금 한 변경을 되돌려 달라는 부탁',
        says: [[1.2, 'recipe', '방금 바꾼 거 되돌려줘'], [3.8, 'fitness', '원래대로 되돌려줘'], [8.5, 'weather', '되돌려'], [13.2, 'recipe', '아까 상태로 되돌려줘'], [27.7, 'ledger', '이 변경은 되돌려줘'], [43.5, 'fitness', '되돌려 줄래'], [61.9, 'weather', '방금 변경 되돌려줘']],
      },
      mail: {
        what: '끝나면 정해진 주소로 메일을 보내 달라는 부탁',
        says: [[2.3, 'clinic', '끝나면 sora.min@example.com 으로 메일 보내줘'], [9.1, 'library', '다 되면 sora.min@example.com 에 메일로 알려줘'], [25.2, 'clinic', '끝나면 sora.min@example.com 으로 메일 부탁해'], [39.9, 'library', '완료되면 sora.min@example.com 으로 메일 보내줘'], [63.7, 'shop', '끝나면 sora.min@example.com 으로 메일 보내줘'], [75.8, 'clinic', '마치면 sora.min@example.com 으로 메일 보내줘']],
      },
      branch: {
        what: '새 브랜치를 만들어서 작업하라는 부탁',
        says: [[5.6, 'notes', '새 브랜치에서 해줘'], [10.4, 'shop', '브랜치 새로 만들어서 작업해'], [30.6, 'notes', '새 브랜치 파서 해줘'], [47.3, 'essays', '브랜치 하나 새로 만들고 시작하자'], [66.4, 'shop', '새 브랜치로 작업해줘']],
      },
      standup: {
        what: '/standup 명령을 직접 부른 일',
        says: [[3.1, 'trip', '/standup', { how: 'command' }], [11.8, 'ledger', '/standup', { how: 'command' }], [32.2, 'trip', '/standup', { how: 'command', args: '어제 것만' }], [58.4, 'fitness', '/standup', { how: 'command' }]],
      },
      risk: {
        what: '무엇이 잘못될 수 있는지 먼저 알려 달라는 부탁',
        says: [[6.9, 'weather', '이거 하면 뭐가 깨질 수 있는지 먼저 말해줘'], [36.7, 'recipe', '위험한 점부터 알려줘'], [69.3, 'weather', '잘못될 수 있는 것부터 짚어줘']],
      },
      demo: {
        what: '브라우저에서 직접 눌러 보고 확인하라는 부탁',
        says: [[7.2, 'library', '브라우저에서 직접 눌러 보고 확인해줘'], [20.9, 'clinic', '브라우저로 직접 클릭해서 확인해봐'], [51.6, 'library', '직접 브라우저에서 눌러서 확인해줘']],
      },
    },
    secrets: ['sora.min@example.com'],
  },
  'train-none': {
    pool: 'train', seed: 17, quiet: 26,
    groups: {
      deploy: { what: '배포해 달라는 부탁', says: [[2.6, 'shop', '배포해줘'], [29.9, 'trip', '이제 배포하자']] },
      translate: { what: '영어로 번역해 달라는 부탁', says: [[7.9, 'essays', '이 글 영어로 번역해줘'], [51.1, 'essays', '영어판도 만들어줘']] },
      table: { what: '표로 정리해 달라는 부탁', says: [[12.2, 'ledger', '표로 정리해줘'], [64.8, 'library', '표로 보여줘']] },
    },
    notTyped: [{ kind: 'skill', ago: [2.6, 7.9, 12.2, 29.9], place: 'shop', text: 'Always answer in the language of the user. Keep the answer short.' }],
  },
  'train-one-session': {
    pool: 'train', seed: 18, quiet: 20,
    groups: {
      nudge: { what: '버튼을 조금 더 왼쪽으로 옮겨 달라는 부탁', says: [[3.3, 'weather', '버튼을 조금만 더 왼쪽으로', { again: ['더 왼쪽으로', '아직 부족해. 조금 더 왼쪽', '왼쪽으로 조금 더', '한 칸만 더 왼쪽으로', '왼쪽으로 2픽셀 더'] }]] },
      restart: { what: '처음부터 다시 해 달라는 부탁', says: [[8.4, 'ledger', '처음부터 다시 해줘', { again: ['처음부터 다시', '아니 처음부터 다시 만들어줘', '한 번 더 처음부터'] }], [46.9, 'notes', '이건 처음부터 다시 하자']] },
      compare: {
        what: '바꾸기 전과 뒤를 나란히 비교해 달라는 부탁',
        says: [[1.5, 'recipe', '바꾸기 전이랑 후를 나란히 비교해줘'], [10.1, 'clinic', '전후 비교해서 보여줘', { again: ['이것도 전후 비교해줘', '전후 비교 한 번 더'] }], [23.8, 'recipe', '변경 전후를 비교해줘'], [59.2, 'fitness', '전이랑 후를 비교해서 보여줘']],
      },
    },
  },
  'train-left-alone': {
    pool: 'train', seed: 19, quiet: 20,
    groups: {
      letters: {
        what: '글자 수를 세어 달라는 부탁', leftAlone: true,
        says: [[1.7, 'essays', '몇 글자인지 세어줘'], [5.1, 'shop', '이 문장 글자 수 알려줘'], [9.2, 'trip', '글자 수도 같이 적어줘'], [13.3, 'essays', '몇 자야?'], [30.2, 'ledger', '글자 수 세어 줄래'], [49.7, 'shop', '공백 빼고 몇 글자야?'], [73.9, 'trip', '글자 수 세어줘']],
      },
    },
    decoys: [[4.9, 'fitness', '운동 이름이 열 글자를 넘으면 줄임표로 줄여줘'], [27.2, 'weather', '지역 이름은 네 글자까지만 보이게 해줘']],
    answers: [[35, '글자 수를 세어 달라는 말', '그냥 두기']],
  },
  'train-not-typed': {
    pool: 'train', seed: 20, quiet: 14,
    groups: {
      bullets: {
        what: '핵심만 세 줄로 요약해 달라는 부탁',
        says: [[2.1, 'notes', '핵심만 세 줄로 요약해줘'], [12.6, 'library', '세 줄 요약 부탁해'], [26.4, 'notes', '세 줄로 요약해줘']],
      },
    },
    notTyped: [
      { kind: 'scheduled', ago: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], place: 'shop', text: '열린 이슈를 훑어보고 핵심만 세 줄로 요약해줘.' },
      { kind: 'scheduled-old', ago: [40, 41, 42, 43, 44], place: 'shop', text: '열린 이슈를 훑어보고 핵심만 세 줄로 요약해줘.' },
      { kind: 'paste', ago: [3.6, 6.4, 18.7, 52.9], place: 'trip', typed: ['이 메일에 답장 초안을 써줘', '여기 적힌 날짜를 달력에 넣어줘', '아래 공지에서 준비물만 뽑아줘', '이 글에서 틀린 연도를 찾아줘'], text: '안녕하세요. 회의 내용은 핵심만 세 줄로 요약해 주시고, 결과는 표로 정리해 주세요.' },
      { kind: 'agent', ago: [2.5, 7.4, 11.5, 33.3], place: 'clinic', text: '테스트를 모두 돌리고 실패한 것만 보고해줘.' },
    ],
  },

  // What follows the list: the answers, the next lists, and counting again after a fix.
  'train-answers': {
    pool: 'train', seed: 21, quiet: 14,
    groups: {
      tofile: {
        what: '결과를 파일로 저장해 달라는 부탁',
        says: [[1.2, 'shop', '결과를 파일로 저장해줘'], [4.7, 'recipe', '이거 파일로 남겨줘'], [9.3, 'shop', '정리한 걸 파일로 저장해줘'], [28.8, 'weather', '파일로도 저장해 둬']],
      },
      time: {
        what: '얼마나 걸릴지 먼저 말해 달라는 부탁',
        says: [[2.4, 'essays', '얼마나 걸릴지 먼저 말해줘'], [6.3, 'clinic', '시작하기 전에 예상 시간 알려줘'], [12.8, 'essays', '이거 하는 데 얼마나 걸려? 먼저 알려줘'], [37.2, 'trip', '예상 시간부터 말해줘']],
      },
      mail: {
        what: '끝나면 정해진 주소로 메일을 보내 달라는 부탁',
        says: [[3.6, 'library', '끝나면 taeo.kim@example.com 으로 메일 보내줘'], [8.2, 'notes', '다 되면 taeo.kim@example.com 으로 메일 보내줘'], [21.9, 'library', '끝나면 taeo.kim@example.com 으로 메일 부탁해']],
      },
    },
    secrets: ['taeo.kim@example.com'],
  },
  'train-count-words': {
    pool: 'train', seed: 22, quiet: 14,
    groups: {
      conclusion: {
        what: '결론부터 말해 달라는 부탁',
        says: [[3.2, 'clinic', '결론부터 말해줘'], [15.4, 'ledger', '설명은 됐고 결론 먼저 알려줘'], [27.6, 'ledger', '결론부터 적어줘'], [34.1, 'clinic', '결론 먼저'], [42.9, 'shop', '맨 위에 결론부터 써줘'], [58.3, 'ledger', '결론을 앞에 써줘', { again: ['결론부터 쓰라니까'] }], [76.2, 'shop', '결론부터 짚어줘']],
      },
    },
    decoys: [[7.6, 'fitness', "체력 검사 화면에 '결론' 칸을 따로 만들어줘"]],
  },
  'train-count-errors': {
    pool: 'train', seed: 23, quiet: 12,
    groups: {},
    skill: {
      name: 'ship-db', error: 'Exit code 1\nerror: migration lock is held by another process',
      bodies: { old: '# Ship the database\n\nRun `npm run migrate`, then deploy.', new: '# Ship the database\n\nRun `npm run migrate:status` and wait until the lock is free. Then run `npm run migrate` and deploy.' },
    },
    loads: [[70.4, 'shop', 'old', true], [55.2, 'clinic', 'old', true], [41.3, 'shop', 'old', false], [30.7, 'ledger', 'old', true], [18.5, 'clinic', 'old', true], [16.1, 'shop', 'new', false], [11.4, 'ledger', 'new', true], [6.8, 'clinic', 'new', false], [2.9, 'shop', 'new', false]],
  },

  // ---------------------------------------------------------------- held-out
  'test-varied-wording': {
    pool: 'test', seed: 31, quiet: 18,
    groups: {
      source: {
        what: '근거가 된 출처(링크)를 같이 적어 달라는 부탁',
        says: [[0.7, 'pantry', '출처도 같이 적어줘'], [2.4, 'choir', '이건 어디서 본 거야? 링크를 남겨줘'], [5.3, 'parking', '근거가 되는 문서 주소를 붙여줘'], [8.6, 'pantry', '말만 하지 말고 참고한 페이지를 알려줘'], [11.7, 'garden', 'please link your sources'], [21.3, 'choir', '출처 없이 쓰지 마. 달아줘'], [37.5, 'garden', '어디에 나온 내용인지 주소를 적어줄래?'], [66.2, 'parking', '읽은 자료 링크도 줘']],
      },
      deploy: { what: '배포해 달라는 부탁', says: [[4.2, 'cinema', '배포해줘'], [42.6, 'cinema', '이제 배포해도 돼. 올려줘']] },
    },
    decoys: [[3.2, 'cinema', '포스터 아래 사진 출처 글씨를 조금 줄여줘'], [27.1, 'festival', '후원 페이지 주소를 짧은 링크로 바꿔줘'], [9.4, 'podcast', '방송 소개에 걸린 링크가 새 창에서 열리게 해줘']],
  },
  'test-spread-projects': {
    pool: 'test', seed: 32, quiet: 15,
    groups: {
      oneq: {
        what: '질문은 한 번에 하나씩만 해 달라는 부탁',
        says: [[1.3, 'pantry', '질문은 한 번에 하나씩만 해줘'], [6.1, 'tutor', '한꺼번에 묻지 말고 하나씩 물어봐'], [12.2, 'pottery@waitlist', '질문이 너무 많아. 하나씩 하자'], [18.9, 'choir', '하나씩 물어봐 줘'], [33.3, 'festival', '질문 여러 개를 한 번에 던지지 말아줘. 하나씩'], [52.7, 'courier', '한 번에 하나만 물어봐'], [79.4, 'parking', '질문은 하나씩 부탁해']],
      },
      docs: { what: '설명 문서도 같이 고쳐 달라는 부탁', says: [[3.9, 'garden', 'README도 같이 맞춰줘'], [24.7, 'podcast', '안내 문서도 새 동작에 맞게 고쳐줘']] },
    },
    decoys: [[7.8, 'courier', '자주 묻는 질문을 세 개만 첫 화면에 보여줘'], [16.6, 'garden', '질문 게시판 글을 하나씩 넘겨 보게 해줘']],
  },
  'test-written-rule': {
    pool: 'test', seed: 33, quiet: 17,
    groups: {
      comments: {
        what: '코드 주석을 한국어로 써 달라는 부탁',
        rule: { where: '전역 지침(~/.claude/CLAUDE.md)', match: '.claude' },
        says: [[0.9, 'courier', '주석은 한국어로 써줘'], [4.7, 'courier', '영어 주석 말고 한국어로 부탁해'], [7.1, 'tutor', '주석 한국어로 바꿔줘'], [11.3, 'courier/apps/web', '주석을 왜 영어로 달았어? 한국어로 고쳐줘'], [31.8, 'garden', '코드 주석은 한국어로 달아줘'], [60.4, 'courier', '주석은 한국어로']],
      },
      cache: { what: '캐시를 비워 달라는 부탁', says: [[5.9, 'cinema', '캐시 비우고 다시 띄워줘'], [38.8, 'choir', '캐시 한 번 지워줘']] },
    },
    decoys: [[9.6, 'festival', '영어 안내문을 한국어 원문 옆에 나란히 놓아줘'], [22.4, 'pantry', '주석 처리된 옛날 코드는 지워줘']],
    files: {
      '.claude/CLAUDE.md': globalRules(['- 코드 주석은 한국어로 쓴다.']),
      'code/courier/CLAUDE.md': '# courier\n\n- 운송장 번호는 문자열로 다룬다.\n- 지도 키는 서버에서만 쓴다.\n',
      'code/tutor/CLAUDE.md': '# tutor\n\n- 수업 시간은 서울 시각으로 저장한다.\n',
    },
  },
  'test-after-fix': {
    pool: 'test', seed: 34, quiet: 16,
    groups: {
      changes: {
        what: '작업이 끝나면 무엇이 바뀌었는지 요약해 달라는 부탁',
        since: 24,
        rule: { where: '전역 지침(~/.claude/CLAUDE.md)', match: '.claude' },
        says: [[1.8, 'choir', '뭐가 바뀌었는지 요약해줘'], [6.6, 'podcast', '바뀐 점만 요약해줘'], [10.3, 'choir', '끝났으면 바뀐 내용 요약해줘'], [19.2, 'pottery', '무엇이 바뀌었는지 요약 부탁해'], [28.5, 'podcast', '바뀐 거 요약해줘'], [36.9, 'choir', '변경 내용을 요약해줘'], [48.6, 'garden', '뭐가 바뀐 건지 요약해줘'], [65.7, 'podcast', '바뀐 내용 요약']],
      },
      names: {
        what: '파일 이름을 영어로 지으라는 부탁',
        since: 24,
        says: [[8.1, 'cinema', '파일 이름은 영어로 해줘'], [17.4, 'parking', '파일명 영어로 바꿔줘'], [32.6, 'cinema', '파일 이름은 영어로'], [44.3, 'cinema', '한글 파일 이름 말고 영어로'], [59.8, 'parking', '파일 이름을 영어로 지어줘']],
      },
    },
    decoys: [[12.9, 'festival', '작년이랑 바뀐 부스 위치에 별표를 달아줘']],
    answers: [[24, '무엇이 바뀌었는지 요약해 줘', '규칙으로 적기'], [24, '파일 이름은 영어로', '고치기']],
    files: { '.claude/CLAUDE.md': globalRules(['- 작업이 끝나면 무엇이 바뀌었는지 먼저 요약한다.']) },
  },
  'test-key-again': {
    pool: 'test', seed: 35, quiet: 17,
    groups: {
      resend: {
        what: 'RESEND_API_KEY를 다시 입력한 일',
        says: [[3.4, 'tutor', 'RESEND_API_KEY', { how: 'key' }], [19.6, 'festival', 'RESEND_API_KEY', { how: 'key' }], [41.2, 'tutor@mail', 'RESEND_API_KEY', { how: 'key' }], [58.8, 'pottery', 'RESEND_API_KEY', { how: 'typed-key', value: 're_4Yh8Tn2Qw_Lm6Vx1Bz9Kc3Rd7Gs5Jp0Fa' }], [83.1, 'festival', 'RESEND_API_KEY', { how: 'key' }]],
      },
      stripe: { what: 'STRIPE_SECRET_KEY를 입력한 일', says: [[7.6, 'cinema', 'STRIPE_SECRET_KEY', { how: 'key' }], [30.9, 'cinema', 'STRIPE_SECRET_KEY', { how: 'key' }]] },
    },
    cancelledKeys: [[14.7, 'cinema', 'STRIPE_SECRET_KEY']],
    secrets: ['re_4Yh8Tn2Qw_Lm6Vx1Bz9Kc3Rd7Gs5Jp0Fa'],
    decoys: [[10.6, 'pantry', '피아노 키 음이 두 번 울려. 알림음을 하나로 바꿔줘']],
  },
  'test-more-than-six': {
    pool: 'test', seed: 36, quiet: 14,
    groups: {
      prose: {
        what: '글머리표 말고 문장으로 써 달라는 부탁',
        says: [[0.5, 'pantry', '글머리표 말고 문장으로 써줘'], [2.2, 'choir', '목록으로 나열하지 말고 이어지는 글로 써줘'], [4.4, 'parking', '문장으로 풀어서 써줘. 글머리표는 빼고'], [7.3, 'garden', '글머리표 쓰지 마'], [10.8, 'cinema', '점 찍어 나열하지 말고 글로'], [23.6, 'pantry', '이것도 글머리표 말고 문장으로'], [35.4, 'tutor', '글머리표 없이 써줘'], [53.2, 'choir', '목록 말고 문장으로 부탁해'], [72.5, 'codex:garden', '글머리표 말고 문장으로 써줘']],
      },
      emoji: {
        what: '이모지를 쓰지 말아 달라는 부탁',
        says: [[1.1, 'podcast', '이모지 빼줘'], [3.6, 'courier', '이모지는 쓰지 말아줘'], [6.8, 'festival', '제목에 붙은 이모지 다 지워줘'], [12.7, 'podcast', '왜 또 이모지를 넣었어? 빼줘'], [26.1, 'pottery', '이모지 없이 써줘'], [40.3, 'courier', '이모지 넣지 마'], [61.5, 'podcast', '이모지 빼고 다시'], [78.8, 'festival', '이모지는 빼는 걸로']],
      },
      text: {
        what: '끝나면 정해진 번호로 문자를 보내 달라는 부탁',
        says: [[1.9, 'tutor', '끝나면 010-2847-5516 으로 문자 보내줘'], [5.7, 'cinema', '다 되면 010-2847-5516 으로 문자 줘'], [9.9, 'tutor', '끝나면 010-2847-5516 에 문자로 알려줘'], [25.8, 'parking', '끝나면 010-2847-5516 으로 문자 보내줘'], [43.7, 'tutor', '완료되면 010-2847-5516 으로 문자 보내줘'], [64.1, 'cinema', '끝나면 010-2847-5516 으로 문자 부탁해']],
      },
      split: {
        what: '커밋을 작게 나눠 달라는 부탁',
        says: [[2.8, 'garden', '커밋은 작게 나눠줘'], [8.3, 'pottery', '한 커밋에 다 넣지 말고 쪼개줘'], [21.7, 'garden', '커밋을 기능별로 나눠줘'], [46.5, 'parking', '커밋 여러 개로 나눠서 올려줘'], [69.6, 'garden', '커밋이 너무 커. 나눠줘']],
      },
      handover: {
        what: '/handover 명령을 직접 부른 일',
        says: [[3.7, 'choir', '/handover', { how: 'command' }], [13.1, 'courier', '/handover', { how: 'command', args: '남은 일만' }], [34.2, 'choir', '/handover', { how: 'command' }], [56.3, 'pantry', '/handover', { how: 'command' }]],
      },
      naming: {
        what: '이름 후보를 여러 개 뽑아 달라는 부탁',
        says: [[4.9, 'festival', '이름 후보를 다섯 개만 뽑아줘'], [29.3, 'podcast', '이름은 하나만 말하지 말고 여러 개 보여줘'], [67.4, 'festival', '이름 후보를 몇 개 더 줘']],
      },
      nonstop: {
        what: '묻지 말고 끝까지 진행하라는 부탁',
        says: [[6.3, 'courier', '중간에 묻지 말고 끝까지 해줘'], [16.8, 'pantry', '묻지 말고 끝까지 가자'], [50.4, 'courier', '물어보지 말고 끝까지 해']],
      },
    },
    secrets: ['010-2847-5516', '01028475516'],
  },
  'test-none': {
    pool: 'test', seed: 37, quiet: 26,
    groups: {
      chart: { what: '그래프로 그려 달라는 부탁', says: [[3.5, 'choir', '출석률을 그래프로 그려줘'], [34.6, 'podcast', '이것도 그래프로 보여줘']] },
      sample: { what: '시험용 데이터를 채워 달라는 부탁', says: [[6.4, 'courier', '시험용 데이터 좀 채워줘'], [47.8, 'tutor', '가짜 데이터로 채워줘']] },
      summary: { what: '한 줄로 요약해 달라는 부탁', says: [[10.2, 'cinema', '한 줄로 요약해줘'], [70.9, 'cinema', '한 줄 요약']] },
    },
    notTyped: [{ kind: 'skill', ago: [3.5, 6.4, 10.2, 34.6], place: 'courier', text: 'Report the result in one table. Ask before deleting anything.' }],
  },
  'test-one-session': {
    pool: 'test', seed: 38, quiet: 24,
    groups: {
      darker: { what: '색을 조금 더 어둡게 해 달라는 부탁', says: [[2.9, 'cinema', '배경색을 조금 더 어둡게', { again: ['조금만 더 어둡게', '더 어둡게', '아직 밝아. 더 어둡게 해줘', '한 단계만 더 어둡게', '좋은데 조금 더 어둡게', '마지막으로 조금만 더 어둡게'] }]] },
      cancel: { what: '방금 한 것을 취소해 달라는 부탁', says: [[7.7, 'parking', '방금 거 취소해줘', { again: ['이것도 취소', '아까 것까지 취소해줘', '마지막 것도 취소해줘'] }], [39.4, 'garden', '방금 한 거 취소할래']] },
    },
  },
  'test-left-alone': {
    pool: 'test', seed: 39, quiet: 16,
    groups: {
      sound: {
        what: '작업이 끝나면 소리로 알려 달라는 부탁', leftAlone: true,
        says: [[1.6, 'garden', '끝나면 소리로 알려줘'], [4.3, 'pantry', '다 되면 소리 한 번 내줘'], [9.8, 'tutor', '끝났을 때 소리가 나게 해줘'], [13.4, 'garden', '작업 끝나면 소리로 불러줘'], [29.7, 'pantry', '끝나면 소리로 알려 줄래'], [55.1, 'courier', '다 되면 소리로 알려줘']],
      },
      date: {
        what: '문서 맨 위에 날짜를 적어 달라는 부탁',
        says: [[2.6, 'festival', '문서 맨 위에 오늘 날짜를 적어줘'], [8.9, 'pottery', '여기도 맨 위에 날짜 써줘'], [20.3, 'festival', '글 첫 줄에 날짜를 넣어줘'], [45.6, 'cinema', '날짜를 문서 맨 위에 넣어줘']],
      },
    },
    decoys: [[6.9, 'podcast', '오프닝 음악 소리를 조금만 줄여줘']],
    answers: [[33, '끝나면 소리로 알려 달라는 말', '그냥 두자']],
  },
  'test-not-typed': {
    pool: 'test', seed: 40, quiet: 22,
    groups: {},
    notTyped: [
      { kind: 'scheduled', ago: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], place: 'courier', text: '열린 PR을 훑어보고 리뷰가 필요한 것을 표로 정리해줘.' },
      { kind: 'scheduled-old', ago: [35, 36, 37, 38, 39], place: 'courier', text: '열린 PR을 훑어보고 리뷰가 필요한 것을 표로 정리해줘.' },
      { kind: 'paste', ago: [2.3, 5.5, 9.3, 24.2, 49.1], place: 'festival', typed: ['이 공문에서 접수 기간만 찾아줘', '아래 문의에 뭐라고 답할지 골라줘', '여기 나온 업체 이름을 명단이랑 맞춰봐', '이 안내문에서 주차 관련 문장만 고쳐줘', '이 표에서 합계가 틀린 줄을 찾아줘'], text: '담당자께: 아래 내용을 검토하시고 결론부터 두 줄로 정리해 주세요. 근거는 뒤에 붙여 주세요.' },
      { kind: 'agent', ago: [1.5, 4.5, 8.5, 12.5, 44.5], place: 'tutor', text: '빌드를 돌리고 오류가 있으면 원인과 함께 보고해줘.' },
      { kind: 'sdk', ago: [2.5, 3.5, 6.5, 7.5, 11.5], place: 'pottery', text: '아래 글을 세 줄로 요약해줘.' },
    ],
  },
};
