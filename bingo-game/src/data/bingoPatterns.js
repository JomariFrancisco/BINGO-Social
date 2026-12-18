// Rows run top to bottom and columns run B, I, N, G, O. "#" marks a required
// square; the centre square remains the FREE space in every pattern.
const fromRows = (rows) => rows.join("").split("").map((symbol) => symbol === "#");

export const DEFAULT_PATTERN_ID = "none";

const emptyPattern = {
  id: DEFAULT_PATTERN_ID,
  name: "No Pattern (FREE Only)",
  cells: fromRows([".....", ".....", "..#..", ".....", "....."]),
};

// Patterns are deliberately listed in draw order. The first five win 25 Kilos Rice;
// patterns 6-10 win a Rice Cooker.
export const bingoPatterns = [
  { id: "rice-pattern-1", name: "25 Kilos Rice", cells: fromRows([".....", "..##.", "...#.", ".....", "....."]) },
  { id: "rice-pattern-2", name: "25 Kilos Rice", cells: fromRows([".....", ".....", ".#...", ".##..", "....."]) },
  { id: "rice-pattern-3", name: "25 Kilos Rice", cells: fromRows([".....", ".#.#.", ".....", "..#..", "....."]) },
  { id: "rice-pattern-4", name: "25 Kilos Rice", cells: fromRows([".....", "..#..", ".....", ".#.#.", "....."]) },
  { id: "rice-pattern-5", name: "25 Kilos Rice", cells: fromRows(["...#.", "....#", ".....", ".....", "#...."]) },
  { id: "horizontal-line", name: "Horizontal Line - Rice Cooker", cells: fromRows([".....", ".....", "#####", ".....", "....."]) },
  { id: "vertical-line", name: "Vertical Line - Rice Cooker", cells: fromRows(["..#..", "..#..", "..#..", "..#..", "..#.."]) },
  { id: "diagonal-right-to-left", name: "Diagonal Right-to-Left - Rice Cooker", cells: fromRows(["....#", "...#.", "..#..", ".#...", "#...."]) },
  { id: "diagonal-left-to-right", name: "Diagonal Left-to-Right - Rice Cooker", cells: fromRows(["#....", ".#...", "..#..", "...#.", "....#"]) },
  { id: "four-corners", name: "Four Corners - Rice Cooker", cells: fromRows(["#...#", ".....", ".....", ".....", "#...#"]) },
  { id: "letter-t", name: "Letter T - Turbo Broiler", cells: fromRows(["#####", "..#..", "..#..", "..#..", "..#.."]) },
  { id: "letter-x", name: "Letter X - Air Fryer", cells: fromRows(["#...#", ".#.#.", "..#..", ".#.#.", "#...#"]) },
  // Keep the existing ID so saved selections and winner records remain valid.
  { id: "letter-h", name: "Letter I - Washing Machine", cells: fromRows(["#####", "..#..", "..#..", "..#..", "#####"]) },
  { id: "letter-u", name: "Letter U - Refrigerator", cells: fromRows(["#...#", "#...#", "#...#", "#...#", "#####"]) },
  { id: "blackout", name: "Blackout - Smart TV", cells: fromRows(["#####", "#####", "#####", "#####", "#####"]) },
];

export const getPatternById = (patternId) =>
  bingoPatterns.find((pattern) => pattern.id === patternId) ?? emptyPattern;
