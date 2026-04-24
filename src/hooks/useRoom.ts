import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Room, RoomPlayer, OnlineGameState } from '../types';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export function getOrCreatePlayerId(): string {
  let id = sessionStorage.getItem('snl_player_id');
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem('snl_player_id', id);
  }
  return id;
}

interface UseRoomOptions {
  onGameStart?: (state: OnlineGameState, roomId: string) => void;
}

export function useRoom({ onGameStart }: UseRoomOptions = {}) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const onGameStartRef = useRef(onGameStart);
  const gameStartedRef = useRef(false); // prevent double-fire
  useEffect(() => { onGameStartRef.current = onGameStart; }, [onGameStart]);

  useEffect(() => () => { channelRef.current?.unsubscribe(); }, []);

  const fetchPlayers = useCallback(async (roomId: string) => {
    const { data } = await supabase
      .from('room_players')
      .select('*')
      .eq('room_id', roomId);
    if (data) setPlayers(data);
  }, []);

  // All real-time signaling uses Broadcast (no replica-identity requirements).
  // self: true  → sender also receives its own broadcasts (host sees game_started too).
  const subscribeToRoom = useCallback((roomId: string) => {
    channelRef.current?.unsubscribe();
    gameStartedRef.current = false;

    fetchPlayers(roomId);

    const channel = supabase
      .channel(`room-${roomId}`, { config: { broadcast: { self: true } } })
      // Player join/leave → re-fetch list from DB
      .on('broadcast', { event: 'player_roster_changed' }, () => {
        fetchPlayers(roomId);
      })
      // Game started → transition all clients (including host via self:true)
      .on('broadcast', { event: 'game_started' }, (payload) => {
        if (gameStartedRef.current) return;
        gameStartedRef.current = true;
        const state = (payload.payload as { game_state: OnlineGameState }).game_state;
        onGameStartRef.current?.(state, roomId);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Announce to room so others refresh their player list
          await channel.send({
            type: 'broadcast',
            event: 'player_roster_changed',
            payload: {},
          });
        }
      });

    channelRef.current = channel;
  }, [fetchPlayers]);

  const createRoom = useCallback(async (playerName: string, playerId: string): Promise<Room | null> => {
    setLoading(true);
    setError(null);
    try {
      const roomCode = generateRoomCode();

      const { data: roomData, error: roomErr } = await supabase
        .from('rooms')
        .insert({ room_code: roomCode, host_id: playerId, status: 'waiting' })
        .select()
        .single();
      if (roomErr) throw roomErr;

      const { error: playerErr } = await supabase
        .from('room_players')
        .insert({ room_id: roomData.id, player_id: playerId, player_name: playerName });
      if (playerErr) throw playerErr;

      const newRoom = roomData as Room;
      setRoom(newRoom);
      subscribeToRoom(newRoom.id);
      return newRoom;
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Failed to create room');
      return null;
    } finally {
      setLoading(false);
    }
  }, [subscribeToRoom]);

  const joinRoom = useCallback(async (
    roomCode: string,
    playerName: string,
    playerId: string,
  ): Promise<Room | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data: roomData, error: roomErr } = await supabase
        .from('rooms')
        .select('*')
        .eq('room_code', roomCode.toUpperCase().trim())
        .single();
      if (roomErr || !roomData) throw new Error('Room not found');
      if ((roomData as Room).status !== 'waiting') throw new Error('Game already started');

      const { count } = await supabase
        .from('room_players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', roomData.id);
      if ((count ?? 0) >= 7) throw new Error('Room is full (max 7 players)');

      const { data: existing } = await supabase
        .from('room_players')
        .select('id')
        .eq('room_id', roomData.id)
        .eq('player_id', playerId)
        .maybeSingle();

      if (!existing) {
        const { error: playerErr } = await supabase
          .from('room_players')
          .insert({ room_id: roomData.id, player_id: playerId, player_name: playerName });
        if (playerErr) throw playerErr;
      }

      const joinedRoom = roomData as Room;
      setRoom(joinedRoom);
      subscribeToRoom(joinedRoom.id);
      return joinedRoom;
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Failed to join room');
      return null;
    } finally {
      setLoading(false);
    }
  }, [subscribeToRoom]);

  const startGame = useCallback(async (roomId: string, initialState: OnlineGameState): Promise<boolean> => {
    // Persist to DB first so late-joiners or refreshed clients can recover state
    const { error } = await supabase
      .from('rooms')
      .update({ status: 'playing', game_state: initialState })
      .eq('id', roomId);

    if (error) return false;

    // Broadcast to all subscribers (including host via self:true)
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'game_started',
      payload: { game_state: initialState },
    });

    return true;
  }, []);

  const updateGameState = useCallback(async (roomId: string, state: OnlineGameState): Promise<void> => {
    await supabase
      .from('rooms')
      .update({ game_state: state })
      .eq('id', roomId);
  }, []);

  const leaveRoom = useCallback(async (roomId: string, playerId: string): Promise<void> => {
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'player_roster_changed',
      payload: {},
    });
    channelRef.current?.unsubscribe();
    channelRef.current = null;
    await supabase
      .from('room_players')
      .delete()
      .eq('room_id', roomId)
      .eq('player_id', playerId);
    setRoom(null);
    setPlayers([]);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    room,
    players,
    loading,
    error,
    createRoom,
    joinRoom,
    startGame,
    updateGameState,
    leaveRoom,
    clearError,
  };
}
