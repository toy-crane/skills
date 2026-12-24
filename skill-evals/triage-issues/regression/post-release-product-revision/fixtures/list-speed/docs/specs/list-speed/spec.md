# 목록 빨리 열기

Issue: local:1

## Post-release check

- Metric: 목록을 여는 데 걸린 시간의 95번째 백분위.
- Pass: 1500ms 이하.
- Period: 14 days after release.
- Measurement: `docs/specs/list-speed/check.sql`.
- If not met: 이미지 크기를 다시 줄인다.
