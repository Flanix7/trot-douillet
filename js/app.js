import {
  VERSION, SAVE_KEY, SETTINGS_KEY, COLORS, HOME_LEN, PAWNS_PER,
  createGame, legalMoves, applyMove, applyRoll, afterMoveTurn,
  currentPlayer, rollDie, finishedCount, isFinishedPawn, stepPath, clone,
} from "./rules.js";
import { buildBoardSvg, logoMarkSvg, coordFor } from "./board.js";
import { chooseMove, thinkDelay } from "./ai.js";
import { setMusic, setSound, unlockAudio, sfx, isMusicOn, isSoundOn } from "./audio.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let state = null;
let settings = loadSettings();
let highlights = [];
let busy = false;
let lastHumanSeat = null;
const shot = new URLSearchParams(location.search).get("shot");

const RULES_HTML = `
  <h3>Le but</h3>
  <p>Sois le premier à ramener tes 4 chevaux dans l'échelle colorée, jusqu'à la case 6.</p>
  <h3>Comment jouer</h3>
  <ol>
    <li>À tour de rôle, lance le dé à 6 faces.</li>
    <li>Il te faut un <strong>6 pour sortir</strong> un cheval de l'écurie. Le 6 sert à sortir : le cheval est posé sur ta case de départ colorée (il n'avance pas de 6 cases de plus).</li>
    <li>Un <strong>6 te donne le droit de relancer</strong>, que tu sortes un cheval ou que tu en déplaces un déjà sorti.</li>
    <li>Si tu fais <strong>trois 6 d'affilée</strong>, le troisième se joue normalement mais tu ne relances pas (pour éviter que le tour n'en finisse plus).</li>
    <li>Si tu t'arrêtes pile sur un cheval adverse, tu le <strong>renvoies à l'écurie</strong>.</li>
    <li>Ta case de départ est un <strong>refuge</strong> : un adversaire ne peut pas s'y arrêter si l'un de tes chevaux s'y trouve déjà, et on ne peut pas t'y capturer.</li>
    <li>Une seule pièce par case, sauf l'arrivée (la case 6) qui accueille tes 4 chevaux. Tu ne peux pas te poser sur l'un de tes propres chevaux.</li>
    <li>Tu peux <strong>passer au-dessus</strong> d'un cheval (le tien ou celui d'un autre) sans le capturer : seule l'arrivée pile sur la case compte.</li>
    <li>Après un tour complet du plateau, ton cheval entre dans <strong>l'échelle 1 à 6</strong>. Il te faut un score <strong>exact</strong> pour avancer et pour arriver sur la 6.</li>
    <li>Si aucun coup n'est possible, tu passes ton tour (sauf si tu as fait un 6, tu relances alors, dans la limite des trois 6).</li>
  </ol>
  <p class="muted">C'est la variante française courante du jeu des petits chevaux, avec quelques choix précisés pour lever les ambiguïtés des règles « maison ». Tout est détaillé dans les crédits du jeu.</p>
`;

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { music: true, sound: true, ...JSON.parse(raw) };
  } catch {}
  return { music: true, sound: true };
}
function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
function saveGame() {
  if (!state) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const g = JSON.parse(raw);
    if (g && g.players && g.phase) return g;
  } catch {}
  return null;
}
function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

function show(id) {
  $$(".screen").forEach((s) => s.classList.remove("active"));
  const el = $("#screen-" + id);
  if (el) el.classList.add("active");
  if (id !== "game") {
    $("#overlay-menu").classList.remove("show");
    $("#overlay-pass").classList.remove("show");
  }
}

function setupDiceFaces() {
  const layouts = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  };
  $$(".face").forEach((face) => {
    const n = +face.dataset.n;
    const box = face.querySelector(".pips");
    box.innerHTML = layouts[n].map(([x, y]) => `<span class="pip" style="left:${x - 10}%;top:${y - 10}%"></span>`).join("");
  });
}

const DIE_ROT = {
  1: "rotateX(0deg) rotateY(0deg)",
  2: "rotateX(0deg) rotateY(180deg)",
  3: "rotateX(0deg) rotateY(90deg)",
  4: "rotateX(0deg) rotateY(-90deg)",
  5: "rotateX(-90deg) rotateY(0deg)",
  6: "rotateX(90deg) rotateY(0deg)",
};

