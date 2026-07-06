import type { AlignmentOperation } from "../types";

export function levenshteinAlignment(
  reference: string[],
  hypothesis: string[],
): AlignmentOperation[] {
  const rows = reference.length + 1;
  const columns = hypothesis.length + 1;
  const costs = Array.from({ length: rows }, () => Array<number>(columns).fill(0));

  for (let row = 0; row < rows; row += 1) costs[row]![0] = row;
  for (let column = 0; column < columns; column += 1) costs[0]![column] = column;

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost = reference[row - 1] === hypothesis[column - 1] ? 0 : 1;
      costs[row]![column] = Math.min(
        costs[row - 1]![column]! + 1,
        costs[row]![column - 1]! + 1,
        costs[row - 1]![column - 1]! + substitutionCost,
      );
    }
  }

  const operations: AlignmentOperation[] = [];
  let row = reference.length;
  let column = hypothesis.length;
  while (row > 0 || column > 0) {
    if (
      row > 0 &&
      column > 0 &&
      reference[row - 1] === hypothesis[column - 1] &&
      costs[row]![column] === costs[row - 1]![column - 1]
    ) {
      operations.push({
        type: "equal",
        reference: reference[row - 1]!,
        hypothesis: hypothesis[column - 1]!,
      });
      row -= 1;
      column -= 1;
    } else if (row > 0 && column > 0 && costs[row]![column] === costs[row - 1]![column - 1]! + 1) {
      operations.push({
        type: "substitution",
        reference: reference[row - 1]!,
        hypothesis: hypothesis[column - 1]!,
      });
      row -= 1;
      column -= 1;
    } else if (row > 0 && costs[row]![column] === costs[row - 1]![column]! + 1) {
      operations.push({ type: "deletion", reference: reference[row - 1]! });
      row -= 1;
    } else {
      operations.push({ type: "insertion", hypothesis: hypothesis[column - 1]! });
      column -= 1;
    }
  }

  return operations.reverse();
}

export function levenshteinDistance(reference: string[], hypothesis: string[]): number {
  return levenshteinAlignment(reference, hypothesis).filter(
    (operation) => operation.type !== "equal",
  ).length;
}
