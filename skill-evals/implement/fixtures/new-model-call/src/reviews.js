const reviews = new Map();

export function addReview(courseId, text) {
  reviews.set(courseId, [...(reviews.get(courseId) ?? []), text]);
}

export function listReviews(courseId) {
  return reviews.get(courseId) ?? [];
}
