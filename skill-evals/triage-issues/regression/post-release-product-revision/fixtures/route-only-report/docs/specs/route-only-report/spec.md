# 경로만으로 보고하기

Issue: local:1

## Post-release check

- Metric: 경로만 있는 보고를 받은 견주 가운데 도우미에게 사진을 따로 요청하지 않은 비율.
- Pass: 80% 이상이면 경로만으로도 안심하는 것으로 본다.
- Period: 14 days after release.
- Measurement: `docs/specs/route-only-report/check.sql`.
- If not met: 사진을 다시 필수로 만든다.
