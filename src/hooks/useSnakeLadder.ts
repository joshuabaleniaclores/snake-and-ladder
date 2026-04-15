import { useState, useCallback, useRef } from 'react';
import type { Player, GameState } from '../types';
import { rollDice as rollDiceUtil, getNextPosition, PLAYER_COLORS } from '../utils/gameLogic';

const STEP_DELAY_MS = 160;
const POST_MOVE_DELAY_MS = 500;
const MAX_LOG = 30;

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function appendLog(prev: GameState, entry: string): string[] {
  return [entry, ...prev.moveLog].slice(0, MAX_LOG);
}

const BLANK_STATE: Omit<GameState, 'players'> = {
  currentPlayerIndex: 0,
  diceValue: null,
  isRolling: false,
  isMoving: false,
  winner: null,
  phase: 'setup',
  message: '',
  moveLog: [],
  snakeBite: false,
};

export function useSnakeLadder() {
  const [gameState, setGameState] = useState<GameState>({
    players: [],
    ...BLANK_STATE,
  });

  const [displayPositions, setDisplayPositions] = useState<Record<number, number>>({});
  const rolling = useRef(false);

  const animateMove = useCallback(async (playerId: number, from: number, to: number) => {
    if (from === to) return;
    const step = from < to ? 1 : -1;
    let current = from;
    while (current !== to) {
      current += step;
      setDisplayPositions((prev) => ({ ...prev, [playerId]: current }));
      await delay(STEP_DELAY_MS);
    }
  }, []);

  const startGame = useCallback((names: string[]) => {
    const players: Player[] = names.map((name, i) => ({
      id: i + 1,
      name,
      color: PLAYER_COLORS[i],
      position: 0,
    }));

    const positions: Record<number, number> = {};
    players.forEach((p) => { positions[p.id] = 0; });

    setDisplayPositions(positions);
    setGameState({
      players,
      ...BLANK_STATE,
      phase: 'playing',
      message: `${players[0].name}'s turn — roll the dice!`,
    });
  }, []);

  const roll = useCallback(async () => {
    if (rolling.current) return;

    let snapshotPlayer: Player;
    let snapshotIndex: number;

    setGameState((prev) => {
      if (prev.isRolling || prev.isMoving || prev.phase !== 'playing') return prev;
      snapshotPlayer = prev.players[prev.currentPlayerIndex];
      snapshotIndex = prev.currentPlayerIndex;
      rolling.current = true;
      return { ...prev, isRolling: true };
    });

    await delay(0);
    if (!rolling.current) return;

    await delay(600);

    const diceValue = rollDiceUtil();
    const { rawPosition, finalPosition, event } = getNextPosition(
      snapshotPlayer!.position,
      diceValue,
    );

    const stayPut = rawPosition === snapshotPlayer!.position;
    const rollMsg = stayPut
      ? `${snapshotPlayer!.name} rolled ${diceValue} — stay put`
      : `${snapshotPlayer!.name} rolled ${diceValue}`;

    setGameState((prev) => ({
      ...prev,
      isRolling: false,
      isMoving: true,
      diceValue,
      message: stayPut
        ? `${snapshotPlayer!.name} rolled ${diceValue} — too high, stay put!`
        : `${snapshotPlayer!.name} rolled a ${diceValue}`,
      moveLog: appendLog(prev, rollMsg),
    }));

    // Walk to raw position
    await animateMove(snapshotPlayer!.id, snapshotPlayer!.position, rawPosition);

    if (event !== 'none') {
      const isSnake = event === 'snake';
      const eventMsg = isSnake
        ? `${snapshotPlayer!.name} hit a snake! 🐍 ${rawPosition}→${finalPosition}`
        : `${snapshotPlayer!.name} climbed a ladder! 🪜 ${rawPosition}→${finalPosition}`;
      const eventStatus = isSnake
        ? `Oh no! ${snapshotPlayer!.name} got bitten by a snake! 🐍`
        : `${snapshotPlayer!.name} climbed a ladder! 🪜`;

      setGameState((prev) => ({
        ...prev,
        message: eventStatus,
        moveLog: appendLog(prev, eventMsg),
        snakeBite: isSnake, // show tease.gif toast
      }));

      await delay(200);
      await animateMove(snapshotPlayer!.id, rawPosition, finalPosition);
    }

    await delay(POST_MOVE_DELAY_MS);

    // Win
    if (finalPosition === 100) {
      const winMsg = `🏆 ${snapshotPlayer!.name} wins!`;
      setGameState((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === snapshotPlayer!.id ? { ...p, position: finalPosition } : p,
        ),
        isMoving: false,
        snakeBite: false,
        winner: { ...snapshotPlayer!, position: finalPosition },
        phase: 'finished',
        message: `${snapshotPlayer!.name} wins! 🎉`,
        moveLog: appendLog(prev, winMsg),
      }));
      rolling.current = false;
      return;
    }

    // Advance turn — also clears snakeBite
    setGameState((prev) => {
      const updatedPlayers = prev.players.map((p) =>
        p.id === snapshotPlayer!.id ? { ...p, position: finalPosition } : p,
      );
      const nextIndex = (snapshotIndex! + 1) % prev.players.length;
      const nextPlayer = updatedPlayers[nextIndex];
      return {
        ...prev,
        players: updatedPlayers,
        currentPlayerIndex: nextIndex,
        isMoving: false,
        snakeBite: false,
        message: `${nextPlayer.name}'s turn — roll the dice!`,
      };
    });

    rolling.current = false;
  }, [animateMove]);

  const resetGame = useCallback(() => {
    rolling.current = false;
    setDisplayPositions({});
    setGameState({ players: [], ...BLANK_STATE });
  }, []);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex] ?? null;
  const isDisabled =
    gameState.isRolling || gameState.isMoving || gameState.phase !== 'playing';

  return {
    gameState,
    displayPositions,
    currentPlayer,
    isDisabled,
    startGame,
    roll,
    resetGame,
  };
}
