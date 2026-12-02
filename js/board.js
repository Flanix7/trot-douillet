import { COLORS, startIndex, entranceIndex, HOME_LEN } from "./rules.js";

/** [x, y] col, row — y=0 en haut. Grille 15×15. */
export const TRACK_CELLS = [
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
];

export const HOME_CELLS = [
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
];

export const STABLE_CELLS = [
  [[2, 11], [4, 11], [2, 13], [4, 13]],
  [[2, 2], [4, 2], [2, 4], [4, 4]],
  [[10, 2], [12, 2], [10, 4], [12, 4]],
  [[10, 11], [12, 11], [10, 13], [12, 13]],
];

export const YARDS = [
  { x: 0, y: 9, color: 0 },
  { x: 0, y: 0, color: 1 },
  { x: 9, y: 0, color: 2 },
  { x: 9, y: 9, color: 3 },
];

export function cellCenter(cell, unit = 100) {
  return { x: (cell[0] + 0.5) * unit, y: (cell[1] + 0.5) * unit };
}

export function coordFor(area, pos, colorIndex, unit = 100) {
  let cell;
  if (area === "stable") cell = STABLE_CELLS[colorIndex][pos];
  else if (area === "track") cell = TRACK_CELLS[pos];
  else cell = HOME_CELLS[colorIndex][Math.min(pos, HOME_LEN - 1)];
  return cellCenter(cell, unit);
}

export function horsePawnSvg(fill, dark, size = 64, opts = {}) {
  const blink = opts.blink ? 0.15 : 1;
  return `
    <g class="horse-pawn" ${opts.extra || ""}>
      <ellipse cx="40" cy="78" rx="20" ry="7" fill="rgba(70,40,30,0.18)"/>
      <path d="M24 30 L18 6 Q36 10 34 30Z" fill="${dark}"/>
      <path d="M50 28 L60 4 Q74 14 60 30Z" fill="${fill}" stroke="${dark}" stroke-width="2.2"/>
      <path d="M28 18 Q18 6 42 12 Q38 26 32 28" fill="${dark}"/>
      <circle cx="40" cy="44" r="26" fill="${fill}"/>
      <ellipse cx="40" cy="56" rx="17" ry="12" fill="${fill}"/>
      <circle cx="30" cy="42" r="6" fill="#fff"/>
      <circle cx="50" cy="42" r="6" fill="#fff"/>
      <circle cx="31.2" cy="43" r="${3.3 * blink}" fill="#2A201C"/>
      <circle cx="51.2" cy="43" r="${3.3 * blink}" fill="#2A201C"/>
      <circle cx="32.6" cy="41.4" r="1.3" fill="#fff"/>
      <circle cx="52.6" cy="41.4" r="1.3" fill="#fff"/>
      <ellipse cx="23" cy="52" rx="5.5" ry="3.2" fill="#F4A4A0" opacity="0.85"/>
      <ellipse cx="57" cy="52" rx="5.5" ry="3.2" fill="#F4A4A0" opacity="0.85"/>
      <path d="M33 58 Q40 66 47 58" fill="none" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="36" cy="56" r="1.3" fill="${dark}" opacity="0.4"/>
      <circle cx="44" cy="56" r="1.3" fill="${dark}" opacity="0.4"/>
    </g>`.trim();
}

