export const newest = (notes) => [...notes].sort((a, b) => b.at - a.at);
