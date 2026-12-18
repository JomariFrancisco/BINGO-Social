// Standard 75-ball BINGO: five letters, fifteen numbers each.
export const BINGO_LETTERS = ["B", "I", "N", "G", "O"];
export const NUMBERS_PER_LETTER = 15;
export const TOTAL_NUMBERS = BINGO_LETTERS.length * NUMBERS_PER_LETTER;

// [{ letter: "B", min: 1, max: 15, numbers: [1..15] }, { letter: "I", min: 16, ... }, ...]
export const bingoColumns = BINGO_LETTERS.map((letter, index) => {
  const min = index * NUMBERS_PER_LETTER + 1;
  const max = min + NUMBERS_PER_LETTER - 1;
  const numbers = Array.from({ length: NUMBERS_PER_LETTER }, (_, offset) => min + offset);
  return { letter, min, max, numbers };
});
