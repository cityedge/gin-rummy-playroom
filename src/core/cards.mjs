export const rank = card => card % 13 + 1;
export const suit = card => Math.floor(card / 13);
export const val = card => Math.min(rank(card), 10);
export const other = player => 1 - player;
export const cards = () => Array.from({ length: 52 }, (_, i) => i);

export function shuffle(rng) {
  const deck = cards();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
