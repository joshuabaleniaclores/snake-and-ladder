import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface RoomLobbyProps {
  loading: boolean;
  error: string | null;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (playerName: string, roomCode: string) => void;
  onBack: () => void;
}

type Mode = 'menu' | 'create' | 'join';

export default function RoomLobby({ loading, error, onCreateRoom, onJoinRoom, onBack }: RoomLobbyProps) {
  const [mode, setMode] = useState<Mode>('menu');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  const handleCreate = () => {
    if (!playerName.trim()) return;
    onCreateRoom(playerName.trim());
  };

  const handleJoin = () => {
    if (!playerName.trim() || !roomCode.trim()) return;
    onJoinRoom(playerName.trim(), roomCode.trim());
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
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={mode === 'menu' ? onBack : () => setMode('menu')}
            className="text-white/50 hover:text-white transition-colors text-lg leading-none"
          >
            ←
          </button>
          <div>
            <h2 className="text-xl font-bold text-white">
              {mode === 'menu' && '🌐 Play Online'}
              {mode === 'create' && 'Create Room'}
              {mode === 'join' && 'Join Room'}
            </h2>
            {mode === 'menu' && (
              <p className="text-white/50 text-xs mt-0.5">Play with friends anywhere</p>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="flex flex-col gap-3"
            >
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMode('create')}
                className="w-full py-4 bg-linear-to-r from-pink-500 to-purple-600
                           hover:from-pink-400 hover:to-purple-500
                           text-white font-bold text-base rounded-2xl shadow-lg transition-all"
              >
                ✨ Create a Room
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMode('join')}
                className="w-full py-4 bg-white/15 hover:bg-white/25
                           text-white font-bold text-base rounded-2xl transition-all border border-white/20"
              >
                🔑 Join a Room
              </motion.button>
            </motion.div>
          )}

          {(mode === 'create' || mode === 'join') && (
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col gap-4"
            >
              {/* Your name */}
              <div>
                <label className="block text-white/70 text-xs font-medium mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (mode === 'create' ? handleCreate() : undefined)}
                  maxLength={16}
                  placeholder="Enter your name"
                  autoFocus
                  className="w-full bg-white/10 border border-white/20 rounded-xl
                             px-4 py-2.5 text-white placeholder-white/40 text-sm
                             focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all"
                />
              </div>

              {/* Room code (join only) */}
              {mode === 'join' && (
                <div>
                  <label className="block text-white/70 text-xs font-medium mb-1.5">
                    Room Code
                  </label>
                  <input
                    type="text"
                    value={roomCode}
                    onChange={e => setRoomCode(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === 'Enter' && handleJoin()}
                    maxLength={6}
                    placeholder="e.g. K9X3MQ"
                    className="w-full bg-white/10 border border-white/20 rounded-xl
                               px-4 py-2.5 text-white placeholder-white/40 text-sm
                               font-mono tracking-widest uppercase
                               focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all"
                  />
                </div>
              )}

              {/* Error */}
              {error && (
                <p className="text-red-400 text-xs bg-red-400/10 rounded-lg px-3 py-2 border border-red-400/20">
                  {error}
                </p>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={mode === 'create' ? handleCreate : handleJoin}
                disabled={loading || !playerName.trim() || (mode === 'join' && !roomCode.trim())}
                className="w-full py-3.5 bg-linear-to-r from-pink-500 to-purple-600
                           hover:from-pink-400 hover:to-purple-500
                           disabled:from-white/10 disabled:to-white/10 disabled:text-white/30
                           text-white font-bold text-base rounded-2xl shadow-lg transition-all
                           disabled:cursor-not-allowed"
              >
                {loading
                  ? '⏳ Please wait…'
                  : mode === 'create'
                    ? 'Create Room →'
                    : 'Join Room →'}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
