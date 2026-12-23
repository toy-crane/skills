# 지난 도우미에게 다시 부탁하기

Issue: local:1

## Post-release check

- Metric: 두 번째 산책을 부탁한 견주 가운데 지난번과 같은 도우미를 고른 비율.
- Pass: 50% 이상이면 견주가 같은 도우미를 다시 찾는 것으로 본다.
- Period: 14 days after release.
- Measurement: `docs/specs/repeat-helper/check.sql`.
- If not met: 다시 부탁하기 버튼을 목록 아래로 옮긴다.
