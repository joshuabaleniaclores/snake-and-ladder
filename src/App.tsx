import { useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSnakeLadder } from './hooks/useSnakeLadder';
import { useRoom, getOrCreatePlayerId } from './hooks/useRoom';
import { useOnlineGame } from './hooks/useOnlineGame';
import { getPlayerBg } from './utils/gameLogic';
import HomeScreen from './components/HomeScreen';
import GameSetup from './components/GameSetup';
import RoomLobby from './components/RoomLobby';
import WaitingRoom from './components/WaitingRoom';
import Board from './components/Board';
import Dice from './components/Dice';
import Controls from './components/Controls';
import PlayerPanel from './components/PlayerPanel';
import MoveLog from './components/MoveLog';
import WinnerScreen from './components/WinnerScreen';
import SnakeToast from './components/SnakeToast';
import { useState } from 'react';
import type { OnlineGameState } from './types';

type AppView = 'home' | 'local' | 'online-lobby' | 'online-waiting' | 'online-game';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [isHost, setIsHost] = useState(false);
  const [onlineInitialState, setOnlineInitialState] = useState<OnlineGameState | null>(null);
  const [activeRoomId, setActiveRoomId] = useState('');

  const myPlayerId = useMemo(() => getOrCreatePlayerId(), []);

  // ── Room management ─────────────────────────────────────────────────────────
  const handleGameStart = useCallback((state: OnlineGameState, roomId: string) => {
    setOnlineInitialState(state);
    setActiveRoomId(roomId);
    setView('online-game');
  }, []);

  const roomHook = useRoom({ onGameStart: handleGameStart });

  const handleCreateRoom = useCallback(async (playerName: string) => {
    const room = await roomHook.createRoom(playerName, myPlayerId);
    if (room) { setIsHost(true); setView('online-waiting'); }
  }, [roomHook, myPlayerId]);

  const handleJoinRoom = useCallback(async (playerName: string, roomCode: string) => {
    const room = await roomHook.joinRoom(roomCode, playerName, myPlayerId);
    if (room) { setIsHost(false); setView('online-waiting'); }
  }, [roomHook, myPlayerId]);

  const handleLeaveRoom = useCallback(async () => {
    if (roomHook.room) {
      await roomHook.leaveRoom(roomHook.room.id, myPlayerId);
    }
    setView('home');
  }, [roomHook, myPlayerId]);

  const handleStartOnlineGame = useCallback(async (initialState: OnlineGameState) => {
    if (!roomHook.room) return;
    await roomHook.startGame(roomHook.room.id, initialState);
    // onGameStart callback fires for all clients (including host) via Realtime
  }, [roomHook]);

  // ── Local game ───────────────────────────────────────────────────────────────
  const localGame = useSnakeLadder();

  const handleLocalBack = useCallback(() => {
    localGame.resetGame();
    setView('home');
  }, [localGame]);

  // ── Online game ──────────────────────────────────────────────────────────────
  const handleUpdateState = useCallback(async (state: OnlineGameState) => {
    if (activeRoomId) await roomHook.updateGameState(activeRoomId, state);
  }, [activeRoomId, roomHook]);

  const onlineGame = useOnlineGame({
    roomId: view === 'online-game' ? activeRoomId : '',
    myPlayerId,
    initialState: onlineInitialState,
    onUpdateState: handleUpdateState,
  });

  const handleOnlineBack = useCallback(async () => {
    // Notify other players before leaving so their game continues
    if (view === 'online-game') {
      await onlineGame.broadcastPlayerLeft(myPlayerId);
    }
    onlineGame.resetGame();
    if (roomHook.room) await roomHook.leaveRoom(roomHook.room.id, myPlayerId);
    setView('home');
  }, [onlineGame, roomHook, myPlayerId, view]);

  // ── Unified active game ──────────────────────────────────────────────────────
  const isOnline = view === 'online-game';
  const { gameState, displayPositions, currentPlayer, isDisabled, roll, resetGame } =
    isOnline ? onlineGame : localGame;

  const handleReset = isOnline ? handleOnlineBack : resetGame;

  // ── Render ───────────────────────────────────────────────────────────────────

  const shell = (children: React.ReactNode) => (
    <div className="min-h-dvh bg-linear-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col">
      {children}
      <footer className="text-center text-white/30 text-xs py-3 flex flex-col items-center gap-1">
        <span>Made with ❤️ for Abby</span>
        <div className="flex items-center gap-3">
          <a href="https://github.com/joshuabaleniaclores" target="_blank" rel="noopener noreferrer"
            className="hover:text-white/60 transition-colors">GitHub</a>
          <span>·</span>
          <a href="https://www.linkedin.com/in/joshua-clores/" target="_blank" rel="noopener noreferrer"
            className="hover:text-white/60 transition-colors">LinkedIn</a>
        </div>
      </footer>
    </div>
  );

  if (view === 'home') {
    return shell(
      <HomeScreen
        onLocalPlay={() => setView('local')}
        onOnlinePlay={() => { roomHook.clearError(); setView('online-lobby'); }}
      />,
    );
  }

  if (view === 'online-lobby') {
    return shell(
      <RoomLobby
        loading={roomHook.loading}
        error={roomHook.error}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onBack={() => setView('home')}
      />,
    );
  }

  if (view === 'online-waiting' && roomHook.room) {
    return shell(
      <WaitingRoom
        room={roomHook.room}
        players={roomHook.players}
        myPlayerId={myPlayerId}
        isHost={isHost}
        onStartGame={handleStartOnlineGame}
        onLeave={handleLeaveRoom}
      />,
    );
  }

  if (view === 'local' && gameState.phase === 'setup') {
    return shell(<GameSetup onStart={localGame.startGame} onBack={handleLocalBack} />);
  }

  // ── Game board (local playing/finished OR online game) ──────────────────────
  return shell(
    <div className="flex-1 flex flex-col items-center justify-start sm:justify-center
                    px-2 sm:px-4 md:px-6 pt-3 pb-6 sm:py-6">

      {/* Header */}
      <h1 className="text-lg sm:text-2xl md:text-3xl font-black text-white
                     mb-2 sm:mb-3 md:mb-4 tracking-tight drop-shadow-lg shrink-0 flex items-center gap-2">
        🐍 Snake &amp; Ladder
        {isOnline && (
          <span className="text-xs font-normal text-white/40 bg-white/10 rounded-full px-2 py-0.5">
            Online
          </span>
        )}
      </h1>

      {/* Main two-column layout */}
      <div className="w-full max-w-5xl flex flex-col md:flex-row gap-2 sm:gap-3 md:gap-4 items-start">

        {/* Board card */}
        <div className="w-full md:flex-1 bg-white/5 backdrop-blur-sm border border-white/10
                        rounded-xl sm:rounded-2xl p-2 sm:p-3 md:p-4 shadow-2xl min-w-0">
          <Board
            players={gameState.players}
            displayPositions={displayPositions}
            currentPlayerId={currentPlayer?.id ?? -1}
          />
          <div className="flex gap-3 sm:gap-5 mt-2 sm:mt-3 justify-center">
            {[
              { color: 'bg-red-600/50',    label: 'Snake'  },
              { color: 'bg-amber-500/50',  label: 'Ladder' },
              { color: 'bg-yellow-400/40', label: 'Goal'   },
            ].map(({ color, label }) => (
              <span key={label} className="flex items-center gap-1 text-[10px] sm:text-xs text-white/50">
                <span className={`w-2.5 h-2.5 rounded-sm ${color} inline-block shrink-0`} />
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* ── Mobile sidebar ─────────────────────────────────────────── */}
        <div className="md:hidden w-full flex flex-col gap-2 sm:gap-3">

          <div className="bg-white/5 backdrop-blur-sm border border-white/10
                          rounded-xl sm:rounded-2xl p-3 shadow-xl flex items-center gap-3 sm:gap-4">
            <div className="shrink-0">
              <Dice value={gameState.diceValue} isRolling={gameState.isRolling} />
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5 sm:gap-2">
              {currentPlayer && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${getPlayerBg(currentPlayer.color)}`} />
                  <span className="text-white text-sm font-bold truncate leading-none">
                    {currentPlayer.name}
                  </span>
                  {isOnline && !onlineGame.isMyTurn && gameState.phase === 'playing' && (
                    <span className="text-white/40 text-xs shrink-0">· waiting</span>
                  )}
                  {isOnline && onlineGame.isMyTurn && gameState.phase === 'playing' && (
                    <span className="text-white/40 text-xs shrink-0">· your turn</span>
                  )}
                </div>
              )}
              <p className="text-white/60 text-xs leading-snug line-clamp-2">{gameState.message}</p>
              <div className="flex gap-2">
                <motion.button
                  whileTap={!isDisabled ? { scale: 0.95 } : {}}
                  onClick={roll}
                  disabled={isDisabled}
                  className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${
                    isDisabled
                      ? 'bg-white/10 text-white/30 cursor-not-allowed'
                      : 'bg-linear-to-r from-yellow-400 to-orange-500 text-gray-900'
                  }`}
                >
                  {isDisabled && gameState.phase === 'playing' && !isOnline
                    ? '⏳ Rolling…'
                    : isOnline && !onlineGame.isMyTurn && gameState.phase === 'playing'
                      ? '⏳ Waiting…'
                      : '🎲 Roll Dice'}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleReset}
                  className="px-3 py-2 rounded-xl text-sm text-white/50
                             hover:text-white hover:bg-white/10 transition-all"
                >
                  {isOnline ? '✕' : '↺'}
                </motion.button>
              </div>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10
                          rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xl">
            <PlayerPanel
              players={gameState.players}
              currentPlayerId={currentPlayer?.id ?? -1}
              displayPositions={displayPositions}
              compact
            />
          </div>

          {gameState.moveLog.length > 0 && (
            <div className="bg-white/5 backdrop-blur-sm border border-white/10
                            rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xl">
              <MoveLog entries={gameState.moveLog.slice(0, 4)} />
            </div>
          )}
        </div>

        {/* ── Desktop sidebar ─────────────────────────────────────────── */}
        <div className="hidden md:flex flex-col gap-3 md:w-52 lg:w-60 xl:w-64 shrink-0">

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 shadow-xl">
            <PlayerPanel
              players={gameState.players}
              currentPlayerId={currentPlayer?.id ?? -1}
              displayPositions={displayPositions}
            />
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10
                          rounded-2xl p-4 shadow-xl flex flex-col items-center gap-4">
            <Dice value={gameState.diceValue} isRolling={gameState.isRolling} />
            <Controls
              currentPlayer={currentPlayer}
              message={gameState.message}
              isDisabled={isDisabled}
              onRoll={roll}
              onReset={handleReset}
            />
          </div>

          {gameState.moveLog.length > 0 && (
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 shadow-xl">
              <MoveLog entries={gameState.moveLog} />
            </div>
          )}
        </div>
      </div>

      {/* Snake-bite toast */}
      <AnimatePresence>
        {gameState.snakeBite && currentPlayer && (
          <SnakeToast playerName={currentPlayer.name} />
        )}
      </AnimatePresence>

      {/* Winner overlay */}
      <AnimatePresence>
        {gameState.winner && (
          <WinnerScreen winner={gameState.winner} onReset={handleReset} />
        )}
      </AnimatePresence>
    </div>,
  );
}
