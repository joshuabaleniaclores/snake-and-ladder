import type { MoveResult } from '../types';

/**
 * Combined board events map.
 * Keys where value < key  → Snake (head → tail, move DOWN)
 * Keys where value > key  → Ladder (foot → top, move UP)
 */
export const BOARD_EVENTS: Record<number, number> = {
  // Snakes
  16: 6,
  47: 26,
  49: 11,
  56: 53,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 78,
  // Ladders
  1: 38,
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100,
};

export const SNAKES: Record<number, number> = Object.fromEntries(
  Object.entries(BOARD_EVENTS)
    .filter(([from, to]) => Number(from) > to)
    .map(([from, to]) => [Number(from), to]),
);

export const LADDERS: Record<number, number> = Object.fromEntries(
  Object.entries(BOARD_EVENTS)
    .filter(([from, to]) => Number(from) < to)
    .map(([from, to]) => [Number(from), to]),
);

/** Roll a standard d6 */
export const rollDice = (): number => Math.floor(Math.random() * 6) + 1;

/**
 * Compute next position after a dice roll, applying snakes/ladders.
 * If rawPosition > 100 the player stays put.
 */
export const getNextPosition = (currentPos: number, diceValue: number): MoveResult => {
  const rawPosition = currentPos + diceValue;

  if (rawPosition > 100) {
    return { rawPosition: currentPos, finalPosition: currentPos, event: 'none' };
  }

  if (SNAKES[rawPosition] !== undefined) {
    return { rawPosition, finalPosition: SNAKES[rawPosition], event: 'snake' };
  }

  if (LADDERS[rawPosition] !== undefined) {
    return { rawPosition, finalPosition: LADDERS[rawPosition], event: 'ladder' };
  }

  return { rawPosition, finalPosition: rawPosition, event: 'none' };
};

/**
 * Convert a cell number (1–100) to a { row, col } grid coordinate.
 *
 * Board layout (row 0 = top, col 0 = left):
 *   Row 0:  100 99 … 91
 *   Row 1:   81 82 … 90
 *   Row 2:   80 79 … 71
 *   …
 *   Row 9:    1  2 … 10
 */
export const getCellCoordinates = (cellNum: number): { row: number; col: number } => {
  const rowFromBottom = Math.floor((cellNum - 1) / 10); // 0 = bottom row
  const rowFromTop = 9 - rowFromBottom;
  const posInRow = (cellNum - 1) % 10; // 0–9
  const col = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  return { row: rowFromTop, col };
};

/** Build a 10×10 grid where grid[row][col] = cell number */
export const getBoardGrid = (): number[][] => {
  const grid: number[][] = Array.from({ length: 10 }, () => Array(10).fill(0));
  for (let cell = 1; cell <= 100; cell++) {
    const { row, col } = getCellCoordinates(cell);
    grid[row][col] = cell;
  }
  return grid;
};

export const isSnakeHead = (cell: number): boolean => cell in SNAKES;
export const isLadderFoot = (cell: number): boolean => cell in LADDERS;

/**
 * Full player palette. `bg` is the Tailwind class so components can
 * style tokens and dots without any inline `style={{}}` attributes.
 */
export const PLAYER_PALETTE = [
  { hex: '#ef4444', bg: 'bg-red-500'    },
  { hex: '#3b82f6', bg: 'bg-blue-500'   },
  { hex: '#22c55e', bg: 'bg-green-500'  },
  { hex: '#f59e0b', bg: 'bg-amber-400'  },
  { hex: '#a855f7', bg: 'bg-purple-500' },
  { hex: '#f97316', bg: 'bg-orange-500' },
  { hex: '#ec4899', bg: 'bg-pink-500'   },
] as const;

/** Hex values only — kept for the hook where we store color on Player */
export const PLAYER_COLORS = PLAYER_PALETTE.map((p) => p.hex);

/** Look up the Tailwind bg class for a player hex color. */
export function getPlayerBg(hex: string): string {
  return PLAYER_PALETTE.find((p) => p.hex === hex)?.bg ?? 'bg-gray-500';
}
