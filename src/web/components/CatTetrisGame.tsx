import { useRef, useEffect, useCallback, useState } from 'react';
import {
  BOARD_WIDTH, BOARD_HEIGHT, CELL_SIZE,
  Board, Piece, Difficulty,
  createBoard, randomPiece, rotate, isValid,
  placePiece, clearLines, calculateScore, getLevel, getSpeed, getGhostY,
} from '../lib/gameEngine';
import { drawCatCell } from '../lib/catRenderer';
import {
  initAudio, playMove, playRotate, playDrop,
  playLineClear, playGameOver, playMeow, playPurr,
} from '../lib/sounds';

type GameState = 'menu' | 'playing' | 'paused' | 'gameover';

export default function CatTetrisGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(0);
  const [lines, setLines] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [soundOn, setSoundOn] = useState(true);

  // Game state refs for animation loop
  const boardRef = useRef<Board>(createBoard());
  const currentRef = useRef<Piece>(randomPiece());
  const nextRef = useRef<Piece>(randomPiece());
  const scoreRef = useRef(0);
  const linesRef = useRef(0);
  const levelRef = useRef(0);
  const gameStateRef = useRef<GameState>('menu');
  const difficultyRef = useRef<Difficulty>('normal');
  const soundRef = useRef(true);
  const lastDropRef = useRef(0);
  const animFrameRef = useRef(0);
  const clearAnimRef = useRef<{ rows: number[]; startTime: number } | null>(null);

  // Sync refs
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);
  useEffect(() => { difficultyRef.current = difficulty; }, [difficulty]);
  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('catTetrisHighScore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  const updateScore = useCallback((newScore: number) => {
    scoreRef.current = newScore;
    setScore(newScore);
  }, []);

  const updateLines = useCallback((newLines: number) => {
    linesRef.current = newLines;
    setLines(newLines);
    const newLevel = getLevel(newLines);
    levelRef.current = newLevel;
    setLevel(newLevel);
  }, []);

  const sfx = useCallback((fn: () => void) => {
    if (soundRef.current) fn();
  }, []);

  const startGame = useCallback(() => {
    initAudio();
    boardRef.current = createBoard();
    currentRef.current = randomPiece();
    nextRef.current = randomPiece();
    scoreRef.current = 0;
    linesRef.current = 0;
    levelRef.current = 0;
    lastDropRef.current = performance.now();
    clearAnimRef.current = null;
    setScore(0);
    setLines(0);
    setLevel(0);
    setGameState('playing');
    sfx(playMeow);
  }, [sfx]);

  const moveLeft = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    const p = currentRef.current;
    const moved = { ...p, x: p.x - 1 };
    if (isValid(boardRef.current, moved)) {
      currentRef.current = moved;
      sfx(playMove);
    }
  }, [sfx]);

  const moveRight = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    const p = currentRef.current;
    const moved = { ...p, x: p.x + 1 };
    if (isValid(boardRef.current, moved)) {
      currentRef.current = moved;
      sfx(playMove);
    }
  }, [sfx]);

  const moveDown = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    const p = currentRef.current;
    const moved = { ...p, y: p.y + 1 };
    if (isValid(boardRef.current, moved)) {
      currentRef.current = moved;
      sfx(playMove);
    }
  }, [sfx]);

  const rotatePiece = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    const p = currentRef.current;
    const rotated = rotate(p.shape);
    let newPiece = { ...p, shape: rotated };
    
    // Wall kick
    if (!isValid(boardRef.current, newPiece)) {
      newPiece = { ...newPiece, x: p.x - 1 };
      if (!isValid(boardRef.current, newPiece)) {
        newPiece = { ...newPiece, x: p.x + 1 };
        if (!isValid(boardRef.current, newPiece)) {
          newPiece = { ...newPiece, x: p.x - 2 };
          if (!isValid(boardRef.current, newPiece)) {
            newPiece = { ...newPiece, x: p.x + 2 };
            if (!isValid(boardRef.current, newPiece)) return;
          }
        }
      }
    }
    currentRef.current = newPiece;
    sfx(playRotate);
  }, [sfx]);

  const hardDrop = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    const p = currentRef.current;
    const ghostY = getGhostY(boardRef.current, p);
    currentRef.current = { ...p, y: ghostY };
    lastDropRef.current = 0; // Force lock
    sfx(playDrop);
  }, [sfx]);

  const lockPiece = useCallback(() => {
    const piece = currentRef.current;
    boardRef.current = placePiece(boardRef.current, piece);

    // Check for cleared lines
    const { board: newBoard, linesCleared } = clearLines(boardRef.current);

    if (linesCleared > 0) {
      sfx(playLineClear);
      if (linesCleared >= 4) sfx(playPurr);

      const newScore = scoreRef.current + calculateScore(linesCleared, levelRef.current);
      updateScore(newScore);
      updateLines(linesRef.current + linesCleared);
    }

    boardRef.current = newBoard;

    // Spawn next piece
    currentRef.current = nextRef.current;
    nextRef.current = randomPiece();

    // Check game over
    if (!isValid(boardRef.current, currentRef.current)) {
      sfx(playGameOver);
      setGameState('gameover');
      // Save high score
      if (scoreRef.current > highScore) {
        setHighScore(scoreRef.current);
        localStorage.setItem('catTetrisHighScore', scoreRef.current.toString());
      }
    }
  }, [sfx, updateScore, updateLines, highScore]);

  // Keyboard controls
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'menu') {
        if (e.key === 'Enter') startGame();
        return;
      }
      if (gameStateRef.current === 'gameover') {
        if (e.key === 'Enter') startGame();
        return;
      }
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (gameStateRef.current === 'playing') setGameState('paused');
        else if (gameStateRef.current === 'paused') setGameState('playing');
        return;
      }
      if (gameStateRef.current !== 'playing') return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
          e.preventDefault();
          moveLeft();
          break;
        case 'ArrowRight':
        case 'd':
          e.preventDefault();
          moveRight();
          break;
        case 'ArrowDown':
        case 's':
          e.preventDefault();
          moveDown();
          break;
        case 'ArrowUp':
        case 'w':
          e.preventDefault();
          rotatePiece();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [startGame, moveLeft, moveRight, moveDown, rotatePiece, hardDrop]);

  // Touch controls
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      e.preventDefault();
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      const dt = Date.now() - touchStartRef.current.time;

      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 200) {
        // Tap = rotate
        rotatePiece();
      } else if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 30) moveRight();
        else if (dx < -30) moveLeft();
      } else {
        if (dy > 50) hardDrop();
        else if (dy < -30) rotatePiece();
      }
      touchStartRef.current = null;
    };

    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [moveLeft, moveRight, hardDrop, rotatePiece]);

  // Game loop & rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const SIDEBAR_W = CELL_SIZE * 5;
    const GAME_W = BOARD_WIDTH * CELL_SIZE;
    const TOTAL_W = GAME_W + SIDEBAR_W;
    const TOTAL_H = BOARD_HEIGHT * CELL_SIZE;

    canvas.width = TOTAL_W;
    canvas.height = TOTAL_H;

    const gameLoop = (time: number) => {
      animFrameRef.current = requestAnimationFrame(gameLoop);

      // Auto drop
      if (gameStateRef.current === 'playing') {
        const speed = getSpeed(difficultyRef.current, levelRef.current);
        if (time - lastDropRef.current > speed) {
          lastDropRef.current = time;
          const p = currentRef.current;
          const moved = { ...p, y: p.y + 1 };
          if (isValid(boardRef.current, moved)) {
            currentRef.current = moved;
          } else {
            lockPiece();
          }
        }
      }

      // Clear canvas
      ctx.fillStyle = '#1a1125';
      ctx.fillRect(0, 0, TOTAL_W, TOTAL_H);

      // Draw board background
      ctx.fillStyle = '#12091a';
      ctx.fillRect(0, 0, GAME_W, TOTAL_H);

      // Grid lines
      ctx.strokeStyle = '#2a1f35';
      ctx.lineWidth = 0.5;
      for (let x = 0; x <= BOARD_WIDTH; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL_SIZE, 0);
        ctx.lineTo(x * CELL_SIZE, TOTAL_H);
        ctx.stroke();
      }
      for (let y = 0; y <= BOARD_HEIGHT; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL_SIZE);
        ctx.lineTo(GAME_W, y * CELL_SIZE);
        ctx.stroke();
      }

      // Draw placed cells
      const board = boardRef.current;
      for (let r = 0; r < BOARD_HEIGHT; r++) {
        for (let c = 0; c < BOARD_WIDTH; c++) {
          const cell = board[r][c];
          if (cell) {
            drawCatCell(ctx, c * CELL_SIZE, r * CELL_SIZE, cell.cat);
          }
        }
      }

      if (gameStateRef.current === 'playing' || gameStateRef.current === 'paused') {
        const piece = currentRef.current;

        // Draw ghost
        if (gameStateRef.current === 'playing') {
          const ghostY = getGhostY(board, piece);
          for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
              if (piece.shape[r][c]) {
                drawCatCell(
                  ctx,
                  (piece.x + c) * CELL_SIZE,
                  (ghostY + r) * CELL_SIZE,
                  piece.cat,
                  true
                );
              }
            }
          }
        }

        // Draw current piece
        for (let r = 0; r < piece.shape.length; r++) {
          for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c]) {
              const px = (piece.x + c) * CELL_SIZE;
              const py = (piece.y + r) * CELL_SIZE;
              if (py >= 0) {
                drawCatCell(ctx, px, py, piece.cat);
              }
            }
          }
        }
      }

      // Board border
      ctx.strokeStyle = '#9b59b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, GAME_W, TOTAL_H);

      // Sidebar
      const sx = GAME_W + 10;
      ctx.fillStyle = '#e8d5f5';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('NEXT', sx, 20);

      // Next piece preview
      const next = nextRef.current;
      const previewSize = 20;
      const previewX = sx + 5;
      const previewY = 30;
      for (let r = 0; r < next.shape.length; r++) {
        for (let c = 0; c < next.shape[r].length; c++) {
          if (next.shape[r][c]) {
            drawCatCell(
              ctx,
              previewX + c * previewSize,
              previewY + r * previewSize,
              next.cat,
              false,
              previewSize
            );
          }
        }
      }

      // Stats
      ctx.fillStyle = '#e8d5f5';
      ctx.font = 'bold 13px monospace';
      const statsY = 140;
      ctx.fillText('SCORE', sx, statsY);
      ctx.fillStyle = '#f1c40f';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(scoreRef.current.toString(), sx, statsY + 20);

      ctx.fillStyle = '#e8d5f5';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('LEVEL', sx, statsY + 50);
      ctx.fillStyle = '#2ecc71';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(levelRef.current.toString(), sx, statsY + 70);

      ctx.fillStyle = '#e8d5f5';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('LINES', sx, statsY + 100);
      ctx.fillStyle = '#3498db';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(linesRef.current.toString(), sx, statsY + 120);

      ctx.fillStyle = '#e8d5f5';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('HIGH', sx, statsY + 150);
      ctx.fillStyle = '#e74c3c';
      ctx.font = 'bold 16px monospace';
      const hs = parseInt(localStorage.getItem('catTetrisHighScore') || '0', 10);
      ctx.fillText(Math.max(hs, scoreRef.current).toString(), sx, statsY + 170);

      ctx.fillStyle = '#9b8ab5';
      ctx.font = '10px monospace';
      ctx.fillText(difficultyRef.current.toUpperCase(), sx, statsY + 200);

      // Paused overlay
      if (gameStateRef.current === 'paused') {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, GAME_W, TOTAL_H);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', GAME_W / 2, TOTAL_H / 2 - 10);
        ctx.font = '14px monospace';
        ctx.fillText('Press P to resume', GAME_W / 2, TOTAL_H / 2 + 20);
        ctx.textAlign = 'left';
      }

      // Game over overlay
      if (gameStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, GAME_W, TOTAL_H);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', GAME_W / 2, TOTAL_H / 2 - 30);
        ctx.fillStyle = '#f1c40f';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`Score: ${scoreRef.current}`, GAME_W / 2, TOTAL_H / 2 + 5);
        ctx.fillStyle = '#fff';
        ctx.font = '13px monospace';
        ctx.fillText('Press ENTER to retry', GAME_W / 2, TOTAL_H / 2 + 35);
        ctx.textAlign = 'left';
      }
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [lockPiece]);

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      {/* Game Canvas */}
      <canvas
        ref={canvasRef}
        className="border-2 border-purple-700 rounded-lg shadow-2xl shadow-purple-900/50"
        style={{
          maxWidth: '100%',
          maxHeight: 'calc(100vh - 200px)',
          imageRendering: 'pixelated',
        }}
      />

      {/* Mobile Controls */}
      <div className="flex flex-col items-center gap-2 md:hidden w-full max-w-xs">
        <div className="flex justify-center">
          <button
            onTouchStart={(e) => { e.preventDefault(); rotatePiece(); }}
            className="w-14 h-14 bg-purple-700 text-white rounded-xl text-xl font-bold active:bg-purple-500 flex items-center justify-center"
          >
            ↻
          </button>
        </div>
        <div className="flex gap-3 items-center justify-center">
          <button
            onTouchStart={(e) => { e.preventDefault(); moveLeft(); }}
            className="w-14 h-14 bg-purple-700 text-white rounded-xl text-xl font-bold active:bg-purple-500 flex items-center justify-center"
          >
            ←
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); hardDrop(); }}
            className="w-14 h-14 bg-yellow-600 text-white rounded-xl text-sm font-bold active:bg-yellow-400 flex items-center justify-center"
          >
            DROP
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); moveRight(); }}
            className="w-14 h-14 bg-purple-700 text-white rounded-xl text-xl font-bold active:bg-purple-500 flex items-center justify-center"
          >
            →
          </button>
        </div>
        <div className="flex justify-center">
          <button
            onTouchStart={(e) => { e.preventDefault(); moveDown(); }}
            className="w-14 h-14 bg-purple-700 text-white rounded-xl text-xl font-bold active:bg-purple-500 flex items-center justify-center"
          >
            ↓
          </button>
        </div>
      </div>

      {/* Menu / Controls */}
      {gameState === 'menu' && (
        <div className="flex flex-col items-center gap-3 mt-2">
          <div className="flex gap-2">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  difficulty === d
                    ? 'bg-purple-600 text-white scale-105'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {d.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={startGame}
            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl text-lg font-bold hover:scale-105 transition-transform shadow-lg"
          >
            🐱 Start Game
          </button>
        </div>
      )}

      {gameState === 'gameover' && (
        <div className="flex flex-col items-center gap-3 mt-2">
          <div className="flex gap-2">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  difficulty === d
                    ? 'bg-purple-600 text-white scale-105'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {d.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={startGame}
            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl text-lg font-bold hover:scale-105 transition-transform shadow-lg"
          >
            🐱 Play Again
          </button>
        </div>
      )}

      {(gameState === 'playing' || gameState === 'paused') && (
        <div className="flex gap-3">
          <button
            onClick={() => setGameState(gameState === 'paused' ? 'playing' : 'paused')}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm font-bold hover:bg-gray-600"
          >
            {gameState === 'paused' ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button
            onClick={() => setSoundOn(!soundOn)}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm font-bold hover:bg-gray-600"
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
        </div>
      )}

      {/* Desktop keyboard guide */}
      <div className="hidden md:flex gap-4 text-xs text-gray-500 mt-1">
        <span>← → Move</span>
        <span>↑ Rotate</span>
        <span>↓ Soft Drop</span>
        <span>Space Hard Drop</span>
        <span>P Pause</span>
      </div>
    </div>
  );
}
