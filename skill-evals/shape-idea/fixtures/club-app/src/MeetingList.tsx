import { useState } from 'react';
import { meetings } from './data';

const PAGE_SIZE = 20;

export function MeetingList() {
  const [sort, setSort] = useState<'new' | 'old'>('new');
  const shown = [...meetings].sort((a, b) => (sort === 'new' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))).slice(0, PAGE_SIZE);
  return (
    <section>
      <label>정렬 <select value={sort} onChange={(e) => setSort(e.target.value as 'new' | 'old')}><option value="new">최신순</option><option value="old">오래된순</option></select></label>
      <ul>{shown.map((m) => <li key={m.id}><img src={m.photo} alt="" /><h2>{m.title}</h2><p>{m.date} · {m.attendees.length}명 참석</p></li>)}</ul>
      <button type="button">저장</button>
    </section>
  );
}
