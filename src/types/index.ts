export interface Player {
  id: number;
  name: string;
  color: string;
  position: number;
}

export type GamePhase = 'setup' | 'playing' | 'finished';

export type EventType = 'snake' | 'ladder' | 'none';

export interface MoveResult {
  rawPosition: number;
  finalPosition: number;
  event: EventType;
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  diceValue: number | null;
  isRolling: boolean;
  isMoving: boolean;
  winner: Player | null;
  phase: GamePhase;
  message: string;
  moveLog: string[];
  /** true while a player is sliding down a snake — drives the tease.gif toast */
  snakeBite: boolean;
}
