import { Chess } from "chess.js";

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from white's perspective (a8=0, h1=63)
const PST: Record<string, number[]> = {
  p: [
    0,   0,   0,   0,   0,   0,   0,   0,
    50,  50,  50,  50,  50,  50,  50,  50,
    10,  10,  20,  30,  30,  20,  10,  10,
    5,   5,   10,  25,  25,  10,  5,   5,
    0,   0,   0,   20,  20,  0,   0,   0,
    5,   -5,  -10, 0,   0,   -10, -5,  5,
    5,   10,  10,  -20, -20, 10,  10,  5,
    0,   0,   0,   0,   0,   0,   0,   0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0,   0,   0,   0,   -20, -40,
    -30, 0,   10,  15,  15,  10,  0,   -30,
    -30, 5,   15,  20,  20,  15,  5,   -30,
    -30, 0,   15,  20,  20,  15,  0,   -30,
    -30, 5,   10,  15,  15,  10,  5,   -30,
    -40, -20, 0,   5,   5,   0,   -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0,   0,   0,   0,   0,   0,   -10,
    -10, 0,   10,  10,  10,  10,  0,   -10,
    -10, 5,   5,   10,  10,  5,   5,   -10,
    -10, 0,   5,   10,  10,  5,   0,   -10,
    -10, 10,  10,  5,   5,   10,  10,  -10,
    -10, 5,   0,   0,   0,   0,   5,   -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0,   0,   0,   0,   0,   0,   0,   0,
    5,   10,  10,  10,  10,  10,  10,  5,
    -5,  0,   0,   0,   0,   0,   0,   -5,
    -5,  0,   0,   0,   0,   0,   0,   -5,
    -5,  0,   0,   0,   0,   0,   0,   -5,
    -5,  0,   0,   0,   0,   0,   0,   -5,
    -5,  0,   0,   0,   0,   0,   0,   -5,
    0,   0,   0,   5,   5,   0,   0,   0,
  ],
  q: [
    -20, -10, -10, -5,  -5,  -10, -10, -20,
    -10, 0,   0,   0,   0,   0,   0,   -10,
    -10, 0,   5,   5,   5,   5,   0,   -10,
    -5,  0,   5,   5,   5,   5,   0,   -5,
    0,   0,   5,   5,   5,   5,   0,   -5,
    -10, 5,   5,   5,   5,   5,   0,   -10,
    -10, 0,   5,   0,   0,   0,   0,   -10,
    -20, -10, -10, -5,  -5,  -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20,  20,  0,   0,   0,   0,   20,  20,
    20,  30,  10,  0,   0,   10,  30,  20,
  ],
};

function evaluatePosition(chess: Chess): number {
  const board = chess.board();
  let score = 0;

  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const piece = board[rank][file];
      if (piece === null) continue;

      const type = piece.type;
      const index = piece.color === "w" ? rank * 8 + file : (7 - rank) * 8 + (7 - file);
      const value = PIECE_VALUES[type] + (PST[type]?.[index] ?? 0);
      score += piece.color === "w" ? value : -value;
    }
  }

  // Mobility bonus
  const tempTurn = chess.turn();
  // @ts-expect-error – accessing internal state briefly
  chess._turn = "w";
  const whiteMoves = chess.moves().length;
  // @ts-expect-error - chess.js turn is private; restored immediately for mobility count.
  chess._turn = "b";
  const blackMoves = chess.moves().length;
  // @ts-expect-error - chess.js turn is private; restored immediately for mobility count.
  chess._turn = tempTurn;
  score += (whiteMoves - blackMoves) * 5;

  return chess.turn() === "w" ? score : -score;
}

function orderMoves(moves: Array<{ lan: string; captured?: string; san: string }>): Array<{ lan: string; captured?: string; san: string }> {
  return moves.slice().sort((a, b) => {
    // Captures first (MVV-LVA)
    const aCapture = a.captured ? PIECE_VALUES[a.captured] : 0;
    const bCapture = b.captured ? PIECE_VALUES[b.captured] : 0;
    if (bCapture !== aCapture) return bCapture - aCapture;

    // Checks next
    const aCheck = a.san.includes("+") || a.san.includes("#") ? 1 : 0;
    const bCheck = b.san.includes("+") || b.san.includes("#") ? 1 : 0;
    return bCheck - aCheck;
  });
}

function quiescence(chess: Chess, alpha: number, beta: number, depth: number): number {
  const standPat = evaluatePosition(chess);
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;
  if (depth <= 0) return standPat;

  const moves = chess.moves({ verbose: true }) as Array<{
    lan: string;
    captured?: string;
    san: string;
  }>;
  const captures = moves.filter((m) => m.captured !== undefined);

  for (const move of captures) {
    chess.move(move.lan);
    const score = -quiescence(chess, -beta, -alpha, depth - 1);
    chess.undo();

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (chess.isCheckmate()) return -99999 + (10 - depth) * 1000;
  if (chess.isDraw()) return 0;
  if (depth <= 0) return quiescence(chess, alpha, beta, 4);

  const moves = orderMoves(chess.moves({ verbose: true }) as Array<{
    lan: string;
    captured?: string;
    san: string;
  }>);

  for (const move of moves) {
    chess.move(move.lan);
    const score = -negamax(chess, depth - 1, -beta, -alpha);
    chess.undo();

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

export function chooseMinimaxMove(fen: string, depth = 2): string | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }) as Array<{
    lan: string;
    captured?: string;
    san: string;
  }>);

  if (moves.length === 0) return null;

  let bestMove = moves[0].lan;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const move of moves) {
    chess.move(move.lan);
    const score = -negamax(chess, depth - 1, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
    chess.undo();

    if (score > bestScore) {
      bestScore = score;
      bestMove = move.lan;
    }
  }

  return bestMove;
}
