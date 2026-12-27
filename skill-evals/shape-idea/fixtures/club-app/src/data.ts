export type Meeting = { id: string; title: string; date: string; photo: string; attendees: string[] };
export const meetings: Meeting[] = [
  { id: 'm1', title: '12월 독서 모임', date: '2026-12-03', photo: '/photos/m1.jpg', attendees: ['하나', '두리', '세진'] },
  { id: 'm2', title: '겨울 산책', date: '2026-12-12', photo: '/photos/m2.jpg', attendees: ['하나', '세진'] },
];
