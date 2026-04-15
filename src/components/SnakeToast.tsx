import { motion } from 'framer-motion';
import teaseGif from '../assets/tease.gif';

interface SnakeToastProps {
  playerName: string;
}

export default function SnakeToast({ playerName }: SnakeToastProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40
                 flex items-center gap-3 sm:gap-4
                 bg-gray-950/90 backdrop-blur-md
                 border border-red-500/40
                 rounded-2xl px-4 py-3 sm:px-5 sm:py-4
                 shadow-2xl shadow-red-900/30
                 max-w-[90vw] sm:max-w-sm"
    >
      {/* GIF */}
      <img
        src={teaseGif}
        alt="Snake bite!"
        className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover shrink-0"
      />

      {/* Text */}
      <div className="min-w-0">
        <p className="text-red-400 font-black text-sm sm:text-base leading-tight">
          Snake got you! 🐍
        </p>
        <p className="text-white/60 text-xs sm:text-sm truncate">
          {playerName} slides down…
        </p>
      </div>
    </motion.div>
  );
}
