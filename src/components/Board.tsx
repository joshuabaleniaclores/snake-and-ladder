import { useMemo } from 'react';
import { LayoutGroup } from 'framer-motion';
import type { Player } from '../types';
import { getBoardGrid } from '../utils/gameLogic';
import Cell from './Cell';
import BoardOverlay from './BoardOverlay';

interface BoardProps {
  players: Player[];
  displayPositions: Record<number, number>;
  currentPlayerId: number;
}

export default function Board({ players, displayPositions, currentPlayerId }: BoardProps) {
  const grid = useMemo(() => getBoardGrid(), []);

  const cellPlayerMap = useMemo(() => {
    const map: Record<number, Player[]> = {};
    players.forEach((player) => {
      const pos = displayPositions[player.id] ?? player.position;
      if (pos > 0) {
        if (!map[pos]) map[pos] = [];
        map[pos].push(player);
      }
    });
    return map;
  }, [players, displayPositions]);

  return (
    <LayoutGroup>
      {/* Board frame */}
      <div className="w-full aspect-square rounded-xl overflow-hidden border-2 border-white/10 shadow-inner relative">
        {/* SVG snake/ladder overlay — sits above cells, below tokens */}
        <BoardOverlay />

        {/* Cell grid */}
        <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
          {grid.map((row, rowIdx) =>
            row.map((cellNum, colIdx) => (
              <Cell
                key={`${rowIdx}-${colIdx}`}
                cellNumber={cellNum}
                players={cellPlayerMap[cellNum] ?? []}
                currentPlayerId={currentPlayerId}
              />
            )),
          )}
        </div>
      </div>
    </LayoutGroup>
  );
}
