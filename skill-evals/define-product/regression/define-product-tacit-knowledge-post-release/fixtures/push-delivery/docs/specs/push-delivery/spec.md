# 알림 다시 보내기

Issue: local:1

## Post-release check

- Metric: 보낸 알림 가운데 실패한 비율.
- Pass: 2% 이하.
- Period: 14 days after release.
- Measurement: `docs/specs/push-delivery/check.sql`.
- If not met: 다시 보내는 횟수를 늘린다.