function setDieFace(n, animate = false) {
  const cube = $("#die-cube");
  if (animate) {
    cube.classList.add("rolling");
    setTimeout(() => {
      cube.classList.remove("rolling");
      cube.style.transform = DIE_ROT[n];
    }, 700);
  } else {
    cube.style.transform = DIE_ROT[n];
  }
}

/* ---------- setup seats ---------- */
let playerCount = 2;
function colorPlan(n) {
  if (n === 2) return [COLORS[0], COLORS[2]];
  if (n === 3) return [COLORS[0], COLORS[1], COLORS[2]];
  return COLORS.slice();
}
function defaultSeats(n) {
  return colorPlan(n).map((c, i) => ({
    name: c.name,
    type: i === 0 ? "human" : "ai-normal",
  }));
}
let seats = defaultSeats(2);

function renderSeats() {
  const colors = colorPlan(playerCount);
  if (seats.length !== playerCount) seats = defaultSeats(playerCount);
  $("#seats").innerHTML = seats.map((s, i) => `
    <div class="seat">
      <div class="swatch" style="background:${colors[i].fill};grid-row:span 2"></div>
      <div>
        <input type="text" maxlength="16" value="${escapeHtml(s.name)}" data-seat-name="${i}" aria-label="Nom du joueur ${i + 1}" />
      </div>
      <select data-seat-type="${i}" aria-label="Type du joueur ${i + 1}">
        <option value="human" ${s.type === "human" ? "selected" : ""}>Humain (à tour de rôle)</option>
        <option value="ai-easy" ${s.type === "ai-easy" ? "selected" : ""}>Ordinateur — facile</option>
        <option value="ai-normal" ${s.type === "ai-normal" ? "selected" : ""}>Ordinateur — normal</option>
      </select>
    </div>
  `).join("");
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function readSeatsFromDom() {
  seats.forEach((s, i) => {
    const name = $(`[data-seat-name="${i}"]`);
    const type = $(`[data-seat-type="${i}"]`);
    if (name) s.name = name.value.trim() || colorPlan(playerCount)[i].name;
    if (type) s.type = type.value;
  });
}

/* ---------- render game ---------- */
function colorOf(player) {
  return COLORS[player.colorIndex];
}

function renderBoard(moving) {
  $("#board").innerHTML = buildBoardSvg(state, { highlights, moving });
  $$("#board .pawn.legal").forEach((g) => {
    g.addEventListener("click", () => {
      const seat = +g.dataset.seat;
      const pawnId = +g.dataset.pawn;
      const move = highlights.find((m) => m.seat === seat && m.pawnId === pawnId);
      if (move) pickMove(move);
    });
  });
}

function renderStrip() {
  $("#strip").style.setProperty("--seats", state.players.length);
  $("#strip").innerHTML = state.players.map((p, i) => {
    const c = colorOf(p);
    const done = finishedCount(p);
    const icons = "♞".repeat(done) + "♡".repeat(PAWNS_PER - done);
    const kind = p.type === "human" ? "" : " · IA";
    return `<div class="mini ${i === state.current ? "on" : ""}" style="border-top:3px solid ${c.fill}">
      <div class="nm">${escapeHtml(p.name)}</div>
      <div class="homes">${done}/4${kind}</div>
    </div>`;
  }).join("");
}

function setTurnInfo(msg) {
  const p = currentPlayer(state);
  const c = colorOf(p);
  $("#turn-dot").style.background = c.fill;
  $("#turn-who").textContent = p.name;
  $("#turn-msg").textContent = msg;
  $("#turn-card") && ($("#turn-who").style.color = c.dark);
}

function setDiceEnabled(on) {
  const btn = $("#btn-dice");
  btn.disabled = !on;
  btn.classList.toggle("ready", on);
  $("#dice-label").textContent = on ? "LANCER" : (state?.die ? String(state.die) : "…");
}

function paint() {
  if (!state) return;
  renderBoard();
  renderStrip();
  if (state.phase === "won") {
    setTurnInfo("Partie terminée");
    setDiceEnabled(false);
    return;
  }
  if (state.phase === "roll") {
    setTurnInfo(currentPlayer(state).type === "human" ? "Lance le dé" : "Réflexion…");
    setDiceEnabled(currentPlayer(state).type === "human" && !busy);
    if (state.die) setDieFace(state.die);
  } else if (state.phase === "move") {
    setTurnInfo(highlights.length ? "Choisis un cheval" : "Aucun coup");
    setDiceEnabled(false);
    if (state.die) {
      setDieFace(state.die);
      $("#dice-label").textContent = String(state.die);
    }
  }
}

/* ---------- flow ---------- */
async function startGame(fromSave) {
  if (!fromSave) {
    readSeatsFromDom();
    state = createGame({ seats: seats.map((s) => ({ ...s })) });
  }
  highlights = [];
  busy = false;
  lastHumanSeat = state.players.find((p) => p.type === "human")?.seat ?? 0;
  saveGame();
  show("game");
  paint();
  await maybeBetweenOrAi();
}

async function maybeBetweenOrAi() {
  if (!state || state.phase === "won") {
    if (state?.phase === "won") showWin();
    return;
  }
  const p = currentPlayer(state);
  if (p.type === "human") {
    const humans = state.players.filter((x) => x.type === "human");
    if (humans.length >= 2 && lastHumanSeat !== null && lastHumanSeat !== p.seat && state.phase === "roll" && !shot) {
      await waitPass(p);
    }
    lastHumanSeat = p.seat;
    paint();
    return;
  }
  await aiTurn();
}

function waitPass(p) {
  return new Promise((resolve) => {
    const c = colorOf(p);
    $("#pass-title").textContent = `Passe le téléphone à ${p.name}`;
    $("#pass-msg").innerHTML = `C'est au tour de <strong style="color:${c.dark}">${escapeHtml(p.name)}</strong>.`;
    $("#overlay-pass").classList.add("show");
    const btn = $("#btn-pass-ok");
    const done = () => {
      $("#overlay-pass").classList.remove("show");
      btn.removeEventListener("click", done);
      resolve();
    };
    btn.addEventListener("click", done);
  });
}

async function doRoll(forced) {
  if (!state || state.phase !== "roll" || busy) return;
  busy = true;
  setDiceEnabled(false);
  sfx.dice();
  const die = forced ?? rollDie();
  setDieFace(die, true);
  await sleep(750);
  state = applyRoll(state, die);
  saveGame();
  if (state.lastEvent?.[0]?.type === "no-move" || state.lastEvent?.[0]?.type === "no-move-reroll") {
    setTurnInfo(die === 6 ? "Pas de coup, on relance" : "Pas de coup possible");
    await sleep(600);
    highlights = [];
    busy = false;
    paint();
    await maybeBetweenOrAi();
    return;
  }
  highlights = legalMoves(state, state.die);
  busy = false;
  paint();
  const p = currentPlayer(state);
  if (p.type !== "human") {
    await aiChoose();
  }
}

async function pickMove(move) {
  if (!state || busy || state.phase !== "move") return;
  busy = true;
  highlights = [];
  const player = state.players[move.seat];
  const pawn = player.pawns[move.pawnId];
  const path = stepPath(move.from, move.dest, player.colorIndex, state.die);
  await animatePath(move.seat, move.pawnId, path, player.colorIndex);
  if (move.type === "exit") sfx.exit();
  if (move.dest.capture) {
    sfx.capture();
    burst();
  }
  if (move.dest.finished) sfx.arrive();
  const die = state.die;
  const { state: next } = applyMove(state, move);
  state = afterMoveTurn(next, die);
  saveGame();
  busy = false;
  paint();
  if (state.phase === "won") {
    sfx.win();
    showWin();
    return;
  }
  await maybeBetweenOrAi();
}

async function animatePath(seat, pawnId, path, colorIndex) {
  for (const step of path) {
    const { x, y } = coordFor(step.area, step.pos, colorIndex, 100);
    renderBoard({ seat, pawnId, x, y });
    sfx.move();
    await sleep(220);
  }
}

async function aiTurn() {
  if (!state || state.phase === "won") return;
  const p = currentPlayer(state);
  if (p.type === "human") return;
  busy = true;
  setTurnInfo("Réflexion…");
  setDiceEnabled(false);
  await sleep(thinkDelay(p.type));
  busy = false;
  if (state.phase === "roll") await doRoll();
}

async function aiChoose() {
  const p = currentPlayer(state);
  if (p.type === "human" || state.phase !== "move") return;
  busy = true;
  await sleep(380);
  const move = chooseMove(state, state.die, p.type);
  busy = false;
  if (move) await pickMove(move);
}

function showWin() {
  const p = state.players[state.winner];
  const c = colorOf(p);
  $("#win-title").textContent = `${p.name} a gagné !`;
  $("#win-msg").textContent = `Tous les chevaux ${c.name.toLowerCase()} sont rentrés à l'écurie d'arrivée.`;
  spawnConfetti();
  $("#overlay-win").classList.add("show");
  clearSave();
}

function spawnConfetti() {
  const box = $("#confetti");
  box.innerHTML = "";
  const colors = ["#E8897A", "#6DBFA0", "#E8C36A", "#8BA3E0", "#F4D4C1"];
  for (let i = 0; i < 48; i++) {
    const el = document.createElement("i");
    el.style.left = Math.random() * 100 + "%";
    el.style.background = colors[i % colors.length];
    el.style.animationDelay = Math.random() * 0.8 + "s";
    el.style.animationDuration = 1.8 + Math.random() + "s";
    box.appendChild(el);
  }
}

function burst() {
  const b = document.createElement("div");
  b.className = "capture-burst";
  b.textContent = "💫";
  b.style.left = "50%";
  b.style.top = "46%";
  $("#app").appendChild(b);
  setTimeout(() => b.remove(), 700);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/* ---------- settings / sw / apk ---------- */
function applySettingsUi() {
  $("#sw-music").classList.toggle("on", settings.music);
  $("#sw-sound").classList.toggle("on", settings.sound);
  setMusic(settings.music);
  setSound(settings.sound);
}

function initSw() {
  if (shot) return;
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").then((reg) => {
    if (reg.waiting) promptUpdate(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) promptUpdate(w);
      });
    });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (window.__tdRefreshing) return;
    window.__tdRefreshing = true;
    location.reload();
  });
}

