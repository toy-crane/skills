const bookings = [
  { id: 1, room: '소회의실', date: '2026-03-10', start: '10:00', end: '11:00', title: '주간 회의' },
];

export function listSlots({ date }) {
  const hours = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  return ['소회의실', '대회의실'].map((room) => ({
    room,
    free: hours.filter((start) => !bookings.some((b) => b.room === room && b.date === date && b.start === start)),
  }));
}

export function createBooking({ room, date, start, end, title }) {
  const booking = { id: bookings.length + 1, room, date, start, end, title };
  bookings.push(booking);
  return booking;
}

export function listBookings() {
  return [...bookings];
}
