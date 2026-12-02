/**
 * Trot Douillet — règles du jeu des petits chevaux
 * Variante française courante, choix documentés dans docs/RULES.md
 */
export const VERSION = "1.0.0";
export const BUILD = 1;
export const APP_ID = "trot-douillet";
export const SAVE_KEY = "trot-douillet-save-v1";
export const SETTINGS_KEY = "trot-douillet-settings-v1";

export const COLORS = [
  {
    id: "peche",
    name: "Pêche",
    fill: "#E8897A",
    dark: "#C45C52",
    soft: "#F8D4CC",
    start: 0,
  },
  {
    id: "menthe",
    name: "Menthe",
    fill: "#6DBFA0",
    dark: "#3E8F74",
    soft: "#CDE8DC",
    start: 13,
  },
  {
    id: "miel",
    name: "Miel",
    fill: "#E8C36A",
    dark: "#C4922E",
    soft: "#F6E4B8",
    start: 26,
  },
  {
    id: "lavande",
    name: "Lavande",
    fill: "#8BA3E0",
    dark: "#5B6FB3",
    soft: "#D4DCF3",
    start: 39,
  },
];

export const TRACK_LEN = 52;
export const HOME_LEN = 6;
export const PAWNS_PER = 4;
export const MAX_CONSECUTIVE_SIX = 3;

/** À 2 joueurs : couleurs opposées (Pêche vs Miel). */
export function colorIndexesForCount(n) {
  if (n === 2) return [0, 2];
  if (n === 3) return [0, 1, 2];
  return [0, 1, 2, 3];
}

export function startIndex(colorIndex) {
  return COLORS[colorIndex].start;
}

export function entranceIndex(colorIndex) {
  return (startIndex(colorIndex) + TRACK_LEN - 1) % TRACK_LEN;
}

export function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * @param {object} config
 * @param {{type: "human"|"ai-easy"|"ai-normal", name: string}[]} config.seats
 */
