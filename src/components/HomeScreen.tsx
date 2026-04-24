import { motion } from 'framer-motion';

interface HomeScreenProps {
  onLocalPlay: () => void;
  onOnlinePlay: () => void;
}

export default function HomeScreen({ onLocalPlay, onOnlinePlay }: HomeScreenProps) {
  return (
    <div className="flex-1 flex items-start sm:items-center justify-center overflow-y-auto p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="bg-white/10 backdrop-blur-md rounded-2xl sm:rounded-3xl p-6 sm:p-10
                   w-full max-w-sm shadow-2xl border border-white/20 text-center my-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="text-5xl sm:text-6xl mb-3">🐍</div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-1">Snake &amp; Ladder</h1>
          <p className="text-white/50 text-sm mb-8 sm:mb-10">
            Classic board game · up to 7 players
          </p>
        </motion.div>

        <div className="flex flex-col gap-3 sm:gap-4">
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onLocalPlay}
            className="w-full py-3.5 sm:py-4
                       bg-linear-to-r from-pink-500 to-purple-600
                       hover:from-pink-400 hover:to-purple-500
                       text-white font-bold text-base sm:text-lg
                       rounded-2xl shadow-lg transition-all"
          >
            🎮 Play Locally
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOnlinePlay}
            className="w-full py-3.5 sm:py-4
                       bg-linear-to-r from-blue-500 to-cyan-500
                       hover:from-blue-400 hover:to-cyan-400
                       text-white font-bold text-base sm:text-lg
                       rounded-2xl shadow-lg transition-all"
          >
            🌐 Play Online
          </motion.button>
        </div>

        <p className="text-white/25 text-xs mt-6 sm:mt-8">
          Pass &amp; play locally · or create an online room for friends
        </p>
      </motion.div>
    </div>
  );
}
