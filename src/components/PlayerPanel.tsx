import { motion } from 'framer-motion';
import type { Player } from '../types';
import { getPlayerBg } from '../utils/gameLogic';

interface PlayerPanelProps {
  players: Player[];
  currentPlayerId: number;
  displayPositions: Record<number, number>;
  /** Compact mode: horizontal scrollable badge strip for mobile */
  compact?: boolean;
}

export default function PlayerPanel({
  players,
  currentPlayerId,
  displayPositions,
  compact = false,
}: PlayerPanelProps) {
  if (compact) {
    return (
      <div className="flex flex-col gap-1.5">
        <h3 className="text-white/60 text-[10px] font-semibold uppercase tracking-widest text-center">
          Players
        </h3>
        {/* Horizontal scroll strip of compact badges */}
        <div className="flex gap-2 overflow-x-auto pb-1
                        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {players.map((player) => {
            const pos = displayPositions[player.id] ?? player.position;
            const isActive = player.id === currentPlayerId;
            return (
              <div
                key={player.id}
                className={`shrink-0 flex flex-col items-center gap-0.5
                            px-2 py-1.5 rounded-xl transition-all ${
                  isActive ? 'bg-white/20 ring-1 ring-white/30' : ''
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center
                              text-white text-[9px] font-black shrink-0
                              ${getPlayerBg(player.color)}
                              ${isActive ? 'border-white' : 'border-white/40'}`}
                >
                  {player.id}
                </span>
                <span
                  className={`text-[10px] font-medium max-w-[52px] truncate text-center leading-none
                              ${isActive ? 'text-white' : 'text-white/60'}`}
                >
                  {player.name}
                </span>
                <span
                  className={`text-[9px] font-bold tabular-nums leading-none
                              ${isActive ? 'text-yellow-300' : 'text-white/40'}`}
                >
                  {pos === 0 ? 'Start' : pos}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Full vertical list (desktop sidebar) ──────────────────────────────
  return (
    <div className="flex flex-col gap-2 w-full">
      <h3 className="text-white/60 text-xs font-semibold uppercase tracking-widest text-center mb-1">
        Players
      </h3>
      {players.map((player) => {
        const pos = displayPositions[player.id] ?? player.position;
        const isActive = player.id === currentPlayerId;
        return (
          <motion.div
            key={player.id}
            animate={isActive ? { scale: 1.04 } : { scale: 1 }}
            transition={{ duration: 0.2 }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all ${
              isActive ? 'bg-white/20 ring-1 ring-white/40' : 'bg-white/[0.06]'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full shrink-0 border-2
                          flex items-center justify-center text-white text-[8px] font-black
                          ${getPlayerBg(player.color)}
                          ${isActive ? 'border-white' : 'border-white/40'}`}
            >
              {player.id}
            </span>
            <span
              className={`flex-1 text-sm font-medium truncate
                          ${isActive ? 'text-white' : 'text-white/70'}`}
            >
              {player.name}
            </span>
            <span
              className={`text-xs font-bold tabular-nums
                          ${isActive ? 'text-yellow-300' : 'text-white/40'}`}
            >
              {pos === 0 ? 'Start' : pos}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
