import { motion } from 'framer-motion';
import type { Player } from '../types';
import { getPlayerBg } from '../utils/gameLogic';

interface ControlsProps {
  currentPlayer: Player | null;
  message: string;
  isDisabled: boolean;
  onRoll: () => void;
  onReset: () => void;
}

export default function Controls({
  currentPlayer,
  message,
  isDisabled,
  onRoll,
  onReset,
}: ControlsProps) {
  return (
    <div className="flex flex-col gap-4 items-center">
      {/* Current player indicator */}
      {currentPlayer && (
        <div className="flex items-center gap-2 bg-white/10 rounded-2xl px-4 py-2">
          <span
            className={`w-4 h-4 rounded-full border-2 border-white/50 shrink-0 ${getPlayerBg(currentPlayer.color)}`}
          />
          <span className="text-white text-sm font-semibold">{currentPlayer.name}</span>
          <span className="text-white/50 text-xs">· your turn</span>
        </div>
      )}

      {/* Status message */}
      <p className="text-white/80 text-sm text-center px-2 min-h-[2.5rem] flex items-center justify-center">
        {message}
      </p>

      {/* Roll Dice button */}
      <motion.button
        whileHover={!isDisabled ? { scale: 1.05 } : {}}
        whileTap={!isDisabled ? { scale: 0.95 } : {}}
        onClick={onRoll}
        disabled={isDisabled}
        className={`px-8 py-3 rounded-2xl font-bold text-base transition-all shadow-lg ${
          isDisabled
            ? 'bg-white/10 text-white/30 cursor-not-allowed'
            : 'bg-linear-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 text-gray-900 cursor-pointer'
        }`}
      >
        {isDisabled && !message.includes('wins') ? '⏳ Rolling…' : '🎲 Roll Dice'}
      </motion.button>

      {/* Reset button */}
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onReset}
        className="px-6 py-2 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/10 transition-all"
      >
        ↺ Reset Game
      </motion.button>
    </div>
  );
}
