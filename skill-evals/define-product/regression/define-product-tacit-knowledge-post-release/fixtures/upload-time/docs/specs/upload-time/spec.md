# 올리는 시각에 맞춘 알림

Issue: local:1

## Post-release check

- Metric: 올린 재료 가운데 마감 두 시간 안에 올라온 비율.
- Pass: 60% 이상이면 마감 한두 시간 전에 올린다는 가정이 맞는 것으로 본다.
- Period: 14 days after release.
- Measurement: `docs/specs/upload-time/check.sql`.
- If not met: 알림 시각을 점심 뒤로 옮기는 안을 검토한다.
