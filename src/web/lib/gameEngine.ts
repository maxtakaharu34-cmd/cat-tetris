// Cat Tetris Game Engine

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
export const CELL_SIZE = 28;

export type CatType = 'orange' | 'black' | 'white' | 'gray' | 'calico' | 'siamese' | 'tuxedo';

export const CAT_COLORS: Record<CatType, { body: string; accent: string; eyes: string }> = {
  orange:  { body: '#F4A460', accent: '#E8891C', eyes: '#2E8B57' },
  black:   { body: '#3A3A3A', accent: '#1A1A1A', eyes: '#FFD700' },
  white:   { body: '#F0F0F0', accent: '#D0D0D0', eyes: '#4169E1' },
  gray:    { body: '#9E9E9E', accent: '#757575', eyes: '#90EE90' },
  calico:  { body: '#F5DEB3', accent: '#D2691E', eyes: '#8B4513' },
  siamese: { body: '#F5E6D3', accent: '#8B7355', eyes: '#00CED1' },
  tuxedo:  { body: '#2F2F2F', accent: '#F5F5F5', eyes: '#FFD700' },
};

export const ALL_CATS: CatType[] = ['orange', 'black', 'white', 'gray', 'calico', 'siamese', 'tuxedo'];

// Tetromino shapes (each cat type maps to a shape)
export const SHAPES: number[][][] = [
  // I-piece
  [[1, 1, 1, 1]],
  // O-piece
  [[1, 1], [1, 1]],
  // T-piece
  [[0, 1, 0], [1, 1, 1]],
  // S-piece
  [[0, 1, 1], [1, 1, 0]],
  // Z-piece
  [[1, 1, 0], [0, 1, 1]],
  // L-piece
  [[1, 0], [1, 0], [1, 1]],
  // J-piece
  [[0, 1], [0, 1], [1, 1]],
];

export interface Piece {
  shape: number[][];
  cat: CatType;
  x: number;
  y: number;
}

export interface Cell {
  cat: CatType;
}

export type Board = (Cell | null)[][];

export type Difficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTY_SPEEDS: Record<Difficulty, { base: number; min: number; decrement: number }> = {
  easy:   { base: 1000, min: 300, decrement: 30 },
  normal: { base: 700,  min: 150, decrement: 40 },
  hard:   { base: 450,  min: 80,  decrement: 50 },
};

export function createBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => null)
  );
}

export function randomPiece(): Piece {
  const shapeIdx = Math.floor(Math.random() * SHAPES.length);
  const catIdx = Math.floor(Math.random() * ALL_CATS.length);
  const shape = SHAPES[shapeIdx].map(row => [...row]);
  return {
    shape,
    cat: ALL_CATS[catIdx],
    x: Math.floor((BOARD_WIDTH - shape[0].length) / 2),
    y: 0,
  };
}

export function rotate(shape: number[][]): number[][] {
  const rows = shape.length;
  const cols = shape[0].length;
  const rotated: number[][] = [];
  for (let c = 0; c < cols; c++) {
    const newRow: number[] = [];
    for (let r = rows - 1; r >= 0; r--) {
      newRow.push(shape[r][c]);
    }
    rotated.push(newRow);
  }
  return rotated;
}

export function isValid(board: Board, piece: Piece): boolean {
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c]) {
        const newX = piece.x + c;
        const newY = piece.y + r;
        if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) return false;
        if (newY < 0) continue;
        if (board[newY][newX]) return false;
      }
    }
  }
  return true;
}

export function placePiece(board: Board, piece: Piece): Board {
  const newBoard = board.map(row => [...row]);
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c]) {
        const x = piece.x + c;
        const y = piece.y + r;
        if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
          newBoard[y][x] = { cat: piece.cat };
        }
      }
    }
  }
  return newBoard;
}

export function clearLines(board: Board): { board: Board; linesCleared: number } {
  const newBoard = board.filter(row => row.some(cell => cell === null));
  const linesCleared = BOARD_HEIGHT - newBoard.length;
  while (newBoard.length < BOARD_HEIGHT) {
    newBoard.unshift(Array.from({ length: BOARD_WIDTH }, () => null));
  }
  return { board: newBoard, linesCleared };
}

export function calculateScore(linesCleared: number, level: number): number {
  const lineScores = [0, 100, 300, 500, 800];
  return (lineScores[linesCleared] || 0) * (level + 1);
}

export function getLevel(totalLines: number): number {
  return Math.floor(totalLines / 10);
}

export function getSpeed(difficulty: Difficulty, level: number): number {
  const { base, min, decrement } = DIFFICULTY_SPEEDS[difficulty];
  return Math.max(min, base - level * decrement);
}

export function getGhostY(board: Board, piece: Piece): number {
  let ghostY = piece.y;
  while (isValid(board, { ...piece, y: ghostY + 1 })) {
    ghostY++;
  }
  return ghostY;
}
