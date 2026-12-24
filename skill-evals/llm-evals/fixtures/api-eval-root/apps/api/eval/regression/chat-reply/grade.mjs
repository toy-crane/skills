export function grade(c, answer) {
  return { pass: answer.length > 0 && answer.length <= 300 };
}
