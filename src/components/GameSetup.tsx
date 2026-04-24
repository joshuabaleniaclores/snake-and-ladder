import { useState } from 'react';
import { motion } from 'framer-motion';
import { PLAYER_PALETTE } from '../utils/gameLogic';

interface GameSetupProps {
  onStart: (names: string[]) => void;
  onBack?: () => void;
}

export default function GameSetup({ onStart, onBack }: GameSetupProps) {
  const [playerCount, setPlayerCount] = useState(2);
  const [names, setNames] = useState<string[]>(
    Array.from({ length: 7 }, (_, i) => `Player ${i + 1}`),
  );

  const handleNameChange = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const handleStart = () => {
    const trimmed = names.slice(0, playerCount).map((n) => n.trim() || `Player ${n}`);
    onStart(trimmed);
  };

  return (
    /*
     * Outer: fills the viewport, scrollable on tiny screens so the card
     * never clips below the fold even with 7 player inputs.
     */
    <div className="flex-1 flex items-start sm:items-center justify-center
                    overflow-y-auto p-3 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="bg-white/10 backdrop-blur-md rounded-2xl sm:rounded-3xl
                   p-5 sm:p-7 md:p-8
                   w-full max-w-sm sm:max-w-md
                   shadow-2xl border border-white/20
                   my-auto"
      >
        {/* Back button */}
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="absolute top-4 left-4 sm:top-5 sm:left-5
                       text-white/40 hover:text-white/80 transition-colors text-sm"
          >
            ← Back
          </button>
        )}

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-2xl sm:text-3xl md:text-4xl font-bold text-white text-center mb-1 sm:mb-2"
        >
          🐍 Snake &amp; Ladder
        </motion.h1>
        <p className="text-white/60 text-center text-xs sm:text-sm mb-5 sm:mb-7 md:mb-8">
          Local multiplayer · up to 7 players
        </p>

        {/* Player count selector */}
        <div className="mb-4 sm:mb-6">
          <label className="block text-white/80 text-xs sm:text-sm font-medium mb-2 sm:mb-3">
            Number of Players
          </label>
          <div className="flex gap-1.5 sm:gap-2 flex-wrap">
            {Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
              <motion.button
                key={n}
                whileTap={{ scale: 0.88 }}
                onClick={() => setPlayerCount(n)}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-bold text-sm transition-all ${
                  playerCount === n
                    ? 'bg-white text-purple-900 shadow-lg scale-110'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {n}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Player name inputs */}
        <div className="space-y-2 sm:space-y-3 mb-5 sm:mb-7 md:mb-8">
          <label className="block text-white/80 text-xs sm:text-sm font-medium">
            Player Names
          </label>
          {Array.from({ length: playerCount }, (_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2 sm:gap-3"
            >
              <span
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full shrink-0
                            border-2 border-white/40 ${PLAYER_PALETTE[i].bg}`}
              />
              <input
                type="text"
                value={names[i]}
                onChange={(e) => handleNameChange(i, e.target.value)}
                maxLength={16}
                placeholder={`Player ${i + 1}`}
                className="flex-1 bg-white/10 border border-white/20 rounded-xl
                           px-3 sm:px-4 py-1.5 sm:py-2
                           text-white placeholder-white/40
                           text-sm focus:outline-none focus:border-white/60
                           focus:bg-white/20 transition-all min-w-0"
              />
            </motion.div>
          ))}
        </div>

        {/* Start button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleStart}
          className="w-full py-3 sm:py-4 bg-linear-to-r from-pink-500 to-purple-600
                     hover:from-pink-400 hover:to-purple-500
                     text-white font-bold text-base sm:text-lg
                     rounded-2xl shadow-lg transition-all"
        >
          Start Game 🎲
        </motion.button>
      </motion.div>

    </div>
  );
}