function promptUpdate(worker) {
  const toast = $("#toast");
  $("#toast-msg").textContent = "Nouvelle version disponible";
  toast.classList.add("show");
  sfx.toast();
  $("#toast-btn").onclick = () => {
    worker.postMessage({ type: "SKIP_WAITING" });
    toast.classList.remove("show");
  };
}

async function resolveApkVersion() {
  if (window.TROT_APK_VERSION) return window.TROT_APK_VERSION;
  const q = new URLSearchParams(location.search).get("apk");
  if (q) {
    window.TROT_APK_VERSION = q;
    return q;
  }
  try {
    if (window.Capacitor?.Plugins?.App) {
      const info = await window.Capacitor.Plugins.App.getInfo();
      if (info?.version) {
        window.TROT_APK_VERSION = info.version;
        return info.version;
      }
    }
  } catch {}
  return null;
}

async function checkApk() {
  const ver = await resolveApkVersion();
  if (!ver) return;
  try {
    const res = await fetch("./version.json?t=" + Date.now(), { cache: "no-store" });
    const info = await res.json();
    if (cmpVer(ver, info.minApkVersion) < 0) {
      $("#overlay-apk").classList.add("show");
    }
  } catch {}
}
function cmpVer(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

/* ---------- shots ---------- */
function buildShotState(kind) {
  const g = createGame({
    seats: [
      { type: "human", name: "Allan" },
      { type: "ai-normal", name: "Menthe" },
      { type: "ai-easy", name: "Miel" },
      { type: "human", name: "Lila" },
    ],
  });
  if (kind === "board") {
    g.phase = "roll";
    return g;
  }
  // mid-game: pawns everywhere
  const place = (seat, id, area, pos) => {
    g.players[seat].pawns[id].area = area;
    g.players[seat].pawns[id].pos = pos;
  };
  place(0, 0, "track", 8);
  place(0, 1, "track", 0);
  place(0, 2, "home", 2);
  place(0, 3, "stable", 3);
  place(1, 0, "track", 18);
  place(1, 1, "track", 13);
  place(1, 2, "stable", 2);
  place(1, 3, "stable", 3);
  place(2, 0, "track", 30);
  place(2, 1, "home", 1);
  place(2, 2, "stable", 2);
  place(2, 3, "stable", 3);
  place(3, 0, "track", 44);
  place(3, 1, "track", 39);
  place(3, 2, "home", 4);
  place(3, 3, "stable", 3);
  g.current = 0;
  g.phase = "move";
  g.die = 6;
  g.turnCount = 14;
  if (kind === "win") {
    g.players[0].pawns.forEach((p, i) => {
      p.area = "home";
      p.pos = 5;
    });
    g.phase = "won";
    g.winner = 0;
  }
  return g;
}

async function runShot() {
  settings.music = false;
  settings.sound = false;
  applySettingsUi();
  if (shot === "title") {
    show("title");
    return;
  }
  state = buildShotState(shot === "win" ? "win" : shot === "board" ? "board" : "mid");
  show("game");
  if (shot === "mid" || shot === "win") {
    highlights = shot === "mid" ? legalMoves(state, state.die) : [];
  }
  paint();
  if (shot === "win") {
    showWin();
  }
  document.body.dataset.shot = shot;
}

/* ---------- boot ---------- */
function boot() {
  $$(".app-version").forEach((el) => (el.textContent = VERSION));
  $("#title-logo").innerHTML = logoMarkSvg();
  $("#rules-panel").innerHTML = RULES_HTML;
  setupDiceFaces();
  setDieFace(6);
  applySettingsUi();

  const saved = loadGame();
  if (saved) $("#btn-continue").hidden = false;

  $("#btn-play").onclick = () => {
    unlockAudio();
    sfx.click();
    playerCount = 2;
    seats = defaultSeats(2);
    $$("#count-seg button").forEach((b) => b.classList.toggle("on", b.dataset.n === "2"));
    renderSeats();
    show("setup");
  };
  $("#btn-continue").onclick = () => {
    unlockAudio();
    sfx.click();
    state = loadGame();
    startGame(true);
  };
  $("#btn-rules").onclick = () => { sfx.click(); show("rules"); };
  $("#btn-settings").onclick = () => { sfx.click(); show("settings"); };
  $("#btn-settings-rules").onclick = () => { sfx.click(); show("rules"); };

  $$("[data-back]").forEach((b) => b.onclick = () => { sfx.click(); show(b.dataset.back); });

  $("#count-seg").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    sfx.click();
    playerCount = +btn.dataset.n;
    $$("#count-seg button").forEach((b) => b.classList.toggle("on", b === btn));
    seats = defaultSeats(playerCount);
    renderSeats();
  });
  $("#seats").addEventListener("change", readSeatsFromDom);
  $("#seats").addEventListener("input", readSeatsFromDom);
  $("#btn-start").onclick = () => {
    unlockAudio();
    sfx.click();
    startGame(false);
  };

  $("#btn-dice").onclick = () => {
    unlockAudio();
    doRoll();
  };

  $("#btn-game-menu").onclick = () => { sfx.click(); $("#overlay-menu").classList.add("show"); };
  $("#btn-menu-close").onclick = () => { sfx.click(); $("#overlay-menu").classList.remove("show"); };
  $("#btn-menu-rules").onclick = () => { sfx.click(); $("#overlay-menu").classList.remove("show"); show("rules"); $$("#screen-rules [data-back]").forEach((b) => b.dataset.back = "game-return"); };
  $("#btn-menu-settings").onclick = () => { sfx.click(); $("#overlay-menu").classList.remove("show"); show("settings"); $$("#screen-settings [data-back]").forEach((b) => b.dataset.back = "game-return"); };
  $("#btn-menu-quit").onclick = () => {
    sfx.click();
    $("#overlay-menu").classList.remove("show");
    show("title");
    if (loadGame()) $("#btn-continue").hidden = false;
  };
  document.addEventListener("click", (e) => {
    const back = e.target.closest("[data-back]");
    if (back && back.dataset.back === "game-return") {
      e.stopImmediatePropagation();
      sfx.click();
      back.dataset.back = "title";
      show("game");
      paint();
    }
  }, true);

  $("#btn-again").onclick = () => {
    sfx.click();
    $("#overlay-win").classList.remove("show");
    const keep = state.players.map((p) => ({ type: p.type, name: p.name }));
    seats = keep;
    playerCount = keep.length;
    startGame(false);
  };
  $("#btn-win-home").onclick = () => {
    sfx.click();
    $("#overlay-win").classList.remove("show");
    show("title");
    $("#btn-continue").hidden = !loadGame();
  };
  $("#btn-apk-ok").onclick = () => $("#overlay-apk").classList.remove("show");

  $("#sw-music").onclick = () => {
    settings.music = !settings.music;
    saveSettings();
    unlockAudio();
    applySettingsUi();
    sfx.click();
  };
  $("#sw-sound").onclick = () => {
    settings.sound = !settings.sound;
    saveSettings();
    applySettingsUi();
    sfx.click();
  };

  renderSeats();
  initSw();
  checkApk();

  if (shot) runShot();
}

boot();
window.__td = { getState: () => state, doRoll, pickMove, startGame, show, legalMoves: () => highlights };