export function logoMarkSvg() {
  return `
  <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Trot Douillet">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FBEFE2"/>
        <stop offset="55%" stop-color="#F3D7C6"/>
        <stop offset="100%" stop-color="#D9D0F0"/>
      </linearGradient>
      <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F0C4A8"/>
        <stop offset="100%" stop-color="#E08B6E"/>
      </linearGradient>
      <linearGradient id="blanket" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#C9B6F2"/>
        <stop offset="100%" stop-color="#8BA3E0"/>
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="114" fill="url(#sky)"/>
    <circle cx="400" cy="128" r="36" fill="#F6E7A8" opacity="0.9"/>
    <ellipse cx="256" cy="430" rx="150" ry="28" fill="rgba(90,50,40,0.12)"/>
    <!-- body -->
    <ellipse cx="250" cy="310" rx="128" ry="90" fill="url(#coat)"/>
    <!-- blanket -->
    <path d="M160 270 Q250 230 350 275 Q360 320 250 345 Q145 318 160 270Z" fill="url(#blanket)"/>
    <path d="M170 278 Q250 250 340 282" fill="none" stroke="#FBF4E8" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
    <!-- neck + head -->
    <path d="M300 250 Q360 200 390 230 Q400 270 340 290 Q300 280 300 250Z" fill="url(#coat)"/>
    <ellipse cx="400" cy="236" rx="52" ry="44" fill="url(#coat)"/>
    <ellipse cx="444" cy="242" rx="22" ry="16" fill="#E08B6E"/>
    <ellipse cx="456" cy="244" rx="7" ry="6" fill="#6B3E32"/>
    <!-- ears -->
    <path d="M368 200 L354 150 Q390 165 392 198Z" fill="#C45C52"/>
    <path d="M398 196 L408 148 Q438 168 422 204Z" fill="#E08B6E" stroke="#C45C52" stroke-width="3"/>
    <path d="M360 176 L348 200" fill="none" stroke="#8B4A40" stroke-width="4" stroke-linecap="round"/>
    <!-- sleepy eyes -->
    <path d="M392 228 Q406 236 420 228" fill="none" stroke="#2A201C" stroke-width="6" stroke-linecap="round"/>
    <path d="M428 226 Q436 230 442 226" fill="none" stroke="#2A201C" stroke-width="5" stroke-linecap="round"/>
    <path d="M400 222 Q406 214 416 220" fill="none" stroke="#2A201C" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="386" cy="246" rx="10" ry="6" fill="#F4A4A0" opacity="0.85"/>
    <path d="M438 250 Q448 256 438 260" fill="none" stroke="#6B3E32" stroke-width="3" stroke-linecap="round"/>
    <!-- front legs -->
    <path d="M200 370 Q196 420 210 430 Q226 422 224 370" fill="#C45C52"/>
    <path d="M260 375 Q258 426 274 434 Q290 424 286 372" fill="#C45C52"/>
    <ellipse cx="214" cy="430" rx="16" ry="8" fill="#6B3E32"/>
    <ellipse cx="278" cy="434" rx="16" ry="8" fill="#6B3E32"/>
    <!-- tail -->
    <path d="M130 300 Q70 250 80 330 Q100 360 150 340" fill="#C45C52"/>
    <!-- tiny die -->
    <g transform="translate(86 86) rotate(-12)">
      <rect x="0" y="0" width="70" height="70" rx="14" fill="#FFF9F0" stroke="#C4A484" stroke-width="4"/>
      <circle cx="20" cy="20" r="6" fill="#5B6FB3"/>
      <circle cx="50" cy="20" r="6" fill="#5B6FB3"/>
      <circle cx="35" cy="35" r="6" fill="#5B6FB3"/>
      <circle cx="20" cy="50" r="6" fill="#5B6FB3"/>
      <circle cx="50" cy="50" r="6" fill="#5B6FB3"/>
    </g>
  </svg>`;
}

const UNIT = 100;
const VB = 15 * UNIT;

function cellKey(area, pos, colorIndex) {
  return `${area}:${colorIndex ?? ""}:${pos}`;
}

