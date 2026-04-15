import { motion } from 'framer-motion';
import type { Player } from '../types';
import { getPlayerBg } from '../utils/gameLogic';
import happyGif from '../assets/happy.gif';

const CONFETTI_CLASSES = [
  'bg-white',
  'bg-red-500',
  'bg-blue-500',
  'bg-green-500',
  'bg-purple-500',
];

/**
 * Pre-compute random confetti values at module level so they are stable
 * across re-renders (Math.random inside render violates React purity rules).
 */
const CONFETTI = Array.from({ length: 20 }, (_, i) => ({
  x: `${Math.random() * 100}%`,
  scale: Math.random() * 0.8 + 0.4,
  duration: Math.random() * 1.5 + 1,
  delay: Math.random() * 0.8,
  repeatDelay: Math.random() * 2,
  colorClass: CONFETTI_CLASSES[i % 5],
}));

interface WinnerScreenProps {
  winner: Player;
  onReset: () => void;
}

export default function WinnerScreen({ winner, onReset }: WinnerScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center
                 bg-black/70 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
        className="relative bg-linear-to-br from-yellow-400 to-orange-500
                   rounded-2xl sm:rounded-3xl
                   p-6 sm:p-8 md:p-10
                   text-center shadow-2xl
                   max-w-xs sm:max-w-sm w-full
                   overflow-hidden"
      >
        {/* happy.gif — bounces in */}
        <motion.img
          src={happyGif}
          alt="Winner celebration"
          animate={{ scale: [1, 1.08, 1], rotate: [0, -4, 4, -2, 0] }}
          transition={{ duration: 1, delay: 0.35, ease: 'easeInOut' }}
          className="w-28 h-28 sm:w-36 sm:h-36 mx-auto rounded-2xl object-cover
                     mb-3 sm:mb-4 shadow-lg"
        />

        <h2 className="text-xl sm:text-2xl font-black text-white drop-shadow mb-1">
          Winner!
        </h2>

        {/* Player badge */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 my-3 sm:my-4">
          <span
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full
                        border-2 sm:border-4 border-white/60 shrink-0
                        ${getPlayerBg(winner.color)}`}
          />
          <span className="text-2xl sm:text-3xl font-black text-white drop-shadow truncate">
            {winner.name}
          </span>
        </div>

        <p className="text-white/80 text-xs sm:text-sm mb-5 sm:mb-8">
          Reached square 100 and won the game! 🎉
        </p>

        {/* Confetti dots — values pre-computed outside render */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl sm:rounded-3xl">
          {CONFETTI.map((c, i) => (
            <motion.span
              key={i}
              initial={{ x: c.x, y: '-10%', opacity: 1, scale: c.scale }}
              animate={{ y: '110%', opacity: 0 }}
              transition={{
                duration: c.duration,
                delay: c.delay,
                repeat: Infinity,
                repeatDelay: c.repeatDelay,
              }}
              className={`absolute w-2 h-2 rounded-full ${c.colorClass}`}
            />
          ))}
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onReset}
          className="relative z-10 px-6 sm:px-8 py-2.5 sm:py-3
                     bg-white text-orange-600 font-bold
                     rounded-xl sm:rounded-2xl shadow-lg
                     hover:bg-orange-50 transition-all
                     text-sm sm:text-base"
        >
          Play Again
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
