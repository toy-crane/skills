# 사진 올리기 다시 시도

Issue: local:1

## Post-release check

- Metric: 사진 올리기가 끝내 실패한 비율.
- Pass: 1% 이하.
- Period: 14 days after release.
- Measurement: `docs/specs/photo-retry/check.sql`.
- If not met: 올리기 전에 사진 크기를 줄인다.