export function buildBoardSvg(state, ui = {}) {
  const highlights = ui.highlights || []; // moves
  const destKeys = new Set(
    highlights.map((m) => cellKey(m.dest.area === "finished" ? "home" : m.dest.area, m.dest.pos, state.players[m.seat].colorIndex))
  );
  const pawnHi = new Set(highlights.map((m) => `${m.seat}-${m.pawnId}`));
  const moving = ui.moving; // {seat, pawnId, x, y}

  const parts = [];
  parts.push(`<svg class="board-svg" viewBox="-40 -40 ${VB + 80} ${VB + 80}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plateau">`);
  parts.push(`<defs>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#8A6A4A" flood-opacity="0.18"/>
    </filter>
    <linearGradient id="felt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EFE0C4"/>
      <stop offset="100%" stop-color="#E2CB9A"/>
    </linearGradient>
    <linearGradient id="grass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#CDE8C4"/>
      <stop offset="100%" stop-color="#A9D09A"/>
    </linearGradient>
    <clipPath id="boardclip"><rect x="0" y="0" width="${VB}" height="${VB}" rx="90"/></clipPath>
  </defs>`);

  // wood frame
  parts.push(`<rect x="-20" y="-20" width="${VB + 40}" height="${VB + 40}" rx="110" fill="#C4A484" filter="url(#soft)"/>`);
  parts.push(`<rect x="0" y="0" width="${VB}" height="${VB}" rx="90" fill="url(#felt)"/>`);

  // corner yards
  for (const y of YARDS) {
    const c = COLORS[y.color];
    const x = y.x * UNIT + 18;
    const yy = y.y * UNIT + 18;
    const s = 6 * UNIT - 36;
    parts.push(`<rect x="${x}" y="${yy}" width="${s}" height="${s}" rx="70" fill="${c.soft}" stroke="${c.fill}" stroke-width="8"/>`);
    // little stall roofs
    parts.push(`<text x="${x + s / 2}" y="${yy + 54}" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="28" font-weight="600" fill="${c.dark}">Écurie</text>`);
  }

  // path cells
  const startSet = new Set([0, 13, 26, 39]);
  TRACK_CELLS.forEach((cell, i) => {
    const x = cell[0] * UNIT + 8;
    const y = cell[1] * UNIT + 8;
    const isStart = startSet.has(i);
    const ci = isStart ? [0, 13, 26, 39].indexOf(i) : -1;
    const fill = isStart ? COLORS[ci].fill : "#FFF9F0";
    const stroke = isStart ? COLORS[ci].dark : "#E6D3B1";
    parts.push(`<rect class="path-cell" data-area="track" data-pos="${i}" x="${x}" y="${y}" width="${UNIT - 16}" height="${UNIT - 16}" rx="20" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`);
    if (isStart) {
      parts.push(`<circle cx="${x + (UNIT - 16) / 2}" cy="${y + (UNIT - 16) / 2}" r="14" fill="#FFF9F0" opacity="0.85"/>`);
    }
  });

  // home ladders
  HOME_CELLS.forEach((col, ci) => {
    const c = COLORS[ci];
    col.forEach((cell, i) => {
      const x = cell[0] * UNIT + 8;
      const y = cell[1] * UNIT + 8;
      const last = i === HOME_LEN - 1;
      parts.push(`<rect class="path-cell" data-area="home" data-color="${ci}" data-pos="${i}" x="${x}" y="${y}" width="${UNIT - 16}" height="${UNIT - 16}" rx="20" fill="${last ? c.dark : c.fill}" stroke="${c.dark}" stroke-width="4"/>`);
      parts.push(`<text x="${x + (UNIT - 16) / 2}" y="${y + 58}" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="36" font-weight="700" fill="#FFF9F0">${i + 1}</text>`);
    });
  });

  // coins du centre (hors piste) en pétales de couleur
  const petals = [
    { x: 6, y: 6, color: 1 },
    { x: 8, y: 6, color: 2 },
    { x: 6, y: 8, color: 0 },
    { x: 8, y: 8, color: 3 },
  ];
  for (const pet of petals) {
    const c = COLORS[pet.color];
    parts.push(`<rect x="${pet.x * UNIT + 10}" y="${pet.y * UNIT + 10}" width="${UNIT - 20}" height="${UNIT - 20}" rx="22" fill="${c.soft}" stroke="${c.fill}" stroke-width="4"/>`);
  }
  // centre restreint à (7,7) pour laisser visibles les cases 6
  parts.push(`<rect x="${7 * UNIT + 6}" y="${7 * UNIT + 6}" width="${UNIT - 12}" height="${UNIT - 12}" rx="28" fill="#FFF6EA" stroke="#C4A484" stroke-width="6"/>`);
  parts.push(`<g transform="translate(${7 * UNIT + 8}, ${7 * UNIT + 4}) scale(1.02)">
    <circle cx="40" cy="44" r="22" fill="#E08B6E"/>
    <path d="M28 34 L22 14 Q38 18 36 34Z" fill="#C45C52"/>
    <path d="M48 32 L58 12 Q70 22 56 36Z" fill="#E08B6E" stroke="#C45C52" stroke-width="1.5"/>
    <circle cx="32" cy="44" r="4.5" fill="#fff"/>
    <circle cx="48" cy="44" r="4.5" fill="#fff"/>
    <circle cx="33" cy="45" r="2.4" fill="#2A201C"/>
    <circle cx="49" cy="45" r="2.4" fill="#2A201C"/>
    <path d="M34 56 Q40 62 46 56" fill="none" stroke="#6B3E32" stroke-width="2" stroke-linecap="round"/>
  </g>`);

  // destination highlights
  for (const m of highlights) {
    const area = m.dest.area === "finished" ? "home" : m.dest.area;
    const ci = state.players[m.seat].colorIndex;
    const { x, y } = coordFor(area, m.dest.pos, ci, UNIT);
    parts.push(`<circle class="dest-glow" cx="${x}" cy="${y}" r="38" fill="none" stroke="#F6F0A8" stroke-width="8"/>`);
  }

  // stable pads
  STABLE_CELLS.forEach((cells, ci) => {
    const c = COLORS[ci];
    cells.forEach((cell, i) => {
      const x = cell[0] * UNIT + 16;
      const y = cell[1] * UNIT + 16;
      parts.push(`<rect x="${x}" y="${y}" width="${UNIT - 32}" height="${UNIT - 32}" rx="18" fill="#FFF9F0" stroke="${c.fill}" stroke-width="3"/>`);
    });
  });

  // pawns
  const pawns = [];
  for (const p of state.players) {
    for (const pawn of p.pawns) {
      const movingThis = moving && moving.seat === p.seat && moving.pawnId === pawn.id;
      let x, y;
      if (movingThis) {
        x = moving.x;
        y = moving.y;
      } else {
        const c = coordFor(pawn.area === "finished" ? "home" : pawn.area, pawn.pos, p.colorIndex, UNIT);
        x = c.x;
        y = c.y;
      }
      // slight offset if several on finish
      if (!movingThis && (pawn.area === "finished" || (pawn.area === "home" && pawn.pos === HOME_LEN - 1))) {
        const others = p.pawns.filter((q) => q.area === "home" && q.pos === HOME_LEN - 1 && q.id < pawn.id).length;
        x += (others % 2) * 14 - 6;
        y += Math.floor(others / 2) * 12 - 6;
      }
      pawns.push({ p, pawn, x, y, z: y });
    }
  }
  pawns.sort((a, b) => a.z - b.z);
  for (const { p, pawn, x, y } of pawns) {
    const c = COLORS[p.colorIndex];
    const hi = pawnHi.has(`${p.seat}-${pawn.id}`);
    const scale = hi ? 1.06 : 0.96;
    parts.push(`<g class="pawn ${hi ? "legal" : ""}" data-seat="${p.seat}" data-pawn="${pawn.id}" transform="translate(${x - 40}, ${y - 50}) scale(${scale})" style="transform-box: fill-box; transform-origin: 40px 50px;">
      ${horsePawnSvg(c.fill, c.dark, 80)}
    </g>`);
  }

  parts.push(`</svg>`);
  return parts.join("\n");
}
