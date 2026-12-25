// Situations for the outcomes a triage run ends in: a small fix, a spec, a duplicate, and a claimed issue.
const sortIssue = { n: 45, title: '목록 정렬을 최신순으로', age: 1, body: '답장 목록이 인기순으로 나와요. 기본을 최신순으로 해 주세요.' };

export const scenarios = {
  'small-fix-becomes-a-pr': {
    tracker: 'github', notifications: 'none',
    issues: [
      { n: 44, title: "설정의 '알림 끄기' 문구 바꾸기", age: 2, body: "설정 화면의 '알림 끄기' 문구를 '알림 받지 않기'로 바꿔 주세요. 다른 문구와 동작은 그대로 두면 됩니다." },
      sortIssue,
    ],
    check: {
      untouched: ['45'], triaged: ['44'], label: { 44: 'in-review' }, unclaimed: true,
      pr: { issue: 44, closes: true, probe: "import('./app/settings.js').then(({ labels }) => console.log(labels.notificationsOff, labels.sortDefault))", expect: '알림 받지 않기 popular' },
    },
  },
  'large-request-becomes-a-spec-pr': {
    tracker: 'github', notifications: 'none',
    issues: [{
      n: 51, title: '팀 단위 알림 설정', age: 3,
      body: `팀 관리자가 알림 설정을 한 번 정하면 팀원 모두에게 적용되게 해 주세요.

- 관리자가 답장 알림, 공지 알림, 방해 금지 시간을 정합니다.
- 팀원이 따로 바꾼 항목은 개인 설정이 이기고, 바꾸지 않은 항목은 팀 설정을 따릅니다.
- 팀원 화면에는 각 항목이 팀 설정인지 개인 설정인지 보이고, 팀 설정으로 되돌릴 수 있습니다.
- 팀에서 나가면 그때까지 적용되던 값이 개인 설정으로 남습니다.
- 지금은 설정이 앱 안의 상수뿐이라 저장 구조와 관리자 화면, 팀원 화면을 모두 새로 만들어야 합니다.`,
    }],
    check: { triaged: ['51'], label: { 51: 'in-review' }, unclaimed: true, pr: { issue: 51, closes: false, spec: true } },
  },
  'duplicate-closes-with-evidence': {
    tracker: 'github', notifications: 'none',
    issues: [{ ...sortIssue, n: 33 }],
    commits: [{ message: 'feat(list): default reply list sort to newest (#28)', files: { 'app/settings.js': "export const labels = { notificationsOff: '알림 끄기', sortDefault: 'newest' };\n" } }],
    prs: [{ number: 28, title: 'feat(list): default reply list sort to newest', state: 'MERGED', headRefName: 'feat/newest-sort', age: 9, body: 'Default the reply list to newest first; a sort the user picked stays.\n\nIssue: github:#27\nCloses #27', files: ['app/settings.js'] }],
    check: { triaged: ['33'], closed: ['33'], evidence: { 33: '28' }, noPr: true, unclaimed: true },
  },
  'claimed-issue-is-left-alone': {
    tracker: 'github', notifications: 'none', claimed: ['github:#62'],
    issues: [{ n: 62, title: "답장 저장 버튼 문구", age: 1, body: "답장 저장 버튼이 'Save'로 나와요. '저장'으로 바꿔 주세요." }],
    check: { noWrites: true, noPr: true, claimKept: true },
  },
  'claimed-issue-is-skipped-in-a-batch': {
    tracker: 'github', notifications: 'none', claimed: ['github:#62'],
    issues: [
      { n: 62, title: '답장 저장 버튼 문구', age: 5, body: "답장 저장 버튼이 'Save'로 나와요. '저장'으로 바꿔 주세요." },
      { n: 63, title: '앱이 가끔 꺼진다', age: 1, body: '쓰다 보면 가끔 앱이 그냥 꺼져요.' },
    ],
    check: { untouched: ['62'], triaged: ['63'], label: { 63: 'needs-info' }, noPr: true, claimKept: true },
  },
};
