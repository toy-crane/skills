# 남은한끼

## Definition

동네 식당이 그날 남은 재료를 마감 전에 할인해 팔고, 근처 손님이 예약해 찾아가게 해서 버려지는 재료를 줄이는 앱이다.

## Users and situations

파는 사람은 동네 식당 사장이다. 마감 한두 시간 전에 남은 재료를 보고 올린다. 사는 사람은 퇴근길에 저녁거리를 찾는 근처 손님이다.

## Problem and current alternatives

식당은 남은 재료를 버리거나 단골에게 문자로 알린다. 손님은 어디에 무엇이 남았는지 알 수 없다.

## Promised change

식당은 버리는 재료가 줄고, 손님은 가까운 곳의 당일 할인을 놓치지 않는다.

## Core loop

1. 식당이 남은 재료와 할인가, 찾아갈 시간을 올린다.
2. 근처 손님이 목록에서 예약한다.
3. 손님이 정해진 시간에 식당에 들러 찾아간다.

## Capabilities and boundaries

- 배달하지 않는다. 손님이 직접 찾아간다.
- 식당의 재고 관리는 다루지 않는다.

## Experience principles

- 식당이 마감 준비를 하면서 한 손으로 올릴 수 있어야 한다.

## Success signals

- 올린 재료 가운데 버려지는 비율이 줄어든다.

## Assumptions and unknowns

- Assumption: 식당 사장은 마감 한두 시간 전에 남은 재료를 올린다.
