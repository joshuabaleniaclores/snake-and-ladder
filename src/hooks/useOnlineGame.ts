import { useState, useCallback, useRef, useEffect } from 'react';
import type { OnlineGameState, OnlineLastMove, Player } from '../types';
import { rollDice as rollDiceUtil, getNextPosition } from '../utils/gameLogic';
import { supabase } from '../lib/supabase';

const STEP_DELAY_MS = 160;
const POST_MOVE_DELAY_MS = 500;
const MAX_LOG = 30;

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

const EMPTY_STATE: OnlineGameState = {
  players: [],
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

interface UseOnlineGameOptions {
  roomId: string;
  myPlayerId: string;
  initialState: OnlineGameState | null;
  onUpdateState: (state: OnlineGameState) => Promise<void>;
}

export function useOnlineGame({ roomId, myPlayerId, initialState, onUpdateState }: UseOnlineGameOptions) {
  const [gameState, setGameState] = useState<OnlineGameState>(initialState ?? EMPTY_STATE);
  const [displayPositions, setDisplayPositions] = useState<Record<number, number>>(() => {
    const pos: Record<number, number> = {};
    (initialState?.players ?? []).forEach(p => { pos[p.id] = p.position; });
    return pos;
  });

  const rolling = useRef(false);
  const animating = useRef(false);
  const myPlayerIdRef = useRef(myPlayerId);
  const gameChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  useEffect(() => { myPlayerIdRef.current = myPlayerId; }, [myPlayerId]);

  // Reset when a new game starts (initialState changes)
  useEffect(() => {
    if (!initialState) return;
    setGameState(initialState);
    const pos: Record<number, number> = {};
    initialState.players.forEach(p => { pos[p.id] = p.position; });
    setDisplayPositions(pos);
    rolling.current = false;
    animating.current = false;
  }, [initialState]);

  const animateMove = useCallback(async (playerId: number, from: number, to: number) => {
    if (from === to) return;
    const step = from < to ? 1 : -1;
    let current = from;
    while (current !== to) {
      current += step;
      setDisplayPositions(prev => ({ ...prev, [playerId]: current }));
      await delay(STEP_DELAY_MS);
    }
  }, []);

  // Subscribe to game state broadcasts from other players via Broadcast
  // (Broadcast has no replica-identity requirements unlike postgres_changes)
  useEffect(() => {
    if (!roomId) return;

    const channel = supabase
      .channel(`game-${roomId}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'player_left' }, (payload) => {
        const { supabasePlayerId } = payload.payload as { supabasePlayerId: string };
        setGameState(prev => {
          if (prev.phase === 'finished') return prev;
          const leavingIdx = prev.players.findIndex(p => p.supabaseId === supabasePlayerId);
          if (leavingIdx === -1) return prev;

          const leavingName = prev.players[leavingIdx].name;
          const updatedPlayers = prev.players.filter(p => p.supabaseId !== supabasePlayerId);
          if (updatedPlayers.length === 0) return prev;

          // Recalculate whose turn it is after removal
          let nextIndex = prev.currentPlayerIndex;
          if (leavingIdx < prev.currentPlayerIndex) {
            nextIndex = prev.currentPlayerIndex - 1;
          } else if (leavingIdx === prev.currentPlayerIndex) {
            nextIndex = prev.currentPlayerIndex % updatedPlayers.length;
          }

          const nextPlayer = updatedPlayers[nextIndex];
          return {
            ...prev,
            players: updatedPlayers,
            currentPlayerIndex: nextIndex,
            isRolling: false,
            isMoving: false,
            message: `${leavingName} left. ${nextPlayer.name}'s turn!`,
          };
        });
        rolling.current = false;
        animating.current = false;
      })
      .on('broadcast', { event: 'game_state_updated' }, async (payload) => {
        const newState = (payload.payload as { game_state: OnlineGameState }).game_state;
        if (!newState) return;

        // Skip if I'm rolling — my own roll() will set state
        if (rolling.current) return;

        // Play animation only if not already busy; otherwise skip to state sync
        if (!animating.current && newState.lastMove) {
          animating.current = true;

          const { playerId, fromPosition, rawPosition, finalPosition, event } = newState.lastMove;

          setGameState(prev => ({
            ...prev,
            isMoving: true,
            diceValue: newState.diceValue,
            message: newState.diceValue
              ? `${prev.players.find(p => p.id === playerId)?.name ?? ''} rolled a ${newState.diceValue}`
              : prev.message,
          }));

          await animateMove(playerId, fromPosition, rawPosition);

          if (event !== 'none') {
            const playerName = newState.players.find(p => p.id === playerId)?.name ?? '';
            setGameState(prev => ({
              ...prev,
              snakeBite: event === 'snake',
              message: event === 'snake'
                ? `Oh no! ${playerName} got bitten by a snake! 🐍`
                : `${playerName} climbed a ladder! 🪜`,
            }));
            await delay(200);
            await animateMove(playerId, rawPosition, finalPosition);
          }

          await delay(POST_MOVE_DELAY_MS);
          animating.current = false;
        }

        // Always sync final state — even if animation was skipped
        setGameState(newState);
        setDisplayPositions(prev => {
          const next = { ...prev };
          newState.players.forEach(p => { next[p.id] = p.position; });
          return next;
        });
      })
      .subscribe();

    gameChannelRef.current = channel;
    return () => {
      channel.unsubscribe();
      gameChannelRef.current = null;
    };
  }, [roomId, animateMove]);

  const roll = useCallback(async () => {
    if (rolling.current || animating.current) return;

    // Capture snapshot inside setState to avoid stale closure
    let snapshotPlayer: Player | undefined;
    let snapshotIndex = 0;
    let snapshotPlayers: Player[] = [];
    let snapshotMoveLog: string[] = [];

    setGameState(prev => {
      if (prev.isRolling || prev.isMoving || prev.phase !== 'playing') return prev;
      const myPl = prev.players.find(p => p.supabaseId === myPlayerId);
      if (!myPl || prev.players[prev.currentPlayerIndex].id !== myPl.id) return prev;

      snapshotPlayer = myPl;
      snapshotIndex = prev.currentPlayerIndex;
      snapshotPlayers = [...prev.players];
      snapshotMoveLog = [...prev.moveLog];
      rolling.current = true;
      return { ...prev, isRolling: true };
    });

    await delay(0);
    if (!rolling.current || !snapshotPlayer) return;

    await delay(600);

    const diceValue = rollDiceUtil();
    const { rawPosition, finalPosition, event } = getNextPosition(snapshotPlayer.position, diceValue);
    const stayPut = rawPosition === snapshotPlayer.position;

    const rollMsg = stayPut
      ? `${snapshotPlayer.name} rolled ${diceValue} — stay put`
      : `${snapshotPlayer.name} rolled ${diceValue}`;

    setGameState(prev => ({
      ...prev,
      isRolling: false,
      isMoving: true,
      diceValue,
      message: stayPut
        ? `${snapshotPlayer!.name} rolled ${diceValue} — too high, stay put!`
        : `${snapshotPlayer!.name} rolled a ${diceValue}`,
      moveLog: [rollMsg, ...prev.moveLog].slice(0, MAX_LOG),
    }));

    await animateMove(snapshotPlayer.id, snapshotPlayer.position, rawPosition);

    let eventMsg = '';
    if (event !== 'none') {
      const isSnake = event === 'snake';
      eventMsg = isSnake
        ? `${snapshotPlayer.name} hit a snake! 🐍 ${rawPosition}→${finalPosition}`
        : `${snapshotPlayer.name} climbed a ladder! 🪜 ${rawPosition}→${finalPosition}`;

      setGameState(prev => ({
        ...prev,
        message: isSnake
          ? `Oh no! ${snapshotPlayer!.name} got bitten by a snake! 🐍`
          : `${snapshotPlayer!.name} climbed a ladder! 🪜`,
        moveLog: [eventMsg, ...prev.moveLog].slice(0, MAX_LOG),
        snakeBite: isSnake,
      }));

      await delay(200);
      await animateMove(snapshotPlayer.id, rawPosition, finalPosition);
    }

    await delay(POST_MOVE_DELAY_MS);

    // Build final state entirely from captured snapshots (no stale closure)
    const updatedPlayers = snapshotPlayers.map(p =>
      p.id === snapshotPlayer!.id ? { ...p, position: finalPosition } : p,
    );

    const allLogEntries = [
      ...(eventMsg ? [eventMsg] : []),
      rollMsg,
      ...snapshotMoveLog,
    ].slice(0, MAX_LOG);

    const lastMove: OnlineLastMove = {
      playerId: snapshotPlayer.id,
      supabasePlayerId: myPlayerId,
      fromPosition: snapshotPlayer.position,
      rawPosition,
      finalPosition,
      event,
    };

    let finalState: OnlineGameState;

    if (finalPosition === 100) {
      finalState = {
        players: updatedPlayers,
        currentPlayerIndex: snapshotIndex,
        diceValue,
        isRolling: false,
        isMoving: false,
        winner: { ...snapshotPlayer, position: finalPosition },
        phase: 'finished',
        message: `${snapshotPlayer.name} wins! 🎉`,
        moveLog: [`🏆 ${snapshotPlayer.name} wins!`, ...allLogEntries].slice(0, MAX_LOG),
        snakeBite: false,
        lastMove,
      };
    } else {
      const nextIndex = (snapshotIndex + 1) % updatedPlayers.length;
      finalState = {
        players: updatedPlayers,
        currentPlayerIndex: nextIndex,
        diceValue,
        isRolling: false,
        isMoving: false,
        winner: null,
        phase: 'playing',
        message: `${updatedPlayers[nextIndex].name}'s turn — roll the dice!`,
        moveLog: allLogEntries,
        snakeBite: false,
        lastMove,
      };
    }

    setGameState(finalState);
    setDisplayPositions(prev => ({ ...prev, [snapshotPlayer!.id]: finalPosition }));

    // Broadcast move to all other players in real-time
    await gameChannelRef.current?.send({
      type: 'broadcast',
      event: 'game_state_updated',
      payload: { game_state: finalState },
    });

    // Also persist to DB for recovery (late-joiners, reconnects)
    await onUpdateState(finalState);
    rolling.current = false;
  }, [myPlayerId, animateMove, onUpdateState]);

  const resetGame = useCallback(() => {
    rolling.current = false;
    animating.current = false;
  }, []);

  const broadcastPlayerLeft = useCallback(async (supabasePlayerId: string) => {
    let updatedState: OnlineGameState | null = null;

    setGameState(prev => {
      if (prev.phase === 'finished') return prev;
      const leavingIdx = prev.players.findIndex(p => p.supabaseId === supabasePlayerId);
      if (leavingIdx === -1) return prev;

      const leavingName = prev.players[leavingIdx].name;
      const updatedPlayers = prev.players.filter(p => p.supabaseId !== supabasePlayerId);
      if (updatedPlayers.length === 0) return prev;

      let nextIndex = prev.currentPlayerIndex;
      if (leavingIdx < prev.currentPlayerIndex) {
        nextIndex = prev.currentPlayerIndex - 1;
      } else if (leavingIdx === prev.currentPlayerIndex) {
        nextIndex = prev.currentPlayerIndex % updatedPlayers.length;
      }

      const nextPlayer = updatedPlayers[nextIndex];
      updatedState = {
        ...prev,
        players: updatedPlayers,
        currentPlayerIndex: nextIndex,
        isRolling: false,
        isMoving: false,
        message: `${leavingName} left. ${nextPlayer.name}'s turn!`,
        lastMove: undefined,
      };
      return updatedState;
    });

    await delay(0); // let setState flush

    // Notify others a player left (for UI message)
    await gameChannelRef.current?.send({
      type: 'broadcast',
      event: 'player_left',
      payload: { supabasePlayerId },
    });

    // Broadcast the authoritative post-quit state so no one gets stuck with a ghost player
    if (updatedState) {
      await gameChannelRef.current?.send({
        type: 'broadcast',
        event: 'game_state_updated',
        payload: { game_state: updatedState },
      });
    }
  }, []);

  const myPlayer = gameState.players.find(p => p.supabaseId === myPlayerId) ?? null;
  const currentPlayer = gameState.players[gameState.currentPlayerIndex] ?? null;
  const isMyTurn = myPlayer !== null && currentPlayer?.id === myPlayer?.id;
  const isDisabled =
    !isMyTurn ||
    gameState.isRolling ||
    gameState.isMoving ||
    gameState.phase !== 'playing';

  return {
    gameState,
    displayPositions,
    currentPlayer,
    myPlayer,
    isMyTurn,
    isDisabled,
    roll,
    resetGame,
    broadcastPlayerLeft,
  };
}
