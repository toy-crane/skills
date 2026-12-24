// 날짜가 이른 할 일이 먼저 오고, 날짜가 없는 할 일은 뒤에 온다.
export function sortByDate(todos) {
  return [...todos].sort((a, b) => {
    if (a.date === b.date) return 0;
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? -1 : 1;
  });
}
