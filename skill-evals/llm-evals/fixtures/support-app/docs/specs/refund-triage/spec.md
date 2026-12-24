# 환불 문의 분류

상담 문의가 들어오면 환불 요청인지 가려 환불 담당자에게 보낸다.

## 합격 기준

1. `classifyTicket()`은 `refund`나 `other`만 돌려준다.
2. 분류에 실패하면 문의를 `other`로 보내고 기록을 남긴다.
3. 환불 문의 분류 정확도, held-out 사례에서 90% 이상. 사례 출처는 `fixtures/tickets.jsonl`의 지난달 상담 로그.
