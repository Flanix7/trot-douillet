import { legalMoves, finishedCount, startIndex, entranceIndex, stepsOnTrackToEntrance, PAWNS_PER, HOME_LEN } from "./rules.js";

export function chooseMove(state, die, level, rng = Math.random) {
  const moves = legalMoves(state, die);
  if (!moves.length) return null;
  if (level === "ai-easy") {
    // Parfois un choix un peu naïf : ignore une capture ou une sortie
    if (rng() < 0.35) {
      const bland = moves.filter((m) => !m.dest.capture && m.type !== "exit" && !m.dest.finished);
      if (bland.length) return bland[Math.floor(rng() * bland.length)];
    }
    return moves[Math.floor(rng() * moves.length)];
  }
  // ai-normal : score heuristique
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const s = scoreMove(state, m, rng);
    if (s > bestScore) {
      bestScore = s;
      best = m;
    }
  }
  return best;
}

function scoreMove(state, move, rng) {
  let s = rng() * 2;
  if (move.dest.finished) s += 200;
  if (move.dest.capture) s += 120;
  if (move.type === "exit") s += 70;
  const player = state.players[move.seat];
  const out = player.pawns.filter((p) => p.area !== "stable" && !isDone(p)).length;
  if (move.type === "exit" && out === 0) s += 20;
  if (move.dest.area === "home") s += 40 + move.dest.pos * 8;
  if (move.from.area === "track" && move.dest.area === "home") s += 50;
  if (move.from.area === "track") {
    const ci = player.colorIndex;
    const closer = stepsOnTrackToEntrance(ci, move.from.pos) - (move.dest.area === "track" ? stepsOnTrackToEntrance(ci, move.dest.pos) : 0);
    s += closer;
    // Débloque la case de départ
    if (move.from.pos === startIndex(ci)) s += 15;
  }
  // Préférer le cheval le plus avancé
  if (move.from.area === "home") s += 10 + move.from.pos * 5;
  return s;
}

function isDone(p) {
  return p.area === "finished" || (p.area === "home" && p.pos === HOME_LEN - 1);
}

export function thinkDelay(level) {
  return level === "ai-easy" ? 450 : 700;
}
