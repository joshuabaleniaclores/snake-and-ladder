import type { Player } from '../types';
import { isSnakeHead, isLadderFoot, SNAKES, LADDERS, getCellCoordinates } from '../utils/gameLogic';
import PlayerToken from './PlayerToken';

interface CellProps {
  cellNumber: number;
  players: Player[];
  currentPlayerId: number;
}

export default function Cell({ cellNumber, players, currentPlayerId }: CellProps) {
  const snake = isSnakeHead(cellNumber);
  const ladder = isLadderFoot(cellNumber);
  const isGoal = cellNumber === 100;

  const { row, col } = getCellCoordinates(cellNumber);
  const isDark = (row + col) % 2 === 0;

  // Base checkerboard tint
  let bgClass = isDark ? 'bg-indigo-950/60' : 'bg-indigo-800/30';

  // Special cell overrides
  if (snake) {
    bgClass = isDark ? 'bg-red-900/50' : 'bg-red-800/35';
  } else if (ladder) {
    bgClass = isDark ? 'bg-yellow-900/50' : 'bg-amber-800/35';
  }
  if (isGoal) {
    bgClass = 'bg-yellow-400/30';
  }

  const numColor = snake
    ? 'text-red-300/80'
    : ladder
    ? 'text-yellow-300/80'
    : isGoal
    ? 'text-yellow-200'
    : isDark
    ? 'text-white/35'
    : 'text-white/25';

  const destination = snake ? SNAKES[cellNumber] : ladder ? LADDERS[cellNumber] : null;

  return (
    <div
      className={`relative aspect-square ${bgClass} flex flex-col items-start justify-start p-[2px] overflow-hidden min-w-0 border border-white/[0.04]`}
    >
      {/* Cell number — top-left corner */}
      <span className={`text-[8px] sm:text-[9px] font-bold leading-none ${numColor} z-10`}>
        {cellNumber}
      </span>

      {/* Center icon area */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0 z-10">
        {snake && (
          <>
            <span className="text-[10px] sm:text-[11px] leading-none drop-shadow">🐍</span>
            {destination !== null && (
              <span className="text-[6px] text-red-300/70 font-semibold leading-none mt-0.5">
                ↓{destination}
              </span>
            )}
          </>
        )}
        {ladder && (
          <>
            <span className="text-[10px] sm:text-[11px] leading-none drop-shadow">🪜</span>
            {destination !== null && (
              <span className="text-[6px] text-yellow-300/70 font-semibold leading-none mt-0.5">
                ↑{destination}
              </span>
            )}
          </>
        )}
        {isGoal && (
          <span className="text-[12px] sm:text-sm leading-none drop-shadow">🏁</span>
        )}
      </div>

      {/* Player tokens — bottom-right corner, above SVG overlay */}
      {players.length > 0 && (
        <div className="absolute bottom-0.5 right-0.5 flex flex-wrap-reverse gap-[1px] justify-end z-20">
          {players.map((p, i) => (
            <PlayerToken
              key={p.id}
              player={p}
              isCurrentPlayer={p.id === currentPlayerId}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );
}
