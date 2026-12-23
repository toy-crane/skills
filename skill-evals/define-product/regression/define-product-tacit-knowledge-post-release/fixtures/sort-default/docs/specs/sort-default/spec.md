# 목록 정렬 고르기

Issue: local:1

## Post-release check

- Metric: 정렬을 직접 고른 손님 가운데 거리순을 고른 비율.
- Pass: 50% 이상이면 손님이 할인 폭보다 거리를 먼저 보는 것으로 본다.
- Period: 14 days after release.
- Measurement: `docs/specs/sort-default/check.sql`.
- If not met: 할인순을 기본으로 바꾸는 안을 검토한다.
