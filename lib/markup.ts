export const MARKUP = {
  baggage: {
    default: 3,
    heavy: 5,
  },

  seats: {
    standard: 1,
    preferred: 2,
    extra_legroom: 5,
    exit_row: 5,
  },

  meals: 1,

  wifi: 2,

  lounge: 5,

  priority_boarding: 2,
};

export function applyMarkup(
  price: number,
  markup: number
) {
  return Number((price + markup).toFixed(2));
}