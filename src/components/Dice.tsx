import { motion, AnimatePresence } from 'framer-motion';

interface DiceProps {
  value: number | null;
  isRolling: boolean;
}

/** Dot layout for each face (positions as [row, col] on a 3x3 grid) */
const DOT_LAYOUTS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

export default function Dice({ value, isRolling }: DiceProps) {
  const dots = value ? DOT_LAYOUTS[value] : [];

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-white/60 text-xs font-medium uppercase tracking-widest">
        Dice
      </span>

      <AnimatePresence mode="wait">
        <motion.div
          key={isRolling ? 'rolling' : value ?? 'empty'}
          initial={{ scale: 0.6, rotate: -30, opacity: 0 }}
          animate={
            isRolling
              ? {
                  scale: [1, 1.1, 0.95, 1.05, 1],
                  rotate: [0, 15, -15, 10, 0],
                  opacity: 1,
                  transition: { duration: 0.55, repeat: Infinity, ease: 'easeInOut' },
                }
              : { scale: 1, rotate: 0, opacity: 1, transition: { duration: 0.3 } }
          }
          exit={{ scale: 0.5, opacity: 0, transition: { duration: 0.15 } }}
          className="w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-xl sm:rounded-2xl shadow-xl relative"
          style={{ boxShadow: '3px 3px 0px rgba(0,0,0,0.25)' }}
        >
          {/* 3×3 dot grid */}
          <div className="absolute inset-2 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 3 }, (_, row) =>
              Array.from({ length: 3 }, (_, col) => {
                const hasDot = dots.some(([r, c]) => r === row && c === col);
                return (
                  <div key={`${row}-${col}`} className="flex items-center justify-center">
                    {hasDot && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-gray-800 block"
                      />
                    )}
                  </div>
                );
              }),
            )}
          </div>

          {/* Rolling shimmer overlay */}
          {isRolling && (
            <motion.div
              className="absolute inset-0 rounded-2xl bg-linear-to-br from-white/60 to-transparent"
              animate={{ opacity: [0.4, 0.7, 0.4] }}
              transition={{ duration: 0.4, repeat: Infinity }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <span className="text-white font-bold text-lg min-h-[1.5rem]">
        {isRolling ? '…' : value ?? '—'}
      </span>
    </div>
  );
}
