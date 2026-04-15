import { motion } from 'framer-motion';
import type { Player } from '../types';
import { getPlayerBg } from '../utils/gameLogic';

/**
 * Pre-built stacking offset classes for up to 7 tokens sharing one cell.
 * Static strings → Tailwind JIT includes them without purging.
 */
const STACK_CLASSES = [
  '',
  '[transform:translate(5px,-4px)]',
  '[transform:translate(10px,-8px)]',
  '[transform:translate(15px,-12px)]',
  '[transform:translate(20px,-16px)]',
  '[transform:translate(25px,-20px)]',
  '[transform:translate(30px,-24px)]',
];

interface PlayerTokenProps {
  player: Player;
  isCurrentPlayer: boolean;
  index: number;
}

export default function PlayerToken({ player, isCurrentPlayer, index }: PlayerTokenProps) {
  const bg = getPlayerBg(player.color);
  const stackClass = STACK_CLASSES[Math.min(index, STACK_CLASSES.length - 1)];

  return (
    <div className={`relative shrink-0 ${stackClass}`}>
      {/* Animated pulse ring for the active player */}
      {isCurrentPlayer && (
        <motion.span
          className={`absolute inset-0 rounded-full ${bg}`}
          animate={{ scale: [1, 1.9, 1], opacity: [0.55, 0, 0.55] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* Token body */}
      <motion.div
        layoutId={`token-${player.id}`}
        layout
        transition={{ type: 'spring', stiffness: 230, damping: 24 }}
        title={player.name}
        className={`relative w-[18px] h-[18px] sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center text-white font-black text-[7px] sm:text-[8px] ${bg} ${
          isCurrentPlayer
            ? 'border-white shadow-lg'
            : 'border-white/40 opacity-85'
        }`}
      >
        {player.id}
      </motion.div>
    </div>
  );
}