export function createGame(config) {
  const seats = config.seats;
  if (seats.length < 2 || seats.length > 4) {
    throw new Error("Il faut 2 à 4 joueurs");
  }
  const colorIdx = colorIndexesForCount(seats.length);
  const players = seats.map((seat, i) => ({
    seat: i,
    colorIndex: colorIdx[i],
    colorId: COLORS[colorIdx[i]].id,
    name: (seat.name || COLORS[colorIdx[i]].name).trim(),
    type: seat.type || "human",
    pawns: Array.from({ length: PAWNS_PER }, (_, k) => ({
      id: k,
      area: "stable",
      pos: k,
    })),
  }));

  return {
    version: VERSION,
    players,
    current: 0,
    phase: "roll", // roll | move | between | won
    die: null,
    consecutiveSixes: 0,
    winner: null,
    turnCount: 1,
    lastEvent: null,
    log: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function currentPlayer(state) {
  return state.players[state.current];
}

export function pawnAt(state, area, pos, ignore) {
  for (const p of state.players) {
    for (const pawn of p.pawns) {
      if (ignore && ignore.player === p.seat && ignore.pawn === pawn.id) continue;
      if (pawn.area === area && pawn.pos === pos) {
        return { player: p.seat, pawn: pawn.id, colorIndex: p.colorIndex };
      }
    }
  }
  return null;
}

function isArrivedOcc(state, occ) {
  const pawn = state.players[occ.player].pawns[occ.pawn];
  return pawn.area === "finished" || (pawn.area === "home" && pawn.pos === HOME_LEN - 1);
}

export function isOwnStart(colorIndex, trackPos) {
  return trackPos === startIndex(colorIndex);
}

export function stepsOnTrackToEntrance(colorIndex, trackPos) {
  const ent = entranceIndex(colorIndex);
  return (ent - trackPos + TRACK_LEN) % TRACK_LEN;
}

/**
 * Calcule la destination d'un cheval pour un score donné, ou null si illégal.
 */
export function destinationFor(state, seat, pawnId, die) {
  const player = state.players[seat];
  const pawn = player.pawns[pawnId];
  const ci = player.colorIndex;

  if (pawn.area === "finished" || (pawn.area === "home" && pawn.pos === HOME_LEN - 1)) {
    return null;
  }

  if (pawn.area === "stable") {
    if (die !== 6) return null;
    const start = startIndex(ci);
    const occ = pawnAt(state, "track", start, { player: seat, pawn: pawnId });
    if (occ) {
      if (occ.player === seat) return null;
      const occCi = state.players[occ.player].colorIndex;
      if (isOwnStart(occCi, start)) return null; // refuge de l'adversaire
      return { area: "track", pos: start, capture: occ };
    }
    return { area: "track", pos: start, capture: null };
  }

  if (pawn.area === "home") {
    const dest = pawn.pos + die;
    if (dest >= HOME_LEN) return null;
    const finished = dest === HOME_LEN - 1;
    // La case 6 (arrivée) accueille les 4 chevaux. Les autres cases de l'échelle restent uniques.
    if (!finished) {
      const occ = pawnAt(state, "home", dest, { player: seat, pawn: pawnId });
      if (occ && occ.player === seat && occ.pos !== HOME_LEN - 1) return null;
      if (occ && !isArrivedOcc(state, occ)) return null;
    }
    return { area: finished ? "finished" : "home", pos: dest, capture: null, finished };
  }

  // track
  const toEnt = stepsOnTrackToEntrance(ci, pawn.pos);
  if (die <= toEnt) {
    const destPos = (pawn.pos + die) % TRACK_LEN;
    const occ = pawnAt(state, "track", destPos, { player: seat, pawn: pawnId });
    if (occ) {
      if (occ.player === seat) return null;
      const occCi = state.players[occ.player].colorIndex;
      if (isOwnStart(occCi, destPos)) return null;
      return { area: "track", pos: destPos, capture: occ };
    }
    return { area: "track", pos: destPos, capture: null };
  }

  // entre dans l'échelle : le pas suivant l'entrée est la case 1 (pos 0)
  const homePos = die - toEnt - 1;
  if (homePos >= HOME_LEN) return null;
  const finished = homePos === HOME_LEN - 1;
  if (!finished) {
    const occ = pawnAt(state, "home", homePos, { player: seat, pawn: pawnId });
    if (occ && !isArrivedOcc(state, occ)) return null;
  }
  return { area: finished ? "finished" : "home", pos: homePos, capture: null, finished };
}

export function legalMoves(state, die) {
  if (die == null) return [];
  const seat = state.current;
  const moves = [];
  const player = state.players[seat];
  for (const pawn of player.pawns) {
    const dest = destinationFor(state, seat, pawn.id, die);
    if (dest) {
      moves.push({
        type: pawn.area === "stable" ? "exit" : "advance",
        seat,
        pawnId: pawn.id,
        from: { area: pawn.area, pos: pawn.pos },
        dest,
      });
    }
  }
  return moves;
}

export function finishedCount(player) {
  return player.pawns.filter(
    (p) => p.area === "finished" || (p.area === "home" && p.pos === HOME_LEN - 1)
  ).length;
}

export function applyMove(state, move) {
  const next = clone(state);
  const player = next.players[move.seat];
  const pawn = player.pawns[move.pawnId];
  const events = [];

  if (move.dest.capture) {
    const cap = move.dest.capture;
    const victim = next.players[cap.player].pawns[cap.pawn];
    const stall = firstFreeStall(next.players[cap.player]);
    victim.area = "stable";
    victim.pos = stall;
    events.push({
      type: "capture",
      by: move.seat,
      victim: cap,
    });
  }

  const wasExit = pawn.area === "stable";
  pawn.area = move.dest.area === "finished" ? "home" : move.dest.area;
  pawn.pos = move.dest.pos;
  if (move.dest.finished || move.dest.area === "finished") {
    pawn.area = "home";
    pawn.pos = HOME_LEN - 1;
    events.push({ type: "arrive", seat: move.seat, pawnId: move.pawnId });
  } else if (wasExit) {
    events.push({ type: "exit", seat: move.seat, pawnId: move.pawnId });
  } else {
    events.push({
      type: "move",
      seat: move.seat,
      pawnId: move.pawnId,
      from: move.from,
      to: { area: pawn.area, pos: pawn.pos },
    });
  }

  if (finishedCount(player) === PAWNS_PER) {
    next.phase = "won";
    next.winner = move.seat;
    events.push({ type: "win", seat: move.seat });
  }

  next.lastEvent = events;
  next.updatedAt = Date.now();
  return { state: next, events };
}

function firstFreeStall(player) {
  const used = new Set(player.pawns.filter((p) => p.area === "stable").map((p) => p.pos));
  for (let i = 0; i < PAWNS_PER; i++) if (!used.has(i)) return i;
  return 0;
}

export function afterMoveTurn(state, die) {
  const next = clone(state);
  if (next.phase === "won") return next;
  const extra = die === 6 && next.consecutiveSixes < MAX_CONSECUTIVE_SIX;
  if (extra) {
    next.phase = "roll";
    next.die = null;
    return next;
  }
  return advanceTurn(next);
}

export function advanceTurn(state) {
  const next = clone(state);
  const n = next.players.length;
  next.current = (next.current + 1) % n;
  next.phase = "roll";
  next.die = null;
  next.consecutiveSixes = 0;
  next.turnCount += 1;
  next.updatedAt = Date.now();
  return next;
}

/**
 * Enregistre le lancer. Retourne le nouvel état.
 * Si c'est le 3e 6, le lancer reste jouable mais n'accordera pas de relance
 * (géré dans afterMoveTurn via consecutiveSixes === 3).
 */
export function applyRoll(state, die) {
  const next = clone(state);
  next.die = die;
  if (die === 6) next.consecutiveSixes += 1;
  else next.consecutiveSixes = 0;
  const moves = legalMoves(next, die);
  if (moves.length === 0) {
    const extra = die === 6 && next.consecutiveSixes < MAX_CONSECUTIVE_SIX;
    if (extra) {
      next.phase = "roll";
      next.die = null;
      next.lastEvent = [{ type: "no-move-reroll", die }];
    } else {
      const after = advanceTurn(next);
      after.lastEvent = [{ type: "no-move", die }];
      after.die = null;
      return after;
    }
  } else {
    next.phase = "move";
    next.lastEvent = [{ type: "rolled", die }];
  }
  next.updatedAt = Date.now();
  return next;
}

export function rollDie(rng = Math.random) {
  return 1 + Math.floor(rng() * 6);
}

export function isFinishedPawn(pawn) {
  return pawn.area === "finished" || (pawn.area === "home" && pawn.pos === HOME_LEN - 1);
}

/** Chemin visuel case par case (pour l'animation). */
export function stepPath(from, dest, colorIndex, die) {
  const path = [];
  if (from.area === "stable") {
    path.push({ area: "track", pos: startIndex(colorIndex) });
    return path;
  }
  if (from.area === "home" || from.area === "finished") {
    for (let p = from.pos + 1; p <= dest.pos; p++) {
      path.push({ area: p === HOME_LEN - 1 && dest.area === "finished" ? "home" : (p >= HOME_LEN ? "home" : "home"), pos: Math.min(p, HOME_LEN - 1) });
    }
    return path;
  }
  // track -> track or home
  let pos = from.pos;
  const ent = entranceIndex(colorIndex);
  for (let i = 0; i < die; i++) {
    if (pos === ent && from.area === "track") {
      // next steps are home
      const homePos = i; // will increment
      // actually this step enters home at 0
      let hp = 0;
      const remaining = die - i;
      for (let k = 0; k < remaining; k++) {
        path.push({ area: "home", pos: hp });
        hp += 1;
      }
      return path;
    }
    pos = (pos + 1) % TRACK_LEN;
    path.push({ area: "track", pos });
    if (pos === ent && i < die - 1) {
      // following iterations handled at loop start... but pos is now ent,
      // next i will enter home. Good.
    }
  }
  return path;
}
