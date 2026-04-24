import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Room, RoomPlayer, OnlineGameState } from '../types';
import { PLAYER_COLORS, PLAYER_PALETTE } from '../utils/gameLogic';

interface WaitingRoomProps {
  room: Room;
  players: RoomPlayer[];
  myPlayerId: string;
  isHost: boolean;
  onStartGame: (initialState: OnlineGameState) => void;
  onLeave: () => void;
}

export default function WaitingRoom({
  room,
  players,
  myPlayerId,
  isHost,
  onStartGame,
  onLeave,
}: WaitingRoomProps) {
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(room.room_code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleStart = () => {
    if (players.length < 2) return;

    const sorted = [...players].sort(
      (a, b) => new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime(),
    );

    const gamePlayers = sorted.map((p, i) => ({
      id: i + 1,
      supabaseId: p.player_id,
      name: p.player_name,
      color: PLAYER_COLORS[i],
      position: 0,
    }));

    const initialState: OnlineGameState = {
      players: gamePlayers,
      currentPlayerIndex: 0,
      diceValue: null,
      isRolling: false,
      isMoving: false,
      winner: null,
      phase: 'playing',
      message: `${gamePlayers[0].name}'s turn — roll the dice!`,
      moveLog: [],
      snakeBite: false,
    };

    onStartGame(initialState);
  };

  return (
    <div className="flex-1 flex items-start sm:items-center justify-center overflow-y-auto p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="bg-white/10 backdrop-blur-md rounded-2xl sm:rounded-3xl p-6 sm:p-8
                   w-full max-w-sm shadow-2xl border border-white/20 my-auto"
      >
        {/* Room code */}
        <div className="text-center mb-6">
          <p className="text-white/50 text-xs font-medium uppercase tracking-widest mb-2">Room Code</p>
          <button
            onClick={copyCode}
            className="group relative inline-flex items-center gap-2"
          >
            <span className="text-4xl sm:text-5xl font-black text-white tracking-widest font-mono">
              {room.room_code}
            </span>
            <span className="text-white/40 group-hover:text-white/70 transition-colors text-sm">
              {copied ? '✓' : '⎘'}
            </span>
          </button>
          <p className="text-white/40 text-xs mt-1">
            {copied ? 'Copied!' : 'Tap to copy · Share with friends'}
          </p>
        </div>

        {/* Players list */}
        <div className="mb-6">
          <p className="text-white/60 text-xs font-medium mb-3">
            Players ({players.length}/7)
          </p>
          <div className="space-y-2">
            <AnimatePresence>
              {players.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5"
                >
                  <span
                    className={`w-5 h-5 rounded-full shrink-0 border-2 border-white/30 ${PLAYER_PALETTE[i]?.bg ?? 'bg-gray-500'}`}
                  />
                  <span className="text-white text-sm font-medium flex-1 truncate">
                    {p.player_name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {p.player_id === room.host_id && (
                      <span className="text-yellow-400 text-xs">👑</span>
                    )}
                    {p.player_id === myPlayerId && (
                      <span className="text-white/40 text-xs">You</span>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {players.length < 2 && (
              <p className="text-white/30 text-xs text-center py-2">
                Waiting for at least one more player…
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          {isHost ? (
            <motion.button
              whileHover={players.length >= 2 ? { scale: 1.02 } : {}}
              whileTap={players.length >= 2 ? { scale: 0.97 } : {}}
              onClick={handleStart}
              disabled={players.length < 2}
              className="w-full py-3.5 bg-linear-to-r from-pink-500 to-purple-600
                         hover:from-pink-400 hover:to-purple-500
                         disabled:from-white/10 disabled:to-white/10 disabled:text-white/30
                         text-white font-bold text-base rounded-2xl shadow-lg transition-all
                         disabled:cursor-not-allowed"
            >
              {players.length < 2 ? 'Waiting for players…' : `Start Game (${players.length}P) 🎲`}
            </motion.button>
          ) : (
            <div className="text-center py-3">
              <motion.div
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-white/60 text-sm"
              >
                ⏳ Waiting for the host to start…
              </motion.div>
            </div>
          )}

          <button
            onClick={onLeave}
            className="w-full py-2.5 text-white/40 hover:text-white/70 text-sm transition-colors"
          >
            ← Leave Room
          </button>
        </div>
      </motion.div>
    </div>
  );
}
