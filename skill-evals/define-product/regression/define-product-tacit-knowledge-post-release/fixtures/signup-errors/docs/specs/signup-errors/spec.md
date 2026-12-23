# 가입 화면 오류 줄이기

Issue: local:1

## Post-release check

- Metric: 가입 화면에서 오류를 본 비율.
- Pass: 5% 이하.
- Period: 14 days after release.
- Measurement: `docs/specs/signup-errors/check.sql`.
- If not met: 전화번호 입력 검사를 다시 고친다.
