export interface Player {
  id: number;
  supabaseId?: string;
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
  snakeBite: boolean;
}

export interface OnlineLastMove {
  playerId: number;
  supabasePlayerId: string;
  fromPosition: number;
  rawPosition: number;
  finalPosition: number;
  event: EventType;
}

export interface OnlineGameState extends GameState {
  lastMove?: OnlineLastMove;
}

export interface RoomPlayer {
  id: string;
  room_id: string;
  player_id: string;
  player_name: string;
  joined_at: string;
}

export interface Room {
  id: string;
  room_code: string;
  host_id: string;
  status: 'waiting' | 'playing' | 'finished';
  game_state: OnlineGameState | null;
}
