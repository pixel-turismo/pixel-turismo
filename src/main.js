import { ClosedSplineTrack, Mat4, Vec3, formatTime } from "./math.js?v=3";
import { MeshBuilder, RetroRenderer } from "./renderer.js?v=37";
import { TRACK_DEFS, buildTrackInstance } from "./tracks.js?v=41";
import {
  WORLD_MAP_GRATICULE,
  WORLD_MAP_LAND,
  WORLD_MAP_BORDERS,
  WORLD_MAP_REGION_VIEWS,
} from "./worldMapData.js?v=4";
import {
  CAR_DEFS,
  UPGRADE_PARTS,
  UPGRADE_STAGE_NAMES,
  buildCarMeshes,
  buildCockpitMeshes,
  buildCockpitDisplayAssets,
  calcCarPP,
  defaultUpgrades,
  getPPBadgeTier,
  getTunedCarStats,
  getUpgradeCost,
  getUpgradeStageCost,
  isUpgradeOwned,
  isF1Car,
  normalizeCarUpgrades,
  pickRandomDrivers,
} from "./cars.js?v=32";
import { CAR_STORIES } from "./carStories.js?v=2";
import {
  CarEntity,
  computeAIInput,
  enforceTrackBounds,
  getRoadSurfaceY,
  resolveCarCollisions,
  stepCarPhysics,
} from "./physics.js?v=37";
import { RetroAudio } from "./audio.js?v=29";
import { DualSenseController } from "./dualsense.js?v=25";
import { IdleGuard } from "./idleGuard.js";
import {
  LICENSE_TIERS,
  LICENSE_TESTS,
  MEDAL_LABELS,
  MEDAL_RANK,
  MEDAL_REWARDS,
  buildLicenseGateMesh,
  hasPassedTier,
  isTrackUnlocked,
  resolveLicenseTestGeometry,
} from "./licenses.js?v=21";
import {
  MISSIONS,
  MISSION_CHAPTERS,
  MISSION_TYPE_META,
  buildMissionGateMesh,
  evaluateMissionMedal,
  formatMissionMetric,
  getChapterStats,
  getMissionChapter,
  getMissionRewards,
  getTotalMissionStats,
  isBetterMissionValue,
  resolveMissionGeometry,
} from "./missions.js?v=23";
import {
  F1_POINTS_TABLE,
  GP_WEEKEND_DIFFS,
  LEGEND_SERIES,
  applyRoundPoints,
  buildWeekendRoster,
  createInitialChampionshipStandings,
  getF1PointsForPos,
  getLegendEntryFee,
  getLegendSeries,
  getSortedChampionshipStandings,
  getWeekendPositionPrize,
  simulateQualifyingGrid,
} from "./weekends.js?v=4";
import {
  TROPHIES,
  TROPHY_TIERS,
  defaultStats,
  evaluateTrophies,
  formatTrophyDate,
  getTrophySummary,
  normalizeStats,
  normalizeTrophies,
} from "./trophies.js?v=4";
import {
  GHOST_SAMPLE_DT,
  computeGhostDelta,
  decodeGhostCode,
  encodeGhostCode,
  fetchCloudLeaderboard,
  getBestLocalGhost,
  getMergedLeaderboard,
  isCloudConfigured,
  makeGhostSample,
  recordLocalTimeTrialLap,
  sampleGhostPose,
  submitLapToCloud,
} from "./leaderboard.js?v=2";
import {
  CAFE_MENUS,
  MASTER_KEN_SVG,
  checkCafeChampEligibility,
  getCafeChampRuleLabel,
  getCafeMenu,
  getCafeSummary,
  getMenuBookStatus,
  normalizeCafeChampWon,
  normalizeCafeClaimed,
  pickCafeChampOpponents,
} from "./cafe.js?v=5";

export const BASE_RACE_PRIZE = 22500; // 3 LAPS + AMATEUR + 5 AI baseline (20,000-25,000 Cr)
export const DIFF_MULTIPLIERS = {
  AMATEUR: { label: "AMATEUR", mult: 1.0, skill: 0.96 },
  PRO: { label: "PRO", mult: 1.4, skill: 1.03 },
  GT_LEGEND: { label: "GT LEGEND", mult: 2.0, skill: 1.10 },
};
export const LAP_MULTIPLIERS = { 3: 1.0, 5: 1.5, 7: 2.0, 10: 2.8 };
export const AI_COUNT_MULTIPLIERS = { 5: 1.0, 8: 1.2, 10: 1.4 };

export function computeDynamicRacePrize(laps, aiTier = "PRO", aiCount = 5, pos = 1) {
  const diffInfo = DIFF_MULTIPLIERS[aiTier] || DIFF_MULTIPLIERS.PRO;
  const safeLaps = Math.max(1, Math.min(20, Math.round(Number(laps) || 3)));
  const safeAiCount = Math.max(1, Math.min(20, Math.round(Number(aiCount) || 5)));
  // Smooth continuous multipliers matching original anchors:
  // 3 LAPS -> 1.00×, 5 -> 1.50×, 7 -> 2.00×, 10 -> 2.75×, 20 -> 5.25×
  // 5 AI   -> 1.00×, 8 -> 1.21×, 10 -> 1.35×, 20 -> 2.05×
  const lapMult = Math.round((0.25 + safeLaps * 0.25) * 100) / 100;
  const aiMult = Math.round((0.65 + safeAiCount * 0.07) * 100) / 100;
  const totalMult = diffInfo.mult * lapMult * aiMult;
  const championPrize = Math.round(BASE_RACE_PRIZE * totalMult);
  const posShare =
    pos === 1 ? 1.0 : pos === 2 ? 0.60 : pos === 3 ? 0.35 : pos === 4 ? 0.20 : pos === 5 ? 0.15 : 0.12;
  const posPrize = Math.round(championPrize * posShare);
  return {
    basePrize: BASE_RACE_PRIZE,
    diffLabel: diffInfo.label,
    diffMult: diffInfo.mult,
    lapMult,
    aiMult,
    totalMult,
    championPrize,
    posShare,
    posPrize,
  };
}

const STORAGE_KEY = "pixel_turismo_save_v1";
const LEGACY_STORAGE_KEY = "pixel_turismo_gt98_save_v1";
const TUTORIAL_STORAGE_KEY = "pixel_turismo_tutorial_completed";
const FIRST_RACE_TIP_KEY = "pixel_turismo_first_race_tip_shown";
const TUTORIAL_WELCOME_GIFT_CR = 5000;
const FIXED_DT = 1 / 120;
const MAX_FRAME_DT = 0.05;
const MAX_PHYSICS_STEPS = 8;

function isVeteranSave(save) {
  if (!save || typeof save !== "object") return false;
  if ((save.stats?.racesFinished || 0) > 0) return true;
  if (Object.keys(save.bestLaps || {}).length > 0) return true;
  if (Object.keys(save.bestPositions || {}).length > 0) return true;
  if (Object.keys(save.upgrades || {}).length > 0) return true;
  if (Object.keys(save.cafeClaimed || {}).length > 0) return true;
  if (Object.keys(save.cafeChampWon || {}).length > 0) return true;
  if (Object.keys(save.legendTrophies || {}).length > 0) return true;
  if (save.roadOfLegend) return true;
  if (save.sennaDuelCleared || save.unlockedTracks?.macau) return true;
  const starterCount = CAR_DEFS.filter((c) => c.price === 0).length;
  if (Array.isArray(save.unlockedCars) && save.unlockedCars.length > starterCount) return true;
  if (typeof save.credits === "number" && save.credits !== 15000) return true;
  if (save.licenses && Object.values(save.licenses).some((r) => r && r.medal && r.medal !== "none")) return true;
  if (save.missions && Object.values(save.missions).some((r) => r && r.medal && r.medal !== "none")) return true;
  return false;
}

const DEFAULT_TOUCH_LAYOUT = {
  customized: false,
  steerStyle: "pad", // "pad" | "buttons"
  items: {
    steerPad: { x: 0.14, y: 0.74, scale: 1.0, opacity: 0.9, visible: true },
    steerLeft: { x: 0.09, y: 0.78, scale: 1.0, opacity: 0.9, visible: true },
    steerRight: { x: 0.22, y: 0.78, scale: 1.0, opacity: 0.9, visible: true },
    gas: { x: 0.89, y: 0.78, scale: 1.0, opacity: 0.9, visible: true },
    brake: { x: 0.75, y: 0.78, scale: 1.0, opacity: 0.9, visible: true },
    boost: { x: 0.82, y: 0.57, scale: 1.0, opacity: 0.9, visible: true },
    lookback: { x: 0.13, y: 0.50, scale: 1.0, opacity: 0.85, visible: true },
    cam: { x: 0.68, y: 0.08, scale: 1.0, opacity: 0.92, visible: true },
    pause: { x: 0.91, y: 0.08, scale: 1.0, opacity: 0.92, visible: true },
    speedometer: { x: 0.87, y: 0.82, scale: 1.0, opacity: 1.0, visible: true },
  },
};

const TOUCH_CONTROL_META = {
  steerPad: { label: "轉向搖桿 STICK", domId: "tc-steer-pad", html: "搖桿<br /><small>STEER</small>" },
  steerLeft: { label: "左轉 LEFT", domId: "tc-left", html: "◀<br /><small>左轉</small>" },
  steerRight: { label: "右轉 RIGHT", domId: "tc-right", html: "▶<br /><small>右轉</small>" },
  gas: { label: "油門 GAS", domId: "tc-gas", html: "GAS<br /><small>油門</small>" },
  brake: { label: "煞車 BRAKE", domId: "tc-brake", html: "BRAKE<br /><small>煞車</small>" },
  boost: { label: "MOM / 手煞車", domId: "tc-boost", html: "MOM / DRIFT<br /><small>加速／甩尾</small>" },
  lookback: { label: "倒後鏡 LOOK", domId: "tc-lookback", html: "◄ 倒後鏡" },
  cam: { label: "視角 CAM", domId: "btn-cam", html: "📷 [V] CAM" },
  pause: { label: "暫停 PAUSE", domId: "btn-pause", html: "⏸ PAUSE" },
  speedometer: {
    label: "SPEEDOMETER // 速度儀錶板",
    domId: "tachoCanvas",
    maxScale: 1.4,
    html: `<div class="te-tacho-preview"><div class="ttp-dial"><span>000</span><small>KM/H</small></div><div class="ttp-bars"><i></i><i></i><i></i></div></div>`,
  },
};

const DEFAULT_KEYBINDINGS = {
  throttle: "KeyW",
  brake: "KeyS",
  steerLeft: "KeyA",
  steerRight: "KeyD",
  boost: "Space",
  camera: "KeyV",
  lookBack: "KeyQ",
  reset: "KeyR",
  pause: "Escape",
};

const KEYBINDING_META = [
  { key: "throttle", label: "油門 (Throttle)" },
  { key: "brake", label: "煞車／倒車 (Brake)" },
  { key: "steerLeft", label: "左轉 (Steer Left)" },
  { key: "steerRight", label: "右轉 (Steer Right)" },
  { key: "boost", label: "甩尾 / MOM 電能加速" },
  { key: "camera", label: "切換視角 (Camera)" },
  { key: "lookBack", label: "倒後鏡 (Rear Mirror)" },
  { key: "reset", label: "重置車輛 (Reset)" },
  { key: "pause", label: "暫停選單 (Pause)" },
];

function normalizeKeybindings(raw) {
  const out = { ...DEFAULT_KEYBINDINGS };
  if (!raw || typeof raw !== "object") return out;
  for (const k of Object.keys(DEFAULT_KEYBINDINGS)) {
    if (typeof raw[k] === "string" && raw[k].length > 0 && raw[k].length <= 24) {
      out[k] = raw[k];
    }
  }
  return out;
}

function formatKeyCode(code) {
  if (!code) return "—";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  const map = {
    Space: "SPACE",
    Escape: "ESC",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
    ShiftLeft: "L-SHIFT",
    ShiftRight: "R-SHIFT",
    ControlLeft: "L-CTRL",
    ControlRight: "R-CTRL",
    AltLeft: "L-ALT",
    AltRight: "R-ALT",
    Enter: "ENTER",
    Tab: "TAB",
    Backquote: "`",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Semicolon: ";",
    Quote: "'",
    Comma: ",",
    Period: ".",
    Slash: "/",
  };
  return map[code] || code.toUpperCase();
}

function cloneTouchLayout(src = null) {
  const out = {
    customized: Boolean(src && src.customized),
    steerStyle: src && src.steerStyle === "buttons" ? "buttons" : "pad",
    items: {},
  };
  for (const [key, def] of Object.entries(DEFAULT_TOUCH_LAYOUT.items)) {
    const raw = src && src.items && src.items[key];
    const clamp = (v, lo, hi, fallback) =>
      typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
    const maxS = TOUCH_CONTROL_META[key]?.maxScale || 1.8;
    out.items[key] = {
      x: clamp(raw?.x, 0.05, 0.95, def.x),
      y: clamp(raw?.y, 0.06, 0.94, def.y),
      scale: clamp(raw?.scale, 0.6, maxS, def.scale),
      opacity: clamp(raw?.opacity, 0.2, 1.0, def.opacity),
      visible: raw && typeof raw.visible === "boolean" ? raw.visible : def.visible !== false,
    };
  }
  return out;
}

function sanitizeTargetFps(val) {
  if (val === undefined || val === null || val === "") return 120;
  const n = Number(val);
  return n === 60 || n === 120 || n === 0 ? n : 120;
}

export function sanitizePlayerName(raw) {
  const s = typeof raw === "string" ? raw.trim().slice(0, 14) : "";
  return s || "YOU";
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) =>
    ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === '"' ? "&quot;" : "&#39;"
  );
}

function defaultSave() {
  const licenses = {};
  for (const t of LICENSE_TESTS) {
    licenses[t.id] = { medal: "none", bestTime: null };
  }
  const missions = {};
  for (const m of MISSIONS) {
    missions[m.id] = { medal: "none", bestValue: null };
  }
  return {
    version: 1,
    credits: 15000,
    unlockedCars: CAR_DEFS.filter((c) => c.price === 0).map((c) => c.id),
    unlockedTracks: { macau: false },
    sennaDuelCleared: false,
    upgrades: {},
    licenses,
    missions,
    trophies: {},
    stats: defaultStats(),
    cafeClaimed: {},
    cafeChampWon: {},
    legendTrophies: {},
    roadOfLegend: null,
    lastCarId: "supra_a80",
    lastColorIdx: 0,
    bestLaps: {},
    bestPositions: {},
    settings: {
      resolution: "640x400",
      ps1Snap: true,
      dither: true,
      scanlines: true,
      fxClearcoat: false,
      fxEnvRefl: false,
      fxMotionBlur: false,
      fxWaterRefl: false,
      fxGodRays: false,
      fxShadows: false,
      targetFps: 120,
      showFps: false,
      haloMode: "transparent",
      hudOpacity: 100,
      accentTheme: "red",
      lastLaps: 3,
      lastAiCount: 5,
      muted: false,
      volume: 0.75,
      bgmVolume: 0.70,
      sfxMuted: false,
      bgmMuted: false,
      audioBalance: 0,
      raceBgmEnabled: true,
      raceBgmMode: "auto",
      touchMode: "auto",
      touchLayout: cloneTouchLayout(null),
      keybindings: normalizeKeybindings(null),
      tutorialCompleted: false,
      tutorialGiftClaimed: false,
      firstRaceTipShown: false,
      steerSensitivity: 1.0,
      camMode: 0,
      assistLineMode: "both",
      ghostEnabled: true,
      towerDisplay: "driver",
      playerName: "YOU",
      playerFlag: "🇭🇰",
    },
  };
}

export function normalizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;

  const starterIds = base.unlockedCars;
  const unlocked = Array.isArray(raw.unlockedCars)
    ? Array.from(new Set([...starterIds, ...raw.unlockedCars.filter((id) => CAR_DEFS.some((c) => c.id === id))]))
    : starterIds;

  const macauUnlocked = Boolean(raw.unlockedTracks?.macau || raw.sennaDuelCleared);
  const unlockedTracks = {
    macau: macauUnlocked,
  };

  const upgrades = {};
  if (raw.upgrades && typeof raw.upgrades === "object") {
    for (const [id, u] of Object.entries(raw.upgrades)) {
      if (u && typeof u === "object") {
        upgrades[id] = normalizeCarUpgrades(u);
      }
    }
  }

  const licenses = {};
  for (const t of LICENSE_TESTS) {
    const rec = raw.licenses && typeof raw.licenses === "object" ? raw.licenses[t.id] : null;
    const validMedal = rec && Object.prototype.hasOwnProperty.call(MEDAL_RANK, rec.medal) ? rec.medal : "none";
    const bestTime =
      rec && typeof rec.bestTime === "number" && isFinite(rec.bestTime) && rec.bestTime > 0 ? rec.bestTime : null;
    licenses[t.id] = { medal: validMedal, bestTime };
  }

  const missions = {};
  for (const m of MISSIONS) {
    const rec = raw.missions && typeof raw.missions === "object" ? raw.missions[m.id] : null;
    const validMedal = rec && Object.prototype.hasOwnProperty.call(MEDAL_RANK, rec.medal) ? rec.medal : "none";
    const bestValue =
      rec && typeof rec.bestValue === "number" && isFinite(rec.bestValue) ? rec.bestValue : null;
    missions[m.id] = { medal: validMedal, bestValue };
  }

  return {
    version: 1,
    credits: typeof raw.credits === "number" && isFinite(raw.credits) ? Math.max(0, Math.floor(raw.credits)) : base.credits,
    unlockedCars: unlocked,
    unlockedTracks,
    sennaDuelCleared: macauUnlocked,
    upgrades,
    licenses,
    missions,
    trophies: normalizeTrophies(raw.trophies),
    stats: normalizeStats(raw.stats),
    cafeClaimed: normalizeCafeClaimed(raw.cafeClaimed),
    cafeChampWon: normalizeCafeChampWon(raw.cafeChampWon),
    legendTrophies: raw.legendTrophies && typeof raw.legendTrophies === "object" ? raw.legendTrophies : {},
    roadOfLegend:
      raw.roadOfLegend &&
      typeof raw.roadOfLegend === "object" &&
      typeof raw.roadOfLegend.seriesId === "string" &&
      Array.isArray(raw.roadOfLegend.roster)
        ? raw.roadOfLegend
        : null,
    lastCarId: CAR_DEFS.some((c) => c.id === raw.lastCarId) ? raw.lastCarId : base.lastCarId,
    lastColorIdx: typeof raw.lastColorIdx === "number" ? Math.max(0, Math.floor(raw.lastColorIdx)) : 0,
    bestLaps: raw.bestLaps && typeof raw.bestLaps === "object" ? raw.bestLaps : {},
    bestPositions: raw.bestPositions && typeof raw.bestPositions === "object" ? raw.bestPositions : {},
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}),
      fxClearcoat: !!raw.settings?.fxClearcoat,
      fxEnvRefl: !!raw.settings?.fxEnvRefl,
      fxMotionBlur: !!raw.settings?.fxMotionBlur,
      fxWaterRefl: !!raw.settings?.fxWaterRefl,
      fxGodRays: !!raw.settings?.fxGodRays,
      fxShadows: !!raw.settings?.fxShadows,
      targetFps: sanitizeTargetFps(raw.settings?.targetFps),
      lastLaps: Math.max(1, Math.min(20, Math.round(Number(raw.settings?.lastLaps) || 3))),
      lastAiCount: Math.max(1, Math.min(20, Math.round(Number(raw.settings?.lastAiCount) || 5))),
      bgmVolume:
        typeof raw.settings?.bgmVolume === "number" && isFinite(raw.settings.bgmVolume)
          ? Math.max(0, Math.min(1, raw.settings.bgmVolume))
          : base.settings.bgmVolume,
      sfxMuted: !!raw.settings?.sfxMuted,
      bgmMuted: !!raw.settings?.bgmMuted,
      audioBalance:
        typeof raw.settings?.audioBalance === "number" && isFinite(raw.settings.audioBalance)
          ? Math.max(-1, Math.min(1, raw.settings.audioBalance))
          : 0,
      raceBgmEnabled: raw.settings?.raceBgmEnabled !== false,
      ghostEnabled: raw.settings?.ghostEnabled !== false,
      raceBgmMode: ["auto", "random", "race_eurorock", "race_jfusion", "race_senna", "menu_original"].includes(
        raw.settings?.raceBgmMode
      )
        ? raw.settings.raceBgmMode
        : base.settings.raceBgmMode,
      playerName: sanitizePlayerName(raw.settings?.playerName),
      playerFlag: typeof raw.settings?.playerFlag === "string" ? raw.settings.playerFlag : base.settings.playerFlag,
      hudOpacity:
        typeof raw.settings?.hudOpacity === "number" && isFinite(raw.settings.hudOpacity)
          ? Math.max(55, Math.min(100, Math.round(raw.settings.hudOpacity)))
          : 100,
      accentTheme: ["red", "cyan", "gold", "green"].includes(raw.settings?.accentTheme)
        ? raw.settings.accentTheme
        : "red",
      touchLayout: cloneTouchLayout(raw.settings?.touchLayout),
      keybindings: normalizeKeybindings(raw.settings?.keybindings),
      tutorialCompleted: !!raw.settings?.tutorialCompleted,
      tutorialGiftClaimed: !!raw.settings?.tutorialGiftClaimed,
      firstRaceTipShown: !!raw.settings?.firstRaceTipShown,
    },
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeSave(JSON.parse(raw));
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const migrated = normalizeSave({ ...parsed, credits: 15000 });
      writeSave(migrated);
      return migrated;
    }
  } catch (_) {}
  const fresh = defaultSave();
  writeSave(fresh);
  return fresh;
}

function writeSave(save) {
  try {
    save.version = 1;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (_) {}
}

export function encodeSaveCode(save) {
  const json = JSON.stringify(save);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeSaveCode(code) {
  const clean = (code || "").trim();
  if (!clean) throw new Error("存檔碼為空");
  const json = decodeURIComponent(escape(atob(clean)));
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== "object" || parsed.version !== 1) {
    throw new Error("無效的存檔碼格式或版本");
  }
  return normalizeSave(parsed);
}

export function readGamepadSnapshot(gp) {
  const empty = {
    connected: false,
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrakeOrBoost: false,
    cycleCam: false,
    lookBack: false,
    pause: false,
    navUp: false,
    navDown: false,
    navLeft: false,
    navRight: false,
    confirm: false,
    back: false,
    prevTab: false,
    nextTab: false,
  };
  if (!gp || !gp.connected) return empty;

  const btnVal = (idx) => {
    const b = gp.buttons && gp.buttons[idx];
    if (!b) return 0;
    if (typeof b.value === "number" && isFinite(b.value)) return Math.max(0, Math.min(1, b.value));
    return b.pressed ? 1 : 0;
  };
  const btnPressed = (idx) => {
    const b = gp.buttons && gp.buttons[idx];
    return !!(b && (b.pressed || (typeof b.value === "number" && b.value > 0.5)));
  };

  // Trigger deadzone (0.03) with linear rescaling for R2 (7) and L2 (6)
  const triggerDZ = 0.03;
  const rawR2 = btnVal(7);
  const rawL2 = btnVal(6);
  const throttle = rawR2 > triggerDZ ? Math.min(1, (rawR2 - triggerDZ) / (1 - triggerDZ)) : 0;
  const brake = rawL2 > triggerDZ ? Math.min(1, (rawL2 - triggerDZ) / (1 - triggerDZ)) : 0;

  // Left stick X/Y (axes[0], axes[1]) with 0.08 deadzone; X negated so Left = +1, Right = -1
  const stickDZ = 0.08;
  const rawAxisX = gp.axes && typeof gp.axes[0] === "number" && isFinite(gp.axes[0]) ? gp.axes[0] : 0;
  const rawAxisY = gp.axes && typeof gp.axes[1] === "number" && isFinite(gp.axes[1]) ? gp.axes[1] : 0;
  let steer = 0;
  if (Math.abs(rawAxisX) > stickDZ) {
    const norm = Math.min(1, (Math.abs(rawAxisX) - stickDZ) / (1 - stickDZ));
    const shaped = norm * 0.72 + norm * norm * 0.28;
    steer = rawAxisX < 0 ? shaped : -shaped;
  } else {
    if (btnPressed(14)) steer += 1;
    if (btnPressed(15)) steer -= 1;
  }

  return {
    connected: true,
    throttle,
    brake,
    steer,
    handbrakeOrBoost: btnPressed(0) || btnPressed(1) || btnPressed(2),
    cycleCam: btnPressed(3),
    lookBack: btnPressed(4) || btnPressed(5) || btnPressed(13),
    pause: btnPressed(9),
    navUp: btnPressed(12) || rawAxisY < -0.55,
    navDown: btnPressed(13) || rawAxisY > 0.55,
    navLeft: btnPressed(14) || rawAxisX < -0.55,
    navRight: btnPressed(15) || rawAxisX > 0.55,
    confirm: btnPressed(0),
    back: btnPressed(1),
    prevTab: btnPressed(4),
    nextTab: btnPressed(5),
  };
}

/**
 * 2D spatial focus selector for Gamepad Menu Navigation.
 * Chooses the nearest focusable item in the requested direction, or wraps linearly.
 */
export function pickNextFocusableIndex(rects, currentIdx, dir) {
  if (!Array.isArray(rects) || rects.length === 0) return -1;
  if (currentIdx < 0 || currentIdx >= rects.length) return 0;

  const cur = rects[currentIdx];
  const cx = cur.left + cur.width * 0.5;
  const cy = cur.top + cur.height * 0.5;

  let bestIdx = -1;
  let bestScore = Infinity;

  for (let i = 0; i < rects.length; i++) {
    if (i === currentIdx) continue;
    const r = rects[i];
    const rx = r.left + r.width * 0.5;
    const ry = r.top + r.height * 0.5;
    const dx = rx - cx;
    const dy = ry - cy;

    let primary = 0;
    let cross = 0;
    if (dir === "up") {
      if (dy >= -4) continue;
      primary = -dy;
      cross = Math.abs(dx);
    } else if (dir === "down") {
      if (dy <= 4) continue;
      primary = dy;
      cross = Math.abs(dx);
    } else if (dir === "left") {
      if (dx >= -4) continue;
      primary = -dx;
      cross = Math.abs(dy);
    } else if (dir === "right") {
      if (dx <= 4) continue;
      primary = dx;
      cross = Math.abs(dy);
    }

    const score = primary + cross * 2.4;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  if (bestIdx >= 0) return bestIdx;
  if (dir === "down" || dir === "right") return (currentIdx + 1) % rects.length;
  return (currentIdx - 1 + rects.length) % rects.length;
}

export function triggerGamepadRumble(gp, { duration = 110, weakMagnitude = 0.25, strongMagnitude = 0.15 } = {}) {
  const actuator = gp && gp.vibrationActuator;
  if (!actuator || typeof actuator.playEffect !== "function") return false;
  try {
    const res = actuator.playEffect("dual-rumble", {
      startDelay: 0,
      duration: Math.max(20, Math.min(500, Math.round(duration))),
      weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
      strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
    });
    if (res && typeof res.catch === "function") res.catch(() => {});
    return true;
  } catch (_) {
    return false;
  }
}

export function selectRaceOpponents(
  playerIdx,
  count = 5,
  sameCar = false,
  playerUpgrades = null,
  playerColorIdx = 0
) {
  const playerCarDef = CAR_DEFS[playerIdx] || CAR_DEFS[0];

  if (sameCar) {
    const colors = playerCarDef.colors;
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        carIdx: playerIdx,
        colorIdx: (playerColorIdx + 1 + i) % colors.length,
      });
    }
    return list;
  }

  // F1-Exclusive Matchmaking: any F1 car races strictly against other F1 cars (never GT1/Le Mans/street)
  if (isF1Car(playerCarDef)) {
    const f1Other = [];
    const f1All = [];
    for (let idx = 0; idx < CAR_DEFS.length; idx++) {
      if (isF1Car(CAR_DEFS[idx])) {
        f1All.push(idx);
        if (idx !== playerIdx) f1Other.push(idx);
      }
    }

    // Shuffle distinct other F1 models first so grids vary from race to race
    for (let i = f1Other.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [f1Other[i], f1Other[j]] = [f1Other[j], f1Other[i]];
    }

    const f1Cycle = [...f1All];
    for (let i = f1Cycle.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [f1Cycle[i], f1Cycle[j]] = [f1Cycle[j], f1Cycle[i]];
    }

    const chosenIndices = [];
    for (let i = 0; i < count; i++) {
      if (i < f1Other.length) {
        chosenIndices.push(f1Other[i]);
      } else {
        chosenIndices.push(f1Cycle[(i - f1Other.length) % f1Cycle.length]);
      }
    }

    // Vary paint schemes across repeated F1 models so each slot looks distinct
    const colorSeenCount = new Map();
    return chosenIndices.map((idx) => {
      const colors = CAR_DEFS[idx].colors;
      const seen = colorSeenCount.get(idx) || 0;
      colorSeenCount.set(idx, seen + 1);
      const baseOffset = idx === playerIdx ? (playerColorIdx + 1) % colors.length : 0;
      return {
        carIdx: idx,
        colorIdx: (baseOffset + seen) % colors.length,
      };
    });
  }

  // Non-F1 cars: PP-proximity matchmaking, strictly excluding F1 cars
  const playerPP = calcCarPP(playerCarDef, playerUpgrades);
  const candidates = CAR_DEFS.map((c, idx) => ({
    idx,
    pp: calcCarPP(c, null),
    diff: Math.abs(calcCarPP(c, null) - playerPP),
  }))
    .filter((x) => x.idx !== playerIdx && !isF1Car(CAR_DEFS[x.idx]))
    .sort((a, b) => a.diff - b.diff);

  // Prefer cars within ±110 PP of the player's current PP, filling from closest overall if needed
  const closePool = candidates.filter((x) => x.diff <= 110);
  const working = closePool.length >= count ? [...closePool] : candidates.slice(0, Math.max(count + 2, count));
  // Lightly shuffle within the close PP pool for varied grids while staying balanced
  for (let i = Math.min(working.length - 1, count + 3); i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = working[i];
    working[i] = working[j];
    working[j] = tmp;
  }

  return working.slice(0, count).map((x) => ({
    carIdx: x.idx,
    colorIdx: Math.floor(Math.random() * CAR_DEFS[x.idx].colors.length),
  }));
}

class PixelTurismoApp {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.renderer = new RetroRenderer(this.canvas);
    this.audio = new RetroAudio();
    this.save = loadSave();

    this.state = "TITLE"; // TITLE | GARAGE | TRACKS | LICENSE | MISSIONS | MISSION_BRIEFING | RACING | FINISH_CINEMA | PAUSED | RESULTS | LICENSE_RESULT | MISSION_RESULT
    this.garageMode = "garage"; // "garage" (encyclopedia/tuning) | "race" (car select for GP / Time Trial)
    this.raceMode = "GRAND_PRIX"; // GRAND_PRIX | TIME_TRIAL | LICENSE | MISSION
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    this.licenseGateMesh = null;
    this.selectedMissionChapter = "ch1";
    this.activeMission = null;
    this.pendingBriefingMissionId = null;
    this.missionGeometry = null;
    this.missionGateMesh = null;
    this.missionRuntime = null;
    const savedCarIdx = CAR_DEFS.findIndex((c) => c.id === this.save.lastCarId);
    this.selectedCarIdx = savedCarIdx >= 0 ? savedCarIdx : 2; // Default Supra A80 (0 Cr starter)
    this.selectedColorIdx = this.save.lastColorIdx || 0;
    this.garageSort = "id"; // id | pp_desc | pp_asc
    this.pendingTuneAction = null;
    this.selectedTrackIdx = 0; // Monza (Starter Track)
    this.selectedTrackRegion = "all"; // all | europe | asia_me
    this.lapCount = 3;
    this.aiDifficulty = 1.03;
    this.aiTier = "PRO";
    this.aiCount = 5;
    this.sameCarMode = false;
    this.gpwSelectedDiff = "PRO";
    this.gpwSelectedTrackIdx = 0;
    this.rolSelectedSeriesId = LEGEND_SERIES[0].id;
    this.rolSelectedDiff = "PRO";
    this.activeWeekend = null;
    this.finishCinemaTimer = 0;
    this.finishCinemaDuration = 5.4;

    this.turntableAngle = 0.65;
    this.turntableDragging = false;
    this.lastDragX = 0;
    this.titleShowcaseTimer = 0;
    this.titleShowcaseCars = ["mclaren_mp4_4", "mazda_787b", "ferrari_f8", "ae86_trueno", "ferrari_f2007", "f1_2026_proto"]
      .map((id) => CAR_DEFS.findIndex((c) => c.id === id))
      .filter((i) => i >= 0);
    this.titleShowcasePos = 0;

    this.keys = {};
    this.touchMode = this.save.settings.touchMode || "auto";
    this.steerSensitivity = this.save.settings.steerSensitivity ?? 1.0;
    this.touchDetected =
      window.matchMedia("(pointer: coarse)").matches ||
      (navigator.maxTouchPoints || 0) > 0;
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this.gamepadIndex = null;
    this.gamepadConnected = false;
    this.gamepadState = readGamepadSnapshot(null);
    this._prevGamepadButtons = {
      cycleCam: false,
      pause: false,
      confirm: false,
      back: false,
      prevTab: false,
      nextTab: false,
    };
    this._gpNavHoldDir = null;
    this._gpNavNextMoveMs = 0;
    this._gpFocusedEl = null;
    this._lastRumbleTime = 0;
    this._gamepadToastTimer = null;
    this.dualsense = new DualSenseController(() => this._syncDualSenseUI());
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this.camMode = this.save.settings.camMode || 0;
    this.camNames = ["CHASE", "FAR CHASE", "HOOD", "COCKPIT"];
    this.camPos = [0, 5, -10];
    this.camTarget = [0, 1, 0];
    this.cockpitPitch = 0;
    this.cockpitRoll = 0;

    this.carMeshCache = new Map();
    this.cockpitMeshCache = new Map();
    this.cockpitDisplayAssets = buildCockpitDisplayAssets(this.renderer.gl);
    this.trackInstance = null;
    this.cars = [];
    this.particles = [];
    this.countdownTimer = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;

    this.turntableStageMesh = this._buildTurntableStage();

    this.minimapCanvas = document.getElementById("minimapCanvas");
    this.minimapCtx = this.minimapCanvas.getContext("2d");
    this.tachoCanvas = document.getElementById("tachoCanvas");
    this.tachoCtx = this.tachoCanvas.getContext("2d");

    this._applySavedSettings();
    this._initWorldMapSVG();
    this._bindUI();
    this._bindInputs();
    this._populateGarage();
    this._populateTracks();
    this._populateLicenseCenter();
    this._populateMissions();
    this._trophyFilter = "all";
    this._trophyToastQueue = [];
    this._trophyToastActive = false;
    this._trophyToastTimer = null;
    this._checkTrophies({ retroactive: true });
    this._populateTrophies();
    this._activeCafeMenuId = CAFE_MENUS[0].id;
    this._cafeTypeTimer = null;
    this._cafeTypeFullText = "";
    this._cafeTypeTargetEl = null;
    this._cafeTypeHintEl = null;
    this.activeCafeChamp = null;
    this.ghostEnabled = this.save.settings.ghostEnabled !== false;
    this._ghostRecordSamples = [];
    this._ghostRecordTimer = 0;
    this._ghostLapDist = 0;
    this._activeGhost = null;
    this._customChallengeGhosts = {};
    this._lbCloudCache = {};
    this._lbReturnState = "TRACKS";
    this._lbSelectedTrackId = TRACK_DEFS[0].id;
    this._syncCafeBadges();
    this._updateTitleCaption();
    this._updateGlobalBar();
    this._handleViewportResize();
    this._tutActive = false;
    this._tutStepIdx = 0;
    this._tutGiftToastTimer = null;
    this._firstRaceTipTimer = null;
    this._tutAutoTimer = null;
    this._maybeAutoStartTutorial();
    setInterval(() => this._updateGlobalClock(), 15000);

    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _applySavedSettings() {
    const s = this.save.settings;
    const [w, h] = (s.resolution || "640x400").split("x").map(Number);
    if (w && h) this.renderer.setResolution(w, h);
    this.renderer.ps1Snap = s.ps1Snap !== false;
    this.renderer.dither = s.dither !== false;
    this.renderer.scanlines = s.scanlines !== false;
    this.renderer.fxClearcoat = !!s.fxClearcoat;
    this.renderer.fxEnvRefl = !!s.fxEnvRefl;
    this.renderer.fxMotionBlur = !!s.fxMotionBlur;
    this.renderer.fxWaterRefl = !!s.fxWaterRefl;
    this.renderer.fxGodRays = !!s.fxGodRays;
    this.renderer.fxShadows = !!s.fxShadows;
    const vol = typeof s.volume === "number" && isFinite(s.volume) ? Math.max(0, Math.min(1, s.volume)) : 0.75;
    const bgmVol = typeof s.bgmVolume === "number" && isFinite(s.bgmVolume) ? Math.max(0, Math.min(1, s.bgmVolume)) : 0.70;
    const balance = typeof s.audioBalance === "number" && isFinite(s.audioBalance) ? Math.max(-1, Math.min(1, s.audioBalance)) : 0;
    this.sfxVolume = vol;
    this.bgmVolume = bgmVol;
    this.sfxMuted = !!s.sfxMuted;
    this.bgmMuted = !!s.bgmMuted;
    this.audioBalance = balance;
    this.raceBgmEnabled = s.raceBgmEnabled !== false;
    this.raceBgmMode = ["auto", "random", "race_eurorock", "race_jfusion", "race_senna", "menu_original"].includes(s.raceBgmMode)
      ? s.raceBgmMode
      : "auto";
    this.audio?.setVolume?.(vol);
    this.audio?.setBgmVolume?.(bgmVol);
    this.audio?.setSfxMuted?.(this.sfxMuted);
    this.audio?.setBgmMuted?.(this.bgmMuted);
    this.audio?.setAudioBalance?.(this.audioBalance);
    this.audio?.setRaceBgmEnabled?.(this.raceBgmEnabled);
    this.audio?.setMuted?.(!!s.muted);
    this.lapCount = Math.max(1, Math.min(20, Math.round(Number(s.lastLaps) || 3)));
    this.aiCount = Math.max(1, Math.min(20, Math.round(Number(s.lastAiCount) || 5)));
    this._syncRaceOptionSliders();
    this.targetFps = sanitizeTargetFps(s.targetFps);
    this.showFps = !!s.showFps;
    this.haloMode = ["transparent", "hidden", "solid"].includes(s.haloMode) ? s.haloMode : "transparent";
    this.hudOpacity =
      typeof s.hudOpacity === "number" && isFinite(s.hudOpacity)
        ? Math.max(55, Math.min(100, Math.round(s.hudOpacity)))
        : 100;
    this.accentTheme = ["red", "cyan", "gold", "green"].includes(s.accentTheme) ? s.accentTheme : "red";
    this._applyUiCustomization();
    document.body.classList.toggle("is-touch-device", !!this.touchDetected);
    this._fpsFrames = 0;
    this._fpsElapsed = 0;
    this._physicsAccum = 0;
    this._lastRenderTime = 0;
    this._staticFrameDirty = true;
    this.touchMode = s.touchMode || "auto";
    this.touchLayout = cloneTouchLayout(s.touchLayout);
    this.keybindings = normalizeKeybindings(s.keybindings);
    this._kbListeningAction = null;
    this._applyTouchLayout();
    this._syncControlsTip();
    this.steerSensitivity = typeof s.steerSensitivity === "number" ? s.steerSensitivity : 1.0;
    this.camMode = (s.camMode || 0) % this.camNames.length;
    this.assistLineMode = s.assistLineMode || "both";
    this.towerDisplay = s.towerDisplay || "driver";
    this.playerName = sanitizePlayerName(s.playerName);
    this.playerFlag = typeof s.playerFlag === "string" ? s.playerFlag : "🇭🇰";

    document.getElementById("set-res").value = s.resolution || "640x400";
    document.getElementById("set-snap").checked = this.renderer.ps1Snap;
    document.getElementById("set-dither").checked = this.renderer.dither;
    document.getElementById("set-scanlines").checked = this.renderer.scanlines;
    const fxMap = [
      ["set-fx-clearcoat", this.renderer.fxClearcoat],
      ["set-fx-envrefl", this.renderer.fxEnvRefl],
      ["set-fx-motionblur", this.renderer.fxMotionBlur],
      ["set-fx-waterrefl", this.renderer.fxWaterRefl],
      ["set-fx-godrays", this.renderer.fxGodRays],
      ["set-fx-shadows", this.renderer.fxShadows],
    ];
    for (const [id, val] of fxMap) {
      const el = document.getElementById(id);
      if (el) el.checked = !!val;
    }
    const setTargetFpsEl = document.getElementById("set-target-fps");
    if (setTargetFpsEl) setTargetFpsEl.value = String(this.targetFps);
    const setShowFpsEl = document.getElementById("set-show-fps");
    if (setShowFpsEl) setShowFpsEl.checked = !!this.showFps;
    const setHaloEl = document.getElementById("set-halo-mode");
    if (setHaloEl) setHaloEl.value = this.haloMode;
    const fpsEl = document.getElementById("fps-counter");
    if (fpsEl) fpsEl.classList.toggle("hidden", !this.showFps);
    document.getElementById("set-assist-line").value = this.assistLineMode;
    document.getElementById("set-tower-display").value = this.towerDisplay;
    document.getElementById("set-player-name").value = this.playerName;
    document.getElementById("set-player-flag").value = this.playerFlag;
    document.getElementById("set-mute").checked = !!s.muted;
    this._syncAudioMixerUI();
    document.getElementById("set-touch").value = this.touchMode;
    document.getElementById("set-sens").value = String(this.steerSensitivity);
    document.getElementById("set-sens-val").textContent = `${this.steerSensitivity.toFixed(2)}×`;
    document.getElementById("btn-mute-hud").textContent = s.muted ? "🔇" : "🔊";
    document.getElementById("cam-label").textContent = this.camNames[this.camMode];
  }

  _buildTurntableStage() {
    const mb = new MeshBuilder();
    // Dark studio platform with subtle checkerboard rim
    mb.addBox(0, -0.25, 0, 8.2, 0.5, 8.2, [0.16, 0.2, 0.28], [3, 2]);
    mb.addBox(0, -0.45, 0, 26, 0.2, 26, [0.06, 0.08, 0.12], [2, 2]);
    return mb.build(this.renderer.gl);
  }

  _getCarMeshes(carIdx, colorIdx) {
    const key = `${carIdx}_${colorIdx}`;
    if (!this.carMeshCache.has(key)) {
      this.carMeshCache.set(key, buildCarMeshes(this.renderer.gl, CAR_DEFS[carIdx], colorIdx));
    }
    return this.carMeshCache.get(key);
  }

  _getCockpitMeshes(carIdx, colorIdx) {
    const key = `${carIdx}_${colorIdx}`;
    if (!this.cockpitMeshCache.has(key)) {
      this.cockpitMeshCache.set(key, buildCockpitMeshes(this.renderer.gl, CAR_DEFS[carIdx], colorIdx));
    }
    return this.cockpitMeshCache.get(key);
  }

  _updateGlobalClock() {
    const timeEl = document.getElementById("gt-bar-time");
    const dateEl = document.getElementById("gt-bar-date");
    if (!timeEl && !dateEl) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    if (timeEl) timeEl.textContent = `${hh}:${mm}`;
    if (dateEl) {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      dateEl.textContent = `${months[now.getMonth()]} ${now.getDate()}`;
    }
  }

  _updateGlobalBar() {
    const crEl = document.getElementById("gt-bar-credits");
    if (crEl) crEl.textContent = this.save.credits.toLocaleString();

    const carDef = CAR_DEFS[this.selectedCarIdx] || CAR_DEFS[0];
    if (carDef) {
      const upg = this.save.upgrades[carDef.id];
      const tuned = getTunedCarStats(carDef, upg);
      const pp = calcCarPP(carDef, upg);
      const nameEl = document.getElementById("gt-bar-car-name");
      const specEl = document.getElementById("gt-bar-car-specs");
      const ppEl = document.getElementById("gt-bar-car-pp");
      if (nameEl) nameEl.textContent = carDef.zhName;
      if (specEl) specEl.textContent = `${carDef.drivetrain} · ${tuned.actualPS} PS · ${tuned.weightKg} kg`;
      if (ppEl) ppEl.textContent = `PP ${pp.toFixed(2)}`;
    }

    const garEl = document.getElementById("gt-bar-garage-count");
    if (garEl) garEl.innerHTML = `GARAGE <b>${this.save.unlockedCars.length}/${CAR_DEFS.length}</b>`;

    const licEl = document.getElementById("gt-bar-lic-badge");
    if (licEl) {
      const hasS = hasPassedTier(this.save.licenses, "S");
      const hasA = hasPassedTier(this.save.licenses, "A");
      const hasB = hasPassedTier(this.save.licenses, "B");
      licEl.className = "gtb-lic-badge" + (hasS ? " tier-s" : hasA ? " tier-a" : hasB ? " tier-b" : "");
      licEl.textContent = hasS ? "LIC: SUPER" : hasA ? "LIC: NAT-A" : hasB ? "LIC: NAT-B" : "LIC: —";
    }

    this._updateGlobalClock();
  }

  _applyUiCustomization() {
    const appEl = document.getElementById("app");
    const theme = ["red", "cyan", "gold", "green"].includes(this.accentTheme) ? this.accentTheme : "red";
    const opacity = Math.max(55, Math.min(100, Math.round(Number(this.hudOpacity) || 100)));
    if (appEl) {
      appEl.classList.remove("accent-cyan", "accent-gold", "accent-green");
      if (theme !== "red") appEl.classList.add(`accent-${theme}`);
    }
    document.documentElement.style.setProperty("--hud-opacity", String((opacity / 100).toFixed(2)));
    const fpsEl = document.getElementById("fps-counter");
    if (fpsEl) fpsEl.classList.toggle("hidden", !this.showFps);
  }

  _syncUiCustomizeModal() {
    const fpsCk = document.getElementById("ui-cust-fps");
    const scanCk = document.getElementById("ui-cust-scanlines");
    const ditherCk = document.getElementById("ui-cust-dither");
    const opRange = document.getElementById("ui-cust-hud-opacity");
    const opVal = document.getElementById("ui-cust-hud-opacity-val");
    if (fpsCk) fpsCk.checked = !!this.showFps;
    if (scanCk) scanCk.checked = !!this.renderer.scanlines;
    if (ditherCk) ditherCk.checked = !!this.renderer.dither;
    const op = Math.max(55, Math.min(100, Math.round(Number(this.hudOpacity) || 100)));
    if (opRange) opRange.value = String(op);
    if (opVal) opVal.textContent = `${op}%`;
    document.querySelectorAll("#ui-cust-accent-row .ui-accent-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.accentTheme === (this.accentTheme || "red"));
    });
  }

  _openUiCustomizeModal() {
    this._syncUiCustomizeModal();
    document.getElementById("screen-ui-customize")?.classList.add("active");
    this.audio?.playBeep?.(640, 0.05, "triangle");
  }

  _closeUiCustomizeModal() {
    document.getElementById("screen-ui-customize")?.classList.remove("active");
  }

  _persistUiCustomization() {
    this.save.settings = {
      ...this.save.settings,
      showFps: !!this.showFps,
      scanlines: !!this.renderer.scanlines,
      dither: !!this.renderer.dither,
      hudOpacity: this.hudOpacity,
      accentTheme: this.accentTheme,
    };
    writeSave(this.save);
    const sf = document.getElementById("set-show-fps");
    if (sf) sf.checked = !!this.showFps;
    const ss = document.getElementById("set-scanlines");
    if (ss) ss.checked = !!this.renderer.scanlines;
    const sd = document.getElementById("set-dither");
    if (sd) sd.checked = !!this.renderer.dither;
  }

  _bindUiCustomizeModal() {
    const fpsCk = document.getElementById("ui-cust-fps");
    if (fpsCk) {
      fpsCk.onchange = () => {
        this.showFps = !!fpsCk.checked;
        this._fpsFrames = 0;
        this._fpsElapsed = 0;
        this._applyUiCustomization();
        this._persistUiCustomization();
      };
    }
    const scanCk = document.getElementById("ui-cust-scanlines");
    if (scanCk) {
      scanCk.onchange = () => {
        this.renderer.scanlines = !!scanCk.checked;
        this._persistUiCustomization();
      };
    }
    const ditherCk = document.getElementById("ui-cust-dither");
    if (ditherCk) {
      ditherCk.onchange = () => {
        this.renderer.dither = !!ditherCk.checked;
        this._persistUiCustomization();
      };
    }
    const opRange = document.getElementById("ui-cust-hud-opacity");
    const opVal = document.getElementById("ui-cust-hud-opacity-val");
    if (opRange) {
      opRange.oninput = () => {
        this.hudOpacity = Math.max(55, Math.min(100, Math.round(Number(opRange.value) || 100)));
        if (opVal) opVal.textContent = `${this.hudOpacity}%`;
        this._applyUiCustomization();
        this._persistUiCustomization();
        this._markStyleCustomized();
      };
    }
    const accentRow = document.getElementById("ui-cust-accent-row");
    if (accentRow) {
      accentRow.onclick = (e) => {
        const btn = e.target.closest(".ui-accent-btn[data-accent-theme]");
        if (!btn) return;
        this.accentTheme = btn.dataset.accentTheme || "red";
        this._applyUiCustomization();
        this._syncUiCustomizeModal();
        this._persistUiCustomization();
        this._markStyleCustomized();
        this.audio?.playBeep?.(720, 0.045, "triangle");
      };
    }
    const resetBtn = document.getElementById("btn-ui-cust-reset");
    if (resetBtn) {
      resetBtn.onclick = () => {
        this.showFps = false;
        this.renderer.scanlines = true;
        this.renderer.dither = true;
        this.hudOpacity = 100;
        this.accentTheme = "red";
        this._applyUiCustomization();
        this._syncUiCustomizeModal();
        this._persistUiCustomization();
        this.audio?.playBeep?.(520, 0.055, "triangle");
      };
    }
    const closeBtn = document.getElementById("btn-ui-cust-close");
    if (closeBtn) closeBtn.onclick = () => this._closeUiCustomizeModal();
    const xBtn = document.getElementById("btn-ui-cust-x");
    if (xBtn) xBtn.onclick = () => this._closeUiCustomizeModal();
  }

  _togglePtDrawer(forceOpen = null) {
    const drawer = document.getElementById("pt-drawer");
    const backdrop = document.getElementById("pt-drawer-backdrop");
    const btn = document.getElementById("btn-pt-menu");
    if (!drawer) return;
    const isOpen = !drawer.classList.contains("hidden");
    const nextOpen = forceOpen === null ? !isOpen : !!forceOpen;
    drawer.classList.toggle("hidden", !nextOpen);
    backdrop?.classList.toggle("hidden", !nextOpen);
    if (btn) btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
  }

  _showScreen(name) {
    this._togglePtDrawer(false);
    const hideGlobalBar =
      name === "RACING" ||
      name === "FINISH_CINEMA" ||
      name === "PAUSE" ||
      name === "RESULTS" ||
      name === "LICENSE_RESULT" ||
      name === "MISSION_RESULT" ||
      name === "QUALI_RESULTS";
    const gBar = document.getElementById("gt-global-bar");
    const appEl = document.getElementById("app");
    if (gBar) gBar.classList.toggle("hidden", hideGlobalBar);
    if (appEl) appEl.classList.toggle("has-global-bar", !hideGlobalBar);
    if (!hideGlobalBar) this._updateGlobalBar();

    document.querySelectorAll(".overlay-screen").forEach((el) => el.classList.remove("active"));
    const hud = document.getElementById("hud");
    hud.classList.add("hidden");
    hud.classList.remove("cockpit-active");
    if (name !== "RACING") {
      this._hideFirstRaceTip();
    }
    const cinema = document.getElementById("finish-cinema");
    if (cinema) cinema.classList.add("hidden");

    if (name === "TITLE") document.getElementById("screen-title").classList.add("active");
    else if (name === "GARAGE") document.getElementById("screen-garage").classList.add("active");
    else if (name === "TRACKS") document.getElementById("screen-tracks").classList.add("active");
    else if (name === "GP_WEEKEND") document.getElementById("screen-gp-weekend").classList.add("active");
    else if (name === "ROAD_OF_LEGEND") document.getElementById("screen-road-legend").classList.add("active");
    else if (name === "QUALI_RESULTS") document.getElementById("screen-quali-results").classList.add("active");
    else if (name === "LICENSE") document.getElementById("screen-license").classList.add("active");
    else if (name === "MISSIONS") document.getElementById("screen-missions").classList.add("active");
    else if (name === "TROPHIES") document.getElementById("screen-trophies").classList.add("active");
    else if (name === "CAFE") document.getElementById("screen-cafe").classList.add("active");
    else if (name === "CAFE_DETAIL") {
      document.getElementById("screen-cafe").classList.add("active");
      document.getElementById("screen-cafe-detail").classList.add("active");
    } else if (name === "CAFE_REWARD") {
      document.getElementById("screen-cafe").classList.add("active");
      document.getElementById("screen-cafe-reward").classList.add("active");
    } else if (name === "LEADERBOARD") {
      const bgId = this._lbReturnState === "PAUSE" ? "screen-pause" : "screen-tracks";
      document.getElementById(bgId)?.classList.add("active");
      document.getElementById("screen-leaderboard")?.classList.add("active");
    }
    else if (name === "MISSION_BRIEFING") {
      document.getElementById("screen-missions").classList.add("active");
      document.getElementById("screen-mission-briefing").classList.add("active");
    } else if (name === "SENNA_BRIEFING") {
      const bgId = this._sennaReturnState === "MISSIONS" ? "screen-missions" : "screen-title";
      document.getElementById(bgId)?.classList.add("active");
      document.getElementById("screen-senna-briefing")?.classList.add("active");
    } else if (name === "TUNE_CONFIRM") {
      document.getElementById("screen-garage").classList.add("active");
      document.getElementById("screen-tune-confirm").classList.add("active");
    } else if (name === "CAR_STORY") {
      document.getElementById("screen-garage").classList.add("active");
      document.getElementById("screen-car-story").classList.add("active");
    } else if (name === "SETTINGS") document.getElementById("screen-settings").classList.add("active");
    else if (name === "FINISH_CINEMA") {
      if (cinema) cinema.classList.remove("hidden");
    } else if (name === "PAUSE") {
      hud.classList.remove("hidden");
      document.getElementById("screen-pause").classList.add("active");
    } else if (name === "RESULTS") {
      document.getElementById("screen-results").classList.add("active");
    } else if (name === "LICENSE_RESULT" || name === "MISSION_RESULT") {
      hud.classList.remove("hidden");
      document.getElementById("screen-license-result").classList.add("active");
    } else if (name === "RACING") {
      hud.classList.remove("hidden");
      this._handleViewportResize();
    }

    if (name !== "RACING") {
      // Immediately release DualSense adaptive trigger tension when leaving active driving
      this.dualsense?.resetTriggers?.(true);
    }
    if (name === "PAUSE" || name === "LICENSE_RESULT" || name === "MISSION_RESULT") {
      this._staticFrameDirty = true;
    }
    this._currentScreenName = name;
    this._syncSceneBGM(name);
    this._clearGamepadFocus();
  }

  _resolveRaceBgmId(trackIdOverride = null) {
    const mode = this.raceBgmMode || "auto";
    if (mode === "random") {
      const pool = ["race_eurorock", "race_jfusion", "race_brazil", "race_vegas", "race_senna"];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (mode !== "auto") return mode;
    const tid = trackIdOverride || this.trackDef?.id || TRACK_DEFS[this.selectedTrackIdx]?.id || "monza";
    if (this.raceMode === "SENNA_DUEL" || tid === "macau") return "race_senna";
    if (tid === "interlagos") return "race_brazil";
    if (tid === "las_vegas") return "race_vegas";
    if (tid === "monaco" || tid === "suzuka" || tid === "yas_marina" || tid === "albert_park") return "race_jfusion";
    return "race_eurorock";
  }

  _resolvePreviewBgmId() {
    const modeEl = document.getElementById("set-bgm-mode");
    const mode = modeEl ? modeEl.value : this.raceBgmMode || "auto";
    if (mode === "auto" || mode === "random") {
      const cycle = [
        "race_eurorock",
        "race_jfusion",
        "race_brazil",
        "race_vegas",
        "race_senna",
        "garage_lounge",
        "results_victory",
        "menu_original",
      ];
      const idx = (this._bgmPreviewCycleIdx || 0) % cycle.length;
      this._bgmPreviewCycleIdx = idx + 1;
      return cycle[idx];
    }
    return mode;
  }

  _stopBgmPreview(restoreScene = false) {
    this._bgmPreviewActive = false;
    const btn = document.getElementById("btn-bgm-preview");
    if (btn) btn.textContent = "▶ 試聽";
    if (restoreScene && this._currentScreenName) {
      this._syncSceneBGM(this._currentScreenName);
    }
  }

  _formatAudioBalanceLabel(balance = 0) {
    const pct = Math.round(Math.max(-1, Math.min(1, balance)) * 100);
    if (pct === 0) return "平衡";
    if (pct < 0) return `引擎 +${Math.abs(pct)}%`;
    return `音樂 +${pct}%`;
  }

  _syncAudioMixerUI() {
    const sfxPct = Math.round(Math.max(0, Math.min(1, this.sfxVolume ?? 0.75)) * 100);
    const bgmPct = Math.round(Math.max(0, Math.min(1, this.bgmVolume ?? 0.70)) * 100);
    const balPct = Math.round(Math.max(-1, Math.min(1, this.audioBalance ?? 0)) * 100);
    const balLabel = this._formatAudioBalanceLabel(this.audioBalance ?? 0);

    // SETTINGS controls
    const setVolEl = document.getElementById("set-vol");
    if (setVolEl) setVolEl.value = String(sfxPct);
    const setVolVal = document.getElementById("set-vol-val");
    if (setVolVal) setVolVal.textContent = this.sfxMuted ? "靜音" : `${sfxPct}%`;

    const setBgmVolEl = document.getElementById("set-bgm-vol");
    if (setBgmVolEl) setBgmVolEl.value = String(bgmPct);
    const setBgmVolVal = document.getElementById("set-bgm-vol-val");
    if (setBgmVolVal) setBgmVolVal.textContent = this.bgmMuted ? "靜音" : `${bgmPct}%`;

    const setBalEl = document.getElementById("set-balance");
    if (setBalEl) setBalEl.value = String(balPct);
    const setBalVal = document.getElementById("set-balance-val");
    if (setBalVal) setBalVal.textContent = balPct === 0 ? "平衡 (0)" : balLabel;

    const raceBgmEl = document.getElementById("set-race-bgm");
    if (raceBgmEl) raceBgmEl.checked = this.raceBgmEnabled !== false;
    const bgmModeEl = document.getElementById("set-bgm-mode");
    if (bgmModeEl) bgmModeEl.value = this.raceBgmMode || "auto";

    // PAUSE Audio Mixer controls
    const pSfxEl = document.getElementById("pause-sfx-vol");
    if (pSfxEl) pSfxEl.value = String(sfxPct);
    const pSfxVal = document.getElementById("pause-sfx-vol-val");
    if (pSfxVal) pSfxVal.textContent = this.sfxMuted ? "靜音" : `${sfxPct}%`;
    const pSfxMute = document.getElementById("pause-sfx-mute");
    if (pSfxMute) {
      pSfxMute.textContent = this.sfxMuted ? "🔇" : "🔊";
      pSfxMute.classList.toggle("muted", !!this.sfxMuted);
    }

    const pBgmEl = document.getElementById("pause-bgm-vol");
    if (pBgmEl) pBgmEl.value = String(bgmPct);
    const pBgmVal = document.getElementById("pause-bgm-vol-val");
    if (pBgmVal) pBgmVal.textContent = this.bgmMuted ? "靜音" : `${bgmPct}%`;
    const pBgmMute = document.getElementById("pause-bgm-mute");
    if (pBgmMute) {
      pBgmMute.textContent = this.bgmMuted ? "🔇" : "🔊";
      pBgmMute.classList.toggle("muted", !!this.bgmMuted);
    }

    const pBalEl = document.getElementById("pause-balance");
    if (pBalEl) pBalEl.value = String(balPct);
    const pBalVal = document.getElementById("pause-balance-val");
    if (pBalVal) pBalVal.textContent = balLabel;
  }

  _persistAudioMixerSettings() {
    this.save.settings = {
      ...this.save.settings,
      volume: this.sfxVolume,
      bgmVolume: this.bgmVolume,
      sfxMuted: !!this.sfxMuted,
      bgmMuted: !!this.bgmMuted,
      audioBalance: this.audioBalance,
      raceBgmEnabled: this.raceBgmEnabled !== false,
      raceBgmMode: this.raceBgmMode || "auto",
    };
    writeSave(this.save);
  }

  _syncSceneBGM(screenName) {
    if (!this.audio?.ctx) return;
    if (this._bgmPreviewActive && screenName === "SETTINGS") return;
    if (screenName !== "SETTINGS" && this._bgmPreviewActive) {
      this._stopBgmPreview(false);
    }
    if (screenName === "TITLE") {
      this.audio.setBgmPausedMode?.(false);
      this.audio.playBGM("menu_original", { inRace: false });
    } else if (
      screenName === "GARAGE" ||
      screenName === "TUNE_CONFIRM" ||
      screenName === "CAR_STORY" ||
      screenName === "TRACKS" ||
      screenName === "GP_WEEKEND" ||
      screenName === "ROAD_OF_LEGEND" ||
      screenName === "QUALI_RESULTS" ||
      screenName === "LICENSE" ||
      screenName === "MISSIONS" ||
      screenName === "MISSION_BRIEFING" ||
      screenName === "SENNA_BRIEFING"
    ) {
      this.audio.setBgmPausedMode?.(false);
      this.audio.playBGM("garage_lounge", { inRace: false });
    } else if (screenName === "RACING") {
      this.audio.setBgmPausedMode?.(false);
      if (this.raceBgmEnabled) {
        const trackId = this._activeRaceBgmId || this._resolveRaceBgmId();
        this.audio.playBGM(trackId, { inRace: true });
      } else {
        this.audio.stopBGM(0.32);
      }
    } else if (screenName === "PAUSE") {
      // Keep race BGM softly ducked while paused so players can hear mixer adjustments live & resume seamlessly
      if (this.raceBgmEnabled && this.audio.currentBgmId) {
        this.audio.setBgmPausedMode?.(true);
      } else if (!this.raceBgmEnabled) {
        this.audio.stopBGM(0.3);
      }
    } else if (
      screenName === "FINISH_CINEMA" ||
      screenName === "RESULTS" ||
      screenName === "LICENSE_RESULT" ||
      screenName === "MISSION_RESULT"
    ) {
      this.audio.setBgmPausedMode?.(false);
      this.audio.playBGM("results_victory", { inRace: false });
    }
  }

  _openSettings(tabName = "display") {
    this._settingsReturnState = this.state === "GARAGE" ? "GARAGE" : "TITLE";
    document.getElementById("save-status-msg").textContent = "";
    this._renderSaveSummary();
    this._switchSettingsTab(tabName);
    this._showScreen("SETTINGS");
  }

  _switchSettingsTab(tabName = "display") {
    document.querySelectorAll(".settings-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    ["display", "audio", "save"].forEach((id) => {
      const panel = document.getElementById(`settings-panel-${id}`);
      if (panel) panel.classList.toggle("active", id === tabName);
    });
  }

  _renderSaveSummary() {
    const box = document.getElementById("save-summary-box");
    if (!box) return;
    const earnedLic = Object.values(this.save.licenses || {}).filter((r) => r && r.medal !== "none").length;
    const mStats = getTotalMissionStats(this.save.missions);
    const tSum = getTrophySummary(this.save);
    const unlockedTrackCount = TRACK_DEFS.filter((t) => isTrackUnlocked(t, this.save.licenses, this.save.unlockedTracks)).length;
    box.innerHTML = `
      <div class="save-stat-card"><label>目前積分 CREDITS</label><b>${this.save.credits.toLocaleString()} Cr</b></div>
      <div class="save-stat-card"><label>已解鎖車輛 GARAGE</label><b>${this.save.unlockedCars.length} / ${CAR_DEFS.length}</b></div>
      <div class="save-stat-card"><label>已解鎖賽道 TRACKS</label><b>${unlockedTrackCount} / ${TRACK_DEFS.length}</b></div>
      <div class="save-stat-card"><label>執照 / 任務 / 獎盃</label><b>${earnedLic}/${LICENSE_TESTS.length} · ${mStats.cleared}/${mStats.total} · 🏆${tSum.earned}/${tSum.total}</b></div>
    `;
  }

  _bindUI() {
    const unlockAudio = () => {
      this.audio.ensureContext();
    };

    // GT7-style Persistent Top Bar & Left PT Menu Drawer bindings
    const btnPtMenu = document.getElementById("btn-pt-menu");
    if (btnPtMenu) {
      btnPtMenu.onclick = () => {
        unlockAudio();
        this._togglePtDrawer();
        this.audio?.playBeep?.(620, 0.045, "triangle");
      };
    }
    const btnDrawerClose = document.getElementById("btn-drawer-close");
    if (btnDrawerClose) btnDrawerClose.onclick = () => this._togglePtDrawer(false);
    const drawerBackdrop = document.getElementById("pt-drawer-backdrop");
    if (drawerBackdrop) drawerBackdrop.onclick = () => this._togglePtDrawer(false);

    const btnDrawerHome = document.getElementById("btn-drawer-home");
    if (btnDrawerHome) {
      btnDrawerHome.onclick = () => {
        unlockAudio();
        this._togglePtDrawer(false);
        this.state = "TITLE";
        this._showScreen("TITLE");
      };
    }

    const openGarageFromBar = () => {
      unlockAudio();
      this._togglePtDrawer(false);
      this.garageMode = "garage";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };
    const btnDrawerGarage = document.getElementById("btn-drawer-garage");
    if (btnDrawerGarage) btnDrawerGarage.onclick = openGarageFromBar;
    const btnGtBarCar = document.getElementById("btn-gt-bar-car");
    if (btnGtBarCar) btnGtBarCar.onclick = openGarageFromBar;

    const openTrophiesScreen = () => {
      unlockAudio();
      this._togglePtDrawer(false);
      this.state = "TROPHIES";
      this._populateTrophies();
      this._showScreen("TROPHIES");
    };
    const btnDrawerTrophies = document.getElementById("btn-drawer-trophies");
    if (btnDrawerTrophies) btnDrawerTrophies.onclick = openTrophiesScreen;
    const btnTitleTrophies = document.getElementById("btn-trophies");
    if (btnTitleTrophies) btnTitleTrophies.onclick = openTrophiesScreen;

    const openCafeScreen = () => {
      unlockAudio();
      this._togglePtDrawer(false);
      this._stopCafeTypewriter();
      this.state = "CAFE";
      this._populateCafe();
      this._showScreen("CAFE");
    };
    const btnDrawerCafe = document.getElementById("btn-drawer-cafe");
    if (btnDrawerCafe) btnDrawerCafe.onclick = openCafeScreen;
    const btnTitleCafe = document.getElementById("btn-cafe");
    if (btnTitleCafe) btnTitleCafe.onclick = openCafeScreen;
    const btnCafeBack = document.getElementById("btn-cafe-back");
    if (btnCafeBack) {
      btnCafeBack.onclick = () => {
        unlockAudio();
        this._stopCafeTypewriter();
        this.state = "TITLE";
        this._showScreen("TITLE");
      };
    }
    const closeCafeDetail = () => {
      this._stopCafeTypewriter();
      this.state = "CAFE";
      this._populateCafe();
      this._showScreen("CAFE");
    };
    const btnCdClose = document.getElementById("btn-cd-close");
    if (btnCdClose) btnCdClose.onclick = closeCafeDetail;
    const btnCdBack = document.getElementById("btn-cd-back");
    if (btnCdBack) btnCdBack.onclick = closeCafeDetail;
    const btnCdClaim = document.getElementById("btn-cd-claim");
    if (btnCdClaim) {
      btnCdClaim.onclick = () => {
        unlockAudio();
        this._claimCafeMenuReward(this._activeCafeMenuId);
      };
    }
    const btnCdStartChamp = document.getElementById("btn-cd-start-champ");
    if (btnCdStartChamp) {
      btnCdStartChamp.onclick = () => {
        unlockAudio();
        this._startCafeChampionship(this._activeCafeMenuId);
      };
    }
    const btnCdGotoGarage = document.getElementById("btn-cd-goto-garage");
    if (btnCdGotoGarage) {
      btnCdGotoGarage.onclick = () => {
        unlockAudio();
        this._stopCafeTypewriter();
        const savedIdx = CAR_DEFS.findIndex((c) => c.id === this.save.lastCarId);
        if (savedIdx >= 0) this.selectedCarIdx = savedIdx;
        this.garageMode = "garage";
        this.state = "GARAGE";
        this._showScreen("GARAGE");
        this._renderGarageSelection();
      };
    }
    const cdDialogue = document.getElementById("cd-dialogue-box");
    if (cdDialogue) cdDialogue.onclick = () => this._skipCafeTypewriter();
    const crDialogue = document.getElementById("cr-dialogue-box");
    if (crDialogue) crDialogue.onclick = () => this._skipCafeTypewriter();
    const btnCrOk = document.getElementById("btn-cr-ok");
    if (btnCrOk) {
      btnCrOk.onclick = () => {
        unlockAudio();
        this._stopCafeTypewriter();
        this.state = "CAFE";
        this._populateCafe();
        this._showScreen("CAFE");
      };
    }

    // Time Trial Ghost Toggle & Leaderboard Modal Controls
    const btnGhostHud = document.getElementById("btn-ghost-hud");
    if (btnGhostHud) btnGhostHud.onclick = () => this._toggleGhost();
    const btnPauseGhost = document.getElementById("btn-pause-ghost");
    if (btnPauseGhost) btnPauseGhost.onclick = () => this._toggleGhost();
    const btnPauseTtLb = document.getElementById("btn-pause-tt-lb");
    if (btnPauseTtLb) {
      btnPauseTtLb.onclick = () => {
        unlockAudio();
        this._openLeaderboard(this.trackInstance?.def?.id || TRACK_DEFS[this.selectedTrackIdx]?.id, "PAUSE");
      };
    }
    const btnOpenLb = document.getElementById("btn-open-leaderboard");
    if (btnOpenLb) {
      btnOpenLb.onclick = () => {
        unlockAudio();
        this._openLeaderboard(TRACK_DEFS[this.selectedTrackIdx]?.id || TRACK_DEFS[0].id, "TRACKS");
      };
    }
    const closeLb = () => {
      const dest = this._lbReturnState === "PAUSE" ? "PAUSE" : "TRACKS";
      this.state = dest;
      this._showScreen(dest);
    };
    document.getElementById("btn-lb-close")?.addEventListener("click", closeLb);
    document.getElementById("btn-lb-done")?.addEventListener("click", closeLb);
    document.getElementById("lb-track-select")?.addEventListener("change", (e) => {
      this._lbSelectedTrackId = e.target.value;
      this._populateLeaderboard(this._lbSelectedTrackId);
    });
    document.getElementById("btn-lb-save-name")?.addEventListener("click", () => {
      const inp = document.getElementById("lb-player-name");
      const name = sanitizePlayerName(inp?.value || "YOU");
      this.playerName = name;
      this.save.settings.playerName = name;
      if (inp) inp.value = name;
      writeSave(this.save);
      const msg = document.getElementById("lb-status-msg");
      if (msg) {
        msg.style.color = "#69f0ae";
        msg.textContent = `✅ 暱稱已更新為「${name}」`;
      }
    });
    document.getElementById("btn-lb-copy-ghost")?.addEventListener("click", async () => {
      const msg = document.getElementById("lb-status-msg");
      const ghost = getBestLocalGhost(this._lbSelectedTrackId);
      if (!ghost) {
        if (msg) {
          msg.style.color = "#ff8a96";
          msg.textContent = "⚠️ 此賽道尚未有 PB Ghost，請先跑完一圈 TIME TRIAL！";
        }
        return;
      }
      try {
        const code = encodeGhostCode(ghost);
        let copied = false;
        try {
          await navigator.clipboard.writeText(code);
          copied = true;
        } catch (_) {}
        const inputEl = document.getElementById("lb-ghost-code-input");
        if (inputEl) inputEl.value = code;
        if (msg) {
          msg.style.color = "#69f0ae";
          msg.textContent = copied ? "✅ Ghost 挑戰碼已複製！可傳給朋友貼上挑戰。" : "✅ 已生成挑戰碼於下方輸入框，請手動複製！";
        }
      } catch (err) {
        if (msg) {
          msg.style.color = "#ff8a96";
          msg.textContent = `❌ ${err.message}`;
        }
      }
    });
    document.getElementById("btn-lb-clear-custom-ghost")?.addEventListener("click", () => {
      delete this._customChallengeGhosts[this._lbSelectedTrackId];
      if (this.raceMode === "TIME_TRIAL" && this.trackInstance?.def?.id === this._lbSelectedTrackId) {
        this._activeGhost = getBestLocalGhost(this._lbSelectedTrackId);
      }
      const msg = document.getElementById("lb-status-msg");
      if (msg) {
        msg.style.color = "#69f0ae";
        msg.textContent = "↺ 已切回本機 PB Ghost";
      }
      this._populateLeaderboard(this._lbSelectedTrackId);
    });
    document.getElementById("btn-lb-import-ghost")?.addEventListener("click", () => {
      const inp = document.getElementById("lb-ghost-code-input");
      const msg = document.getElementById("lb-status-msg");
      try {
        const g = decodeGhostCode(inp?.value || "");
        this._customChallengeGhosts[g.trackId] = g;
        this._lbSelectedTrackId = g.trackId;
        if (this.raceMode === "TIME_TRIAL" && this.trackInstance?.def?.id === g.trackId) {
          this._activeGhost = g;
        }
        if (msg) {
          msg.style.color = "#69f0ae";
          msg.textContent = `✅ 已載入 ${g.playerName} 嘅 Ghost (${formatTime(g.lapTimeMs / 1000)})！`;
        }
        this._populateLeaderboard(g.trackId);
      } catch (err) {
        if (msg) {
          msg.style.color = "#ff8a96";
          msg.textContent = `❌ ${err.message}`;
        }
      }
    });
    const btnTrophiesBack = document.getElementById("btn-trophies-back");
    if (btnTrophiesBack) {
      btnTrophiesBack.onclick = () => {
        unlockAudio();
        this.state = "TITLE";
        this._showScreen("TITLE");
      };
    }
    const trophyFilters = document.getElementById("trophy-filters");
    if (trophyFilters) {
      trophyFilters.onclick = (e) => {
        const pill = e.target.closest("[data-trophy-filter]");
        if (!pill) return;
        this._trophyFilter = pill.dataset.trophyFilter || "all";
        trophyFilters.querySelectorAll(".pill").forEach((el) => {
          el.classList.toggle("active", el === pill);
        });
        this._populateTrophies();
      };
    }

    const btnDrawerTouchEditor = document.getElementById("btn-drawer-touch-editor");
    if (btnDrawerTouchEditor) {
      btnDrawerTouchEditor.onclick = () => {
        unlockAudio();
        this._togglePtDrawer(false);
        this._openTouchEditor("DRAWER");
      };
    }

    const btnDrawerUiCustom = document.getElementById("btn-drawer-ui-custom");
    if (btnDrawerUiCustom) {
      btnDrawerUiCustom.onclick = () => {
        unlockAudio();
        this._togglePtDrawer(false);
        this._openUiCustomizeModal();
      };
    }
    this._bindUiCustomizeModal();

    const btnDrawerGuide = document.getElementById("btn-drawer-guide");
    if (btnDrawerGuide) {
      btnDrawerGuide.onclick = () => {
        unlockAudio();
        this._togglePtDrawer(false);
        this._startTutorial({ fromMenu: true });
      };
    }
    document.getElementById("btn-tut-skip")?.addEventListener("click", () => {
      unlockAudio();
      this._finishTutorial({ skipped: true });
    });
    document.getElementById("btn-tut-prev")?.addEventListener("click", () => {
      unlockAudio();
      if (this._tutStepIdx > 0) {
        this._tutStepIdx--;
        this.audio?.playBeep?.(560, 0.05, "triangle");
        this._renderTutorialStep();
      }
    });
    document.getElementById("btn-tut-next")?.addEventListener("click", () => {
      unlockAudio();
      const steps = this._getTutorialSteps();
      if (this._tutStepIdx < steps.length - 1) {
        this._tutStepIdx++;
        this.audio?.playBeep?.(680, 0.055, "triangle");
        this._renderTutorialStep();
      } else {
        this._finishTutorial({ skipped: false });
      }
    });

    // World Circuits Interactive Map Pin clicks
    const mapPinsGroup = document.getElementById("wc-map-pins");
    if (mapPinsGroup) {
      mapPinsGroup.onclick = (e) => {
        const pin = e.target.closest(".wc-pin[data-map-track]");
        if (!pin) return;
        const tid = pin.dataset.mapTrack;
        const idx = TRACK_DEFS.findIndex((t) => t.id === tid);
        if (idx < 0) return;
        this.selectedTrackIdx = idx;
        this._populateTracks();
        this.audio?.playBeep?.(680, 0.055, "triangle");
      };
    }

    // World Circuits Region Tabs (ALL / AMERICAS / EUROPE / ASIA & MIDDLE EAST / OCEANIA)
    const regionTabs = document.getElementById("wc-region-tabs");
    if (regionTabs) {
      regionTabs.onclick = (e) => {
        const tab = e.target.closest("[data-region]");
        if (!tab) return;
        this.selectedTrackRegion = tab.dataset.region || "all";
        const americasIds = ["interlagos", "las_vegas"];
        const europeIds = ["monza", "silverstone", "spa", "monaco", "red_bull_ring", "le_mans"];
        const asiaMeIds = ["suzuka", "macau", "yas_marina"];
        const oceaniaIds = ["albert_park"];
        const isInRegion = (tr) =>
          this.selectedTrackRegion === "all"
            ? true
            : this.selectedTrackRegion === "americas"
              ? americasIds.includes(tr.id)
              : this.selectedTrackRegion === "europe"
                ? europeIds.includes(tr.id)
                : this.selectedTrackRegion === "oceania"
                  ? oceaniaIds.includes(tr.id)
                  : asiaMeIds.includes(tr.id);
        const curTr = TRACK_DEFS[this.selectedTrackIdx];
        if (!curTr || !isInRegion(curTr)) {
          const firstMatchUnlocked = TRACK_DEFS.findIndex(
            (t) => isInRegion(t) && isTrackUnlocked(t, this.save.licenses, this.save.unlockedTracks)
          );
          const firstMatchAny = TRACK_DEFS.findIndex((t) => isInRegion(t));
          if (firstMatchUnlocked >= 0) this.selectedTrackIdx = firstMatchUnlocked;
          else if (firstMatchAny >= 0) this.selectedTrackIdx = firstMatchAny;
        }
        this._populateTracks();
        this.audio?.playBeep?.(640, 0.05, "triangle");
      };
    }

    document.getElementById("btn-start-race").onclick = () => {
      unlockAudio();
      this.raceMode = "GRAND_PRIX";
      this.garageMode = "race";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };

    document.getElementById("btn-gp-weekend").onclick = () => {
      unlockAudio();
      this.state = "GP_WEEKEND";
      this._populateGPWeekend();
      this._showScreen("GP_WEEKEND");
    };

    document.getElementById("btn-road-of-legend").onclick = () => {
      unlockAudio();
      this.state = "ROAD_OF_LEGEND";
      this._populateRoadOfLegend();
      this._showScreen("ROAD_OF_LEGEND");
    };

    document.getElementById("btn-gpw-back").onclick = () => {
      this.state = "TITLE";
      this._showScreen("TITLE");
    };

    document.getElementById("btn-rol-back").onclick = () => {
      this.state = "TITLE";
      this._showScreen("TITLE");
    };

    const gpwDiffGroup = document.getElementById("gpw-diff-btns");
    if (gpwDiffGroup) {
      gpwDiffGroup.onclick = (e) => {
        const btn = e.target.closest("[data-gpw-diff]");
        if (!btn) return;
        this.gpwSelectedDiff = btn.dataset.gpwDiff || "PRO";
        gpwDiffGroup.querySelectorAll("[data-gpw-diff]").forEach((b) => {
          b.classList.toggle("active", b.dataset.gpwDiff === this.gpwSelectedDiff);
        });
        this._syncGPWeekendEconomics();
        this.audio?.playBeep?.(640, 0.05, "triangle");
      };
    }

    document.getElementById("btn-gpw-enter").onclick = () => {
      unlockAudio();
      this._enterGPWeekend();
    };

    const rolDiffGroup = document.getElementById("rol-diff-btns");
    if (rolDiffGroup) {
      rolDiffGroup.onclick = (e) => {
        const btn = e.target.closest("[data-rol-diff]");
        if (!btn) return;
        this.rolSelectedDiff = btn.dataset.rolDiff || "PRO";
        rolDiffGroup.querySelectorAll("[data-rol-diff]").forEach((b) => {
          b.classList.toggle("active", b.dataset.rolDiff === this.rolSelectedDiff);
        });
        this.audio?.playBeep?.(640, 0.05, "triangle");
      };
    }

    document.getElementById("btn-rol-enter").onclick = () => {
      unlockAudio();
      this._enterRoadOfLegend();
    };

    document.getElementById("btn-rol-resume").onclick = () => {
      unlockAudio();
      this._resumeRoadOfLegend();
    };

    document.getElementById("btn-rol-abandon").onclick = () => {
      this.save.roadOfLegend = null;
      writeSave(this.save);
      this._populateRoadOfLegend();
      this.audio?.playBeep?.(300, 0.12);
    };

    document.getElementById("btn-skip-fp-hud").onclick = () => {
      if (this.activeWeekend && this.activeWeekend.phase === "FP") {
        this.audio?.playBeep?.(720, 0.12);
        this._startWeekendSession("QUALI");
      }
    };

    document.getElementById("btn-pause-skip-fp").onclick = () => {
      if (this.activeWeekend && this.activeWeekend.phase === "FP") {
        this.audio?.playBeep?.(720, 0.12);
        this._startWeekendSession("QUALI");
      }
    };

    document.getElementById("btn-pause-skip-quali").onclick = () => {
      if (this.activeWeekend && this.activeWeekend.phase === "QUALI") {
        this.audio?.playBeep?.(600, 0.12);
        this._finishQualifyingSession();
      }
    };

    document.getElementById("btn-quali-start-race").onclick = () => {
      if (this.activeWeekend && Array.isArray(this.activeWeekend.qualiGrid)) {
        this.audio?.playBeep?.(820, 0.15);
        this._startWeekendSession("RACE");
      }
    };

    document.getElementById("btn-res-next-round").onclick = () => {
      if (this.raceMode === "CAFE_CHAMP" && this.activeCafeChamp) {
        this._advanceCafeChampRound();
      } else {
        this._advanceRoadOfLegendRound();
      }
    };

    document.getElementById("btn-res-save-exit").onclick = () => {
      this.audio.stopEngine();
      if (this.raceMode === "CAFE_CHAMP") {
        this.activeCafeChamp = null;
        this.state = "CAFE";
        this._populateCafe();
        this._showScreen("CAFE");
      } else {
        this.state = "TITLE";
        this._showScreen("TITLE");
      }
    };

    document.getElementById("btn-time-trial").onclick = () => {
      unlockAudio();
      this.raceMode = "TIME_TRIAL";
      this.garageMode = "race";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };

    document.getElementById("btn-missions").onclick = () => {
      unlockAudio();
      this.state = "MISSIONS";
      this._populateMissions();
      this._syncSennaDuelUI();
      this._showScreen("MISSIONS");
    };

    const btnSennaMissions = document.getElementById("btn-missions-senna");
    if (btnSennaMissions) {
      btnSennaMissions.onclick = () => {
        unlockAudio();
        this._openSennaBriefing("MISSIONS");
      };
    }
    const btnSennaBack = document.getElementById("btn-senna-brief-back");
    if (btnSennaBack) {
      btnSennaBack.onclick = () => {
        this.state = this._sennaReturnState === "MISSIONS" ? "MISSIONS" : "TITLE";
        this._showScreen(this.state);
      };
    }
    const btnSennaLaunch = document.getElementById("btn-senna-launch");
    if (btnSennaLaunch) {
      btnSennaLaunch.onclick = () => {
        this._startSennaDuel();
      };
    }
    this._syncSennaDuelUI();

    document.getElementById("btn-missions-back").onclick = () => {
      this.state = "TITLE";
      this._showScreen("TITLE");
    };

    document.getElementById("btn-mission-brief-back").onclick = () => {
      this.state = "MISSIONS";
      this._showScreen("MISSIONS");
    };

    document.getElementById("btn-mission-launch").onclick = () => {
      if (this.pendingBriefingMissionId) {
        this._startMission(this.pendingBriefingMissionId);
      }
    };

    document.getElementById("btn-license-center").onclick = () => {
      unlockAudio();
      this.state = "LICENSE";
      this._populateLicenseCenter();
      this._showScreen("LICENSE");
    };

    document.getElementById("btn-license-back").onclick = () => {
      this.state = "TITLE";
      this._showScreen("TITLE");
    };

    document.getElementById("btn-lic-retry").onclick = () => {
      if (this.raceMode === "MISSION" && this.activeMission) {
        this._startMission(this.activeMission.id);
      } else if (this.activeLicenseTest) {
        this._startLicenseTest(this.activeLicenseTest.id);
      }
    };

    document.getElementById("btn-lic-next").onclick = () => {
      if (this.raceMode === "MISSION" && this.activeMission) {
        const idx = MISSIONS.findIndex((m) => m.id === this.activeMission.id);
        const nextM = idx >= 0 ? MISSIONS[idx + 1] : null;
        if (nextM) {
          this.selectedMissionChapter = nextM.chapter;
          this._startMission(nextM.id);
        }
      }
    };

    document.getElementById("btn-lic-back").onclick = () => {
      this.audio.stopEngine();
      if (this.raceMode === "MISSION") {
        this.state = "MISSIONS";
        this._populateMissions();
        this._showScreen("MISSIONS");
      } else {
        this.state = "LICENSE";
        this._populateLicenseCenter();
        this._showScreen("LICENSE");
      }
    };

    document.getElementById("btn-garage").onclick = () => {
      unlockAudio();
      this.garageMode = "garage";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };

    document.getElementById("btn-settings").onclick = () => {
      unlockAudio();
      this._openSettings("display");
    };

    document.getElementById("btn-title-save").onclick = () => {
      unlockAudio();
      this._openSettings("save");
    };

    document.getElementById("btn-garage-backup").onclick = () => {
      unlockAudio();
      this._openSettings("save");
    };

    document.querySelectorAll(".settings-tab-btn").forEach((btn) => {
      btn.onclick = () => this._switchSettingsTab(btn.dataset.tab);
    });

    document.getElementById("set-sens").oninput = (e) => {
      const val = Number(e.target.value);
      document.getElementById("set-sens-val").textContent = `${val.toFixed(2)}×`;
    };

    document.getElementById("set-vol").oninput = (e) => {
      const pct = Number(e.target.value);
      this.sfxVolume = Math.max(0, Math.min(1, pct / 100));
      if (this.sfxVolume > 0 && this.sfxMuted) {
        this.sfxMuted = false;
        this.audio?.setSfxMuted?.(false);
      }
      this.audio?.setVolume?.(this.sfxVolume);
      this._syncAudioMixerUI();
      this._persistAudioMixerSettings();
    };

    const setBgmVolEl = document.getElementById("set-bgm-vol");
    if (setBgmVolEl) {
      setBgmVolEl.oninput = (e) => {
        const pct = Number(e.target.value);
        this.bgmVolume = Math.max(0, Math.min(1, pct / 100));
        if (this.bgmVolume > 0 && this.bgmMuted) {
          this.bgmMuted = false;
          this.audio?.setBgmMuted?.(false);
        }
        this.audio?.setBgmVolume?.(this.bgmVolume);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
      };
    }

    const setBalEl = document.getElementById("set-balance");
    if (setBalEl) {
      setBalEl.oninput = (e) => {
        this.audioBalance = Math.max(-1, Math.min(1, Number(e.target.value) / 100));
        this.audio?.setAudioBalance?.(this.audioBalance);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
      };
    }

    // PAUSE MENU AUDIO MIXER (live two-way sync with SETTINGS & localStorage)
    let lastMixerTickAt = 0;
    const playMixerTick = () => {
      const now = performance.now();
      if (now - lastMixerTickAt > 170 && !this.audio.muted && !this.sfxMuted) {
        lastMixerTickAt = now;
        this.audio.playBeep(520, 0.045, "triangle");
      }
    };

    const pauseBgmVolEl = document.getElementById("pause-bgm-vol");
    if (pauseBgmVolEl) {
      pauseBgmVolEl.oninput = (e) => {
        this.audio.ensureContext();
        this.bgmVolume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
        if (this.bgmVolume > 0 && this.bgmMuted) {
          this.bgmMuted = false;
          this.audio?.setBgmMuted?.(false);
        }
        this.audio?.setBgmVolume?.(this.bgmVolume);
        this.audio?.boostPauseBgmPreview?.(1600);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
      };
    }

    const pauseSfxVolEl = document.getElementById("pause-sfx-vol");
    if (pauseSfxVolEl) {
      pauseSfxVolEl.oninput = (e) => {
        this.audio.ensureContext();
        this.sfxVolume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
        if (this.sfxVolume > 0 && this.sfxMuted) {
          this.sfxMuted = false;
          this.audio?.setSfxMuted?.(false);
        }
        this.audio?.setVolume?.(this.sfxVolume);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
        playMixerTick();
      };
    }

    const pauseBalEl = document.getElementById("pause-balance");
    if (pauseBalEl) {
      pauseBalEl.oninput = (e) => {
        this.audio.ensureContext();
        this.audioBalance = Math.max(-1, Math.min(1, Number(e.target.value) / 100));
        this.audio?.setAudioBalance?.(this.audioBalance);
        this.audio?.boostPauseBgmPreview?.(1600);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
        playMixerTick();
      };
    }

    const pauseBgmMuteEl = document.getElementById("pause-bgm-mute");
    if (pauseBgmMuteEl) {
      pauseBgmMuteEl.onclick = () => {
        this.audio.ensureContext();
        this.bgmMuted = !this.bgmMuted;
        this.audio?.setBgmMuted?.(this.bgmMuted);
        if (!this.bgmMuted) this.audio?.boostPauseBgmPreview?.(1400);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
      };
    }

    const pauseSfxMuteEl = document.getElementById("pause-sfx-mute");
    if (pauseSfxMuteEl) {
      pauseSfxMuteEl.onclick = () => {
        this.audio.ensureContext();
        this.sfxMuted = !this.sfxMuted;
        this.audio?.setSfxMuted?.(this.sfxMuted);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
        if (!this.sfxMuted) this.audio.playBeep(560, 0.055, "triangle");
      };
    }

    const pauseMixerResetEl = document.getElementById("btn-pause-mixer-reset");
    if (pauseMixerResetEl) {
      pauseMixerResetEl.onclick = () => {
        this.audio.ensureContext();
        this.sfxVolume = 0.75;
        this.bgmVolume = 0.70;
        this.audioBalance = 0;
        this.sfxMuted = false;
        this.bgmMuted = false;
        this.audio?.setVolume?.(this.sfxVolume);
        this.audio?.setBgmVolume?.(this.bgmVolume);
        this.audio?.setAudioBalance?.(0);
        this.audio?.setSfxMuted?.(false);
        this.audio?.setBgmMuted?.(false);
        this.audio?.boostPauseBgmPreview?.(1500);
        this._syncAudioMixerUI();
        this._persistAudioMixerSettings();
        this.audio.playBeep(640, 0.06, "triangle");
      };
    }

    const setRaceBgmEl = document.getElementById("set-race-bgm");
    if (setRaceBgmEl) {
      setRaceBgmEl.onchange = (e) => {
        this.raceBgmEnabled = !!e.target.checked;
        this.audio?.setRaceBgmEnabled?.(this.raceBgmEnabled);
      };
    }

    const setBgmModeEl = document.getElementById("set-bgm-mode");
    if (setBgmModeEl) {
      setBgmModeEl.onchange = () => {
        this.raceBgmMode = setBgmModeEl.value || "auto";
        if (this._bgmPreviewActive) {
          this.audio.ensureContext();
          const tid = this._resolvePreviewBgmId();
          this.audio.playBGM(tid, { inRace: false, forceRestart: true });
        }
      };
    }

    const btnBgmPreview = document.getElementById("btn-bgm-preview");
    if (btnBgmPreview) {
      btnBgmPreview.onclick = () => {
        this.audio.ensureContext();
        if (this._bgmPreviewActive) {
          this._stopBgmPreview(true);
        } else {
          this._bgmPreviewActive = true;
          const tid = this._resolvePreviewBgmId();
          this.audio.playBGM(tid, { inRace: false, forceRestart: true });
          btnBgmPreview.textContent = "⏹ 停止";
        }
      };
    }

    document.getElementById("btn-export-save").onclick = async () => {
      const code = encodeSaveCode(this.save);
      const box = document.getElementById("save-code-input");
      box.value = code;
      box.select();
      let copied = false;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch (_) {}
      const msg = document.getElementById("save-status-msg");
      msg.style.color = "#69f0ae";
      msg.textContent = copied ? "✅ 已匯出並複製存檔碼到剪貼簿！" : "✅ 已產生存檔碼，請手動複製上方文字！";
    };

    document.getElementById("btn-import-save").onclick = () => {
      const box = document.getElementById("save-code-input");
      const msg = document.getElementById("save-status-msg");
      try {
        const imported = decodeSaveCode(box.value);
        this.save = imported;
        writeSave(this.save);
        this._applySavedSettings();
        const savedCarIdx = CAR_DEFS.findIndex((c) => c.id === this.save.lastCarId);
        this.selectedCarIdx = savedCarIdx >= 0 ? savedCarIdx : 2;
        this.selectedColorIdx = this.save.lastColorIdx || 0;
        this._populateGarage();
        this._populateTracks();
        this._populateLicenseCenter();
        this._populateMissions();
        this._checkTrophies({ retroactive: true });
        this._populateTrophies();
        this._syncCafeBadges();
        if (this.state === "CAFE") this._populateCafe();
        this._syncSennaDuelUI();
        this._syncTouchVisibility();
        this._renderSaveSummary();
        msg.style.color = "#69f0ae";
        msg.textContent = `✅ 存檔匯入成功！(CR ${this.save.credits.toLocaleString()} · 已解鎖 ${this.save.unlockedCars.length}/${CAR_DEFS.length} 車)`;
      } catch (err) {
        msg.style.color = "#ff6b78";
        msg.textContent = `❌ 匯入失敗：${err.message}`;
      }
    };

    let resetConfirmUntil = 0;
    document.getElementById("btn-reset-save").onclick = () => {
      const msg = document.getElementById("save-status-msg");
      const now = Date.now();
      if (now > resetConfirmUntil) {
        resetConfirmUntil = now + 4000;
        msg.style.color = "#ffd15c";
        msg.textContent = "⚠️ 確定要重置所有積分、車輛與執照紀錄？請於 4 秒內再按一次『重置存檔』確認。";
        return;
      }
      resetConfirmUntil = 0;
      this.save = defaultSave();
      writeSave(this.save);
      this._applySavedSettings();
      const savedCarIdx = CAR_DEFS.findIndex((c) => c.id === this.save.lastCarId);
      this.selectedCarIdx = savedCarIdx >= 0 ? savedCarIdx : 2;
      this.selectedColorIdx = 0;
      this._populateGarage();
      this._populateTracks();
      this._populateLicenseCenter();
      this._populateMissions();
      this._syncSennaDuelUI();
      this._syncTouchVisibility();
      this._renderSaveSummary();
      document.getElementById("save-code-input").value = "";
      msg.style.color = "#69f0ae";
      msg.textContent = "✅ 已重置為新玩家初始存檔 (CR 15,000)。";
    };

    const applyFxPreset = (preset) => {
      const cfg =
        preset === "ps1"
          ? {
              ps1Snap: true,
              dither: true,
              scanlines: true,
              fxClearcoat: false,
              fxEnvRefl: false,
              fxMotionBlur: false,
              fxWaterRefl: false,
              fxGodRays: false,
              fxShadows: false,
            }
          : preset === "balanced"
            ? {
                fxClearcoat: true,
                fxEnvRefl: true,
                fxMotionBlur: true,
                fxWaterRefl: true,
                fxGodRays: false,
                fxShadows: false,
              }
            : {
                fxClearcoat: true,
                fxEnvRefl: true,
                fxMotionBlur: true,
                fxWaterRefl: true,
                fxGodRays: true,
                fxShadows: true,
              };

      if (cfg.ps1Snap !== undefined) {
        document.getElementById("set-snap").checked = cfg.ps1Snap;
        document.getElementById("set-dither").checked = cfg.dither;
        document.getElementById("set-scanlines").checked = cfg.scanlines;
        this.renderer.ps1Snap = cfg.ps1Snap;
        this.renderer.dither = cfg.dither;
        this.renderer.scanlines = cfg.scanlines;
      }
      const pairs = [
        ["set-fx-clearcoat", "fxClearcoat"],
        ["set-fx-envrefl", "fxEnvRefl"],
        ["set-fx-motionblur", "fxMotionBlur"],
        ["set-fx-waterrefl", "fxWaterRefl"],
        ["set-fx-godrays", "fxGodRays"],
        ["set-fx-shadows", "fxShadows"],
      ];
      for (const [elId, prop] of pairs) {
        const el = document.getElementById(elId);
        if (el) el.checked = !!cfg[prop];
        this.renderer[prop] = !!cfg[prop];
      }
      this.audio?.playBeep?.(preset === "ps1" ? 520 : preset === "ultra" ? 780 : 660, 0.06, "triangle");
    };

    const btnFxPs1 = document.getElementById("btn-fx-preset-ps1");
    if (btnFxPs1) btnFxPs1.onclick = () => applyFxPreset("ps1");
    const btnFxBal = document.getElementById("btn-fx-preset-balanced");
    if (btnFxBal) btnFxBal.onclick = () => applyFxPreset("balanced");
    const btnFxUltra = document.getElementById("btn-fx-preset-ultra");
    if (btnFxUltra) btnFxUltra.onclick = () => applyFxPreset("ultra");

    document.getElementById("btn-settings-close").onclick = () => {
      const resVal = document.getElementById("set-res").value;
      const [w, h] = resVal.split("x").map(Number);
      this.renderer.setResolution(w, h);
      this.renderer.ps1Snap = document.getElementById("set-snap").checked;
      this.renderer.dither = document.getElementById("set-dither").checked;
      this.renderer.scanlines = document.getElementById("set-scanlines").checked;
      this.renderer.fxClearcoat = !!document.getElementById("set-fx-clearcoat")?.checked;
      this.renderer.fxEnvRefl = !!document.getElementById("set-fx-envrefl")?.checked;
      this.renderer.fxMotionBlur = !!document.getElementById("set-fx-motionblur")?.checked;
      this.renderer.fxWaterRefl = !!document.getElementById("set-fx-waterrefl")?.checked;
      this.renderer.fxGodRays = !!document.getElementById("set-fx-godrays")?.checked;
      this.renderer.fxShadows = !!document.getElementById("set-fx-shadows")?.checked;
      this.targetFps = sanitizeTargetFps(document.getElementById("set-target-fps")?.value);
      this._lastRenderTime = 0;
      this.showFps = !!document.getElementById("set-show-fps")?.checked;
      const haloSel = document.getElementById("set-halo-mode")?.value;
      this.haloMode = ["transparent", "hidden", "solid"].includes(haloSel) ? haloSel : "transparent";
      this._fpsFrames = 0;
      this._fpsElapsed = 0;
      const fpsEl = document.getElementById("fps-counter");
      if (fpsEl) fpsEl.classList.toggle("hidden", !this.showFps);
      this.assistLineMode = document.getElementById("set-assist-line").value || "both";
      this.towerDisplay = document.getElementById("set-tower-display").value || "driver";
      this.playerName = sanitizePlayerName(document.getElementById("set-player-name").value);
      document.getElementById("set-player-name").value = this.playerName;
      this.playerFlag = document.getElementById("set-player-flag").value ?? "🇭🇰";
      this._lastTowerRender = 0;
      const muted = document.getElementById("set-mute").checked;
      const vol = (Number(document.getElementById("set-vol").value) || 0) / 100;
      const bgmVol = (Number(document.getElementById("set-bgm-vol")?.value) ?? 70) / 100;
      const balVal = (Number(document.getElementById("set-balance")?.value) || 0) / 100;
      const raceBgmEnabled = document.getElementById("set-race-bgm") ? document.getElementById("set-race-bgm").checked : true;
      const raceBgmMode = document.getElementById("set-bgm-mode")?.value || "auto";
      this.sfxVolume = Math.max(0, Math.min(1, isFinite(vol) ? vol : 0.75));
      this.bgmVolume = Math.max(0, Math.min(1, isFinite(bgmVol) ? bgmVol : 0.7));
      this.audioBalance = Math.max(-1, Math.min(1, isFinite(balVal) ? balVal : 0));
      this.raceBgmEnabled = raceBgmEnabled;
      this.raceBgmMode = raceBgmMode;
      this.audio?.setVolume?.(this.sfxVolume);
      this.audio?.setBgmVolume?.(this.bgmVolume);
      this.audio?.setAudioBalance?.(this.audioBalance);
      this.audio?.setSfxMuted?.(!!this.sfxMuted);
      this.audio?.setBgmMuted?.(!!this.bgmMuted);
      this.audio?.setRaceBgmEnabled?.(this.raceBgmEnabled);
      this.audio?.setMuted?.(muted);
      this._syncAudioMixerUI();
      document.getElementById("btn-mute-hud").textContent = muted ? "🔇" : "🔊";
      this.touchMode = document.getElementById("set-touch").value;
      this.steerSensitivity = Number(document.getElementById("set-sens").value) || 1.0;

      this.save.settings = {
        ...this.save.settings,
        resolution: resVal,
        ps1Snap: this.renderer.ps1Snap,
        dither: this.renderer.dither,
        scanlines: this.renderer.scanlines,
        fxClearcoat: this.renderer.fxClearcoat,
        fxEnvRefl: this.renderer.fxEnvRefl,
        fxMotionBlur: this.renderer.fxMotionBlur,
        fxWaterRefl: this.renderer.fxWaterRefl,
        fxGodRays: this.renderer.fxGodRays,
        fxShadows: this.renderer.fxShadows,
        targetFps: this.targetFps,
        showFps: !!this.showFps,
        haloMode: this.haloMode,
        assistLineMode: this.assistLineMode,
        towerDisplay: this.towerDisplay,
        playerName: this.playerName,
        playerFlag: this.playerFlag,
        muted,
        volume: this.sfxVolume,
        bgmVolume: this.bgmVolume,
        sfxMuted: !!this.sfxMuted,
        bgmMuted: !!this.bgmMuted,
        audioBalance: this.audioBalance,
        raceBgmEnabled: this.raceBgmEnabled,
        raceBgmMode: this.raceBgmMode,
        touchMode: this.touchMode,
        steerSensitivity: this.steerSensitivity,
        camMode: this.camMode,
      };
      writeSave(this.save);
      this._stopBgmPreview(false);
      this._syncTouchVisibility();
      this.state = this._settingsReturnState === "GARAGE" ? "GARAGE" : "TITLE";
      this._showScreen(this.state);
    };

    const dsConnectBtn = document.getElementById("btn-dualsense-connect");
    if (dsConnectBtn) {
      dsConnectBtn.onclick = async () => {
        if (this.dualsense.isConnected()) {
          await this.dualsense.disconnect();
        } else {
          await this.dualsense.connect();
        }
        this._syncDualSenseUI();
      };
    }
    const dsToggle = document.getElementById("set-dualsense-enabled");
    if (dsToggle) {
      dsToggle.onchange = () => {
        this.dualsense.setEnabled(dsToggle.checked);
      };
    }
    this._syncDualSenseUI();

    document.getElementById("btn-garage-back").onclick = () => {
      this.state = "TITLE";
      this._showScreen("TITLE");
    };

    document.querySelectorAll(".sort-btn").forEach((btn) => {
      btn.onclick = () => {
        this.garageSort = btn.dataset.sort || "id";
        document.querySelectorAll(".sort-btn").forEach((b) => b.classList.toggle("active", b === btn));
        this._populateGarage();
      };
    });

    document.getElementById("btn-tune-cancel").onclick = () => {
      this.pendingTuneAction = null;
      this.state = "GARAGE";
      this._showScreen("GARAGE");
    };

    document.getElementById("btn-tune-confirm").onclick = () => {
      this._applyPendingTune();
    };

    document.getElementById("btn-buy-car").onclick = () => {
      const car = CAR_DEFS[this.selectedCarIdx];
      if (this.save.unlockedCars.includes(car.id)) return;
      if (this.save.credits < car.price) return;
      this.save.credits -= car.price;
      this.save.unlockedCars.push(car.id);
      this.save.lastCarId = car.id;
      this.save.lastColorIdx = this.selectedColorIdx;
      this._ensureStats().carsBought += 1;
      writeSave(this.save);
      this.audio.playBeep(880, 0.25);
      this._checkTrophies();
      this._syncCafeBadges();
      this._populateGarage();
    };

    document.getElementById("btn-select-car-next").onclick = () => {
      if (this.garageMode === "race") {
        const car = CAR_DEFS[this.selectedCarIdx];
        if (!this.save.unlockedCars.includes(car.id)) {
          this.audio.playBeep(210, 0.16);
          return;
        }
        this.save.lastCarId = car.id;
        this.save.lastColorIdx = this.selectedColorIdx;
        writeSave(this.save);
        this.state = "TRACKS";
        this._populateTracks();
        this._showScreen("TRACKS");
      } else {
        this._openCarStoryModal(this.selectedCarIdx);
      }
    };

    const btnGarageStorySub = document.getElementById("btn-garage-story-sub");
    if (btnGarageStorySub) {
      btnGarageStorySub.onclick = () => {
        this._openCarStoryModal(this.selectedCarIdx);
      };
    }

    const btnStoryClose = document.getElementById("btn-car-story-close");
    if (btnStoryClose) btnStoryClose.onclick = () => this._closeCarStoryModal();
    const btnStoryCloseX = document.getElementById("btn-car-story-close-x");
    if (btnStoryCloseX) btnStoryCloseX.onclick = () => this._closeCarStoryModal();
    const storyBackdrop = document.getElementById("screen-car-story");
    if (storyBackdrop) {
      storyBackdrop.onclick = (e) => {
        if (e.target === storyBackdrop) this._closeCarStoryModal();
      };
    }

    document.getElementById("btn-tracks-back").onclick = () => {
      this.garageMode = "race";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };

    const syncSliderVisual = (el, val, min, max) => {
      if (!el) return;
      el.value = String(val);
      const pct = ((val - min) / Math.max(1, max - min)) * 100;
      el.style.setProperty("--fill", `${pct.toFixed(1)}%`);
    };

    const lapSlider = document.getElementById("slider-laps");
    if (lapSlider) {
      lapSlider.oninput = (e) => {
        const val = Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 3)));
        this.lapCount = val;
        syncSliderVisual(lapSlider, val, 1, 20);
        const valEl = document.getElementById("slider-laps-val");
        if (valEl) valEl.textContent = `${val} LAPS`;
        this.save.settings.lastLaps = val;
        writeSave(this.save);
        this._updatePrizePreview();
      };
    }

    document.querySelectorAll(".diff-btn").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll(".diff-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.aiDifficulty = Number(btn.dataset.diff);
        this.aiTier = btn.dataset.tier || "PRO";
        this._updatePrizePreview();
      };
    });

    const aiSlider = document.getElementById("slider-ai-count");
    if (aiSlider) {
      aiSlider.oninput = (e) => {
        const val = Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 5)));
        this.aiCount = val;
        syncSliderVisual(aiSlider, val, 1, 20);
        const valEl = document.getElementById("slider-ai-count-val");
        if (valEl) valEl.textContent = `${val} AI`;
        this.save.settings.lastAiCount = val;
        writeSave(this.save);
        this._updatePrizePreview();
      };
    }

    document.querySelectorAll(".ai-spec-btn").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll(".ai-spec-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.sameCarMode = btn.dataset.same === "1";
      };
    });

    document.getElementById("btn-launch-race").onclick = () => {
      const tr = TRACK_DEFS[this.selectedTrackIdx];
      if (!isTrackUnlocked(tr, this.save.licenses, this.save.unlockedTracks)) {
        this.audio.playBeep(210, 0.2);
        return;
      }
      this._startRace();
    };

    document.getElementById("btn-cam").onclick = () => this._cycleCamera();
    document.getElementById("btn-reset-hud").onclick = () => {
      if (this.raceMode === "MISSION" && this.activeMission) {
        this._startMission(this.activeMission.id);
      } else if (this.raceMode === "LICENSE" && this.activeLicenseTest) {
        this._startLicenseTest(this.activeLicenseTest.id);
      } else if (this.raceMode === "SENNA_DUEL") {
        this._startSennaDuel();
      } else {
        this._resetPlayerToTrack();
      }
      document.activeElement?.blur?.();
    };
    // Fast immediate pointerdown handlers for HUD action buttons so holding GAS never blocks CAM / PAUSE
    const bindInstantHudAction = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      let firedAt = 0;
      el.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          e.preventDefault();
          e.stopPropagation();
          firedAt = performance.now();
          fn();
        }
      });
      el.onclick = () => {
        if (performance.now() - firedAt < 350) return;
        fn();
      };
    };

    bindInstantHudAction("btn-touch-hud", () => {
      const currentlyVisible = !document.getElementById("touch-controls").classList.contains("hidden");
      this.touchMode = currentlyVisible ? "off" : "on";
      document.getElementById("set-touch").value = this.touchMode;
      this._syncTouchVisibility();
      document.activeElement?.blur?.();
    });
    bindInstantHudAction("btn-mute-hud", () => {
      const m = !this.audio.muted;
      this.audio.setMuted(m);
      this.save.settings.muted = m;
      writeSave(this.save);
      document.getElementById("set-mute").checked = m;
      document.getElementById("btn-mute-hud").textContent = m ? "🔇" : "🔊";
      document.activeElement?.blur?.();
    });
    bindInstantHudAction("btn-pause", () => this._pauseRace());
    const btnCamHud = document.getElementById("btn-cam");
    if (btnCamHud) {
      let camFiredAt = 0;
      btnCamHud.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          e.preventDefault();
          e.stopPropagation();
          camFiredAt = performance.now();
          this._cycleCamera();
        }
      });
      btnCamHud.onclick = () => {
        if (performance.now() - camFiredAt < 350) return;
        this._cycleCamera();
        document.activeElement?.blur?.();
      };
    }
    const btnEditTouchSettings = document.getElementById("btn-edit-touch-settings");
    if (btnEditTouchSettings) {
      btnEditTouchSettings.onclick = () => this._openTouchEditor("SETTINGS");
    }
    const btnEditTouchPause = document.getElementById("btn-edit-touch-pause");
    if (btnEditTouchPause) {
      btnEditTouchPause.onclick = () => this._openTouchEditor("PAUSE");
    }
    this._bindTouchEditorUI();
    document.getElementById("btn-resume").onclick = () => this._resumeRace();
    document.getElementById("btn-restart").onclick = () => {
      if (this.raceMode === "MISSION" && this.activeMission) {
        this._startMission(this.activeMission.id);
      } else if (this.raceMode === "LICENSE" && this.activeLicenseTest) {
        this._startLicenseTest(this.activeLicenseTest.id);
      } else if (this.raceMode === "SENNA_DUEL") {
        this._startSennaDuel();
      } else if ((this.raceMode === "GP_WEEKEND" || this.raceMode === "ROAD_OF_LEGEND") && this.activeWeekend) {
        this._startWeekendSession(this.activeWeekend.phase || "FP");
      } else if (this.raceMode === "CAFE_CHAMP" && this.activeCafeChamp) {
        this._launchCafeChampRound();
      } else {
        this._startRace();
      }
    };
    document.getElementById("btn-quit-race").onclick = () => {
      this.audio.stopEngine();
      if (this.raceMode === "MISSION") {
        this.state = "MISSIONS";
        this._populateMissions();
        this._checkTrophies({ retroactive: true });
        this._populateTrophies();
        this._syncCafeBadges();
        if (this.state === "CAFE") this._populateCafe();
        this._syncSennaDuelUI();
        this._showScreen("MISSIONS");
      } else if (this.raceMode === "SENNA_DUEL") {
        const dest = this._sennaReturnState === "MISSIONS" ? "MISSIONS" : "TITLE";
        this.state = dest;
        if (dest === "MISSIONS") this._populateMissions();
        this._syncSennaDuelUI();
        this._showScreen(dest);
      } else if (this.raceMode === "LICENSE") {
        this.state = "LICENSE";
        this._populateLicenseCenter();
        this._showScreen("LICENSE");
      } else if (this.raceMode === "GP_WEEKEND") {
        this.state = "GP_WEEKEND";
        this._populateGPWeekend();
        this._showScreen("GP_WEEKEND");
      } else if (this.raceMode === "ROAD_OF_LEGEND") {
        this.state = "ROAD_OF_LEGEND";
        this._populateRoadOfLegend();
        this._showScreen("ROAD_OF_LEGEND");
      } else if (this.raceMode === "CAFE_CHAMP") {
        this.activeCafeChamp = null;
        this.state = "CAFE";
        this._populateCafe();
        this._showScreen("CAFE");
      } else {
        this.state = "TRACKS";
        this._populateTracks();
        this._showScreen("TRACKS");
      }
    };

    document.getElementById("btn-res-retry").onclick = () => {
      if (this.raceMode === "SENNA_DUEL") this._startSennaDuel();
      else if (this.raceMode === "GP_WEEKEND") {
        this.state = "GP_WEEKEND";
        this._populateGPWeekend();
        this._showScreen("GP_WEEKEND");
      } else if (this.raceMode === "ROAD_OF_LEGEND") {
        this.state = "ROAD_OF_LEGEND";
        this._populateRoadOfLegend();
        this._showScreen("ROAD_OF_LEGEND");
      } else if (this.raceMode === "CAFE_CHAMP") {
        const mid = this.activeCafeChamp?.menuId || this._activeCafeMenuId;
        this.activeCafeChamp = null;
        this.state = "CAFE";
        this._populateCafe();
        this._openCafeDetail(mid);
      } else this._startRace();
    };
    document.getElementById("btn-skip-cinema").onclick = () => this._showResultsModal();
    document.getElementById("btn-res-tracks").onclick = () => {
      if (this.raceMode === "SENNA_DUEL") {
        this.raceMode = "GRAND_PRIX";
        if (this.save.unlockedTracks?.macau) {
          const macauIdx = TRACK_DEFS.findIndex((t) => t.id === "macau");
          if (macauIdx >= 0) this.selectedTrackIdx = macauIdx;
        }
      }
      this.state = "TRACKS";
      this._populateTracks();
      this._showScreen("TRACKS");
    };
    document.getElementById("btn-res-garage").onclick = () => {
      if (this.raceMode === "SENNA_DUEL") this.raceMode = "GRAND_PRIX";
      this.garageMode = "garage";
      this.state = "GARAGE";
      this._showScreen("GARAGE");
      this._renderGarageSelection();
    };

    // Turntable drag to rotate
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.state === "GARAGE" || this.state === "TITLE") {
        this.turntableDragging = true;
        this.lastDragX = e.clientX;
      }
    });
    window.addEventListener("pointermove", (e) => {
      if (this.turntableDragging) {
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        this.turntableAngle += dx * 0.012;
      }
    });
    window.addEventListener("pointerup", () => {
      this.turntableDragging = false;
    });

    // Auto-enable touch UI as soon as any touch event occurs
    window.addEventListener(
      "touchstart",
      () => {
        if (!this.touchDetected) {
          this.touchDetected = true;
          this._syncTouchVisibility();
        }
      },
      { passive: true }
    );
    this._syncTouchVisibility();

    // True Multi-Touch Circular Mushroom Analog Joystick (independent pointerId tracking)
    const steerPad = document.getElementById("tc-steer-pad");
    const steerKnob = document.getElementById("tc-steer-knob");
    if (steerPad && steerKnob) {
      const updateSteerFromEvent = (e) => {
        const rect = steerPad.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const maxR = Math.max(1, rect.width * 0.34);
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        const normX = dx / maxR; // -1 left .. +1 right
        const curved = Math.abs(normX) < 0.08 ? 0 : -Math.sign(normX) * Math.pow(Math.abs(normX), 0.85);
        this.touchState.steer = curved;
        steerKnob.style.left = `${50 + (dx / rect.width) * 100}%`;
        steerKnob.style.top = `${50 + (dy / rect.height) * 100}%`;
      };
      steerPad.addEventListener("pointerdown", (e) => {
        if (this._touchEditorDraft) return;
        e.preventDefault();
        e.stopPropagation();
        this.audio.ensureContext();
        this._steerPointerId = e.pointerId;
        this.activePointers.set(e.pointerId, { key: "steerPad", el: steerPad });
        try { steerPad.setPointerCapture(e.pointerId); } catch (_) {}
        steerPad.classList.add("active");
        updateSteerFromEvent(e);
      });
      steerPad.addEventListener("pointermove", (e) => {
        if (e.pointerId === this._steerPointerId) {
          e.preventDefault();
          updateSteerFromEvent(e);
        }
      });
      const resetSteer = (e) => {
        if (e.pointerId === this._steerPointerId) {
          this._steerPointerId = null;
          this.activePointers.delete(e.pointerId);
          this.touchState.steer = 0;
          steerPad.classList.remove("active");
          steerKnob.style.left = "50%";
          steerKnob.style.top = "50%";
        }
      };
      steerPad.addEventListener("pointerup", resetSteer);
      steerPad.addEventListener("pointercancel", resetSteer);
      steerPad.addEventListener("lostpointercapture", resetSteer);
    }

    // True Multi-Touch Concurrent Pedals / Buttons via Map<pointerId, { key, el }>
    const recomputeKeyState = (key, el) => {
      let anyHeld = false;
      for (const entry of this.activePointers.values()) {
        if (entry.key === key) {
          anyHeld = true;
          break;
        }
      }
      this.touchState[key] = anyHeld;
      if (el) el.classList.toggle("pressed", anyHeld);
    };

    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        if (this._touchEditorDraft) return;
        e.preventDefault();
        e.stopPropagation();
        this.audio.ensureContext();
        this.activePointers.set(e.pointerId, { key, el });
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        recomputeKeyState(key, el);
      });
      const release = (e) => {
        const entry = this.activePointers.get(e.pointerId);
        if (entry && entry.key === key) {
          this.activePointers.delete(e.pointerId);
          recomputeKeyState(key, el);
        }
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("lostpointercapture", release);
    };
    bindTouch("tc-left", "steerLeft");
    bindTouch("tc-right", "steerRight");
    bindTouch("tc-gas", "gas");
    bindTouch("tc-brake", "brake");
    bindTouch("tc-boost", "boost");
    bindTouch("tc-lookback", "lookBack");
  }

  _clearAllActivePointers() {
    if (this.activePointers) {
      for (const entry of this.activePointers.values()) {
        if (entry.el) entry.el.classList.remove("pressed", "active");
      }
      this.activePointers.clear();
    }
    this._steerPointerId = null;
    if (this.touchState) {
      this.touchState.steer = 0;
      this.touchState.steerLeft = false;
      this.touchState.steerRight = false;
      this.touchState.gas = false;
      this.touchState.brake = false;
      this.touchState.boost = false;
      this.touchState.lookBack = false;
    }
    const steerPad = document.getElementById("tc-steer-pad");
    const steerKnob = document.getElementById("tc-steer-knob");
    if (steerPad) steerPad.classList.remove("active");
    if (steerKnob) {
      steerKnob.style.left = "50%";
      steerKnob.style.top = "50%";
    }
    ["tc-left", "tc-right", "tc-gas", "tc-brake", "tc-boost", "tc-lookback"].forEach((id) => {
      document.getElementById(id)?.classList.remove("pressed", "auto-gas-active");
    });
  }

  _applyTouchLayout(layoutOverride = null) {
    const layout = cloneTouchLayout(layoutOverride || this.touchLayout || this.save?.settings?.touchLayout);
    const tcRoot = document.getElementById("touch-controls");
    const steerPad = document.getElementById("tc-steer-pad");
    const steerBtnRow = document.getElementById("tc-steer-buttons");
    const useButtons = layout.steerStyle === "buttons";

    if (steerPad) steerPad.classList.toggle("hidden", useButtons);
    if (steerBtnRow) steerBtnRow.classList.toggle("hidden", !useButtons);
    if (tcRoot) tcRoot.classList.toggle("has-custom-layout", !!layout.customized);

    for (const [key, meta] of Object.entries(TOUCH_CONTROL_META)) {
      const el = document.getElementById(meta.domId);
      if (!el) continue;
      if (key === "speedometer") {
        const sp = layout.items.speedometer;
        el.classList.toggle("tacho-hidden", sp && sp.visible === false);
        if (layout.customized && sp) {
          el.classList.add("tacho-custom-placed");
          el.style.left = `${(sp.x * 100).toFixed(2)}%`;
          el.style.top = `${(sp.y * 100).toFixed(2)}%`;
          el.style.setProperty("--tacho-scale", String(sp.scale));
          el.style.setProperty("--tacho-opacity", String(sp.opacity));
        } else {
          el.classList.remove("tacho-custom-placed");
          el.style.left = "";
          el.style.top = "";
          el.style.removeProperty("--tacho-scale");
          el.style.removeProperty("--tacho-opacity");
        }
        continue;
      }
      if (layout.customized && layout.items[key]) {
        const it = layout.items[key];
        el.classList.add("tc-custom-placed");
        el.classList.toggle("hidden", it.visible === false);
        el.style.left = `${(it.x * 100).toFixed(2)}%`;
        el.style.top = `${(it.y * 100).toFixed(2)}%`;
        el.style.setProperty("--tc-scale", String(it.scale));
        el.style.setProperty("--tc-opacity", String(it.opacity));
      } else {
        el.classList.remove("tc-custom-placed");
        el.style.left = "";
        el.style.top = "";
        el.style.removeProperty("--tc-scale");
        el.style.removeProperty("--tc-opacity");
      }
    }
  }

  _switchControlsTab(tab) {
    this._kbListeningAction = null;
    const isKeys = tab === "keys";
    document.getElementById("btn-ctrl-tab-keys")?.classList.toggle("active", isKeys);
    document.getElementById("btn-ctrl-tab-layout")?.classList.toggle("active", !isKeys);
    document.getElementById("ctrl-panel-keys")?.classList.toggle("hidden", !isKeys);
    document.getElementById("ctrl-panel-layout")?.classList.toggle("hidden", isKeys);
    if (isKeys) {
      this._renderKeybindings();
    } else {
      this._renderTouchEditorItems();
      this._syncTouchEditorToolbar();
    }
  }

  _syncControlsTip() {
    const kb = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings);
    const tip = document.getElementById("hud-controls-tip");
    if (tip) {
      const boostTxt = this.playerCar?.def?.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
      tip.innerHTML = `${formatKeyCode(kb.throttle)} 油門 · ${formatKeyCode(kb.brake)} 煞車 · ${formatKeyCode(kb.steerLeft)}/${formatKeyCode(kb.steerRight)} 轉向 · ${formatKeyCode(kb.boost)} <span id="tip-space">${boostTxt}</span> · ${formatKeyCode(kb.camera)} 視角 · ${formatKeyCode(kb.lookBack)} 倒後鏡 · ${formatKeyCode(kb.reset)} 重置 · ${formatKeyCode(kb.pause)} 暫停`;
    }
    const camBtn = document.getElementById("btn-cam");
    const camLbl = document.getElementById("cam-label");
    if (camBtn && camLbl) {
      const curName = camLbl.textContent || "CHASE";
      camBtn.innerHTML = `📷 [${formatKeyCode(kb.camera)}] <span id="cam-label">${curName}</span>`;
    }
  }

  _renderKeybindings() {
    const grid = document.getElementById("kb-grid");
    if (!grid) return;
    const kb = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings);
    grid.innerHTML = "";
    KEYBINDING_META.forEach((meta) => {
      const isListening = this._kbListeningAction === meta.key;
      const card = document.createElement("div");
      card.className = "kb-card" + (isListening ? " listening" : "");
      card.innerHTML = `
        <div class="kb-action-label">${meta.label}</div>
        <div class="kb-key-cap">${isListening ? "請按下任意鍵..." : formatKeyCode(kb[meta.key])}</div>
      `;
      card.onclick = () => {
        this._kbListeningAction = isListening ? null : meta.key;
        const msg = document.getElementById("kb-status-msg");
        if (msg) {
          msg.textContent = this._kbListeningAction
            ? `正在綁定「${meta.label}」，請按下新按鍵（按該方塊可取消）`
            : "點擊任意按鍵方塊後按下新按鍵即可改綁";
        }
        this._renderKeybindings();
      };
      grid.appendChild(card);
    });
  }

  _handleKeybindingCapture(e) {
    if (!this._kbListeningAction) return false;
    e.preventDefault();
    e.stopPropagation();
    const action = this._kbListeningAction;
    const newCode = e.code;
    this._kbListeningAction = null;
    if (!newCode) {
      this._renderKeybindings();
      return true;
    }
    const kb = normalizeKeybindings(this.keybindings);
    const prevCode = kb[action];
    let swapMsg = "";
    for (const other of KEYBINDING_META) {
      if (other.key !== action && kb[other.key] === newCode) {
        kb[other.key] = prevCode;
        swapMsg = `（已與「${other.label}」自動交換）`;
        break;
      }
    }
    kb[action] = newCode;
    this.keybindings = kb;
    this.save.settings.keybindings = { ...kb };
    writeSave(this.save);
    this._syncControlsTip();
    const meta = KEYBINDING_META.find((m) => m.key === action);
    const msg = document.getElementById("kb-status-msg");
    if (msg) msg.textContent = `✅ 已將「${meta?.label || action}」綁定為 ${formatKeyCode(newCode)} ${swapMsg}`;
    this.audio?.playBeep?.(760, 0.08, "triangle");
    this._renderKeybindings();
    return true;
  }

  _openTouchEditor(returnTo = "SETTINGS", initialTab = null) {
    this._clearAllActivePointers();
    this._touchEditorReturn = returnTo;
    this._touchEditorDraft = cloneTouchLayout(this.touchLayout || this.save?.settings?.touchLayout);
    this._touchEditorSelected = "speedometer";
    document.getElementById("screen-touch-editor")?.classList.remove("hidden");
    const isCoarse = Boolean(
      this.touchDetected ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
    );
    const tab = initialTab || (isCoarse ? "layout" : "keys");
    this._switchControlsTab(tab);
  }

  _closeTouchEditor() {
    this._kbListeningAction = null;
    this._touchEditorDraft = null;
    document.getElementById("screen-touch-editor")?.classList.add("hidden");
  }

  _renderTouchEditorItems() {
    const layer = document.getElementById("te-items-layer");
    const draft = this._touchEditorDraft;
    if (!layer || !draft) return;
    layer.innerHTML = "";
    const keys =
      draft.steerStyle === "buttons"
        ? ["steerLeft", "steerRight", "gas", "brake", "boost", "lookback", "cam", "pause", "speedometer"]
        : ["steerPad", "gas", "brake", "boost", "lookback", "cam", "pause", "speedometer"];
    if (!keys.includes(this._touchEditorSelected)) {
      this._touchEditorSelected = keys[0];
    }

    for (const key of keys) {
      const meta = TOUCH_CONTROL_META[key];
      const item = draft.items[key];
      const node = document.createElement("div");
      node.className =
        "te-node" +
        (key === this._touchEditorSelected ? " selected" : "") +
        (item.visible === false ? " is-hidden-item" : "");
      node.dataset.control = key;
      node.innerHTML = meta.html;
      node.style.left = `${(item.x * 100).toFixed(2)}%`;
      node.style.top = `${(item.y * 100).toFixed(2)}%`;
      node.style.setProperty("--te-scale", String(item.scale));
      node.style.setProperty("--te-opacity", String(item.visible === false ? 0.22 : item.opacity));

      let dragId = null;
      let startX = 0;
      let startY = 0;
      let baseX = item.x;
      let baseY = item.y;

      node.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._touchEditorSelected = key;
        layer.querySelectorAll(".te-node").forEach((n) => n.classList.toggle("selected", n === node));
        this._syncTouchEditorToolbar();
        const stageRect = layer.getBoundingClientRect();
        dragId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        baseX = item.x;
        baseY = item.y;
        try { node.setPointerCapture(e.pointerId); } catch (_) {}
        node.dataset.stageW = String(Math.max(1, stageRect.width));
        node.dataset.stageH = String(Math.max(1, stageRect.height));
      });
      node.addEventListener("pointermove", (e) => {
        if (e.pointerId !== dragId) return;
        e.preventDefault();
        const sw = Number(node.dataset.stageW) || 1;
        const sh = Number(node.dataset.stageH) || 1;
        const nx = Math.max(0.06, Math.min(0.94, baseX + (e.clientX - startX) / sw));
        const ny = Math.max(0.07, Math.min(0.92, baseY + (e.clientY - startY) / sh));
        item.x = nx;
        item.y = ny;
        draft.customized = true;
        node.style.left = `${(nx * 100).toFixed(2)}%`;
        node.style.top = `${(ny * 100).toFixed(2)}%`;
      });
      const endDrag = (e) => {
        if (e.pointerId === dragId) dragId = null;
      };
      node.addEventListener("pointerup", endDrag);
      node.addEventListener("pointercancel", endDrag);
      layer.appendChild(node);
    }
  }

  _syncTouchEditorToolbar() {
    const draft = this._touchEditorDraft;
    if (!draft) return;
    const key = this._touchEditorSelected;
    const item = draft.items[key];
    const meta = TOUCH_CONTROL_META[key];
    const nameEl = document.getElementById("te-selected-name");
    if (nameEl && meta) nameEl.textContent = meta.label;
    const maxScale = meta?.maxScale || 1.8;
    const scaleSlider = document.getElementById("te-scale-slider");
    const scaleVal = document.getElementById("te-scale-val");
    if (scaleSlider && item) {
      scaleSlider.max = String(maxScale);
      scaleSlider.value = String(Math.min(maxScale, item.scale));
    }
    if (scaleVal && item) scaleVal.textContent = `${Math.min(maxScale, item.scale).toFixed(2)}×`;
    const opSlider = document.getElementById("te-opacity-slider");
    const opVal = document.getElementById("te-opacity-val");
    if (opSlider && item) opSlider.value = String(item.opacity);
    if (opVal && item) opVal.textContent = `${Math.round(item.opacity * 100)}%`;
    const visBtn = document.getElementById("btn-te-vis-toggle");
    if (visBtn && item) {
      const vis = item.visible !== false;
      visBtn.classList.toggle("active", vis);
      visBtn.textContent = vis ? "👁 顯示" : "🙈 隱藏";
    }
    document.querySelectorAll(".te-style-btn[data-steer-style]").forEach((b) => {
      b.classList.toggle("active", b.dataset.steerStyle === draft.steerStyle);
    });
  }

  _bindTouchEditorUI() {
    document.getElementById("btn-ctrl-tab-keys")?.addEventListener("click", () => this._switchControlsTab("keys"));
    document.getElementById("btn-ctrl-tab-layout")?.addEventListener("click", () => this._switchControlsTab("layout"));
    document.getElementById("btn-ctrl-close-top")?.addEventListener("click", () => this._closeTouchEditor());
    document.getElementById("btn-kb-done")?.addEventListener("click", () => this._closeTouchEditor());
    document.getElementById("btn-kb-reset")?.addEventListener("click", () => {
      this._kbListeningAction = null;
      this.keybindings = normalizeKeybindings(null);
      this.save.settings.keybindings = { ...this.keybindings };
      writeSave(this.save);
      this._syncControlsTip();
      const msg = document.getElementById("kb-status-msg");
      if (msg) msg.textContent = "↺ 已還原預設鍵盤按鍵";
      this._renderKeybindings();
      this.audio?.playBeep?.(540, 0.07, "triangle");
    });
    const visBtn = document.getElementById("btn-te-vis-toggle");
    if (visBtn) {
      visBtn.onclick = () => {
        const draft = this._touchEditorDraft;
        if (!draft) return;
        const item = draft.items[this._touchEditorSelected];
        if (!item) return;
        item.visible = item.visible === false;
        draft.customized = true;
        const node = document.querySelector(`.te-node[data-control="${this._touchEditorSelected}"]`);
        if (node) {
          node.classList.toggle("is-hidden-item", item.visible === false);
          node.style.setProperty("--te-opacity", String(item.visible === false ? 0.22 : item.opacity));
        }
        this._syncTouchEditorToolbar();
      };
    }
    const scaleSlider = document.getElementById("te-scale-slider");
    if (scaleSlider) {
      scaleSlider.oninput = () => {
        const draft = this._touchEditorDraft;
        if (!draft) return;
        const maxScale = TOUCH_CONTROL_META[this._touchEditorSelected]?.maxScale || 1.8;
        const val = Math.max(0.6, Math.min(maxScale, Number(scaleSlider.value) || 1.0));
        draft.items[this._touchEditorSelected].scale = val;
        draft.customized = true;
        const node = document.querySelector(`.te-node[data-control="${this._touchEditorSelected}"]`);
        if (node) node.style.setProperty("--te-scale", String(val));
        const scaleVal = document.getElementById("te-scale-val");
        if (scaleVal) scaleVal.textContent = `${val.toFixed(2)}×`;
      };
    }
    const opSlider = document.getElementById("te-opacity-slider");
    if (opSlider) {
      opSlider.oninput = () => {
        const draft = this._touchEditorDraft;
        if (!draft) return;
        const val = Math.max(0.2, Math.min(1.0, Number(opSlider.value) || 0.9));
        draft.items[this._touchEditorSelected].opacity = val;
        draft.customized = true;
        const node = document.querySelector(`.te-node[data-control="${this._touchEditorSelected}"]`);
        if (node) node.style.setProperty("--te-opacity", String(val));
        const opVal = document.getElementById("te-opacity-val");
        if (opVal) opVal.textContent = `${Math.round(val * 100)}%`;
      };
    }
    document.querySelectorAll(".te-style-btn[data-steer-style]").forEach((btn) => {
      btn.onclick = () => {
        if (!this._touchEditorDraft) return;
        this._touchEditorDraft.steerStyle = btn.dataset.steerStyle === "buttons" ? "buttons" : "pad";
        this._touchEditorDraft.customized = true;
        this._renderTouchEditorItems();
        this._syncTouchEditorToolbar();
      };
    });
    const resetBtn = document.getElementById("btn-te-reset");
    if (resetBtn) {
      resetBtn.onclick = () => {
        this._touchEditorDraft = cloneTouchLayout(null);
        this._touchEditorDraft.customized = false;
        this._renderTouchEditorItems();
        this._syncTouchEditorToolbar();
        this.audio?.playBeep?.(520, 0.06, "triangle");
      };
    }
    const cancelBtn = document.getElementById("btn-te-cancel");
    if (cancelBtn) {
      cancelBtn.onclick = () => this._closeTouchEditor();
    }
    const saveBtn = document.getElementById("btn-te-save");
    if (saveBtn) {
      saveBtn.onclick = () => {
        if (!this._touchEditorDraft) return;
        this.touchLayout = cloneTouchLayout(this._touchEditorDraft);
        this.save.settings.touchLayout = cloneTouchLayout(this.touchLayout);
        writeSave(this.save);
        this._applyTouchLayout();
        this._closeTouchEditor();
        this.audio?.playBeep?.(760, 0.09, "triangle");
      };
    }
  }

  _syncTouchVisibility() {
    const show = this.touchMode === "on" || (this.touchMode === "auto" && this.touchDetected);
    document.getElementById("touch-controls").classList.toggle("hidden", !show);
    document.getElementById("hud").classList.toggle("touch-active", show);
  }

  _bindInputs() {
    const firstGestureUnlock = () => {
      this.audio.ensureContext();
      if (!this.audio.currentBgmId && (this._currentScreenName || this.state) === "TITLE") {
        this._syncSceneBGM("TITLE");
      }
    };
    window.addEventListener("pointerdown", () => {
      firstGestureUnlock();
      this._clearGamepadFocus();
    }, { passive: true });
    window.addEventListener("touchstart", firstGestureUnlock, { passive: true });
    window.addEventListener("keydown", firstGestureUnlock, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (this.state === "RACING") this.audio?.stopEngine?.();
        this.dualsense?.resetTriggers?.(true);
        if (this.audio?.ctx && this.audio.ctx.state === "running") {
          this.audio.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.audio?.ctx && this.audio.ctx.state === "suspended" && !this.audio.muted) {
          this.audio.ctx.resume().catch(() => {});
        }
        if (this.state === "RACING") this.audio?.startEngine?.();
      }
    });
    const releaseTriggersOnExit = () => {
      this.dualsense?.resetTriggers?.(true);
    };
    window.addEventListener("beforeunload", releaseTriggersOnExit);
    window.addEventListener("pagehide", releaseTriggersOnExit);
    window.addEventListener("resize", () => this._handleViewportResize());
    window.addEventListener("orientationchange", () => {
      this._handleViewportResize();
      setTimeout(() => this._handleViewportResize(), 120);
      setTimeout(() => this._handleViewportResize(), 320);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => this._handleViewportResize());
    }
    window.addEventListener("keydown", (e) => {
      this.audio.ensureContext();
      if (this._handleKeybindingCapture(e)) return;
      if (this._tutActive) {
        if (e.code === "Escape") {
          e.preventDefault();
          if (!e.repeat) this._finishTutorial({ skipped: true });
        } else if (e.code === "ArrowRight" || e.code === "Enter") {
          e.preventDefault();
          if (!e.repeat) document.getElementById("btn-tut-next")?.click();
        } else if (e.code === "ArrowLeft") {
          e.preventDefault();
          if (!e.repeat) document.getElementById("btn-tut-prev")?.click();
        }
        return;
      }
      const kb = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings);
      if (this.state === "RACING") {
        if ([kb.boost, "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape"].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === kb.camera || (kb.camera === "KeyV" && e.code === "KeyC")) {
          if (!e.repeat) this._cycleCamera();
        } else if (e.code === kb.reset) {
          if (this.raceMode === "MISSION" && this.activeMission) {
            if (!e.repeat) this._startMission(this.activeMission.id);
          } else if (this.raceMode === "LICENSE" && this.activeLicenseTest) {
            if (!e.repeat) this._startLicenseTest(this.activeLicenseTest.id);
          } else if (this.raceMode === "SENNA_DUEL") {
            if (!e.repeat) this._startSennaDuel();
          } else {
            this._resetPlayerToTrack();
          }
        } else if (e.code === kb.pause || (kb.pause === "Escape" && e.code === "KeyP")) {
          if (!e.repeat) this._pauseRace();
        }
      } else if (this.state === "PAUSED") {
        if (e.code === kb.pause || e.code === "Escape" || e.code === "KeyP") {
          e.preventDefault();
          if (!e.repeat) this._resumeRace();
        }
      } else if (this.state === "LICENSE_RESULT") {
        if (e.code === "KeyR" && !e.repeat && this.activeLicenseTest) {
          this._startLicenseTest(this.activeLicenseTest.id);
        }
      } else if (this.state === "MISSION_RESULT") {
        if (e.code === "KeyR" && !e.repeat && this.activeMission) {
          this._startMission(this.activeMission.id);
        }
      } else if (this.state === "MISSION_BRIEFING") {
        if (e.code === "Escape" && !e.repeat) {
          this.state = "MISSIONS";
          this._showScreen("MISSIONS");
        }
      } else if (this.state === "SENNA_BRIEFING") {
        if (e.code === "Escape" && !e.repeat) {
          this.state = this._sennaReturnState === "MISSIONS" ? "MISSIONS" : "TITLE";
          this._showScreen(this.state);
        }
      } else if (this.state === "TUNE_CONFIRM") {
        if (e.code === "Escape" && !e.repeat) {
          this.pendingTuneAction = null;
          this.state = "GARAGE";
          this._showScreen("GARAGE");
        }
      } else if (this.state === "CAR_STORY") {
        if (e.code === "Escape" && !e.repeat) {
          e.preventDefault();
          this._closeCarStoryModal();
        }
      }
      this.keys[e.code] = true;
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener("blur", () => {
      this.keys = {};
      this._clearAllActivePointers();
    });
    window.addEventListener("gamepadconnected", (e) => {
      if (e.gamepad) this.gamepadIndex = e.gamepad.index;
      this.gamepadConnected = true;
      this._showGamepadToast("🎮 Controller Connected");
    });
    window.addEventListener("gamepaddisconnected", (e) => {
      if (e.gamepad && e.gamepad.index === this.gamepadIndex) {
        this.gamepadIndex = null;
      }
      const next = this._getActiveGamepad();
      if (!next) {
        this.gamepadConnected = false;
        this.gamepadState = readGamepadSnapshot(null);
        this._prevGamepadButtons = { cycleCam: false, pause: false };
      }
    });
  }

  _populateGarage() {
    const list = document.getElementById("car-list");
    list.innerHTML = "";
    const entries = CAR_DEFS.map((car, idx) => {
      const unlocked = this.save.unlockedCars.includes(car.id);
      const tuned = getTunedCarStats(car, this.save.upgrades[car.id]);
      return { car, idx, unlocked, tuned };
    });
    if (this.garageSort === "pp_desc") {
      entries.sort((a, b) => b.tuned.pp - a.tuned.pp || a.idx - b.idx);
    } else if (this.garageSort === "pp_asc") {
      entries.sort((a, b) => a.tuned.pp - b.tuned.pp || a.idx - b.idx);
    }

    entries.forEach(({ car, idx, unlocked, tuned }) => {
      const ppTier = getPPBadgeTier(tuned.pp);
      const item = document.createElement("div");
      item.className =
        "car-item" +
        (car.isF12026 || car.isOpenWheel ? " f1-special" : "") +
        (!unlocked ? " locked" : "");
      item.dataset.idx = String(idx);
      const tagTxt = unlocked
        ? car.isF12026
          ? "2026 F1"
          : car.drivetrain
        : `🔒 ${car.price.toLocaleString()} Cr`;
      item.innerHTML = `
        <div style="min-width:0;">
          <div class="car-item-title">#${String(idx + 1).padStart(2, "0")} ${car.zhName}</div>
          <div class="car-item-sub">${car.name} · ${tuned.actualPS} PS</div>
        </div>
        <div class="car-item-right">
          <span class="pp-badge ${ppTier.cls}">PP ${tuned.pp.toFixed(2)}</span>
          <span class="car-item-tag${!unlocked ? " locked" : ""}">${tagTxt}</span>
        </div>
      `;
      item.onclick = () => {
        this.selectedCarIdx = idx;
        this.selectedColorIdx = 0;
        if (this.save.unlockedCars.includes(car.id)) {
          this.save.lastCarId = car.id;
          this.save.lastColorIdx = 0;
          writeSave(this.save);
        }
        this._renderGarageSelection();
      };
      list.appendChild(item);
    });
    this._renderGarageSelection();
  }

  _openCarStoryModal(carIdx = this.selectedCarIdx) {
    const idx = Math.max(0, Math.min(CAR_DEFS.length - 1, carIdx));
    const car = CAR_DEFS[idx];
    const data = CAR_STORIES[car.id] || {
      chassis: `${car.year}`,
      tags: [car.category],
      story: car.description || "",
      fullSpecs: {
        engine: `${car.engineType || "N/A"}`,
        output: `${car.powerHP} PS`,
        transmission: `${car.drivetrain}`,
        body: `${car.weightKg} kg`,
        perf: `極速 ${car.topSpeedKmh} km/h · ${car.year}`,
      },
      honors: [],
    };

    const numEl = document.getElementById("story-car-num");
    if (numEl) numEl.textContent = `#${String(idx + 1).padStart(2, "0")}`;
    const chassisEl = document.getElementById("story-year-chassis");
    if (chassisEl) chassisEl.textContent = `${car.year} · ${data.chassis || ""}`;
    const originEl = document.getElementById("story-origin-pill");
    if (originEl) originEl.textContent = car.origin || car.category || "";
    const zhEl = document.getElementById("story-zh-name");
    if (zhEl) zhEl.textContent = car.zhName;
    const enEl = document.getElementById("story-en-name");
    if (enEl) enEl.textContent = car.name;

    const tagsEl = document.getElementById("story-tags");
    if (tagsEl) {
      tagsEl.innerHTML = (data.tags || [])
        .map((t) => `<span class="story-tag">${escapeHtml(t)}</span>`)
        .join("");
    }

    const legacyEl = document.getElementById("story-legacy-text");
    if (legacyEl) legacyEl.textContent = data.story || "";

    const specsEl = document.getElementById("story-specs-grid");
    if (specsEl) {
      const s = data.fullSpecs || {};
      const rows = [
        ["引擎與排氣量", s.engine],
        ["馬力 / 扭力", s.output],
        ["傳動 / 驅動", s.transmission],
        ["車重與車體", s.body],
        ["性能與年份", s.perf],
      ].filter(([, v]) => Boolean(v));
      specsEl.innerHTML = rows
        .map(
          ([label, val]) =>
            `<div class="story-spec-row"><span class="story-spec-label">${escapeHtml(label)}</span><span class="story-spec-val">${escapeHtml(val)}</span></div>`
        )
        .join("");
    }

    const honorsSection = document.getElementById("story-honors-section");
    const honorsList = document.getElementById("story-honors-list");
    const honors = Array.isArray(data.honors) ? data.honors.filter(Boolean) : [];
    if (honorsSection && honorsList) {
      if (honors.length > 0) {
        honorsSection.classList.remove("hidden");
        honorsList.innerHTML = honors.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
      } else {
        honorsSection.classList.add("hidden");
        honorsList.innerHTML = "";
      }
    }

    const scrollBody = document.querySelector("#screen-car-story .story-scroll-body");
    if (scrollBody) scrollBody.scrollTop = 0;

    this.state = "CAR_STORY";
    this._showScreen("CAR_STORY");
    this.audio?.playBeep?.(660, 0.06, "triangle");
  }

  _closeCarStoryModal() {
    if (this.state !== "CAR_STORY") return;
    this.state = "GARAGE";
    this._showScreen("GARAGE");
  }

  _renderGarageSelection() {
    this._updateGlobalBar();
    document.getElementById("credits-display").textContent = `CR ${this.save.credits.toLocaleString()}`;
    const car = CAR_DEFS[this.selectedCarIdx];
    const unlocked = this.save.unlockedCars.includes(car.id);
    const upgrades = normalizeCarUpgrades(this.save.upgrades[car.id]);
    const tuned = getTunedCarStats(car, upgrades);
    const ppTier = getPPBadgeTier(tuned.pp);

    document.querySelectorAll(".car-item").forEach((el) => {
      el.classList.toggle("selected", Number(el.dataset.idx) === this.selectedCarIdx);
    });

    document.getElementById("spec-category").textContent = `${car.origin} // ${car.category}`;
    document.getElementById("spec-year").textContent = car.year;
    const specPP = document.getElementById("spec-pp-badge");
    if (specPP) {
      specPP.className = `pp-badge ${ppTier.cls}`;
      specPP.textContent = `PP ${tuned.pp.toFixed(2)}`;
    }
    document.getElementById("spec-zh-name").textContent = car.zhName;
    document.getElementById("spec-en-name").textContent = car.name;
    document.getElementById("spec-desc").textContent = car.description;

    document.getElementById("stat-hp").textContent =
      tuned.actualPS > car.actualHP ? `${tuned.actualPS} PS (+${tuned.actualPS - car.actualHP})` : `${car.actualHP} PS`;
    document.getElementById("stat-weight").textContent =
      tuned.weightKg < car.weightKg ? `${tuned.weightKg} kg (-${car.weightKg - tuned.weightKg})` : `${car.weightKg} kg`;
    document.getElementById("stat-drive").textContent = car.drivetrain;
    document.getElementById("stat-top").textContent =
      tuned.topSpeedKmh > car.topSpeedKmh ? `${tuned.topSpeedKmh} km/h (+${tuned.topSpeedKmh - car.topSpeedKmh})` : `${car.topSpeedKmh} km/h`;

    document.getElementById("bar-accel").style.width = `${Math.min(100, (tuned.physics.accel / 44) * 100)}%`;
    document.getElementById("bar-speed").style.width = `${Math.min(100, (tuned.topSpeedKmh / 435) * 100)}%`;
    document.getElementById("bar-brake").style.width = `${Math.min(100, (tuned.physics.brakePower / 76) * 100)}%`;
    document.getElementById("bar-grip").style.width = `${Math.min(100, (tuned.physics.grip / 2.15) * 100)}%`;
    document.getElementById("bar-aero").style.width = `${Math.min(100, (car.physics.downforce / 1.38) * 100)}%`;

    document.getElementById("f1-2026-note").classList.toggle("hidden", !car.isF12026);

    const swatches = document.getElementById("color-swatches");
    swatches.innerHTML = "";
    car.colors.forEach((col, cIdx) => {
      const sw = document.createElement("div");
      sw.className = "swatch" + (cIdx === this.selectedColorIdx ? " active" : "");
      sw.style.background = col.hex;
      sw.title = col.name;
      sw.onclick = () => {
        this.selectedColorIdx = cIdx;
        if (this.save.unlockedCars.includes(car.id)) {
          this.save.lastColorIdx = cIdx;
          writeSave(this.save);
        }
        this._markStyleCustomized();
        this._renderGarageSelection();
      };
      swatches.appendChild(sw);
    });
    document.getElementById("color-name").textContent = car.colors[this.selectedColorIdx % car.colors.length].name;

    // Garage mode UI sync: "garage" (encyclopedia/tuning) vs "race" (car select for GP / Time Trial)
    const isRaceSelect = this.garageMode === "race";
    const garageTitleEl = document.getElementById("garage-screen-title-text");
    if (garageTitleEl) {
      garageTitleEl.textContent = isRaceSelect
        ? "SELECT CAR // 選擇出賽車輛"
        : "GARAGE & DEALERSHIP // 40 輛傳奇車庫";
    }
    const storySubBtn = document.getElementById("btn-garage-story-sub");
    if (storySubBtn) {
      storySubBtn.classList.toggle("hidden", !isRaceSelect);
    }

    // Tuning Panel (Owned vs Equipped + Confirmation Modal) & Buy / Primary Buttons
    const tuningEl = document.getElementById("tuning-panel");
    const buyBtn = document.getElementById("btn-buy-car");
    const nextBtn = document.getElementById("btn-select-car-next");
    nextBtn.textContent = isRaceSelect ? "選擇此車並前往賽道 ▸" : "查看故事與完整規格 ▸";

    if (!unlocked) {
      tuningEl.innerHTML = `<div class="tuning-title">🔒 購買解鎖後即可自由購買／裝拆 4 項性能改裝 (倍率 ${car.tuneMult || 1}×)</div>`;
      buyBtn.classList.remove("hidden");
      nextBtn.classList.toggle("hidden", isRaceSelect);
      const canAfford = this.save.credits >= car.price;
      buyBtn.disabled = !canAfford;
      buyBtn.textContent = canAfford
        ? `🔓 購買解鎖 (${car.price.toLocaleString()} Cr)`
        : `🔒 積分不足 (需 ${car.price.toLocaleString()} Cr)`;
    } else {
      buyBtn.classList.add("hidden");
      nextBtn.classList.remove("hidden");
      tuningEl.innerHTML = `<div class="tuning-title">🔧 性能改裝 TUNING · 已購零件可免費自由裝拆 (${car.tuneMult || 1}×)</div>`;
      UPGRADE_PARTS.forEach((part) => {
        const eqLv = upgrades.equipped[part.key];
        const card = document.createElement("div");
        card.className = "tune-card";

        const head = document.createElement("div");
        head.className = "tune-card-head";
        head.innerHTML = `
          <div class="tune-name">${part.label} <small>(${part.hint})</small></div>
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="tune-status-pill${eqLv > 1 ? " equipped" : ""}">${eqLv > 1 ? `★ Lv.${eqLv} 裝備中` : "原廠 Lv.1"}</span>
            ${eqLv > 1 ? `<button class="tune-unequip-btn" type="button">拆卸</button>` : ""}
          </div>
        `;
        const unequipBtn = head.querySelector(".tune-unequip-btn");
        if (unequipBtn) {
          unequipBtn.onclick = () => this._openTuneConfirm(car, part, 1, "unequip");
        }
        card.appendChild(head);

        const stagesRow = document.createElement("div");
        stagesRow.className = "tune-stages";
        for (let lv = 2; lv <= 5; lv++) {
          const owned = isUpgradeOwned(upgrades, part.key, lv);
          const isEq = eqLv === lv;
          const cost = getUpgradeStageCost(car, lv);
          const btn = document.createElement("button");
          btn.type = "button";
          if (isEq) {
            btn.className = "tune-stage-btn state-equipped";
            btn.innerHTML = `★ Lv.${lv}<small>裝備中</small>`;
            btn.onclick = () => this._openTuneConfirm(car, part, 1, "unequip");
          } else if (owned) {
            btn.className = "tune-stage-btn state-owned";
            btn.innerHTML = `✓ Lv.${lv}<small>裝備</small>`;
            btn.onclick = () => this._openTuneConfirm(car, part, lv, "equip");
          } else {
            btn.className = "tune-stage-btn state-locked";
            const kCost = cost >= 1000 ? `${Math.round(cost / 100) / 10}k` : String(cost);
            btn.innerHTML = `Lv.${lv}<small>${kCost} Cr</small>`;
            btn.onclick = () => this._openTuneConfirm(car, part, lv, "buy");
          }
          stagesRow.appendChild(btn);
        }
        card.appendChild(stagesRow);
        tuningEl.appendChild(card);
      });
    }
  }

  _openTuneConfirm(car, part, targetLv, action) {
    const curUpgrades = normalizeCarUpgrades(this.save.upgrades[car.id]);
    const nextUpgrades = normalizeCarUpgrades(curUpgrades);
    nextUpgrades.equipped[part.key] = targetLv;
    nextUpgrades[part.key] = targetLv;
    if (action === "buy" && !nextUpgrades.owned[part.key].includes(targetLv)) {
      nextUpgrades.owned[part.key].push(targetLv);
      nextUpgrades.owned[part.key].sort((a, b) => a - b);
    }

    const before = getTunedCarStats(car, curUpgrades);
    const after = getTunedCarStats(car, nextUpgrades);
    const cost = action === "buy" ? getUpgradeStageCost(car, targetLv) : 0;
    const canAfford = this.save.credits >= cost;

    this.pendingTuneAction = { carId: car.id, partKey: part.key, targetLv, action, cost };

    const badge = document.getElementById("tc-action-badge");
    badge.className = "tc-action-badge" + (action === "equip" ? " action-equip" : action === "unequip" ? " action-unequip" : "");
    badge.textContent = action === "buy" ? "🛒 購買並裝備" : action === "equip" ? "🔧 裝備已購零件" : "↺ 拆卸還原原廠";
    document.getElementById("tc-car-name").textContent = car.zhName;

    const fromLv = curUpgrades.equipped[part.key];
    document.getElementById("tc-part-title").textContent =
      action === "unequip"
        ? `${part.label} — 拆卸 Lv.${fromLv} → 原廠 Lv.1`
        : `${part.label} — Lv.${targetLv} ${UPGRADE_STAGE_NAMES[targetLv] || ""}`;

    const ppDelta = after.pp - before.pp;
    const ppCls = ppDelta > 0.005 ? "diff-up" : ppDelta < -0.005 ? "diff-down" : "diff-flat";
    const ppSign = ppDelta > 0 ? "+" : "";
    const bTier = getPPBadgeTier(before.pp);
    const aTier = getPPBadgeTier(after.pp);
    document.getElementById("tc-pp-diff").innerHTML = `
      <span class="pp-badge ${bTier.cls}">PP ${before.pp.toFixed(2)}</span>
      <span>→</span>
      <span class="pp-badge ${aTier.cls}">PP ${after.pp.toFixed(2)}</span>
      <span class="${ppCls}">(${ppSign}${ppDelta.toFixed(2)})</span>
    `;

    const fmtRow = (label, v0, v1, unit = "", invertGood = false, decimals = 0) => {
      const d = v1 - v0;
      const good = invertGood ? d < -0.001 : d > 0.001;
      const bad = invertGood ? d > 0.001 : d < -0.001;
      const cls = good ? "diff-up" : bad ? "diff-down" : "diff-flat";
      const s0 = decimals > 0 ? v0.toFixed(decimals) : Math.round(v0);
      const s1 = decimals > 0 ? v1.toFixed(decimals) : Math.round(v1);
      const sd = Math.abs(d) > 0.001 ? ` (${d > 0 ? "+" : ""}${decimals > 0 ? d.toFixed(decimals) : Math.round(d)})` : "";
      return `<div class="rb-row"><span>${label}</span><b>${s0}${unit} → <span class="${cls}">${s1}${unit}${sd}</span></b></div>`;
    };

    document.getElementById("tc-stats-diff").innerHTML = [
      fmtRow("馬力 POWER", before.actualPS, after.actualPS, " PS"),
      fmtRow("車重 WEIGHT", before.weightKg, after.weightKg, " kg", true),
      fmtRow("極速 TOP SPEED", before.topSpeedKmh, after.topSpeedKmh, " km/h"),
      fmtRow("加速力 ACCEL", before.physics.accel, after.physics.accel, "", false, 1),
      fmtRow("制動力 BRAKE", before.physics.brakePower, after.physics.brakePower, "", false, 1),
      fmtRow("抓地力 GRIP", before.physics.grip, after.physics.grip, "", false, 2),
    ].join("");

    const costBox = document.getElementById("tc-cost-box");
    const errEl = document.getElementById("tc-error-msg");
    const confirmBtn = document.getElementById("btn-tune-confirm");

    if (action === "buy") {
      const rem = this.save.credits - cost;
      costBox.innerHTML = `
        <div class="tc-cost-row"><span>購買費用 COST</span><b>${cost.toLocaleString()} Cr</b></div>
        <div class="tc-cost-row"><span>目前積分 CURRENT</span><b>${this.save.credits.toLocaleString()} Cr</b></div>
        <div class="tc-cost-row${!canAfford ? " short" : ""}"><span>交易後餘額 AFTER</span><b>${canAfford ? `${rem.toLocaleString()} Cr` : `不足 ${Math.abs(rem).toLocaleString()} Cr`}</b></div>
      `;
      confirmBtn.disabled = !canAfford;
      confirmBtn.textContent = canAfford ? "✔ 確認購買並裝備" : "🔒 餘額不足";
      if (!canAfford) {
        errEl.classList.remove("hidden");
        errEl.textContent = `積分不足！需要 ${cost.toLocaleString()} Cr，目前僅有 ${this.save.credits.toLocaleString()} Cr。`;
      } else {
        errEl.classList.add("hidden");
      }
    } else {
      costBox.innerHTML = `
        <div class="tc-cost-row"><span>費用 COST</span><b style="color:#5ef59b;">0 Cr（已擁有零件 · 免費裝拆）</b></div>
        <div class="tc-cost-row"><span>備註 NOTE</span><b>${action === "unequip" ? "拆卸後零件仍永久保留，隨時可免費重裝" : "立即套用至車輛物理與 PP 評分"}</b></div>
      `;
      confirmBtn.disabled = false;
      confirmBtn.textContent = action === "unequip" ? "✔ 確認拆卸還原" : "✔ 確認裝備零件";
      errEl.classList.add("hidden");
    }

    this.state = "TUNE_CONFIRM";
    this._showScreen("TUNE_CONFIRM");
  }

  _applyPendingTune() {
    const act = this.pendingTuneAction;
    if (!act) return;
    if (act.action === "buy" && this.save.credits < act.cost) return;

    const upg = normalizeCarUpgrades(this.save.upgrades[act.carId]);
    if (act.action === "buy") {
      this.save.credits -= act.cost;
      if (!upg.owned[act.partKey].includes(act.targetLv)) {
        upg.owned[act.partKey].push(act.targetLv);
        upg.owned[act.partKey].sort((a, b) => a - b);
      }
      if (act.targetLv >= 2) {
        this._ensureStats().partsBought += 1;
      }
    }
    upg.equipped[act.partKey] = act.targetLv;
    upg[act.partKey] = act.targetLv;
    this.save.upgrades[act.carId] = upg;
    writeSave(this.save);

    this.pendingTuneAction = null;
    this.audio.playBeep(act.action === "unequip" ? 540 : 780, 0.14);
    if (act.action === "buy" && act.targetLv >= 2) this._checkTrophies();
    this.state = "GARAGE";
    this._populateGarage();
    this._showScreen("GARAGE");
  }

  _syncRaceOptionSliders() {
    const laps = Math.max(1, Math.min(20, Math.round(Number(this.lapCount) || 3)));
    const aiCount = Math.max(1, Math.min(20, Math.round(Number(this.aiCount) || 5)));
    this.lapCount = laps;
    this.aiCount = aiCount;

    const lapSlider = document.getElementById("slider-laps");
    if (lapSlider) {
      lapSlider.value = String(laps);
      lapSlider.style.setProperty("--fill", `${(((laps - 1) / 19) * 100).toFixed(1)}%`);
    }
    const lapValEl = document.getElementById("slider-laps-val");
    if (lapValEl) lapValEl.textContent = `${laps} LAPS`;

    const aiSlider = document.getElementById("slider-ai-count");
    if (aiSlider) {
      aiSlider.value = String(aiCount);
      aiSlider.style.setProperty("--fill", `${(((aiCount - 1) / 19) * 100).toFixed(1)}%`);
    }
    const aiValEl = document.getElementById("slider-ai-count-val");
    if (aiValEl) aiValEl.textContent = `${aiCount} AI`;
  }

  _initWorldMapSVG() {
    const grat = document.getElementById("wc-map-graticule");
    const land = document.getElementById("wc-map-land-path");
    const borders = document.getElementById("wc-map-borders-path");
    if (grat) grat.setAttribute("d", WORLD_MAP_GRATICULE);
    if (land) land.setAttribute("d", WORLD_MAP_LAND);
    if (borders) borders.setAttribute("d", WORLD_MAP_BORDERS);
    this._wmCurrentView = [...(WORLD_MAP_REGION_VIEWS.all || [0, 0, 1000, 460])];
    this._wmRafId = null;
  }

  _animateWorldMapViewBox(region = "all") {
    const mapSvg = document.getElementById("wc-world-map-svg");
    if (!mapSvg) return;
    const target = WORLD_MAP_REGION_VIEWS[region] || WORLD_MAP_REGION_VIEWS.all;
    const start = this._wmCurrentView ? [...this._wmCurrentView] : [...WORLD_MAP_REGION_VIEWS.all];
    if (this._wmRafId) {
      cancelAnimationFrame(this._wmRafId);
      this._wmRafId = null;
    }
    if (
      Math.abs(start[0] - target[0]) < 0.2 &&
      Math.abs(start[1] - target[1]) < 0.2 &&
      Math.abs(start[2] - target[2]) < 0.2 &&
      Math.abs(start[3] - target[3]) < 0.2
    ) {
      mapSvg.setAttribute("viewBox", target.join(" "));
      this._wmCurrentView = [...target];
      return;
    }
    const t0 = performance.now();
    const dur = 380;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      const e = 1 - Math.pow(1 - p, 3);
      const cur = [
        start[0] + (target[0] - start[0]) * e,
        start[1] + (target[1] - start[1]) * e,
        start[2] + (target[2] - start[2]) * e,
        start[3] + (target[3] - start[3]) * e,
      ];
      this._wmCurrentView = cur;
      mapSvg.setAttribute("viewBox", cur.map((v) => v.toFixed(2)).join(" "));
      if (p < 1) {
        this._wmRafId = requestAnimationFrame(step);
      } else {
        this._wmRafId = null;
      }
    };
    this._wmRafId = requestAnimationFrame(step);
  }

  _syncWorldMapPins() {
    const selectedTrack = TRACK_DEFS[this.selectedTrackIdx];
    const selectedId = selectedTrack ? selectedTrack.id : "monza";
    const region = this.selectedTrackRegion || "all";
    const mapSvg = document.getElementById("wc-world-map-svg");
    if (mapSvg) {
      mapSvg.dataset.regionFocus = region;
      this._animateWorldMapViewBox(region);
    }
    document.querySelectorAll("#wc-map-pins .wc-pin").forEach((pin) => {
      const tid = pin.dataset.mapTrack;
      const pReg = pin.dataset.region;
      const tr = TRACK_DEFS.find((t) => t.id === tid);
      const unlocked = tr ? isTrackUnlocked(tr, this.save.licenses, this.save.unlockedTracks) : true;
      const inRegion = region === "all" || pReg === region;
      pin.classList.toggle("active", tid === selectedId);
      pin.classList.toggle("locked", !unlocked);
      pin.classList.toggle("dimmed", !inRegion && tid !== selectedId);
    });
  }

  _populateTracks() {
    this._updateGlobalBar();
    this._syncRaceOptionSliders();
    const isTT = this.raceMode === "TIME_TRIAL";
    document.getElementById("laps-group").classList.toggle("hidden", isTT);
    document.getElementById("diff-group").classList.toggle("hidden", isTT);
    document.getElementById("ai-count-group").classList.toggle("hidden", isTT);
    document.getElementById("ai-spec-group").classList.toggle("hidden", isTT);
    document.getElementById("prize-preview-pill")?.classList.toggle("hidden", isTT);
    document.getElementById("tt-unlimited-pill").classList.toggle("hidden", !isTT);
    if (!isTT) this._updatePrizePreview();

    const americasIds = ["interlagos", "las_vegas"];
    const europeIds = ["monza", "silverstone", "spa", "monaco", "red_bull_ring", "le_mans"];
    const asiaMeIds = ["suzuka", "macau", "yas_marina"];
    const oceaniaIds = ["albert_park"];
    const region = this.selectedTrackRegion || "all";
    const isInRegion = (tr) =>
      region === "all"
        ? true
        : region === "americas"
          ? americasIds.includes(tr.id)
          : region === "europe"
            ? europeIds.includes(tr.id)
            : region === "oceania"
              ? oceaniaIds.includes(tr.id)
              : asiaMeIds.includes(tr.id);

    document.querySelectorAll("#wc-region-tabs .wc-region-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.region === region);
    });

    const visibleIndices = [];
    TRACK_DEFS.forEach((tr, idx) => {
      if (isInRegion(tr)) visibleIndices.push(idx);
    });
    if (!visibleIndices.includes(this.selectedTrackIdx) && visibleIndices.length > 0) {
      const firstUnl = visibleIndices.find((i) =>
        isTrackUnlocked(TRACK_DEFS[i], this.save.licenses, this.save.unlockedTracks)
      );
      this.selectedTrackIdx = firstUnl !== undefined ? firstUnl : visibleIndices[0];
    }

    const tr = TRACK_DEFS[this.selectedTrackIdx] || TRACK_DEFS[0];
    // Auto-recommend 1-2 laps when first switching onto 13.626km Le Mans (player can still freely adjust 1-20!)
    if (this._lastPopulatedTrackId !== tr.id) {
      this._lastPopulatedTrackId = tr.id;
      if (tr.defaultLaps && this.lapCount > tr.defaultLaps) {
        this.lapCount = tr.defaultLaps;
        this._syncRaceOptionSliders();
        if (!isTT) this._updatePrizePreview();
      }
    }
    const unlocked = isTrackUnlocked(tr, this.save.licenses, this.save.unlockedTracks);
    const svg = this._buildTrackSVG(tr);
    const best = this.save.bestLaps[tr.id];
    const bestPos = this.save.bestPositions[tr.id];
    const bestDriverTag = best?.driver && best.driver !== "YOU" ? `${escapeHtml(best.driver)} · ` : "";
    const bestTxt = best ? `BEST: ${formatTime(best.time)} (${bestDriverTag}${best.car})` : "BEST: --:--.---";
    const posTxt = bestPos ? ` · 🏆 P${bestPos}` : "";
    const unlockBadge = unlocked
      ? `<span class="track-unlock-badge">✅ ${tr.unlockedLabel || tr.unlockLabel}</span>`
      : `<span class="track-lock-badge">🔒 ${tr.unlockLabel}</span>`;
    const unlockCtaHtml = !unlocked
      ? tr.unlockSpecial === "senna_duel"
        ? `<button type="button" class="gt-btn primary wc-unlock-cta">⚔ 前往 VS SENNA 解鎖</button>`
        : `<button type="button" class="gt-btn wc-unlock-cta">🎓 前往考車牌解鎖</button>`
      : "";

    const panel = document.getElementById("wc-selected-card");
    if (panel) {
      panel.classList.toggle("locked-preview", !unlocked);
      panel.innerHTML = `
        <button type="button" class="wc-nav-arrow wc-prev" title="上一條賽道">◀</button>
        <div class="wc-sel-svg">${svg}</div>
        <div class="wc-sel-main">
          <div class="wc-sel-head">
            <h3>${tr.zhName}</h3>
            ${unlockBadge}
          </div>
          <div class="wc-sel-en">${tr.country} · ${tr.name}</div>
          <div class="wc-sel-meta">${tr.realLength} · ${tr.corners} 彎 · ${tr.difficulty}</div>
        </div>
        <div class="wc-sel-desc">${tr.description}</div>
        <div class="wc-sel-right">
          <div class="wc-sel-best">${bestTxt}${posTxt}</div>
          ${unlockCtaHtml}
        </div>
        <button type="button" class="wc-nav-arrow wc-next" title="下一條賽道">▶</button>
      `;

      const stepTrack = (dir) => {
        const list = visibleIndices.length > 0 ? visibleIndices : TRACK_DEFS.map((_, i) => i);
        const curPos = Math.max(0, list.indexOf(this.selectedTrackIdx));
        const nextPos = (curPos + dir + list.length) % list.length;
        this.selectedTrackIdx = list[nextPos];
        this._populateTracks();
        this.audio?.playBeep?.(640, 0.045, "triangle");
      };
      const prevBtn = panel.querySelector(".wc-prev");
      if (prevBtn) prevBtn.onclick = () => stepTrack(-1);
      const nextBtn = panel.querySelector(".wc-next");
      if (nextBtn) nextBtn.onclick = () => stepTrack(1);

      const unlockBtn = panel.querySelector(".wc-unlock-cta");
      if (unlockBtn) {
        unlockBtn.onclick = () => {
          if (tr.unlockSpecial === "senna_duel") {
            this.audio.playBeep(520, 0.14);
            this.state = "MISSIONS";
            this._populateMissions();
            this._syncSennaDuelUI();
            this._showScreen("MISSIONS");
            const banner = document.getElementById("senna-duel-banner");
            if (banner) {
              banner.classList.remove("senna-highlight");
              void banner.offsetWidth;
              banner.classList.add("senna-highlight");
              banner.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
              if (this._sennaHighlightTimer) clearTimeout(this._sennaHighlightTimer);
              this._sennaHighlightTimer = setTimeout(() => {
                banner.classList.remove("senna-highlight");
                this._sennaHighlightTimer = null;
              }, 3000);
            }
          } else {
            this.audio.playBeep(520, 0.14);
            this.state = "LICENSE";
            this._populateLicenseCenter();
            this._showScreen("LICENSE");
          }
        };
      }
    }

    const launchBtn = document.getElementById("btn-launch-race");
    if (launchBtn) {
      launchBtn.textContent = unlocked ? "START RACE // 立即開賽 🏁" : `🔒 ${tr.unlockLabel}`;
      launchBtn.style.opacity = unlocked ? "1" : "0.65";
    }

    this._syncWorldMapPins();
  }

  _populateLicenseCenter() {
    document.getElementById("license-credits-pill").textContent = `CR ${this.save.credits.toLocaleString()}`;

    const isTierUnlockedAt = (idx) => {
      if (idx <= 0) return true;
      const prevTier = LICENSE_TIERS[idx - 1];
      return hasPassedTier(this.save.licenses, prevTier.id);
    };

    const selectedIdx = LICENSE_TIERS.findIndex((t) => t.id === this.selectedLicenseTier);
    if (selectedIdx < 0 || !isTierUnlockedAt(selectedIdx)) {
      let latestUnlockedIdx = 0;
      for (let i = 0; i < LICENSE_TIERS.length; i++) {
        if (isTierUnlockedAt(i)) {
          latestUnlockedIdx = i;
        } else {
          break;
        }
      }
      this.selectedLicenseTier = LICENSE_TIERS[latestUnlockedIdx]?.id || LICENSE_TIERS[0]?.id;
    }

    const tiersBar = document.getElementById("license-tiers-bar");
    tiersBar.innerHTML = "";
    const tierMap = new Map();
    LICENSE_TIERS.forEach((tier, idx) => {
      tierMap.set(tier.id, tier);
      const tierTests = LICENSE_TESTS.filter((t) => t.tier === tier.id);
      const cleared = tierTests.filter((t) => (MEDAL_RANK[this.save.licenses[t.id]?.medal] || 0) >= 1).length;
      const passed = hasPassedTier(this.save.licenses, tier.id);
      const prevTier = idx > 0 ? LICENSE_TIERS[idx - 1] : null;
      const unlocked = isTierUnlockedAt(idx);
      const isSelected = unlocked && this.selectedLicenseTier === tier.id;

      const card = document.createElement("div");
      card.className =
        "tier-summary-card" +
        (passed ? " passed" : "") +
        (isSelected ? " active" : "") +
        (!unlocked ? " locked" : "");
      card.style.cursor = unlocked ? "pointer" : "not-allowed";
      const statusText = !unlocked
        ? `🔒 需先通過 ${prevTier.name}`
        : passed
          ? `✅ 已取得 (${cleared}/${tierTests.length})`
          : `挑戰中 ${cleared}/${tierTests.length}`;
      card.innerHTML = `
        <div class="tier-summary-head">
          <span class="tier-badge" style="color:${tier.badgeColor}">${tier.name} · ${tier.enName}</span>
          <span class="tier-status">${statusText}</span>
        </div>
        <div class="tier-unlock-info">${!unlocked ? `🔒 請先取得「${prevTier.name}」全部測驗` : `${passed ? "🔓" : "🔒"} ${tier.unlocksDesc}`}</div>
      `;
      card.onclick = () => {
        if (this.audio?.ensureContext) this.audio.ensureContext();
        if (!unlocked) {
          this.audio.playBeep(210, 0.16);
          return;
        }
        this.selectedLicenseTier = tier.id;
        this._populateLicenseCenter();
      };
      tiersBar.appendChild(card);
    });

    const activeTierIdx = LICENSE_TIERS.findIndex((t) => t.id === this.selectedLicenseTier);
    const gridUnlocked = isTierUnlockedAt(activeTierIdx);
    const prevTierForGrid = activeTierIdx > 0 ? LICENSE_TIERS[activeTierIdx - 1] : null;

    const grid = document.getElementById("license-grid");
    grid.innerHTML = "";
    LICENSE_TESTS.filter((test) => test.tier === this.selectedLicenseTier).forEach((test) => {
      const tier = tierMap.get(test.tier);
      const tr = TRACK_DEFS.find((t) => t.id === test.trackId);
      const car = CAR_DEFS.find((c) => c.id === test.carId);
      const rec = this.save.licenses[test.id] || { medal: "none", bestTime: null };
      const medalClass = rec.medal !== "none" ? ` medal-${rec.medal}` : "";
      const card = document.createElement("div");
      card.className = "license-card" + (!gridUnlocked ? " locked" : "");
      card.innerHTML = `
        <div class="license-card-head">
          <span class="lic-code" style="background:${tier.badgeColor}">${test.code}</span>
          <span class="lic-medal-pill${medalClass}">${MEDAL_LABELS[rec.medal] || MEDAL_LABELS.none}</span>
        </div>
        <div class="lic-title">${test.title}</div>
        <div class="lic-sub">${test.subtitle}</div>
        <div class="lic-desc">${test.description}</div>
        <div class="lic-meta-row">
          <span>📍 ${tr ? tr.zhName : test.trackId}</span>
          <span>🚗 ${car ? car.zhName : test.carId} (${car ? car.actualHP : ""} PS)</span>
        </div>
        <div class="lic-targets">
          <span>🥇 ${formatTime(test.gold)}</span>
          <span>🥈 ${formatTime(test.silver)}</span>
          <span>🥉 ${formatTime(test.bronze)}</span>
        </div>
        <div class="lic-best-row">
          <span>BEST: ${rec.bestTime !== null ? formatTime(rec.bestTime) : "--:--.---"}</span>
          <span class="lic-start-tag${!gridUnlocked ? " locked" : ""}">${gridUnlocked ? "開始測驗 ▶" : `🔒 需先通過 ${prevTierForGrid.name}`}</span>
        </div>
      `;
      card.onclick = () => {
        if (this.audio?.ensureContext) this.audio.ensureContext();
        if (!gridUnlocked) {
          this.audio.playBeep(210, 0.16);
          return;
        }
        this._startLicenseTest(test.id);
      };
      grid.appendChild(card);
    });
  }

  _buildTrackSVG(trackDef) {
    const spline = new ClosedSplineTrack(trackDef.points, 420);
    const b = spline.bounds;
    const w = b.maxX - b.minX || 1;
    const h = b.maxZ - b.minZ || 1;
    const pad = 10;
    const scale = Math.min((160 - pad * 2) / w, (100 - pad * 2) / h);
    const ox = (160 - w * scale) * 0.5 - b.minX * scale;
    const oy = (100 - h * scale) * 0.5 - b.minZ * scale;

    const pts = spline.samples
      .map((s) => `${(s.pos[0] * scale + ox).toFixed(1)},${(s.pos[2] * scale + oy).toFixed(1)}`)
      .join(" ");

    let ovalSvg = "";
    if (Array.isArray(trackDef.historicOval)) {
      const ovPts = trackDef.historicOval
        .map((p) => `${(p.x * scale + ox).toFixed(1)},${(p.z * scale + oy).toFixed(1)}`)
        .join(" ");
      ovalSvg = `<polygon points="${ovPts}" fill="none" stroke="#36486b" stroke-width="1.2" stroke-dasharray="2,2" opacity="0.7" />`;
    }

    const bridgeSamples = spline.samples.filter((s) => s.bridge);
    let bridgeSvg = "";
    if (bridgeSamples.length > 2) {
      const bPts = bridgeSamples
        .map((s) => `${(s.pos[0] * scale + ox).toFixed(1)},${(s.pos[2] * scale + oy).toFixed(1)}`)
        .join(" ");
      bridgeSvg = `
        <polyline points="${bPts}" fill="none" stroke="#060a14" stroke-width="5.2" stroke-linecap="round" />
        <polyline points="${bPts}" fill="none" stroke="#7cc2ff" stroke-width="2.7" stroke-linecap="round" />`;
    }

    const start = spline.samples[0].pos;
    const sx = (start[0] * scale + ox).toFixed(1);
    const sy = (start[2] * scale + oy).toFixed(1);

    return `<svg viewBox="0 0 160 100" width="100%" height="100%">
      ${ovalSvg}
      <polygon points="${pts}" fill="none" stroke="#0c1528" stroke-width="4.4" stroke-linejoin="round" />
      <polygon points="${pts}" fill="none" stroke="#3d8bff" stroke-width="2.5" stroke-linejoin="round" />
      ${bridgeSvg}
      <circle cx="${sx}" cy="${sy}" r="3.4" fill="#ff3844" stroke="#fff" stroke-width="1" />
    </svg>`;
  }

  _updateTitleCaption() {
    const idx = this.titleShowcaseCars[this.titleShowcasePos % this.titleShowcaseCars.length];
    const car = CAR_DEFS[idx];
    document.getElementById("title-car-caption").textContent = `SHOWCASE: ${car.zhName} (${car.year}) — ${car.actualHP} PS`;
  }

  _startRace() {
    const lapSlider = document.getElementById("slider-laps");
    if (lapSlider) {
      this.lapCount = Math.max(1, Math.min(20, Math.round(Number(lapSlider.value) || 3)));
    }
    const aiSlider = document.getElementById("slider-ai-count");
    if (aiSlider) {
      this.aiCount = Math.max(1, Math.min(20, Math.round(Number(aiSlider.value) || 5)));
    }
    this._activeRaceBgmId = this._resolveRaceBgmId(TRACK_DEFS[this.selectedTrackIdx]?.id);
    this.audio.startEngine();
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    this.activeMission = null;
    this.missionGeometry = null;
    this.missionRuntime = null;

    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }
    const trackDef = TRACK_DEFS[this.selectedTrackIdx];
    this.trackInstance = buildTrackInstance(this.renderer.gl, trackDef);

    this.cars = [];
    this.particles = [];
    const playerDef = CAR_DEFS[this.selectedCarIdx];
    const totalGrid = this.raceMode === "TIME_TRIAL" ? 1 : 1 + this.aiCount;
    const playerCar = new CarEntity(playerDef, this.selectedColorIdx, true, totalGrid - 1);
    playerCar.tunedPhysics = getTunedCarStats(playerDef, this.save.upgrades[playerDef.id]).physics;

    if (this.raceMode === "TIME_TRIAL") {
      playerCar.placeOnGrid(this.trackInstance.spline, 0, 1, trackDef);
      this.cars.push(playerCar);
    } else {
      const pool = this._pickOpponents(this.selectedCarIdx, this.aiCount, this.sameCarMode);
      const drivers = pickRandomDrivers(pool.length);
      pool.forEach((opp, slot) => {
        const ai = new CarEntity(CAR_DEFS[opp.carIdx], opp.colorIdx, false, slot);
        if (this.sameCarMode) {
          ai.tunedPhysics = playerCar.tunedPhysics;
        }
        ai.driver = drivers[slot] || null;
        ai.aiTier = this.aiTier || "PRO";
        const normSlot = this.aiCount > 1 ? (this.aiCount - 1 - slot) / (this.aiCount - 1) : 0.5;
        ai.aiSkill = this.aiDifficulty + (normSlot - 0.5) * 0.024;
        ai.placeOnGrid(this.trackInstance.spline, slot, totalGrid, trackDef);
        this.cars.push(ai);
      });
      playerCar.placeOnGrid(this.trackInstance.spline, totalGrid - 1, totalGrid, trackDef);
      this.cars.push(playerCar);
    }
    document.getElementById("hud-pos-total").textContent = `/${totalGrid}`;

    this.playerCar = playerCar;
    this.countdownTimer = 3.2;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;

    // Snap camera behind player immediately
    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -7.2), [0, 2.8, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("tip-space").textContent = playerDef.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
    document.getElementById("tc-boost").textContent = playerDef.isF12026 ? "⚡ MOM" : "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.toggle("hidden", !playerDef.isF12026);
    document.getElementById("license-hud-goal").classList.add("hidden");
    document.getElementById("weekend-phase-bar")?.classList.add("hidden");
    document.getElementById("btn-skip-fp-hud")?.classList.add("hidden");
    document.getElementById("btn-pause-skip-fp")?.classList.add("hidden");
    document.getElementById("btn-pause-skip-quali")?.classList.add("hidden");
    const isTT = this.raceMode === "TIME_TRIAL";
    if (isTT) {
      this._ghostRecordSamples = [];
      this._ghostRecordTimer = 0;
      this._ghostLapDist = 0;
      this._activeGhost = this._customChallengeGhosts[trackDef.id] || getBestLocalGhost(trackDef.id);
    } else {
      this._activeGhost = null;
    }
    this._syncGhostToggleUI();
    document.getElementById("btn-ghost-hud")?.classList.toggle("hidden", !isTT);
    document.getElementById("btn-pause-ghost")?.classList.toggle("hidden", !isTT);
    document.getElementById("btn-pause-tt-lb")?.classList.toggle("hidden", !isTT);
    document.getElementById("hud-ghost-delta-row")?.classList.add("hidden");
    document.getElementById("ghost-world-tag")?.classList.add("hidden");
    document.getElementById("hud-pos-box").classList.toggle("hidden", isTT);
    document.getElementById("start-lights").classList.remove("hidden");
    document.getElementById("race-banner").classList.add("hidden");

    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _populateGPWeekend() {
    const crEl = document.getElementById("gpw-credits-display");
    if (crEl) crEl.textContent = `CR ${this.save.credits.toLocaleString()}`;
    const errEl = document.getElementById("gpw-error-msg");
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }

    document.querySelectorAll("#gpw-diff-btns .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.gpwDiff === this.gpwSelectedDiff);
    });

    const grid = document.getElementById("gpw-track-grid");
    if (grid) {
      grid.innerHTML = "";
      TRACK_DEFS.forEach((tr, idx) => {
        const card = document.createElement("div");
        card.className = "track-card" + (idx === this.gpwSelectedTrackIdx ? " selected" : "");
        const best = this.save.bestLaps[tr.id];
        card.innerHTML = `
          <div class="track-svg-wrap">${this._buildTrackSVG(tr)}</div>
          <h3>${tr.zhName}</h3>
          <div class="track-en">${tr.name} · ${tr.country}</div>
          <div class="track-meta">${tr.realLength} · ${tr.corners} 彎 · ${tr.difficulty}</div>
          <div class="track-best">BEST: ${best ? formatTime(best.time) : "--:--.---"}</div>
        `;
        card.onclick = () => {
          this.gpwSelectedTrackIdx = idx;
          this._populateGPWeekend();
        };
        grid.appendChild(card);
      });
    }
    this._syncGPWeekendEconomics();
  }

  _syncGPWeekendEconomics() {
    const diff = GP_WEEKEND_DIFFS[this.gpwSelectedDiff] || GP_WEEKEND_DIFFS.PRO;
    const trackDef = TRACK_DEFS[this.gpwSelectedTrackIdx] || TRACK_DEFS[0];
    const effLaps = trackDef?.id === "le_mans" ? (diff.id === "GT_LEGEND" ? 3 : 2) : diff.laps;
    const feeEl = document.getElementById("gpw-fee-val");
    const lapsEl = document.getElementById("gpw-laps-val");
    const prizeEl = document.getElementById("gpw-prize-val");
    if (feeEl) feeEl.textContent = `${diff.entryFee.toLocaleString()} Cr`;
    if (lapsEl) lapsEl.textContent = `${effLaps} LAPS`;
    if (prizeEl) prizeEl.textContent = `${diff.prizeP1.toLocaleString()} Cr`;
  }

  _enterGPWeekend() {
    const diff = GP_WEEKEND_DIFFS[this.gpwSelectedDiff] || GP_WEEKEND_DIFFS.PRO;
    const errEl = document.getElementById("gpw-error-msg");
    if (this.save.credits < diff.entryFee) {
      if (errEl) {
        errEl.textContent = `⚠️ 積分不足！需要 ${diff.entryFee.toLocaleString()} Cr（目前餘額 ${this.save.credits.toLocaleString()} Cr）`;
        errEl.classList.remove("hidden");
      }
      this.audio?.playBeep?.(220, 0.16);
      return;
    }

    this.save.credits -= diff.entryFee;
    writeSave(this.save);
    const trackDef = TRACK_DEFS[this.gpwSelectedTrackIdx] || TRACK_DEFS[0];
    const effLaps = trackDef?.id === "le_mans" ? (diff.id === "GT_LEGEND" ? 3 : 2) : diff.laps;
    const roster = buildWeekendRoster("GP_WEEKEND", "f1_2026_proto", 19);

    this.activeWeekend = {
      mode: "GP_WEEKEND",
      phase: "FP",
      aiTier: diff.id,
      trackId: trackDef.id,
      carId: "f1_2026_proto",
      colorIdx: 0,
      laps: effLaps,
      entryFee: diff.entryFee,
      prizeP1: diff.prizeP1,
      fastestLapBonus: diff.fastestLapBonus,
      cleanRaceBonus: diff.cleanRaceBonus,
      roster,
      qualiGrid: null,
    };

    this.audio?.playBeep?.(780, 0.14);
    this._startWeekendSession("FP");
  }

  _populateRoadOfLegend() {
    const crEl = document.getElementById("rol-credits-display");
    if (crEl) crEl.textContent = `CR ${this.save.credits.toLocaleString()}`;
    const errEl = document.getElementById("rol-error-msg");
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }

    document.querySelectorAll("#rol-diff-btns .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.rolDiff === this.rolSelectedDiff);
    });

    // Show active championship resume banner if player has an in-progress Road of Legend save
    const resumeBanner = document.getElementById("rol-resume-banner");
    const resumeText = document.getElementById("rol-resume-text");
    const savedRol = this.save.roadOfLegend;
    if (resumeBanner && resumeText) {
      if (savedRol && savedRol.seriesId) {
        const ser = getLegendSeries(savedRol.seriesId);
        const rIdx = Math.max(0, Math.min(ser.rounds.length - 1, savedRol.roundIdx || 0));
        const rnd = ser.rounds[rIdx];
        const sorted = getSortedChampionshipStandings(savedRol.standings);
        const pRank = sorted.findIndex((x) => x.isPlayer) + 1;
        const pPts = savedRol.standings?.player?.points || 0;
        const phaseLabel = savedRol.phase === "RACE" ? "20車正賽" : savedRol.phase === "QUALI" ? "排位賽" : "自由練習賽";
        resumeText.textContent = `《${ser.title}》｜第 ${rIdx + 1}/${ser.rounds.length} 站：${rnd.name}（${phaseLabel}）｜目前排名 P${pRank || 1}（${pPts} pts）`;
        resumeBanner.classList.remove("hidden");
      } else {
        resumeBanner.classList.add("hidden");
      }
    }

    const grid = document.getElementById("rol-series-grid");
    if (grid) {
      grid.innerHTML = "";
      LEGEND_SERIES.forEach((ser) => {
        const carDef = CAR_DEFS.find((c) => c.id === ser.carId) || CAR_DEFS[0];
        const trophy = this.save.legendTrophies?.[ser.id];
        const card = document.createElement("div");
        card.className = "rol-card" + (ser.id === this.rolSelectedSeriesId ? " selected" : "");
        const roundsHtml = ser.rounds
          .map((r) => {
            const tr = TRACK_DEFS.find((t) => t.id === r.trackId);
            return `<div class="rol-round-item"><b>${r.name}</b> · ${tr ? tr.zhName : r.trackId}<small>${r.subtitle}</small></div>`;
          })
          .join("");
        card.innerHTML = `
          <div class="rol-card-head">
            <span class="rol-card-badge">${ser.badge}</span>
            ${trophy && trophy.wins > 0 ? `<span class="rol-trophy-pill">🏆 冠軍 ×${trophy.wins}</span>` : ""}
          </div>
          <h3>${ser.title}</h3>
          <div class="rol-card-car">🏎 鎖定傳奇賽車：${carDef.zhName} (${carDef.year})</div>
          <p class="rol-card-desc">${ser.description}</p>
          <div class="rol-rounds-list">${roundsHtml}</div>
        `;
        card.onclick = () => {
          this.rolSelectedSeriesId = ser.id;
          this._populateRoadOfLegend();
        };
        grid.appendChild(card);
      });
    }
    this._syncRoadOfLegendEconomics();
  }

  _syncRoadOfLegendEconomics() {
    const ser = getLegendSeries(this.rolSelectedSeriesId);
    const fee = getLegendEntryFee(ser, this.save.unlockedCars);
    const hasDiscount = fee < ser.entryFee;
    const feeEl = document.getElementById("rol-fee-val");
    const rpEl = document.getElementById("rol-round-prize-val");
    const cpEl = document.getElementById("rol-champ-prize-val");
    if (feeEl) feeEl.textContent = `${fee.toLocaleString()} Cr${hasDiscount ? " (車主8折)" : ""}`;
    if (rpEl) rpEl.textContent = `${ser.roundPrizeP1.toLocaleString()} Cr`;
    if (cpEl) cpEl.textContent = `+${ser.champBonus[0].toLocaleString()} Cr`;
  }

  _enterRoadOfLegend() {
    const ser = getLegendSeries(this.rolSelectedSeriesId);
    const fee = getLegendEntryFee(ser, this.save.unlockedCars);
    const errEl = document.getElementById("rol-error-msg");
    if (this.save.credits < fee) {
      if (errEl) {
        errEl.textContent = `⚠️ 積分不足！需要 ${fee.toLocaleString()} Cr（目前餘額 ${this.save.credits.toLocaleString()} Cr）`;
        errEl.classList.remove("hidden");
      }
      this.audio?.playBeep?.(220, 0.16);
      return;
    }

    this.save.credits -= fee;
    const roster = buildWeekendRoster("ROAD_OF_LEGEND", ser.carId, 19);
    const standings = createInitialChampionshipStandings(roster, this.playerName, this.playerFlag);

    this.activeWeekend = {
      mode: "ROAD_OF_LEGEND",
      seriesId: ser.id,
      roundIdx: 0,
      totalRounds: ser.rounds.length,
      phase: "FP",
      aiTier: this.rolSelectedDiff || "PRO",
      trackId: ser.rounds[0].trackId,
      carId: ser.carId,
      colorIdx: ser.colorIdx || 0,
      laps: ser.roundLaps,
      entryFee: fee,
      prizeP1: ser.roundPrizeP1,
      fastestLapBonus: ser.fastestLapBonus,
      cleanRaceBonus: ser.cleanRaceBonus,
      roster,
      standings,
      qualiGrid: null,
    };

    this._persistRoadOfLegendState();
    this.audio?.playBeep?.(820, 0.16);
    this._startWeekendSession("FP");
  }

  _persistRoadOfLegendState() {
    if (!this.activeWeekend || this.activeWeekend.mode !== "ROAD_OF_LEGEND") return;
    const w = this.activeWeekend;
    this.save.roadOfLegend = {
      seriesId: w.seriesId,
      roundIdx: w.roundIdx,
      aiTier: w.aiTier,
      phase: w.phase,
      roster: w.roster,
      standings: w.standings,
      qualiGrid: w.qualiGrid,
    };
    writeSave(this.save);
  }

  _resumeRoadOfLegend() {
    const saved = this.save.roadOfLegend;
    if (!saved || !saved.seriesId) return;
    const ser = getLegendSeries(saved.seriesId);
    const rIdx = Math.max(0, Math.min(ser.rounds.length - 1, saved.roundIdx || 0));
    this.activeWeekend = {
      mode: "ROAD_OF_LEGEND",
      seriesId: ser.id,
      roundIdx: rIdx,
      totalRounds: ser.rounds.length,
      phase: saved.phase || "FP",
      aiTier: saved.aiTier || "PRO",
      trackId: ser.rounds[rIdx].trackId,
      carId: ser.carId,
      colorIdx: ser.colorIdx || 0,
      laps: ser.roundLaps,
      prizeP1: ser.roundPrizeP1,
      fastestLapBonus: ser.fastestLapBonus,
      cleanRaceBonus: ser.cleanRaceBonus,
      roster: saved.roster,
      standings: saved.standings,
      qualiGrid: saved.qualiGrid || null,
    };
    if (this.activeWeekend.phase === "RACE" && Array.isArray(this.activeWeekend.qualiGrid)) {
      this._showQualifyingResultsModal();
    } else {
      this._startWeekendSession(this.activeWeekend.phase === "QUALI" ? "QUALI" : "FP");
    }
  }

  _advanceRoadOfLegendRound() {
    if (!this.activeWeekend || this.activeWeekend.mode !== "ROAD_OF_LEGEND") return;
    const ser = getLegendSeries(this.activeWeekend.seriesId);
    const nextIdx = (this.activeWeekend.roundIdx || 0) + 1;
    if (nextIdx >= ser.rounds.length) {
      this.state = "ROAD_OF_LEGEND";
      this._populateRoadOfLegend();
      this._showScreen("ROAD_OF_LEGEND");
      return;
    }
    this.activeWeekend.roundIdx = nextIdx;
    this.activeWeekend.trackId = ser.rounds[nextIdx].trackId;
    this.activeWeekend.phase = "FP";
    this.activeWeekend.qualiGrid = null;
    this._persistRoadOfLegendState();
    this._startWeekendSession("FP");
  }

  _syncWeekendHUD() {
    const bar = document.getElementById("weekend-phase-bar");
    const skipFpHud = document.getElementById("btn-skip-fp-hud");
    const pauseSkipFp = document.getElementById("btn-pause-skip-fp");
    const pauseSkipQuali = document.getElementById("btn-pause-skip-quali");
    const w = this.activeWeekend;
    const inWeekend = w && (this.raceMode === "GP_WEEKEND" || this.raceMode === "ROAD_OF_LEGEND");
    if (!inWeekend) {
      bar?.classList.add("hidden");
      skipFpHud?.classList.add("hidden");
      pauseSkipFp?.classList.add("hidden");
      pauseSkipQuali?.classList.add("hidden");
      return;
    }
    bar?.classList.remove("hidden");
    const tr = TRACK_DEFS.find((t) => t.id === w.trackId);
    const rLbl = document.getElementById("wp-round-label");
    if (rLbl) {
      const shortTrack = tr ? tr.zhName.split(" ")[0] : w.trackId;
      rLbl.textContent =
        w.mode === "ROAD_OF_LEGEND"
          ? `R${(w.roundIdx || 0) + 1}/${w.totalRounds || 3} · ${shortTrack}`
          : `GPW · ${shortTrack}`;
    }
    const sFp = document.getElementById("wp-step-fp");
    const sQ = document.getElementById("wp-step-quali");
    const sR = document.getElementById("wp-step-race");
    if (sFp) sFp.className = "wp-step" + (w.phase === "FP" ? " active" : " done");
    if (sQ) sQ.className = "wp-step" + (w.phase === "QUALI" ? " active" : w.phase === "RACE" ? " done" : "");
    if (sR) sR.className = "wp-step" + (w.phase === "RACE" ? " active" : "");

    skipFpHud?.classList.toggle("hidden", w.phase !== "FP");
    pauseSkipFp?.classList.toggle("hidden", w.phase !== "FP");
    pauseSkipQuali?.classList.toggle("hidden", w.phase !== "QUALI");
  }

  _startWeekendSession(phase = "FP") {
    const w = this.activeWeekend;
    if (!w) return;
    w.phase = phase;
    this.raceMode = w.mode;
    this.aiTier = w.aiTier || "PRO";
    this.aiCount = phase === "RACE" ? 19 : 0;
    this.lapCount = phase === "FP" ? 3 : phase === "QUALI" ? 2 : w.laps || 7;
    if (w.mode === "ROAD_OF_LEGEND") {
      this._persistRoadOfLegendState();
    }

    const trackDef = TRACK_DEFS.find((t) => t.id === w.trackId) || TRACK_DEFS[0];
    this._activeRaceBgmId = this._resolveRaceBgmId(trackDef.id);
    this.audio.startEngine();
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    this.activeMission = null;
    this.missionGeometry = null;
    this.missionRuntime = null;

    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }
    this.trackInstance = buildTrackInstance(this.renderer.gl, trackDef);

    const carDef = CAR_DEFS.find((c) => c.id === w.carId) || CAR_DEFS[0];
    this.cars = [];
    this.particles = [];

    let playerCar;
    if (phase === "RACE" && Array.isArray(w.qualiGrid) && w.qualiGrid.length > 0) {
      const totalGrid = w.qualiGrid.length;
      w.qualiGrid.forEach((entry, slot) => {
        if (entry.isPlayer) {
          playerCar = new CarEntity(carDef, w.colorIdx || 0, true, slot);
          playerCar.tunedPhysics = null; // Factory spec, never mutates garage upgrades
          playerCar.driverId = "player";
          playerCar.placeOnGrid(this.trackInstance.spline, slot, totalGrid, trackDef);
          this.cars.push(playerCar);
        } else {
          const oppDef = CAR_DEFS.find((c) => c.id === entry.carId) || carDef;
          const ai = new CarEntity(oppDef, entry.colorIdx || 0, false, slot);
          ai.driver = { name: entry.name, flag: entry.flag };
          ai.driverId = entry.driverId;
          ai.aiTier = w.aiTier || "PRO";
          ai.aiSkill = entry.aiSkill || (GP_WEEKEND_DIFFS[w.aiTier]?.skill || 1.03);
          ai.placeOnGrid(this.trackInstance.spline, slot, totalGrid, trackDef);
          this.cars.push(ai);
        }
      });
      if (!playerCar) {
        playerCar = new CarEntity(carDef, w.colorIdx || 0, true, totalGrid - 1);
        playerCar.tunedPhysics = null;
        playerCar.driverId = "player";
        playerCar.placeOnGrid(this.trackInstance.spline, totalGrid - 1, totalGrid, trackDef);
        this.cars.push(playerCar);
      }
      document.getElementById("hud-pos-total").textContent = `/${totalGrid}`;
    } else {
      playerCar = new CarEntity(carDef, w.colorIdx || 0, true, 0);
      playerCar.tunedPhysics = null; // Factory spec
      playerCar.driverId = "player";
      playerCar.placeOnGrid(this.trackInstance.spline, 0, 1, trackDef);
      this.cars.push(playerCar);
      document.getElementById("hud-pos-total").textContent = "/1";
    }

    this.playerCar = playerCar;
    this.countdownTimer = phase === "RACE" ? 3.2 : 1.9;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;
    this.camHeading = playerCar.heading;
    this.camSlopeY = 0;

    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -7.2), [0, 2.8, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("tip-space").textContent = carDef.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
    document.getElementById("tc-boost").textContent = carDef.isF12026 ? "⚡ MOM" : "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.toggle("hidden", !carDef.isF12026);
    document.getElementById("license-hud-goal").classList.add("hidden");
    document.getElementById("hud-pos-box").classList.toggle("hidden", phase !== "RACE");
    document.getElementById("start-lights").classList.remove("hidden");
    const banner = document.getElementById("race-banner");
    banner.textContent =
      phase === "FP"
        ? "FREE PRACTICE // 3 圈自由練習（右上角可隨時跳過）"
        : phase === "QUALI"
          ? "QUALIFYING // 2 圈排位飛馳（取最佳圈決定起跑位）"
          : `MAIN RACE // 20 車正賽 · 從 P${(playerCar.startSlot ?? 0) + 1} 起步！`;
    banner.classList.remove("hidden");
    this.bannerTimer = 2.4;
    this._syncWeekendHUD();

    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _finishQualifyingSession() {
    const w = this.activeWeekend;
    if (!w) return;
    this.audio.stopEngine();
    const carDef = CAR_DEFS.find((c) => c.id === w.carId) || CAR_DEFS[0];
    const bestLap = this.playerCar && isFinite(this.playerCar.bestLapTime) ? this.playerCar.bestLapTime : null;

    w.qualiGrid = simulateQualifyingGrid({
      roster: w.roster,
      trackId: w.trackId,
      carDef,
      aiTier: w.aiTier || "PRO",
      playerBestLap: bestLap,
      playerName: this.playerName,
      playerFlag: this.playerFlag,
    });
    w.phase = "RACE";
    if (w.mode === "ROAD_OF_LEGEND") {
      this._persistRoadOfLegendState();
    }
    this._showQualifyingResultsModal();
  }

  _showQualifyingResultsModal() {
    const w = this.activeWeekend;
    if (!w || !Array.isArray(w.qualiGrid)) return;
    const tr = TRACK_DEFS.find((t) => t.id === w.trackId);
    const pEntry = w.qualiGrid.find((e) => e.isPlayer) || w.qualiGrid[w.qualiGrid.length - 1];

    const lbl = document.getElementById("qm-round-label");
    if (lbl) {
      lbl.textContent =
        w.mode === "ROAD_OF_LEGEND"
          ? `LEGEND R${(w.roundIdx || 0) + 1}/${w.totalRounds || 3} · ${tr ? tr.zhName : w.trackId}`
          : `GP WEEKEND · ${tr ? tr.zhName : w.trackId}`;
    }
    document.getElementById("quali-title").textContent =
      `${tr ? tr.zhName : w.trackId} — P1–P20 排位賽起跑順位`;
    document.getElementById("quali-player-summary").textContent =
      pEntry.lapTime !== null
        ? `🏁 你的排位成績：P${pEntry.pos} / 20 ｜ 最佳單圈 ${formatTime(pEntry.lapTime)}（${pEntry.pos === 1 ? "POLE POSITION 杆位！" : `+${pEntry.gap.toFixed(3)}s`}）`
        : `⚠️ 未完成有效排位圈 — 正賽將從尾位 P${pEntry.pos} / 20 起步`;

    const tbody = document.getElementById("quali-tbody");
    tbody.innerHTML = "";
    w.qualiGrid.forEach((e) => {
      const trEl = document.createElement("tr");
      if (e.isPlayer) trEl.className = "player-row";
      const cDef = CAR_DEFS.find((c) => c.id === e.carId);
      const carLabel = cDef ? this._shortCarLabel(cDef) : e.carId;
      const flagPrefix = e.flag ? `${e.flag} ` : "";
      const timeStr = e.lapTime !== null ? formatTime(e.lapTime) : "NO TIME";
      const gapStr = e.pos === 1 ? "POLE" : e.gap !== null ? `+${e.gap.toFixed(3)}s` : "—";
      trEl.innerHTML = `
        <td><b>P${e.pos}</b></td>
        <td>${e.isPlayer ? "★ " : ""}${flagPrefix}${escapeHtml(e.name)}</td>
        <td>${carLabel}</td>
        <td>${timeStr}</td>
        <td>${gapStr}</td>
      `;
      tbody.appendChild(trEl);
    });

    const startBtn = document.getElementById("btn-quali-start-race");
    if (startBtn) {
      startBtn.textContent = `🚦 進入 20 車正賽（從 P${pEntry.pos} 起步）▸`;
    }

    this.state = "QUALI_RESULTS";
    this._showScreen("QUALI_RESULTS");
  }

  _syncSennaDuelUI() {
    const macauUnlocked = Boolean(this.save?.unlockedTracks?.macau);
    const missionStatus = document.getElementById("senna-duel-status");
    if (missionStatus) {
      missionStatus.textContent = macauUnlocked
        ? "✅ 已擊敗傳奇車神 Senna ·【澳門 東望洋賽道】已永久解鎖（重賽奪冠可得 35,000 Cr）"
        : "🔒 尚未通關 · 擊敗傳奇車神 Senna 即可永久解鎖【澳門 東望洋賽道】＋ 首通獎金 150,000 Cr";
    }
    const briefStatus = document.getElementById("senna-brief-status");
    if (briefStatus) {
      briefStatus.className = "lic-medal-pill" + (macauUnlocked ? " medal-gold" : "");
      briefStatus.textContent = macauUnlocked ? "✅ 東望洋已解鎖" : "🔒 東望洋未解鎖";
    }
  }

  _openSennaBriefing(fromState = "TITLE") {
    this._sennaReturnState = fromState === "MISSIONS" ? "MISSIONS" : "TITLE";
    const macauDef = TRACK_DEFS.find((t) => t.id === "macau");
    const svgBox = document.getElementById("senna-brief-svg");
    if (macauDef && svgBox) {
      svgBox.innerHTML = this._buildTrackSVG(macauDef);
    }
    this._syncSennaDuelUI();
    this.state = "SENNA_BRIEFING";
    this._showScreen("SENNA_BRIEFING");
  }

  _startSennaDuel() {
    const macauDef = TRACK_DEFS.find((t) => t.id === "macau") || TRACK_DEFS[TRACK_DEFS.length - 1];
    const mp44Def = CAR_DEFS.find((c) => c.id === "mclaren_mp4_4") || CAR_DEFS[0];

    this.raceMode = "SENNA_DUEL";
    this._activeRaceBgmId = this._resolveRaceBgmId("macau");
    this.audio.startEngine();
    this.lapCount = 2;
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    this.activeMission = null;
    this.missionGeometry = null;
    this.missionRuntime = null;

    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }
    this.trackInstance = buildTrackInstance(this.renderer.gl, macauDef);

    // Senna starts on Pole Position (P1) in factory McLaren MP4/4 #12 Classic Red & White
    const sennaCar = new CarEntity(mp44Def, 0, false, 0);
    sennaCar.isSenna = true;
    sennaCar.tunedPhysics = null;
    sennaCar.driver = { id: "br_senna", name: "Senna", flag: "🇧🇷", country: "BRA" };
    sennaCar.aiTier = "SENNA";
    sennaCar.aiSkill = 1.18;
    sennaCar.placeOnGrid(this.trackInstance.spline, 0, 2, macauDef);

    // Player gets free loan factory McLaren MP4/4 on P2
    const playerColorIdx = mp44Def.colors && mp44Def.colors.length > 1 ? 1 : 0;
    const playerCar = new CarEntity(mp44Def, playerColorIdx, true, 1);
    playerCar.tunedPhysics = null;
    playerCar.placeOnGrid(this.trackInstance.spline, 1, 2, macauDef);

    this.cars = [sennaCar, playerCar];
    this.playerCar = playerCar;
    this.particles = [];
    document.getElementById("hud-pos-total").textContent = "/2";

    this.countdownTimer = 3.2;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;

    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -7.2), [0, 2.8, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("tip-space").textContent = "手煞車甩尾";
    document.getElementById("tc-boost").textContent = "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.add("hidden");
    document.getElementById("hud-pos-box").classList.remove("hidden");
    document.getElementById("start-lights").classList.remove("hidden");
    document.getElementById("race-banner").classList.add("hidden");
    this._updateSennaDuelHUD(2);

    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _updateSennaDuelHUD(playerPos) {
    const el = document.getElementById("license-hud-goal");
    if (!el) return;
    if (this.raceMode !== "SENNA_DUEL") return;
    el.classList.remove("hidden");
    if (playerPos === 1) {
      el.style.borderColor = "#ffd15c";
      el.textContent = "🇧🇷 LEGEND DUEL: VS SENNA ｜ 目前 P1/2 領先！守住內線衝線即可解鎖【澳門東望洋賽道】";
    } else {
      el.style.borderColor = "#ff5263";
      el.textContent = "🇧🇷 LEGEND DUEL: VS SENNA ｜ 目前 P2/2 · 追擊並超越前方的 Senna 奪取第 1 名解鎖東望洋！";
    }
  }

  _startLicenseTest(testId) {
    const test = LICENSE_TESTS.find((t) => t.id === testId);
    if (!test) return;
    const tierIdx = LICENSE_TIERS.findIndex((t) => t.id === test.tier);
    if (tierIdx > 0 && !hasPassedTier(this.save.licenses, LICENSE_TIERS[tierIdx - 1].id)) {
      this.audio.playBeep(210, 0.16);
      this.state = "LICENSE";
      this._populateLicenseCenter();
      this._showScreen("LICENSE");
      return;
    }

    this.raceMode = "LICENSE";
    this._activeRaceBgmId = this._resolveRaceBgmId(test.trackId);
    this.audio.startEngine();
    this.activeLicenseTest = test;

    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    this.activeMission = null;
    this.missionGeometry = null;
    this.missionRuntime = null;
    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }

    const trackDef = TRACK_DEFS.find((t) => t.id === test.trackId);
    this.trackInstance = buildTrackInstance(this.renderer.gl, trackDef);
    this.licenseGeometry = resolveLicenseTestGeometry(this.trackInstance.spline, test);
    this.licenseGateMesh = buildLicenseGateMesh(
      this.renderer.gl,
      this.trackInstance.spline,
      test,
      this.licenseGeometry
    );

    const carDef = CAR_DEFS.find((c) => c.id === test.carId) || CAR_DEFS[0];
    const playerCar = new CarEntity(carDef, test.colorIdx || 0, true, 0);
    // System-fixed factory specification (unaffected by garage upgrades)
    playerCar.tunedPhysics = null;

    const startSample = this.trackInstance.spline.sampleAtS(this.licenseGeometry.startS);
    playerCar.pos = [...startSample.pos];
    playerCar.pos[1] = getRoadSurfaceY(startSample, 0, trackDef) + 0.015;
    playerCar.heading = Math.atan2(startSample.tangent[0], startSample.tangent[2]);
    playerCar.angularVel = 0;
    playerCar.trackS = this.licenseGeometry.startS;
    playerCar.prevTrackS = this.licenseGeometry.startS;
    playerCar.lap = 1;
    playerCar.crossedStart = test.type !== "FULL_LAP";
    playerCar.totalDistance =
      test.type === "FULL_LAP" ? -(this.trackInstance.spline.totalLength - this.licenseGeometry.startS) : 0;
    playerCar.lapStartTime = 0;
    playerCar.currentLapTime = 0;
    playerCar.bestLapTime = Infinity;
    playerCar.lapTimes = [];
    playerCar.finished = false;
    playerCar.finishTime = 0;
    playerCar.collisionCount = 0;
    playerCar.lastHitTime = -10;
    playerCar.ersBattery = 1.0;

    const initSpeed = test.startSpeedMs || 0;
    playerCar.speed = initSpeed;
    playerCar.vel = initSpeed > 0 ? Vec3.scale(startSample.tangent, initSpeed) : [0, 0, 0];
    playerCar.rpm = initSpeed > 0 ? Math.min(carDef.redlineRPM * 0.82, 5500 + initSpeed * 75) : 1400;

    this.cars = [playerCar];
    this.playerCar = playerCar;
    this.particles = [];
    this.countdownTimer = initSpeed > 0 ? 1.65 : 2.75;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;

    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -6.8), [0, 2.6, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("tip-space").textContent = carDef.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
    document.getElementById("tc-boost").textContent = carDef.isF12026 ? "⚡ MOM" : "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.toggle("hidden", !carDef.isF12026);
    document.getElementById("hud-pos-box").classList.add("hidden");
    document.getElementById("start-lights").classList.remove("hidden");
    document.getElementById("race-banner").classList.add("hidden");
    this._updateLicenseHUDGoal();

    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _updatePrizePreview() {
    const valEl = document.getElementById("prize-preview-val");
    const multEl = document.getElementById("prize-preview-mult");
    if (!valEl || !multEl) return;
    const p = computeDynamicRacePrize(this.lapCount, this.aiTier, this.aiCount, 1);
    valEl.textContent = p.championPrize.toLocaleString();
    multEl.textContent = `(${p.diffLabel} ${p.diffMult.toFixed(2)}× · ${this.lapCount}圈 ${p.lapMult.toFixed(2)}× · ${this.aiCount} AI ${p.aiMult.toFixed(2)}×)`;
  }

  _pickOpponents(playerIdx, count = 5, sameCar = false) {
    const playerCarDef = CAR_DEFS[playerIdx] || CAR_DEFS[0];
    return selectRaceOpponents(
      playerIdx,
      count,
      sameCar,
      this.save.upgrades[playerCarDef.id],
      this.selectedColorIdx
    );
  }

  _cycleCamera() {
    this.camMode = (this.camMode + 1) % this.camNames.length;
    document.getElementById("cam-label").textContent = this.camNames[this.camMode];
    this.save.settings.camMode = this.camMode;
    const st = this._ensureStats();
    const key = String(this.camMode);
    if (!st.camModesUsed.includes(key)) {
      st.camModesUsed.push(key);
    }
    writeSave(this.save);
    this._checkTrophies();
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  }

  _resetPlayerToTrack() {
    if (!this.playerCar || !this.trackInstance) return;
    const s = this.trackInstance.spline.sampleAtS(this.playerCar.trackS);
    this.playerCar.pos = [...s.pos];
    this.playerCar.pos[1] = getRoadSurfaceY(s, 0, this.trackInstance.def) + 0.015;
    this.playerCar.vel = [0, 0, 0];
    this.playerCar.speed = 0;
    this.playerCar.heading = Math.atan2(s.tangent[0], s.tangent[2]);
  }

  _pauseRace() {
    if (this.state !== "RACING") return;
    this.state = "PAUSED";
    this.keys = {};
    this._clearAllActivePointers();
    this.audio.stopEngine();
    this._showScreen("PAUSE");
  }

  _resumeRace() {
    if (this.state !== "PAUSED") return;
    this.state = "RACING";
    this.lastFrameTime = performance.now();
    this._lastRenderTime = 0;
    this._physicsAccum = 0;
    this.audio.startEngine();
    this._showScreen("RACING");
  }

  _showGamepadToast(message) {
    const el = document.getElementById("gamepad-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("hidden");
    el.classList.add("visible");
    if (this._gamepadToastTimer) clearTimeout(this._gamepadToastTimer);
    this._gamepadToastTimer = setTimeout(() => {
      el.classList.remove("visible");
      el.classList.add("hidden");
      this._gamepadToastTimer = null;
    }, 3200);
  }

  _getActiveGamepad() {
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return null;
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch (_) {
      return null;
    }
    if (!pads) return null;
    if (this.gamepadIndex !== null && pads[this.gamepadIndex] && pads[this.gamepadIndex].connected) {
      return pads[this.gamepadIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this.gamepadIndex = pads[i].index;
        return pads[i];
      }
    }
    return null;
  }

  _syncDualSenseUI() {
    const statusEl = document.getElementById("dualsense-status");
    const btnEl = document.getElementById("btn-dualsense-connect");
    const toggleEl = document.getElementById("set-dualsense-enabled");
    if (!statusEl || !btnEl) return;

    const supported = this.dualsense.isSupported();
    const connected = this.dualsense.isConnected();
    statusEl.textContent = this.dualsense.getStatusText();
    statusEl.classList.toggle("connected", connected);
    statusEl.classList.toggle("unsupported", !supported);

    if (!supported) {
      btnEl.disabled = true;
      btnEl.textContent = "🚫 此瀏覽器不支援 WebHID";
      if (toggleEl) toggleEl.disabled = true;
    } else if (connected) {
      btnEl.disabled = false;
      btnEl.textContent = "⏏ 中斷 DualSense 連接";
      if (toggleEl) toggleEl.disabled = false;
    } else {
      btnEl.disabled = false;
      btnEl.textContent = "🔌 連接 DualSense 手掣（USB / 藍牙）";
      if (toggleEl) toggleEl.disabled = false;
    }
  }

  _clearGamepadFocus() {
    if (this._gpFocusedEl) {
      this._gpFocusedEl.classList.remove("gp-focus");
      this._gpFocusedEl = null;
    }
    document.querySelectorAll(".gp-focus").forEach((el) => el.classList.remove("gp-focus"));
  }

  _getActiveMenuContainer() {
    const map = {
      TITLE: "screen-title",
      GARAGE: "screen-garage",
      TUNE_CONFIRM: "screen-tune-confirm",
      CAR_STORY: "screen-car-story",
      TRACKS: "screen-tracks",
      LICENSE: "screen-license",
      MISSIONS: "screen-missions",
      MISSION_BRIEFING: "screen-mission-briefing",
      SENNA_BRIEFING: "screen-senna-briefing",
      SETTINGS: "screen-settings",
      PAUSED: "screen-pause",
      RESULTS: "screen-results",
      LICENSE_RESULT: "screen-license-result",
      MISSION_RESULT: "screen-license-result",
    };
    const id = map[this.state];
    return id ? document.getElementById(id) : null;
  }

  _getFocusableMenuElements() {
    const container = this._getActiveMenuContainer();
    if (!container) return [];
    const selector =
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), .car-item, .track-card, .license-card, .mission-card, .color-swatch";
    return Array.from(container.querySelectorAll(selector)).filter((el) => {
      if (el.offsetParent === null) return false;
      if (el.closest(".hidden")) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  _setGamepadFocus(el) {
    this._clearGamepadFocus();
    if (!el) return;
    this._gpFocusedEl = el;
    el.classList.add("gp-focus");
    try {
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch (_) {}
  }

  _handleGamepadBack() {
    const backBtnMap = {
      GARAGE: "btn-garage-back",
      TUNE_CONFIRM: "btn-tune-cancel",
      TRACKS: "btn-tracks-back",
      LICENSE: "btn-license-back",
      MISSIONS: "btn-missions-back",
      MISSION_BRIEFING: "btn-mission-brief-back",
      SENNA_BRIEFING: "btn-senna-brief-back",
      SETTINGS: "btn-settings-close",
      PAUSED: "btn-resume",
      RESULTS: "btn-res-garage",
      LICENSE_RESULT: "btn-lic-back",
      MISSION_RESULT: "btn-lic-back",
    };
    const btnId = backBtnMap[this.state];
    if (!btnId) return;
    const btn = document.getElementById(btnId);
    if (btn && !btn.disabled && btn.offsetParent !== null) {
      this.audio?.playBeep?.(420, 0.05, "sine");
      btn.click();
    }
  }

  _handleGamepadTabSwitch(delta) {
    if (this.state === "SETTINGS") {
      const tabs = ["display", "audio", "save"];
      const activeBtn = document.querySelector(".settings-tab-btn.active");
      const curIdx = Math.max(0, tabs.indexOf(activeBtn?.dataset?.tab || "display"));
      const nextTab = tabs[(curIdx + delta + tabs.length) % tabs.length];
      this._switchSettingsTab(nextTab);
      this._clearGamepadFocus();
      this.audio?.playBeep?.(580, 0.045, "sine");
    } else if (this.state === "MISSIONS") {
      const chapters = MISSION_CHAPTERS.map((c) => c.id);
      const curIdx = Math.max(0, chapters.indexOf(this.selectedMissionChapter));
      this.selectedMissionChapter = chapters[(curIdx + delta + chapters.length) % chapters.length];
      this._populateMissions();
      this._clearGamepadFocus();
      this.audio?.playBeep?.(580, 0.045, "sine");
    } else if (this.state === "GARAGE") {
      const sorts = ["id", "pp_desc", "pp_asc"];
      const curIdx = Math.max(0, sorts.indexOf(this.garageSort));
      const nextSort = sorts[(curIdx + delta + sorts.length) % sorts.length];
      const btn = document.querySelector(`.sort-btn[data-sort="${nextSort}"]`);
      if (btn) {
        btn.click();
        this._clearGamepadFocus();
        this.audio?.playBeep?.(580, 0.045, "sine");
      }
    }
  }

  _handleGamepadMenuNavigation(snap, nowMs) {
    // 1. L1 / R1 quick tab/chapter switching
    if (snap.prevTab && !this._prevGamepadButtons.prevTab) {
      this._handleGamepadTabSwitch(-1);
    } else if (snap.nextTab && !this._prevGamepadButtons.nextTab) {
      this._handleGamepadTabSwitch(1);
    }

    // 2. Circle (B) -> Back / close modal
    if (snap.back && !this._prevGamepadButtons.back) {
      this._handleGamepadBack();
      return;
    }

    // 3. Directional navigation (D-pad or Left Stick with debounce + smooth repeat)
    let dir = null;
    if (snap.navUp) dir = "up";
    else if (snap.navDown) dir = "down";
    else if (snap.navLeft) dir = "left";
    else if (snap.navRight) dir = "right";

    if (!dir) {
      this._gpNavHoldDir = null;
      this._gpNavNextMoveMs = 0;
    } else if (dir !== this._gpNavHoldDir || nowMs >= this._gpNavNextMoveMs) {
      const isInitial = dir !== this._gpNavHoldDir;
      this._gpNavHoldDir = dir;
      this._gpNavNextMoveMs = nowMs + (isInitial ? 280 : 145);

      // If focused on a range slider, Left/Right adjusts value directly
      if (
        this._gpFocusedEl &&
        this._gpFocusedEl.tagName === "INPUT" &&
        this._gpFocusedEl.type === "range" &&
        (dir === "left" || dir === "right")
      ) {
        const input = this._gpFocusedEl;
        const step = Number(input.step) || 1;
        const min = Number(input.min);
        const max = Number(input.max);
        const nextVal = Math.max(min, Math.min(max, Number(input.value) + (dir === "right" ? step : -step)));
        input.value = String(nextVal);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        this.audio?.playBeep?.(540, 0.03, "sine");
      } else {
        const items = this._getFocusableMenuElements();
        if (items.length > 0) {
          const curIdx = items.indexOf(this._gpFocusedEl);
          const rects = items.map((el) => el.getBoundingClientRect());
          const nextIdx = curIdx < 0 ? 0 : pickNextFocusableIndex(rects, curIdx, dir);
          if (nextIdx >= 0 && items[nextIdx]) {
            this._setGamepadFocus(items[nextIdx]);
            this.audio?.playBeep?.(500, 0.03, "sine");
          }
        }
      }
    }

    // 4. Cross (A) -> Confirm / activate currently focused element
    if (snap.confirm && !this._prevGamepadButtons.confirm) {
      const items = this._getFocusableMenuElements();
      let target = this._gpFocusedEl && items.includes(this._gpFocusedEl) ? this._gpFocusedEl : items[0];
      if (!target) return;
      this._setGamepadFocus(target);
      this.audio?.playBeep?.(680, 0.05, "sine");

      if (target.tagName === "INPUT" && target.type === "checkbox") {
        target.checked = !target.checked;
        target.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (target.tagName === "SELECT") {
        if (target.options.length > 0) {
          target.selectedIndex = (target.selectedIndex + 1) % target.options.length;
          target.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else {
        target.click();
      }
    }
  }

  _pollGamepad(nowMs = performance.now()) {
    const gp = this._getActiveGamepad();
    if (!gp) {
      if (this.gamepadConnected) {
        this.gamepadConnected = false;
        this.gamepadState = readGamepadSnapshot(null);
        this._prevGamepadButtons = {
          cycleCam: false,
          pause: false,
          confirm: false,
          back: false,
          prevTab: false,
          nextTab: false,
        };
        this._clearGamepadFocus();
      }
      return null;
    }

    if (!this.gamepadConnected) {
      this.gamepadConnected = true;
      this._showGamepadToast("🎮 Controller Connected");
    }

    const snap = readGamepadSnapshot(gp);

    // Wake AudioContext on controller activity
    if (
      snap.throttle > 0.05 ||
      snap.brake > 0.05 ||
      snap.handbrakeOrBoost ||
      snap.cycleCam ||
      snap.pause ||
      snap.confirm ||
      snap.back
    ) {
      this.audio?.ensureContext?.();
    }

    // Edge-triggered Options button -> Pause in Racing / Resume in Pause menu
    if (snap.pause && !this._prevGamepadButtons.pause) {
      if (this.state === "RACING") this._pauseRace();
      else if (this.state === "PAUSED") this._resumeRace();
    }

    if (this.state === "RACING") {
      // Strictly Driving Mode: route analog inputs to car physics & camera
      this.gamepadState = snap;
      if (snap.cycleCam && !this._prevGamepadButtons.cycleCam) {
        this._cycleCamera();
      }
    } else {
      // Strictly Menu Mode: zero out driving axes/buttons so menu inputs never leak into driving
      this.gamepadState = {
        ...readGamepadSnapshot(null),
        connected: true,
      };
      this._handleGamepadMenuNavigation(snap, nowMs);
    }

    this._prevGamepadButtons.pause = snap.pause;
    this._prevGamepadButtons.cycleCam = snap.cycleCam;
    this._prevGamepadButtons.confirm = snap.confirm;
    this._prevGamepadButtons.back = snap.back;
    this._prevGamepadButtons.prevTab = snap.prevTab;
    this._prevGamepadButtons.nextTab = snap.nextTab;
    return gp;
  }

  _updateGamepadRumble(car, nowMs) {
    if (!this.gamepadConnected || !car || this.state !== "RACING" || !this.raceStarted) return;
    const gp = this._getActiveGamepad();
    if (!gp) return;

    const hit = car.pendingCollision || 0;
    const absSpeed = Math.abs(car.speed || 0);
    const speedFactor = Math.max(0.25, Math.min(1.0, absSpeed / 48));

    // Hard wall or car collision bypasses the standard throttle window
    if (hit > 0.12) {
      this._lastRumbleTime = nowMs;
      triggerGamepadRumble(gp, {
        duration: 180,
        strongMagnitude: Math.max(0.25, Math.min(0.92, hit * 0.85)),
        weakMagnitude: Math.max(0.2, Math.min(0.75, hit * 0.65)),
      });
      return;
    }

    if (nowMs - this._lastRumbleTime < 125) return;

    if (car.onKerb && absSpeed > 8) {
      this._lastRumbleTime = nowMs;
      triggerGamepadRumble(gp, {
        duration: 110,
        strongMagnitude: 0.16 * speedFactor,
        weakMagnitude: 0.34 * speedFactor,
      });
    } else if ((car.onGravel || car.offRoad) && absSpeed > 6) {
      this._lastRumbleTime = nowMs;
      triggerGamepadRumble(gp, {
        duration: 120,
        strongMagnitude: 0.24 * speedFactor,
        weakMagnitude: 0.30 * speedFactor,
      });
    } else if (
      (car.wheelspin || 0) > 0.22 ||
      (car.slipRatio || 0) > 0.32 ||
      (car.braking && (car.brakeLevel || 0) > 0.88 && absSpeed > 18)
    ) {
      this._lastRumbleTime = nowMs;
      const intensity = Math.max(car.wheelspin || 0, (car.slipRatio || 0) * 0.7, car.braking ? 0.45 : 0);
      triggerGamepadRumble(gp, {
        duration: 100,
        strongMagnitude: Math.min(0.22, 0.08 + intensity * 0.14),
        weakMagnitude: Math.min(0.42, 0.16 + intensity * 0.26),
      });
    }
  }

  _readPlayerInput() {
    const gp = this.gamepadState;
    const kb = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings);
    const boundCodes = new Set(Object.values(kb));
    const isF12026 = !!this.playerCar?.def?.isF12026;
    const touchMomAutoGas = isF12026 && !!this.touchState.boost;
    const arrowThrottle = !boundCodes.has("ArrowUp") && this.keys["ArrowUp"];
    const arrowBrake = !boundCodes.has("ArrowDown") && this.keys["ArrowDown"];
    const arrowLeft = !boundCodes.has("ArrowLeft") && this.keys["ArrowLeft"];
    const arrowRight = !boundCodes.has("ArrowRight") && this.keys["ArrowRight"];
    const keyOrTouchThrottle =
      this.keys[kb.throttle] || arrowThrottle || this.touchState.gas || touchMomAutoGas ? 1 : 0;
    const keyOrTouchBrake = this.keys[kb.brake] || arrowBrake || this.touchState.brake ? 1 : 0;
    const throttle = Math.max(keyOrTouchThrottle, gp.throttle || 0);
    const brake = Math.max(keyOrTouchBrake, gp.brake || 0);
    let steer = (this.touchState.steer || 0) + (gp.steer || 0);
    if (this.touchState.steerLeft) steer += 1;
    if (this.touchState.steerRight) steer -= 1;
    if (this.keys[kb.steerLeft] || arrowLeft) steer += 1;
    if (this.keys[kb.steerRight] || arrowRight) steer -= 1;
    steer = Math.max(-1, Math.min(1, steer * this.steerSensitivity));
    const space = !!(this.keys[kb.boost] || this.touchState.boost || gp.handbrakeOrBoost);
    const gasEl = document.getElementById("tc-gas");
    if (gasEl) gasEl.classList.toggle("auto-gas-active", touchMomAutoGas && !this.touchState.gas);
    return {
      throttle,
      brake,
      steer,
      handbrake: space && !isF12026,
      boost: space && isF12026,
    };
  }

  _initIdleGuard() {
    if (this._idleGuard) return;
    this._idleGuard = new IdleGuard({
      idleMs: 3 * 60 * 1000,
      onAudioMuteChange: async (muted) => {
        if (typeof this.audio?.setMuted === "function") {
          this.audio.setMuted(muted);
        }
        const ctx = this.audio?.ctx || this.audio?.audioCtx;
        if (ctx) {
          if (muted && ctx.state === "running") {
            try { await ctx.suspend(); } catch (_) {}
          } else if (!muted && ctx.state === "suspended") {
            try { await ctx.resume(); } catch (_) {}
          }
        }
      },
      onIdleChange: ({ paused }) => {
        if (!paused) {
          this.lastFrameTime = performance.now();
          this._lastRenderTime = 0;
          this._physicsAccum = 0;
        }
      }
    });
    this._idleGuard.start();
  }

  _loop(now) {
    this._initIdleGuard();
    if (this._idleGuard?.shouldPause) {
      this.lastFrameTime = now;
      this._lastRenderTime = 0;
      this._physicsAccum = 0;
      requestAnimationFrame((t) => this._loop(t));
      return;
    }

    // Target FPS pacing (default 120 FPS; 0 = unlimited).
    // Uses 1.25–1.5ms jitter tolerance so native 60Hz/120Hz ProMotion displays never accidentally drop frames,
    // while 144Hz/240Hz displays throttle cleanly to the selected target FPS.
    if (this.targetFps > 0 && this._lastRenderTime > 0) {
      const minIntervalMs = 1000 / this.targetFps;
      const tolMs = this.targetFps >= 100 ? 1.25 : 1.5;
      const elapsedMs = now - this._lastRenderTime;
      if (elapsedMs < minIntervalMs - tolMs) {
        requestAnimationFrame((t) => this._loop(t));
        return;
      }
      this._lastRenderTime = now - Math.min(Math.max(0, elapsedMs - minIntervalMs), minIntervalMs * 0.5);
    } else {
      this._lastRenderTime = now;
    }

    const rawFrameSec = Math.max(0.0001, (now - this.lastFrameTime) / 1000);
    const dt = Math.min(MAX_FRAME_DT, Math.max(0.001, rawFrameSec));
    this.lastFrameTime = now;
    this._lastFrameDt = dt;

    if (this.showFps) {
      this._fpsFrames = (this._fpsFrames || 0) + 1;
      this._fpsElapsed = (this._fpsElapsed || 0) + rawFrameSec;
      if (this._fpsElapsed >= 0.5) {
        const fps = Math.round(this._fpsFrames / this._fpsElapsed);
        const fpsEl = document.getElementById("fps-counter");
        if (fpsEl) {
          fpsEl.textContent = `FPS ${fps}`;
          fpsEl.classList.toggle("fps-mid", fps < 55 && fps >= 30);
          fpsEl.classList.toggle("fps-low", fps < 30);
        }
        this._fpsFrames = 0;
        this._fpsElapsed = 0;
      }
    }

    // Poll PlayStation / standard Gamepad every frame (menu nav or driving mode)
    this._pollGamepad(now);

    if (this.state === "TITLE") {
      this._updateAndRenderTitle(dt);
    } else if (
      this.state === "GARAGE" ||
      this.state === "TUNE_CONFIRM" ||
      this.state === "CAR_STORY" ||
      this.state === "TRACKS" ||
      this.state === "GP_WEEKEND" ||
      this.state === "ROAD_OF_LEGEND" ||
      this.state === "SETTINGS" ||
      this.state === "LICENSE" ||
      this.state === "MISSIONS" ||
      this.state === "MISSION_BRIEFING" ||
      this.state === "SENNA_BRIEFING"
    ) {
      this._updateAndRenderGarage(dt);
    } else if (this.state === "RACING") {
      this._updateRace(dt);
      this._renderRace(this.state === "FINISH_CINEMA");
    } else if (this.state === "FINISH_CINEMA") {
      this._updateFinishCinema(dt);
      this._renderRace(true);
    } else if (this.state === "RESULTS") {
      this._updateFinishCinema(dt, true);
      this._renderRace(true);
    } else if (this.state === "PAUSED" || this.state === "LICENSE_RESULT" || this.state === "MISSION_RESULT") {
      if (this._staticFrameDirty) {
        this._renderRace(false);
        this._staticFrameDirty = false;
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }

  _updateAndRenderTitle(dt) {
    if (!this.turntableDragging) this.turntableAngle += dt * 0.45;
    this.titleShowcaseTimer += dt;
    if (this.titleShowcaseTimer > 6.5) {
      this.titleShowcaseTimer = 0;
      this.titleShowcasePos++;
      this._updateTitleCaption();
    }
    const carIdx = this.titleShowcaseCars[this.titleShowcasePos % this.titleShowcaseCars.length];
    this._renderTurntableScene(carIdx, 0);
  }

  _updateAndRenderGarage(dt) {
    if (!this.turntableDragging) this.turntableAngle += dt * 0.52;
    if (this.state === "SENNA_BRIEFING") {
      const mp44Idx = CAR_DEFS.findIndex((c) => c.id === "mclaren_mp4_4");
      this._renderTurntableScene(mp44Idx >= 0 ? mp44Idx : this.selectedCarIdx, 0);
      return;
    }
    if (this.state === "GP_WEEKEND") {
      const f1Idx = CAR_DEFS.findIndex((c) => c.id === "f1_2026_proto");
      this._renderTurntableScene(f1Idx >= 0 ? f1Idx : this.selectedCarIdx, 0);
      return;
    }
    if (this.state === "ROAD_OF_LEGEND") {
      const ser = getLegendSeries(this.rolSelectedSeriesId);
      const cIdx = CAR_DEFS.findIndex((c) => c.id === ser.carId);
      this._renderTurntableScene(cIdx >= 0 ? cIdx : this.selectedCarIdx, ser.colorIdx || 0);
      return;
    }
    this._renderTurntableScene(this.selectedCarIdx, this.selectedColorIdx);
  }

  _renderTurntableScene(carIdx, colorIdx) {
    const theme = {
      skyTop: [0.05, 0.08, 0.16],
      skyHorizon: [0.14, 0.22, 0.38],
      groundColor: [0.05, 0.06, 0.09],
      fogColor: [0.1, 0.14, 0.24],
      fogStart: 25,
      fogEnd: 95,
      sunDir: [0.55, 0.85, 0.45],
    };

    const meshes = this._getCarMeshes(carIdx, colorIdx);
    const nowSec = performance.now() * 0.001;

    if (this.renderer.fxShadows) {
      const lightVP0 = this.renderer.computeCascadeLightVP(theme.sunDir, [0, 0.4, 0], 6.0, 48);
      this.renderer.beginShadowPass(0, lightVP0);
      this.renderer.drawShadowMesh(this.turntableStageMesh, Mat4.identity());
      this._drawCarShadowModel(meshes, Mat4.identity(), 0.35);
      this.renderer.beginShadowPass(1, lightVP0);
      this.renderer.endShadowPass();
    }

    const eye = [Math.sin(this.turntableAngle) * 6.5, 2.05, Math.cos(this.turntableAngle) * 6.5];
    const target = [0, 0.65, 0];
    this.renderer.beginFrame(theme, eye, target, 46, nowSec);
    this.renderer.drawMesh(this.turntableStageMesh, Mat4.identity());
    this._drawCarModel(CAR_DEFS[carIdx], meshes, Mat4.identity(), 0, 0, false, 0.35, null, false);
    this.renderer.endFrame({ timeSec: nowSec });
  }

  _drawCarShadowModel(meshes, carMat, activeWingOpen) {
    this.renderer.drawShadowMesh(meshes.body, carMat);
    if (meshes.activeWing) {
      const wingT = Mat4.translation(0, 0.96, -1.92);
      const wingR = Mat4.rotateX(-activeWingOpen * 0.65);
      const wingM = Mat4.multiply(carMat, Mat4.multiply(wingT, wingR));
      this.renderer.drawShadowMesh(meshes.activeWing, wingM);
    }
  }

  _drawCarModel(carDef, meshes, carMat, steerAngle, wheelSpin, braking, activeWingOpen, wheelBaseMat = null, isPlayerCar = false, ghostOpts = null) {
    const bodyOpts = ghostOpts ? { isCar: false, isPlayerCar: false, alpha: ghostOpts.alpha, ghost: true } : { isCar: true, isPlayerCar };
    const partOpts = ghostOpts ? { isCar: false, isPlayerCar: false, alpha: ghostOpts.alpha, ghost: true } : { isCar: false, isPlayerCar };
    this.renderer.drawMesh(meshes.body, carMat, false, bodyOpts);
    if (!ghostOpts) {
      this.renderer.drawMesh(meshes.brakeLights, carMat, braking, partOpts);
    }

    if (meshes.activeWing) {
      const wingT = Mat4.translation(0, 0.96, -1.92);
      const wingR = Mat4.rotateX(-activeWingOpen * 0.65);
      const wingM = Mat4.multiply(carMat, Mat4.multiply(wingT, wingR));
      this.renderer.drawMesh(meshes.activeWing, wingM, false, bodyOpts);
    }

    const wAnchor = wheelBaseMat || carMat;
    const isF1Wheel = isF1Car(carDef);
    const visualSteer = isF1Wheel ? steerAngle : Math.max(-0.32, Math.min(0.32, steerAngle));
    for (const [wx, wy, wz, isFront] of meshes.wheelPositions) {
      let m = Mat4.multiply(wAnchor, Mat4.translation(wx, wy, wz));
      if (isFront && Math.abs(visualSteer) > 0.001) {
        m = Mat4.multiply(m, Mat4.rotateY(visualSteer));
      }
      m = Mat4.multiply(m, Mat4.rotateX(wheelSpin));
      this.renderer.drawMesh(meshes.wheel, m, false, partOpts);
    }
  }

  _snapshotCarPrevStates() {
    for (const car of this.cars) {
      car.prevPos = [car.pos[0], car.pos[1], car.pos[2]];
      car.prevHeading = car.heading;
      car.prevBodyRoll = car.bodyRoll;
      car.prevBodyPitch = car.bodyPitch;
      car.prevWheelSpin = car.wheelSpin;
      car.prevSteerAngle = car.steerAngle;
      car.prevSpeed = car.speed;
      car.prevRenderTrackS = car.trackS;
    }
  }

  _getInterpolatedCarPose(car, alpha) {
    if (!car.prevPos || alpha >= 0.999) {
      return {
        pos: car.pos,
        heading: car.heading,
        bodyRoll: car.bodyRoll,
        bodyPitch: car.bodyPitch,
        wheelSpin: car.wheelSpin,
        steerAngle: car.steerAngle,
        speed: car.speed,
        trackS: car.trackS,
      };
    }
    const a = Math.max(0, Math.min(1, alpha));
    const pos = [
      car.prevPos[0] + (car.pos[0] - car.prevPos[0]) * a,
      car.prevPos[1] + (car.pos[1] - car.prevPos[1]) * a,
      car.prevPos[2] + (car.pos[2] - car.prevPos[2]) * a,
    ];
    let hDiff = car.heading - (car.prevHeading ?? car.heading);
    while (hDiff > Math.PI) hDiff -= Math.PI * 2;
    while (hDiff < -Math.PI) hDiff += Math.PI * 2;
    const heading = (car.prevHeading ?? car.heading) + hDiff * a;

    const totalLen = this.trackInstance?.spline?.totalLength || 1000;
    const ps = car.prevRenderTrackS ?? car.trackS;
    let sDiff = car.trackS - ps;
    if (sDiff > totalLen * 0.5) sDiff -= totalLen;
    if (sDiff < -totalLen * 0.5) sDiff += totalLen;
    const trackS = ((ps + sDiff * a) % totalLen + totalLen) % totalLen;

    return {
      pos,
      heading,
      bodyRoll: (car.prevBodyRoll ?? car.bodyRoll) + (car.bodyRoll - (car.prevBodyRoll ?? car.bodyRoll)) * a,
      bodyPitch: (car.prevBodyPitch ?? car.bodyPitch) + (car.bodyPitch - (car.prevBodyPitch ?? car.bodyPitch)) * a,
      wheelSpin: (car.prevWheelSpin ?? car.wheelSpin) + (car.wheelSpin - (car.prevWheelSpin ?? car.wheelSpin)) * a,
      steerAngle: (car.prevSteerAngle ?? car.steerAngle) + (car.steerAngle - (car.prevSteerAngle ?? car.steerAngle)) * a,
      speed: (car.prevSpeed ?? car.speed) + (car.speed - (car.prevSpeed ?? car.speed)) * a,
      trackS,
    };
  }

  _updateRace(dt) {
    // Fixed 120Hz physics timestep accumulator with prev->curr render interpolation (alpha = accum / FIXED_DT)
    const clampedDt = Math.min(MAX_FRAME_DT, Math.max(0, dt));
    this._physicsAccum = (this._physicsAccum || 0) + clampedDt;
    let steps = 0;
    while (this._physicsAccum >= FIXED_DT && steps < MAX_PHYSICS_STEPS) {
      this._snapshotCarPrevStates();
      this._stepRacePhysics(FIXED_DT);
      this._physicsAccum -= FIXED_DT;
      steps++;
      if (this.state !== "RACING") {
        this._physicsAccum = 0;
        break;
      }
    }
    if (steps === MAX_PHYSICS_STEPS && this._physicsAccum > FIXED_DT) {
      this._physicsAccum = FIXED_DT;
    }
    this._renderAlpha = this.state === "RACING" ? Math.max(0, Math.min(1, this._physicsAccum / FIXED_DT)) : 1.0;

    const nowMs = performance.now();
    this._updateGamepadRumble(this.playerCar, nowMs);
    if (this.raceStarted) {
      this.dualsense?.updateDrivingTriggers?.(this.playerCar);
    } else {
      this.dualsense?.resetTriggers?.(false);
    }
    this.audio.updateEngine(this.playerCar);
    this._updateHUD();
  }

  _stepRacePhysics(dt) {
    // Countdown logic
    if (!this.raceStarted) {
      this.countdownTimer -= dt;
      const totalCd =
        (this.raceMode === "LICENSE" && this.activeLicenseTest?.startSpeedMs > 0) ||
        (this.raceMode === "MISSION" && this.activeMission?.startSpeedMs > 0)
          ? 1.65
          : 3.2;
      const stepCd = totalCd / 5.8;
      const lights = document.querySelectorAll("#start-lights .light");
      const litCount = Math.min(5, Math.max(0, Math.floor((totalCd - this.countdownTimer) / stepCd) + 1));
      if (litCount > this._lastLightCount) {
        this._lastLightCount = litCount;
        this.audio.playBeep(440, 0.14);
      }
      lights.forEach((el, i) => {
        el.classList.toggle("on", i < litCount);
        el.classList.remove("go");
      });

      if (this.countdownTimer <= 0) {
        this.raceStarted = true;
        this.audio.playBeep(880, 0.28);
        lights.forEach((el) => {
          el.classList.remove("on");
          el.classList.add("go");
        });
        const banner = document.getElementById("race-banner");
        banner.textContent = "GO!!";
        banner.classList.remove("hidden");
        this.bannerTimer = 1.1;
        this._maybeTriggerFirstRaceTip();
      }
      return;
    }

    this.raceTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        document.getElementById("race-banner").classList.add("hidden");
        document.getElementById("start-lights").classList.add("hidden");
      }
    }

    // Step all cars
    for (const car of this.cars) {
      let input;
      if (car.isPlayer && !car.finished) {
        input = this._readPlayerInput();
      } else {
        input = computeAIInput(car, this.trackInstance, this.cars, dt, this.raceTime);
      }

      const prevLap = car.lap;
      stepCarPhysics(car, input, this.trackInstance, dt, this.raceTime, this.particles, this.cars);

      // Lightweight 10Hz Ghost recording during active Time Trial laps
      if (car.isPlayer && this.raceMode === "TIME_TRIAL" && this.raceStarted) {
        this._ghostLapDist += Math.max(0, Math.abs(car.speed || 0) * dt);
        this._ghostRecordTimer += dt;
        if (this._ghostRecordTimer >= GHOST_SAMPLE_DT || this._ghostRecordSamples.length === 0) {
          this._ghostRecordTimer = 0;
          if (this._ghostRecordSamples.length < 3600) {
            this._ghostRecordSamples.push(
              makeGhostSample(car.currentLapTime || 0, car.pos, car.heading, this._ghostLapDist)
            );
          }
        }
      }

      if (car.isPlayer && car.lap > prevLap) {
        if (this.raceMode === "LICENSE" || this.raceMode === "MISSION") {
          // Handled cleanly in _updateLicenseRun() / _updateMissionRun()
        } else if (this.raceMode === "TIME_TRIAL") {
          // Save best lap, record local Top-5 + PB Ghost, trigger optional cloud upload!
          const trackId = this.trackInstance.def.id;
          const completedLapSec = car.lapTimes?.[car.lapTimes.length - 1] ?? car.bestLapTime;
          const completedLapMs = Math.round((isFinite(completedLapSec) ? completedLapSec : 0) * 1000);
          const pBest = car.bestLapTime;
          const isValidLap = isFinite(completedLapSec) && completedLapSec >= 10 && this._ghostRecordSamples.length >= 10;

          if (isValidLap) {
            const ghostObj = {
              trackId,
              carId: car.def.id,
              playerName: this.playerName || "YOU",
              playerFlag: this.playerFlag || "",
              lapTimeMs: completedLapMs,
              createdAt: new Date().toISOString(),
              samples: this._ghostRecordSamples.slice(),
            };
            const prevGhostMs = this._activeGhost?.lapTimeMs || Infinity;
            const beatActiveGhost = this._activeGhost && completedLapMs < prevGhostMs;
            const tuned = getTunedCarStats(car.def, this.save.upgrades[car.def.id]);
            const ppVal = calcCarPP(car.def, this.save.upgrades[car.def.id], tuned);
            const recRes = recordLocalTimeTrialLap({
              trackId,
              playerName: this.playerName,
              playerFlag: this.playerFlag,
              carId: car.def.id,
              carName: car.def.zhName,
              pp: ppVal,
              lapTimeMs: completedLapMs,
              ghost: ghostObj,
            });
            // Fire-and-forget pluggable cloud upload (no-ops cleanly if unconfigured)
            submitLapToCloud(recRes.entry).catch(() => {});

            if (beatActiveGhost) {
              this._ensureStats().ghostsBeaten += 1;
            }
            if (recRes.isNewPB && !this._customChallengeGhosts[trackId]) {
              this._activeGhost = ghostObj;
            }
            const banner = document.getElementById("race-banner");
            banner.textContent = recRes.isNewPB
              ? `⚡ NEW PB! ${formatTime(completedLapSec)} · GHOST SAVED`
              : beatActiveGhost
                ? `👻 BEAT GHOST! ${formatTime(completedLapSec)}`
                : `LAP ${car.lap - 1}: ${formatTime(completedLapSec)}`;
            banner.classList.remove("hidden");
            this.bannerTimer = 2.1;
          }
          // Reset recorder cleanly for the next lap
          this._ghostRecordSamples = [];
          this._ghostRecordTimer = 0;
          this._ghostLapDist = 0;

          if (isFinite(pBest)) {
            const prev = this.save.bestLaps[trackId] || { time: Infinity, car: "", byCar: {} };
            const byCar = { ...(prev.byCar || {}) };
            if (!byCar[car.def.id] || pBest < byCar[car.def.id]) byCar[car.def.id] = pBest;
            if (!prev.time || pBest < prev.time) {
              this.save.bestLaps[trackId] = { time: pBest, car: car.def.zhName, driver: this.playerName, byCar };
            } else {
              this.save.bestLaps[trackId] = { ...prev, byCar };
            }
            writeSave(this.save);
            this._checkTrophies();
          }
          this.audio.playBeep(660, 0.18);
        } else if (car.lap <= this.lapCount) {
          const banner = document.getElementById("race-banner");
          banner.textContent = car.lap === this.lapCount ? "FINAL LAP!!" : `LAP ${car.lap} / ${this.lapCount}`;
          banner.classList.remove("hidden");
          this.bannerTimer = 1.6;
          this.audio.playBeep(660, 0.18);
        }
      }

      if (this.raceMode !== "TIME_TRIAL" && this.raceMode !== "LICENSE" && this.raceMode !== "MISSION" && !car.finished && car.lap > this.lapCount) {
        car.finished = true;
        car.finishTime = this.raceTime;
        if (car.isPlayer) {
          if ((this.raceMode === "GP_WEEKEND" || this.raceMode === "ROAD_OF_LEGEND") && this.activeWeekend) {
            if (this.activeWeekend.phase === "FP") {
              this.audio.playBeep(760, 0.22);
              this._startWeekendSession("QUALI");
              return;
            }
            if (this.activeWeekend.phase === "QUALI") {
              this.audio.playBeep(820, 0.22);
              this._finishQualifyingSession();
              return;
            }
          }
          this._onPlayerFinish();
        }
      }
    }

    resolveCarCollisions(this.cars);
    for (const car of this.cars) {
      enforceTrackBounds(car, this.trackInstance);
    }

    if (this.raceMode === "LICENSE" && this.activeLicenseTest) {
      this._updateLicenseRun();
    } else if (this.raceMode === "MISSION" && this.activeMission) {
      this._updateMissionRun(dt);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.pos[0] += p.vel[0] * dt;
        p.pos[1] += p.vel[1] * dt;
        p.pos[2] += p.vel[2] * dt;
        p.size = Math.min(0.55, p.size + dt * 0.22);
      }
    }
  }

  _updateLicenseHUDGoal() {
    const el = document.getElementById("license-hud-goal");
    if (!el) return;
    if (this.raceMode !== "LICENSE" || !this.activeLicenseTest || !this.playerCar) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    const t = this.activeLicenseTest;
    const g = this.licenseGeometry;
    const p = this.playerCar;
    let progressTxt = "";
    if (t.type === "BRAKE_STOP") {
      const rem = Math.max(0, Math.round(g.stopMinDist - p.totalDistance));
      progressTxt =
        p.totalDistance >= g.stopMinDist
          ? "🛑 已進入紅色停止區！全力煞車停定！"
          : `距離煞停區還有 ${rem} m`;
    } else if (t.type === "SECTOR_TIME") {
      const rem = Math.max(0, Math.round(g.targetDist - p.totalDistance));
      progressTxt = `距離終點拱門 ${rem} m`;
    } else {
      progressTxt = p.crossedStart ? "計時圈進行中 — 禁止撞牆或出界！" : "衝刺通過起跑線開始計時！";
    }
    const elapsed = t.type === "FULL_LAP" ? p.currentLapTime : this.raceTime;
    const deltaGold = elapsed - t.gold;
    const deltaStr = `${deltaGold <= 0 ? "" : "+"}${deltaGold.toFixed(2)}s`;
    el.style.borderColor = elapsed <= t.gold ? "#38d67a" : elapsed <= t.bronze ? "#ffd15c" : "#ff5263";
    el.textContent = `🎓 ${t.code} ｜ 🥇${formatTime(t.gold)} 🥈${formatTime(t.silver)} 🥉${formatTime(t.bronze)} ｜ ⏱ ${deltaStr} ｜ ${progressTxt}`;
  }

  _updateLicenseRun() {
    const test = this.activeLicenseTest;
    const geom = this.licenseGeometry;
    const p = this.playerCar;
    if (!test || !geom || !p) return;

    this._updateLicenseHUDGoal();

    // Fail immediately on any barrier contact (high or low speed) or off-road excursion
    const proj = this.trackInstance.spline.findClosestNearS(p.pos, p.trackS, 45);
    const hw = proj.sample.w * 0.5;
    const bOff = proj.sample.bridge ? 0.55 : this.trackInstance.def.barrierOffset ?? 4.5;
    const wallLimit = Math.max(hw * 0.5, hw + bOff - 1.32);

    if (p.collisionCount > 0 || Math.abs(proj.lateral) >= wallLimit) {
      this._finishLicenseTest(false, "COLLISION // 撞擊護欄！考牌期間嚴禁碰牆或靠牆反彈。");
      return;
    }
    if (p.offRoad) {
      this._finishLicenseTest(false, "OUT OF TRACK // 衝出賽道！車輛偏離柏油路與路肩即判成績無效。");
      return;
    }
    if (p.totalDistance < -40) {
      this._finishLicenseTest(false, "偏離起跑方向或逆向行駛！");
      return;
    }

    if (test.type === "BRAKE_STOP") {
      if (p.totalDistance > geom.stopMaxDist) {
        this._finishLicenseTest(false, "衝過紅色終點煞停區！請提早重煞並控制煞車時機。");
      } else if (p.totalDistance >= geom.stopMinDist && Math.abs(p.speed) < 0.85) {
        this._finishLicenseTest(true, "", this.raceTime);
      }
    } else if (test.type === "SECTOR_TIME") {
      if (p.totalDistance >= geom.targetDist) {
        this._finishLicenseTest(true, "", this.raceTime);
      }
    } else if (test.type === "FULL_LAP") {
      if (p.lap > 1 && p.lapTimes.length > 0) {
        this._finishLicenseTest(true, "", p.lapTimes[0]);
      }
    }
  }

  _finishLicenseTest(passed, reason = "", elapsedTime = this.raceTime) {
    if (this.state !== "RACING") return;
    const test = this.activeLicenseTest;
    this.audio.stopEngine();
    this.state = "LICENSE_RESULT";

    const titleEl = document.getElementById("lic-res-title");
    const medalEl = document.getElementById("lic-res-medal");
    const timeEl = document.getElementById("lic-res-time-row");
    const reasonEl = document.getElementById("lic-res-reason");
    const targetsEl = document.getElementById("lic-res-targets");
    const rewardEl = document.getElementById("lic-res-reward");
    const nextBtn = document.getElementById("btn-lic-next");
    if (nextBtn) nextBtn.classList.add("hidden");
    const backBtn = document.getElementById("btn-lic-back");
    if (backBtn) backBtn.textContent = "◀ 返回執照中心";

    targetsEl.innerHTML = `
      <div class="rb-row"><span>🥇 金牌 GOLD 標準</span><b>${formatTime(test.gold)}</b></div>
      <div class="rb-row"><span>🥈 銀牌 SILVER 標準</span><b>${formatTime(test.silver)}</b></div>
      <div class="rb-row"><span>🥉 銅牌 BRONZE 標準</span><b>${formatTime(test.bronze)}</b></div>
    `;

    let medal = "none";
    if (passed) {
      if (elapsedTime <= test.gold) medal = "gold";
      else if (elapsedTime <= test.silver) medal = "silver";
      else if (elapsedTime <= test.bronze) medal = "bronze";
      if (medal === "none") {
        passed = false;
        reason = `完成時間 ${formatTime(elapsedTime)} 未達銅牌門檻 (${formatTime(test.bronze)})，請再接再厲！`;
      }
    }

    if (!passed) {
      this.audio.playBeep(190, 0.35);
      titleEl.textContent = `${test.code} ${test.title} // TEST FAILED`;
      medalEl.className = "lic-res-medal failed";
      medalEl.textContent = "❌ FAILED // 考試失敗";
      timeEl.textContent = `TIME: ${formatTime(elapsedTime)}`;
      reasonEl.classList.remove("hidden");
      reasonEl.textContent = reason;
      rewardEl.classList.add("hidden");
      this._showScreen("LICENSE_RESULT");
      return;
    }

    this.audio.playBeep(880, 0.35);
    const prev = this.save.licenses[test.id] || { medal: "none", bestTime: null };
    const prevRank = MEDAL_RANK[prev.medal] || 0;
    const newRank = MEDAL_RANK[medal];
    const wasTierPassed = hasPassedTier(this.save.licenses, test.tier);

    // First-time milestone payouts: Bronze +3,000, Silver +6,000, Gold +12,000 Cr
    const rewardParts = [];
    let totalBonus = 0;
    if (prevRank < 1 && newRank >= 1) {
      totalBonus += MEDAL_REWARDS.bronze;
      rewardParts.push(`🥉 首次銅牌 +${MEDAL_REWARDS.bronze.toLocaleString()} Cr`);
    }
    if (prevRank < 2 && newRank >= 2) {
      totalBonus += MEDAL_REWARDS.silver;
      rewardParts.push(`🥈 首次銀牌 +${MEDAL_REWARDS.silver.toLocaleString()} Cr`);
    }
    if (prevRank < 3 && newRank >= 3) {
      totalBonus += MEDAL_REWARDS.gold;
      rewardParts.push(`🥇 首次金牌 +${MEDAL_REWARDS.gold.toLocaleString()} Cr`);
    }

    const improvedTime = prev.bestTime === null || elapsedTime < prev.bestTime;
    this.save.licenses[test.id] = {
      medal: newRank > prevRank ? medal : prev.medal,
      bestTime: improvedTime ? elapsedTime : prev.bestTime,
    };
    this.save.credits += totalBonus;
    writeSave(this.save);
    this._checkTrophies();

    const newlyPassedTier = !wasTierPassed && hasPassedTier(this.save.licenses, test.tier);
    const tierInfo = LICENSE_TIERS.find((t) => t.id === test.tier);

    titleEl.textContent = `${test.code} ${test.title} // PASSED!`;
    medalEl.className = "lic-res-medal";
    medalEl.textContent = `${MEDAL_LABELS[medal]}${newRank > prevRank ? "  ✨ NEW TROPHY!" : ""}`;
    timeEl.textContent = `TIME: ${formatTime(elapsedTime)}${improvedTime ? "  ⚡ 個人最佳!" : ""}`;
    reasonEl.classList.add("hidden");

    const rewardMsgs = [];
    if (totalBonus > 0) {
      rewardMsgs.push(`${rewardParts.join(" · ")} ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`);
    } else {
      rewardMsgs.push(`該獎盃等級已領取過首通獎金 ｜ 當前餘額：${this.save.credits.toLocaleString()} Cr`);
    }
    if (newlyPassedTier && tierInfo) {
      rewardMsgs.push(`🎉 恭喜取得【${tierInfo.name}】！${tierInfo.unlocksDesc}`);
    }
    rewardEl.classList.remove("hidden");
    rewardEl.innerHTML = rewardMsgs.join("<br/>");

    this._showScreen("LICENSE_RESULT");
  }

  _ensureStats() {
    if (!this.save.stats || typeof this.save.stats !== "object") {
      this.save.stats = defaultStats();
    } else {
      this.save.stats = normalizeStats(this.save.stats);
    }
    return this.save.stats;
  }

  _markStyleCustomized() {
    const st = this._ensureStats();
    if (!st.customizedStyle) {
      st.customizedStyle = true;
      writeSave(this.save);
      this._checkTrophies();
    }
  }

  _checkTrophies({ retroactive = false } = {}) {
    const { trophies, newlyUnlocked } = evaluateTrophies(this.save);
    this.save.trophies = trophies;
    if (newlyUnlocked.length > 0) {
      writeSave(this.save);
      if (retroactive && newlyUnlocked.length > 2) {
        // Avoid spamming dozens of stacked toasts when migrating an existing maxed save
        const highest = newlyUnlocked.reduce((best, t) =>
          TROPHY_TIERS[t.tier].order < TROPHY_TIERS[best.tier].order ? t : best
        , newlyUnlocked[0]);
        this._enqueueTrophyToast({
          id: "retro_summary",
          tier: highest.tier,
          icon: highest.icon,
          title: `已追溯解鎖 ${newlyUnlocked.length} 個獎盃！`,
          desc: `含「${highest.title}」等歷史成就，可於獎盃殿堂查看。`,
        });
      } else {
        newlyUnlocked.forEach((t) => this._enqueueTrophyToast(t));
      }
    }
    this._syncTrophyBadges();
    if (this.state === "TROPHIES") this._populateTrophies();
    return newlyUnlocked;
  }

  _syncTrophyBadges() {
    const sum = getTrophySummary(this.save);
    const titleSub = document.getElementById("title-trophies-sub");
    if (titleSub) titleSub.textContent = `獎盃殿堂 · ${sum.earned}/${sum.total}`;
    const drawerSub = document.getElementById("drawer-trophies-sub");
    if (drawerSub) drawerSub.textContent = `TROPHIES · ${sum.earned}/${sum.total}`;
  }

  _enqueueTrophyToast(trophy) {
    if (!this._trophyToastQueue) this._trophyToastQueue = [];
    this._trophyToastQueue.push(trophy);
    if (!this._trophyToastActive) {
      this._showNextTrophyToast();
    }
  }

  _showNextTrophyToast() {
    const toast = document.getElementById("trophy-toast");
    if (!toast || !this._trophyToastQueue || this._trophyToastQueue.length === 0) {
      this._trophyToastActive = false;
      return;
    }
    const t = this._trophyToastQueue.shift();
    this._trophyToastActive = true;
    const tierMeta = TROPHY_TIERS[t.tier] || TROPHY_TIERS.bronze;

    toast.className = `trophy-toast tier-${tierMeta.id}`;
    const iconEl = document.getElementById("tt-icon");
    const badgeEl = document.getElementById("tt-tier-badge");
    const titleEl = document.getElementById("tt-title");
    const descEl = document.getElementById("tt-desc");
    if (iconEl) iconEl.textContent = t.icon || tierMeta.icon;
    if (badgeEl) {
      badgeEl.className = `tt-tier-badge ${tierMeta.id}`;
      badgeEl.textContent = tierMeta.en;
    }
    if (titleEl) titleEl.textContent = t.title;
    if (descEl) descEl.textContent = t.desc;

    // Trigger slide-in transition & PlayStation-style dual-tone chime
    void toast.offsetWidth;
    toast.classList.add("show");
    this.audio?.playTrophyChime?.(tierMeta.id);

    if (this._trophyToastTimer) clearTimeout(this._trophyToastTimer);
    this._trophyToastTimer = setTimeout(() => {
      toast.classList.remove("show");
      this._trophyToastTimer = setTimeout(() => {
        this._trophyToastActive = false;
        this._showNextTrophyToast();
      }, 340);
    }, 3500);
  }

  _isTouchPreferred() {
    if (this.touchMode === "on") return true;
    if (this.touchMode === "off") return false;
    return Boolean(
      this.touchDetected ||
        (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
    );
  }

  _maybeAutoStartTutorial() {
    let lsDone = false;
    try {
      lsDone = localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1";
    } catch (_) {}
    if (lsDone || this.save.settings?.tutorialCompleted) return;

    if (isVeteranSave(this.save)) {
      // Veteran saves silently skip onboarding and first-race tip forever
      this.save.settings.tutorialCompleted = true;
      this.save.settings.firstRaceTipShown = true;
      try {
        localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
        localStorage.setItem(FIRST_RACE_TIP_KEY, "1");
      } catch (_) {}
      writeSave(this.save);
      return;
    }

    if (this._tutAutoTimer) clearTimeout(this._tutAutoTimer);
    this._tutAutoTimer = setTimeout(() => {
      this._tutAutoTimer = null;
      if (this.state === "TITLE" && !this._tutActive) {
        this._startTutorial({ fromMenu: false });
      }
    }, 450);
  }

  _getTutorialSteps() {
    const isTouch = this._isTouchPreferred();
    const kb = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings);
    const kThrottle = formatKeyCode(kb.throttle);
    const kBrake = formatKeyCode(kb.brake);
    const kLeft = formatKeyCode(kb.steerLeft);
    const kRight = formatKeyCode(kb.steerRight);
    const kBoost = formatKeyCode(kb.boost);
    const kCam = formatKeyCode(kb.camera);
    const kReset = formatKeyCode(kb.reset);
    const kPause = formatKeyCode(kb.pause);

    const step4Desktop = {
      title: "操作與控制提示（電腦鍵盤）",
      text:
        `你目前已套用嘅按鍵設定如下！亦支援 <b>PlayStation / 標準手掣 (R2/L2 線性油門煞車)</b>，隨時可到 <b>PT Menu → 控制與佈局設定</b> 自由改掣。`,
      chips: [
        { k: `${kThrottle}/${kLeft}/${kBrake}/${kRight}`, l: "駕駛" },
        { k: kBoost, l: "甩尾 / MOM" },
        { k: kCam, l: "切換視角" },
        { k: kReset, l: "重置" },
        { k: kPause, l: "暫停" },
      ],
      targets: [
        { selector: "#screen-title .controls-mini", label: "CONTROLS", pad: 6 },
        { selector: "#btn-pt-menu", label: "PT MENU", pad: 5 },
      ],
      preferredPos: "center",
    };

    const step4Touch = {
      title: "操作與控制提示（觸控螢幕）",
      text:
        `偵測到你使用觸控裝置！開賽後畫面會顯示多點觸控方向鍵／油門煞車與 <b>MOM 電能加速</b>（單撳自動全油門）。想調整位置大細，可隨時入 <b>PT Menu → 控制與佈局設定</b> 自由拖曳按鍵同速度儀錶板！`,
      chips: [
        { k: "多點觸控", l: "同時油門 + MOM" },
        { k: "LAYOUT", l: "拖曳按鍵 & 錶板" },
      ],
      targets: [{ selector: "#btn-pt-menu", label: "PT MENU", pad: 6 }],
      preferredPos: "center",
    };

    return [
      {
        title: "歡迎來到 Pixel Turismo！",
        text:
          `歡迎加入車手生涯！喺呢度你可以<b>買車、改裝、考執照</b>，仲可以挑戰全球 <b>12 條真實賽道</b>同 <b>40 架經典傳奇名車</b>，一步步登上巔峰！`,
        chips: [],
        targets: [{ selector: "#screen-title .title-center-window", label: "3D SHOWCASE", pad: 6 }],
        preferredPos: "bottom",
      },
      {
        title: "揀車、積分與 PP 改裝系統",
        text:
          `頂部狀態列隨時顯示你嘅 <b>Cr 獎金</b>同目前座駕嘅 <b>PP 性能點數</b>。入去 <b>GARAGE 車庫</b> 即可購買新車與升級零件——記得改裝會令 <b>PP 上升</b>，部份主題錦標賽設有 PP 上限！`,
        chips: [],
        targets: [
          { selector: "#btn-gt-bar-car", label: "CR & PP", pad: 5 },
          { selector: "#btn-garage", label: "GARAGE", pad: 5 },
        ],
        preferredPos: "center",
      },
      {
        title: "新手推薦起步路線",
        text:
          `第一次玩唔知由邊度開始？建議先去 <b>PT CAFÉ</b> 領取新手目標書，或者去 <b>LICENSE</b> 考 B 級牌熟習煞車同轉彎手感，之後再去 <b>WORLD CIRCUITS</b> 刷錢同挑戰 <b>Ghost 幽靈車</b>！`,
        chips: [],
        targets: [
          { selector: ".venue-circuits-card", label: "WORLD CIRCUITS", pad: 5 },
          { selector: "#btn-license-center", label: "LICENSE", pad: 5 },
          { selector: "#btn-cafe", label: "PT CAFÉ", pad: 5 },
        ],
        preferredPos: "center",
      },
      isTouch ? step4Touch : step4Desktop,
    ];
  }

  _startTutorial({ fromMenu = false } = {}) {
    if (this._tutAutoTimer) {
      clearTimeout(this._tutAutoTimer);
      this._tutAutoTimer = null;
    }
    this._togglePtDrawer(false);
    if (this.state !== "TITLE") {
      this.state = "TITLE";
      this._showScreen("TITLE");
    }
    const overlay = document.getElementById("screen-tutorial");
    if (!overlay) return;

    const avatarEl = document.getElementById("tut-avatar");
    if (avatarEl && !avatarEl.innerHTML.trim()) {
      avatarEl.innerHTML = MASTER_KEN_SVG;
    }

    this._tutActive = true;
    this._tutStepIdx = 0;
    overlay.classList.remove("hidden");
    if (fromMenu) this.audio?.playBeep?.(660, 0.055, "triangle");
    this._renderTutorialStep();
    // Recalculate once after layout settles
    requestAnimationFrame(() => {
      if (this._tutActive) this._updateTutorialSpotlight();
    });
  }

  _renderTutorialStep() {
    const steps = this._getTutorialSteps();
    const idx = Math.max(0, Math.min(steps.length - 1, this._tutStepIdx));
    this._tutStepIdx = idx;
    const step = steps[idx];
    const isLast = idx === steps.length - 1;

    const badgeEl = document.getElementById("tut-step-badge");
    const titleEl = document.getElementById("tut-title");
    const textEl = document.getElementById("tut-text");
    const chipsEl = document.getElementById("tut-extra-chips");
    const dotsEl = document.getElementById("tut-dots");
    const prevBtn = document.getElementById("btn-tut-prev");
    const nextBtn = document.getElementById("btn-tut-next");

    if (badgeEl) badgeEl.textContent = `STEP ${idx + 1} / ${steps.length}`;
    if (titleEl) titleEl.textContent = step.title;
    if (textEl) textEl.innerHTML = step.text;

    if (chipsEl) {
      if (Array.isArray(step.chips) && step.chips.length > 0) {
        chipsEl.innerHTML = step.chips
          .map((c) => `<span class="tut-chip"><kbd>${escapeHtml(c.k)}</kbd>${escapeHtml(c.l)}</span>`)
          .join("");
        chipsEl.classList.remove("hidden");
      } else {
        chipsEl.innerHTML = "";
        chipsEl.classList.add("hidden");
      }
    }

    if (dotsEl) {
      dotsEl.innerHTML = steps
        .map((_, i) => `<span class="tut-dot${i === idx ? " active" : ""}"></span>`)
        .join("");
    }

    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) {
      nextBtn.textContent = isLast ? "開始賽車生涯 // LET'S RACE" : "下一步 ▸";
    }

    this._updateTutorialSpotlight(step);
  }

  _updateTutorialSpotlight(stepArg = null) {
    const cutoutsEl = document.getElementById("tut-mask-cutouts");
    const ringsEl = document.getElementById("tut-rings-layer");
    const dialogEl = document.getElementById("tut-dialog");
    const svgEl = document.getElementById("tut-spotlight-svg");
    if (!cutoutsEl || !ringsEl || !dialogEl || !svgEl) return;

    const steps = this._getTutorialSteps();
    const step = stepArg || steps[this._tutStepIdx] || steps[0];
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    svgEl.setAttribute("viewBox", `0 0 ${vw} ${vh}`);

    const svgNS = "http://www.w3.org/2000/svg";
    cutoutsEl.innerHTML = "";
    ringsEl.innerHTML = "";

    const targets = Array.isArray(step.targets) ? step.targets : [];
    for (const t of targets) {
      const el = document.querySelector(t.selector);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      const pad = typeof t.pad === "number" ? t.pad : 5;
      const x = Math.max(2, r.left - pad);
      const y = Math.max(2, r.top - pad);
      const w = Math.min(vw - x - 2, r.width + pad * 2);
      const h = Math.min(vh - y - 2, r.height + pad * 2);
      if (w <= 4 || h <= 4) continue;

      const maskRect = document.createElementNS(svgNS, "rect");
      maskRect.setAttribute("x", String(Math.round(x)));
      maskRect.setAttribute("y", String(Math.round(y)));
      maskRect.setAttribute("width", String(Math.round(w)));
      maskRect.setAttribute("height", String(Math.round(h)));
      maskRect.setAttribute("rx", "6");
      maskRect.setAttribute("ry", "6");
      maskRect.setAttribute("fill", "black");
      cutoutsEl.appendChild(maskRect);

      const ring = document.createElement("div");
      ring.className = "tut-highlight-ring";
      ring.style.left = `${Math.round(x)}px`;
      ring.style.top = `${Math.round(y)}px`;
      ring.style.width = `${Math.round(w)}px`;
      ring.style.height = `${Math.round(h)}px`;
      if (t.label) {
        const lbl = document.createElement("span");
        lbl.className = "tut-ring-label";
        lbl.textContent = t.label;
        ring.appendChild(lbl);
      }
      ringsEl.appendChild(ring);
    }

    dialogEl.classList.remove("pos-bottom", "pos-center", "pos-top-safe");
    if (vh <= 520) {
      dialogEl.classList.add("pos-center");
    } else if (step.preferredPos === "bottom") {
      dialogEl.classList.add("pos-bottom");
    } else if (step.preferredPos === "top-safe") {
      dialogEl.classList.add("pos-top-safe");
    } else {
      dialogEl.classList.add("pos-center");
    }
  }

  _finishTutorial({ skipped = false } = {}) {
    this._tutActive = false;
    document.getElementById("screen-tutorial")?.classList.add("hidden");

    this.save.settings.tutorialCompleted = true;
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
    } catch (_) {}

    let grantedGift = false;
    if (!skipped && !this.save.settings.tutorialGiftClaimed) {
      this.save.settings.tutorialGiftClaimed = true;
      this.save.credits = Math.max(0, Math.floor((this.save.credits || 0) + TUTORIAL_WELCOME_GIFT_CR));
      grantedGift = true;
    }

    writeSave(this.save);
    this._updateGlobalBar();
    const crDisp = document.getElementById("credits-display");
    if (crDisp) crDisp.textContent = `CR ${this.save.credits.toLocaleString()}`;

    if (grantedGift) {
      this.audio?.playTrophyChime?.("bronze");
      this._showTutorialGiftToast(
        `新手見面禮 +${TUTORIAL_WELCOME_GIFT_CR.toLocaleString()} Cr 已入帳！`,
        "先去 PT CAFÉ 領取目標書，或完成首場比賽解鎖「初試啼聲」獎盃！"
      );
    } else {
      this.audio?.playBeep?.(skipped ? 480 : 720, 0.06, "triangle");
    }
  }

  _showTutorialGiftToast(title, desc) {
    const toast = document.getElementById("tut-gift-toast");
    if (!toast) return;
    const tEl = document.getElementById("tgt-title");
    const dEl = document.getElementById("tgt-desc");
    if (tEl) tEl.textContent = title;
    if (dEl) dEl.textContent = desc;
    void toast.offsetWidth;
    toast.classList.add("show");
    if (this._tutGiftToastTimer) clearTimeout(this._tutGiftToastTimer);
    this._tutGiftToastTimer = setTimeout(() => {
      toast.classList.remove("show");
      this._tutGiftToastTimer = null;
    }, 4500);
  }

  _maybeTriggerFirstRaceTip() {
    let alreadyShown = false;
    try {
      alreadyShown = localStorage.getItem(FIRST_RACE_TIP_KEY) === "1";
    } catch (_) {}
    if (alreadyShown || this.save.settings?.firstRaceTipShown) return;
    if ((this.save.stats?.racesFinished || 0) > 0) {
      this.save.settings.firstRaceTipShown = true;
      try {
        localStorage.setItem(FIRST_RACE_TIP_KEY, "1");
      } catch (_) {}
      writeSave(this.save);
      return;
    }

    this.save.settings.firstRaceTipShown = true;
    try {
      localStorage.setItem(FIRST_RACE_TIP_KEY, "1");
    } catch (_) {}
    writeSave(this.save);

    const tipEl = document.getElementById("first-race-tip");
    if (!tipEl) return;
    tipEl.classList.remove("hidden", "show");
    void tipEl.offsetWidth;
    tipEl.classList.add("show");
    if (this._firstRaceTipTimer) clearTimeout(this._firstRaceTipTimer);
    this._firstRaceTipTimer = setTimeout(() => {
      tipEl.classList.remove("show");
      this._firstRaceTipTimer = setTimeout(() => {
        tipEl.classList.add("hidden");
        this._firstRaceTipTimer = null;
      }, 460);
    }, 6000);
  }

  _hideFirstRaceTip() {
    if (this._firstRaceTipTimer) {
      clearTimeout(this._firstRaceTipTimer);
      this._firstRaceTipTimer = null;
    }
    const tipEl = document.getElementById("first-race-tip");
    if (tipEl) {
      tipEl.classList.remove("show");
      tipEl.classList.add("hidden");
    }
  }

  _populateTrophies() {
    const sum = getTrophySummary(this.save);
    this._syncTrophyBadges();

    const headerPill = document.getElementById("trophies-header-pill");
    if (headerPill) headerPill.textContent = `${sum.earned} / ${sum.total} · ${sum.pct}%`;
    const overallText = document.getElementById("trophy-overall-text");
    if (overallText) overallText.textContent = `${sum.earned} / ${sum.total} (${sum.pct}%)`;
    const overallFill = document.getElementById("trophy-overall-fill");
    if (overallFill) overallFill.style.width = `${sum.pct}%`;

    ["platinum", "gold", "silver", "bronze"].forEach((tier) => {
      const el = document.getElementById(`ttc-${tier}`);
      if (el) el.textContent = `${sum.counts[tier]}/${sum.totals[tier]}`;
    });

    const grid = document.getElementById("trophy-grid");
    if (!grid) return;
    const filter = this._trophyFilter || "all";
    const list = TROPHIES.filter((t) => {
      const isUnlocked = !!sum.unlocked[t.id];
      if (filter === "unlocked") return isUnlocked;
      if (filter === "locked") return !isUnlocked;
      if (["platinum", "gold", "silver", "bronze"].includes(filter)) return t.tier === filter;
      return true;
    });

    grid.innerHTML = "";
    list.forEach((t) => {
      const rec = sum.unlocked[t.id];
      const isUnlocked = !!rec;
      const tierMeta = TROPHY_TIERS[t.tier] || TROPHY_TIERS.bronze;
      const [cur, tgt] = t.progress(sum.ctx, sum.unlocked);
      const pct = Math.max(0, Math.min(100, Math.round((cur / Math.max(1, tgt)) * 100)));
      const unitStr = t.unit ? ` ${t.unit}` : "";
      const dateStr = isUnlocked ? formatTrophyDate(rec.unlockedAt) : "";

      const card = document.createElement("div");
      card.className = `trophy-card tier-${tierMeta.id} ${isUnlocked ? "unlocked" : "locked"}`;
      card.innerHTML = `
        <div class="tc-icon-box">${isUnlocked ? t.icon : "🔒"}</div>
        <div class="tc-content">
          <div class="tc-head">
            <div class="tc-title">${escapeHtml(t.title)}</div>
            <span class="tc-tier-badge ${tierMeta.id}">${tierMeta.label}</span>
          </div>
          <div class="tc-desc">${escapeHtml(t.desc)}</div>
          <div class="tc-foot">
            ${
              isUnlocked
                ? `<span class="tc-date">✅ 已解鎖${dateStr ? ` · ${dateStr}` : ""}</span>`
                : `<div class="tc-prog-row">
                    <div class="tc-prog-bar"><div class="tc-prog-fill" style="width:${pct}%"></div></div>
                    <span class="tc-prog-num">${cur}/${tgt}${unitStr}</span>
                  </div>`
            }
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  _syncGhostToggleUI() {
    const label = this.ghostEnabled ? "ON" : "OFF";
    const hudBtn = document.getElementById("btn-ghost-hud");
    if (hudBtn) {
      hudBtn.textContent = `👻 GHOST: ${label}`;
      hudBtn.classList.toggle("off", !this.ghostEnabled);
    }
    const pauseBtn = document.getElementById("btn-pause-ghost");
    if (pauseBtn) {
      pauseBtn.textContent = `👻 GHOST 幽靈車：${label}`;
    }
  }

  _toggleGhost() {
    this.ghostEnabled = !this.ghostEnabled;
    this.save.settings.ghostEnabled = this.ghostEnabled;
    writeSave(this.save);
    this._syncGhostToggleUI();
    this.audio?.playBeep?.(this.ghostEnabled ? 760 : 420, 0.08);
  }

  async _openLeaderboard(trackId, returnState = "TRACKS") {
    this._lbReturnState = returnState;
    this._lbSelectedTrackId = trackId || TRACK_DEFS[this.selectedTrackIdx]?.id || TRACK_DEFS[0].id;
    const sel = document.getElementById("lb-track-select");
    if (sel) {
      sel.innerHTML = TRACK_DEFS.map(
        (t) => `<option value="${t.id}"${t.id === this._lbSelectedTrackId ? " selected" : ""}>${t.zhName} (${t.country})</option>`
      ).join("");
    }
    const nameInp = document.getElementById("lb-player-name");
    if (nameInp) nameInp.value = this.playerName || "YOU";
    const modeBadge = document.getElementById("lb-mode-badge");
    if (modeBadge) {
      const live = isCloudConfigured();
      modeBadge.className = `cafe-status-badge ${live ? "claimed" : "collecting"}`;
      modeBadge.textContent = live ? "☁ 雲端 LIVE 排行榜" : "本機 + 全球基準榜";
    }
    const msg = document.getElementById("lb-status-msg");
    if (msg) msg.textContent = "";
    this._populateLeaderboard(this._lbSelectedTrackId);
    this.state = "LEADERBOARD";
    this._showScreen("LEADERBOARD");
    if (isCloudConfigured()) {
      const cloud = await fetchCloudLeaderboard(this._lbSelectedTrackId);
      if (cloud.length > 0) {
        this._lbCloudCache[this._lbSelectedTrackId] = cloud;
        if (this.state === "LEADERBOARD" && this._lbSelectedTrackId === trackId) {
          this._populateLeaderboard(this._lbSelectedTrackId);
        }
      }
    }
  }

  _populateLeaderboard(trackId) {
    const cloud = this._lbCloudCache[trackId] || [];
    const rows = getMergedLeaderboard(trackId, cloud);
    const activeGhost = this._customChallengeGhosts[trackId] || getBestLocalGhost(trackId);
    const pill = document.getElementById("lb-active-ghost-pill");
    if (pill) {
      pill.textContent = activeGhost
        ? `👻 挑戰中：${activeGhost.source === "code" ? activeGhost.playerName : "PB GHOST"} (${formatTime(activeGhost.lapTimeMs / 1000)})`
        : "👻 目前無 Ghost（完成 1 圈自動錄製）";
    }
    const tbody = document.getElementById("lb-tbody");
    if (!tbody) return;
    tbody.innerHTML = "";
    const topMs = rows.length > 0 ? rows[0].lapTimeMs : 0;
    rows.slice(0, 15).forEach((row, idx) => {
      const tr = document.createElement("tr");
      if (row.source === "local") tr.className = "local-row";
      const gapStr = idx === 0 ? "LEADER" : `+${((row.lapTimeMs - topMs) / 1000).toFixed(3)}s`;
      const srcLabel = row.source === "local" ? "本機" : row.source === "cloud" ? "LIVE" : "基準";
      const hasGhost = !!(row.ghost && Array.isArray(row.ghost.samples) && row.ghost.samples.length >= 2);
      tr.innerHTML = `
        <td><b>${idx + 1}</b></td>
        <td>${row.playerFlag ? `${row.playerFlag} ` : ""}${escapeHtml(row.playerName)}<span class="lb-src-tag ${row.source}">${srcLabel}</span></td>
        <td>${escapeHtml(row.carName || row.carId)}</td>
        <td>${row.pp ? row.pp.toFixed(1) : "—"}</td>
        <td><b>${formatTime(row.lapTimeMs / 1000)}</b></td>
        <td>${gapStr}</td>
        <td>${hasGhost ? `<button type="button" class="gt-btn small" data-set-ghost="${idx}">設為 Ghost</button>` : "—"}</td>
      `;
      const btn = tr.querySelector("[data-set-ghost]");
      if (btn && hasGhost) {
        btn.onclick = () => {
          const g = { ...row.ghost, playerName: row.playerName, lapTimeMs: row.lapTimeMs, source: "local" };
          this._customChallengeGhosts[trackId] = g;
          if (this.raceMode === "TIME_TRIAL" && this.trackInstance?.def?.id === trackId) {
            this._activeGhost = g;
          }
          const m = document.getElementById("lb-status-msg");
          if (m) {
            m.style.color = "#69f0ae";
            m.textContent = `👻 已設定挑戰 ${row.playerName} (${formatTime(row.lapTimeMs / 1000)})`;
          }
          this._populateLeaderboard(trackId);
        };
      }
      tbody.appendChild(tr);
    });
  }

  _stopCafeTypewriter() {
    if (this._cafeTypeTimer) {
      clearInterval(this._cafeTypeTimer);
      this._cafeTypeTimer = null;
    }
    if (this._cafeTypeTargetEl) this._cafeTypeTargetEl.classList.remove("typing");
  }

  _startCafeTypewriter(textEl, hintEl, fullText, stepMs = 26) {
    this._stopCafeTypewriter();
    if (!textEl) return;
    this._cafeTypeFullText = String(fullText || "");
    this._cafeTypeTargetEl = textEl;
    this._cafeTypeHintEl = hintEl;
    let idx = 0;
    textEl.textContent = "";
    textEl.classList.add("typing");
    if (hintEl) hintEl.textContent = "點擊顯示全文 ▸";
    this._cafeTypeTimer = setInterval(() => {
      idx += 2;
      if (idx >= this._cafeTypeFullText.length) {
        this._skipCafeTypewriter();
      } else {
        textEl.textContent = this._cafeTypeFullText.slice(0, idx);
      }
    }, stepMs);
  }

  _skipCafeTypewriter() {
    if (!this._cafeTypeTargetEl) return;
    this._stopCafeTypewriter();
    this._cafeTypeTargetEl.textContent = this._cafeTypeFullText;
    if (this._cafeTypeHintEl) this._cafeTypeHintEl.textContent = "MASTER KEN";
  }

  _syncCafeBadges() {
    const sum = getCafeSummary(this.save);
    const hasReady = sum.readyCount > 0;
    const titleSub = document.getElementById("title-cafe-sub");
    if (titleSub) {
      titleSub.textContent = hasReady
        ? `可領獎 ${sum.readyCount} 本 · ${sum.completedCount}/${sum.totalBooks}`
        : `收藏手冊 · ${sum.completedCount}/${sum.totalBooks}`;
    }
    const titleDot = document.getElementById("title-cafe-dot");
    if (titleDot) titleDot.classList.toggle("hidden", !hasReady);
    const drawerSub = document.getElementById("drawer-cafe-sub");
    if (drawerSub) {
      drawerSub.textContent = hasReady
        ? `可領獎 ${sum.readyCount} 本 · ${sum.completedCount}/${sum.totalBooks}`
        : `MENU BOOKS · ${sum.completedCount}/${sum.totalBooks}`;
    }
    const drawerDot = document.getElementById("drawer-cafe-dot");
    if (drawerDot) drawerDot.classList.toggle("hidden", !hasReady);
  }

  _populateCafe() {
    const sum = getCafeSummary(this.save);
    this._syncCafeBadges();
    const pct = sum.totalBooks > 0 ? Math.round((sum.completedCount / sum.totalBooks) * 100) : 0;

    const headerPill = document.getElementById("cafe-header-pill");
    if (headerPill) headerPill.textContent = `${sum.completedCount} / ${sum.totalBooks} 本 · ${sum.totalCarsOwned}/${sum.totalCars} 車`;
    const overallText = document.getElementById("cafe-overall-text");
    if (overallText) overallText.textContent = `${sum.completedCount} / ${sum.totalBooks} 本 (${pct}%)`;
    const overallFill = document.getElementById("cafe-overall-fill");
    if (overallFill) overallFill.style.width = `${pct}%`;
    const carsText = document.getElementById("cafe-cars-text");
    if (carsText) carsText.textContent = `${sum.totalCarsOwned} / ${sum.totalCars}`;
    const champsText = document.getElementById("cafe-champs-won");
    if (champsText) champsText.textContent = `${sum.champsWonCount} / ${sum.totalBooks}`;
    const readyCount = document.getElementById("cafe-ready-count");
    if (readyCount) readyCount.textContent = `${sum.readyCount} 本`;
    const readyPill = document.getElementById("cafe-ready-pill");
    if (readyPill) readyPill.classList.toggle("has-ready", sum.readyCount > 0);

    const grid = document.getElementById("cafe-books-grid");
    if (!grid) return;
    grid.innerHTML = "";

    CAFE_MENUS.forEach((menu) => {
      const st = getMenuBookStatus(menu, this.save.unlockedCars, sum.claimed);
      const champWon = !!sum.champWon[menu.id];
      const ruleLabel = getCafeChampRuleLabel(menu.championship);
      const badgeLabel =
        st.status === "claimed" ? "已完成 ✓" : st.status === "ready" ? "可領獎 ●" : "收集中";
      const chipsHtml = menu.cars
        .map((cid) => {
          const cDef = CAR_DEFS.find((c) => c.id === cid);
          const owned = this.save.unlockedCars.includes(cid);
          return `<span class="cbc-chip${owned ? " owned" : ""}">${owned ? "✓ " : ""}${escapeHtml(cDef ? cDef.name.split(" (")[0] : cid)}</span>`;
        })
        .join("");

      const card = document.createElement("div");
      card.className = `cafe-book-card ${st.status}`;
      card.style.setProperty("--book-accent", menu.accent);
      card.innerHTML = `
        <div class="cbc-head">
          <span class="cbc-num">MENU BOOK NO.${menu.num}</span>
          <div class="cbc-badges">
            <span class="cafe-pp-pill">${ruleLabel}</span>
            <span class="cafe-champ-chip${champWon ? " won" : ""}">${champWon ? "🏆 已奪冠" : "⚔️ 待挑戰"}</span>
            <span class="cafe-status-badge ${st.status}">${badgeLabel}</span>
          </div>
        </div>
        <div class="cbc-title">${escapeHtml(menu.title)}</div>
        <div class="cbc-en">${escapeHtml(menu.enTitle)}</div>
        <div class="cbc-chips">${chipsHtml}</div>
        <div class="cbc-foot">
          <span>收集 ${st.owned}/${st.total} · 冠軍 +${(menu.championship?.champPrize || 0).toLocaleString()} Cr</span>
          <b>收藏 +${menu.reward.toLocaleString()} Cr</b>
        </div>
      `;
      card.onclick = () => {
        this.audio?.ensureContext?.();
        this._openCafeDetail(menu.id);
      };
      grid.appendChild(card);
    });
  }

  _openCafeDetail(menuId) {
    const menu = getCafeMenu(menuId);
    this._activeCafeMenuId = menu.id;
    const sum = getCafeSummary(this.save);
    const st = getMenuBookStatus(menu, this.save.unlockedCars, sum.claimed);

    document.getElementById("cd-book-num").textContent = `MENU BOOK NO.${menu.num}`;
    document.getElementById("cd-book-title").textContent = menu.title;
    document.getElementById("cd-book-en").textContent = menu.enTitle;

    const badge = document.getElementById("cd-status-badge");
    if (badge) {
      badge.className = `cafe-status-badge ${st.status}`;
      badge.textContent = st.status === "claimed" ? "已完成 ✓" : st.status === "ready" ? "可領獎 ●" : "收集中";
    }

    const avatarEl = document.getElementById("cd-avatar");
    if (avatarEl) avatarEl.innerHTML = MASTER_KEN_SVG;

    const carsGrid = document.getElementById("cd-cars-grid");
    if (carsGrid) {
      carsGrid.innerHTML = "";
      menu.cars.forEach((cid) => {
        const carDef = CAR_DEFS.find((c) => c.id === cid);
        if (!carDef) return;
        const owned = this.save.unlockedCars.includes(cid);
        const swatchHex = carDef.colors?.[0]?.hex || "#6c84a8";
        const card = document.createElement("div");
        card.className = `cafe-car-card ${owned ? "owned" : "missing"}`;
        card.innerHTML = `
          <div class="ccc-top">
            <span class="ccc-swatch" style="background:${swatchHex}"></span>
            <span class="ccc-own-tag ${owned ? "yes" : "no"}">${owned ? "已擁有" : "未擁有"}</span>
          </div>
          <div class="ccc-name">${escapeHtml(carDef.zhName)}</div>
          <div class="ccc-spec">${carDef.drivetrain} · ${carDef.actualHP} PS · ${carDef.year}</div>
          ${
            owned
              ? `<button type="button" class="gt-btn small ccc-buy-btn" data-cafe-car="${cid}">於車庫檢視 ▸</button>`
              : `<button type="button" class="gt-btn primary small ccc-buy-btn" data-cafe-car="${cid}">前往車庫購買 (${carDef.price.toLocaleString()} Cr) ▸</button>`
          }
        `;
        const goBtn = card.querySelector("[data-cafe-car]");
        if (goBtn) {
          goBtn.onclick = () => {
            this._stopCafeTypewriter();
            const idx = CAR_DEFS.findIndex((c) => c.id === cid);
            if (idx >= 0) {
              this.selectedCarIdx = idx;
              this.selectedColorIdx = 0;
            }
            this.garageMode = "garage";
            this.state = "GARAGE";
            this._showScreen("GARAGE");
            this._renderGarageSelection();
          };
        }
        carsGrid.appendChild(card);
      });
    }

    document.getElementById("cd-progress-text").textContent = `${st.owned} / ${st.total}`;
    document.getElementById("cd-reward-val").textContent = `+${menu.reward.toLocaleString()} Cr`;

    const claimBtn = document.getElementById("btn-cd-claim");
    if (claimBtn) {
      claimBtn.className = `gt-btn cafe-claim-btn ${st.status}`;
      if (st.status === "claimed") {
        claimBtn.disabled = true;
        claimBtn.textContent = "已領取獎勵 ✓";
      } else if (st.status === "ready") {
        claimBtn.disabled = false;
        claimBtn.textContent = `領取獎勵 +${menu.reward.toLocaleString()} Cr // COMPLETE`;
      } else {
        claimBtn.disabled = true;
        claimBtn.textContent = `尚欠 ${st.total - st.owned} 輛目標車款`;
      }
    }

    // Populate Section 2: Bound Theme & PP 3-Round Championship
    const ch = menu.championship;
    const champWon = !!sum.champWon[menu.id];
    const playerCarDef =
      CAR_DEFS.find((c) => c.id === this.save.lastCarId) ||
      CAR_DEFS[this.selectedCarIdx] ||
      CAR_DEFS[0];
    const elig = checkCafeChampEligibility(menu, playerCarDef, this.save.upgrades[playerCarDef.id]);

    const ppPill = document.getElementById("cd-champ-pp-pill");
    if (ppPill) ppPill.textContent = elig.ruleLabel;
    const cStatus = document.getElementById("cd-champ-status-pill");
    if (cStatus) {
      cStatus.className = `cafe-status-badge ${champWon ? "claimed" : "collecting"}`;
      cStatus.textContent = champWon ? "🏆 已奪冠" : "⚔️ 待挑戰";
    }
    const cTitle = document.getElementById("cd-champ-title");
    if (cTitle) cTitle.textContent = ch.title;
    const cSub = document.getElementById("cd-champ-meta-sub");
    if (cSub) {
      const diffLabel = ch.aiTier === "GT_LEGEND" ? "GT LEGEND" : ch.aiTier;
      cSub.textContent = `限：${ch.familyLabel} · ${diffLabel} · ${ch.laps} 圈×3 站 · 冠軍獎金 +${ch.champPrize.toLocaleString()} Cr`;
    }
    const cTracks = document.getElementById("cd-champ-tracks");
    if (cTracks) {
      cTracks.innerHTML = ch.tracks
        .map((tid, idx) => {
          const tDef = TRACK_DEFS.find((t) => t.id === tid);
          return `<span class="cd-track-pill">R${idx + 1} ${escapeHtml(tDef ? tDef.zhName : tid)}</span>`;
        })
        .join(`<span class="cd-track-arrow">▸</span>`);
    }

    const eligBox = document.getElementById("cd-elig-box");
    if (eligBox) eligBox.className = `cd-elig-box ${elig.eligible ? "ok" : "blocked"}`;
    const eligCar = document.getElementById("cd-elig-car");
    if (eligCar) eligCar.textContent = `${playerCarDef.zhName} · PP ${elig.pp.toFixed(2)} (${playerCarDef.drivetrain})`;
    const eligMsg = document.getElementById("cd-elig-msg");
    if (eligMsg) {
      eligMsg.textContent = elig.eligible
        ? `✓ 符合資格，可立即出賽 3 站主題錦標賽！`
        : `⚠️ ${elig.reasons.join("；")}`;
    }
    const startBtn = document.getElementById("btn-cd-start-champ");
    if (startBtn) {
      startBtn.disabled = !elig.eligible;
      startBtn.textContent = elig.eligible
        ? champWon
          ? "🏁 再次挑戰錦標賽"
          : "🏁 START CHAMPIONSHIP // 展開錦標賽"
        : "🔒 目前車輛未符合資格";
    }

    this.state = "CAFE_DETAIL";
    this._showScreen("CAFE_DETAIL");
    this._startCafeTypewriter(
      document.getElementById("cd-dialogue-text"),
      document.getElementById("cd-skip-hint"),
      menu.intro
    );
  }

  _claimCafeMenuReward(menuId) {
    const menu = getCafeMenu(menuId);
    this.save.cafeClaimed = normalizeCafeClaimed(this.save.cafeClaimed);
    const st = getMenuBookStatus(menu, this.save.unlockedCars, this.save.cafeClaimed);
    if (!st.isComplete || st.isClaimed) return;

    this.save.cafeClaimed[menu.id] = { claimedAt: new Date().toISOString() };
    this.save.credits += menu.reward;
    writeSave(this.save);
    this._syncCafeBadges();
    this._updateGlobalBar();
    this.audio?.playTrophyChime?.("gold");

    document.getElementById("cr-book-label").textContent = `MENU BOOK NO.${menu.num}`;
    document.getElementById("cr-book-title").textContent = menu.title;
    document.getElementById("cr-payout-box").textContent = `+${menu.reward.toLocaleString()} Cr`;
    document.getElementById("cr-balance-text").textContent = `最新餘額：${this.save.credits.toLocaleString()} Cr`;
    const crAvatar = document.getElementById("cr-avatar");
    if (crAvatar) crAvatar.innerHTML = MASTER_KEN_SVG;

    const stampEl = document.getElementById("cr-stamp");
    if (stampEl) {
      stampEl.classList.remove("animate");
      void stampEl.offsetWidth;
      stampEl.classList.add("animate");
    }

    this.state = "CAFE_REWARD";
    this._showScreen("CAFE_REWARD");
    this._startCafeTypewriter(
      document.getElementById("cr-dialogue-text"),
      document.getElementById("cr-skip-hint"),
      menu.outro
    );

    // Trigger linked Café trophies (5 books / 10 books)
    this._checkTrophies();
  }

  _startCafeChampionship(menuId) {
    const menu = getCafeMenu(menuId);
    const ch = menu.championship;
    const playerCarDef =
      CAR_DEFS.find((c) => c.id === this.save.lastCarId) ||
      CAR_DEFS[this.selectedCarIdx] ||
      CAR_DEFS[0];
    const elig = checkCafeChampEligibility(menu, playerCarDef, this.save.upgrades[playerCarDef.id]);
    if (!elig.eligible) {
      this.audio?.playBeep?.(210, 0.16);
      return;
    }

    this._stopCafeTypewriter();
    const opps = pickCafeChampOpponents(menu, 7);
    const drivers = pickRandomDrivers(opps.length);
    const roster = opps.map((o, i) => {
      const drv = drivers[i] || { name: `Rival ${i + 1}`, flag: "" };
      return {
        driverId: `cafe_ai_${i}_${o.carId}`,
        name: drv.name,
        flag: drv.flag || "",
        carId: o.carId,
        colorIdx: o.colorIdx,
        tierFrac: i / Math.max(1, opps.length - 1),
      };
    });

    this.activeCafeChamp = {
      menuId: menu.id,
      roundIdx: 0,
      totalRounds: ch.tracks.length,
      playerCarId: playerCarDef.id,
      playerColorIdx: this.save.lastColorIdx || 0,
      playerPP: elig.pp,
      aiTier: ch.aiTier,
      laps: ch.laps,
      roundPrizeP1: ch.roundPrizeP1,
      champPrize: ch.champPrize,
      roster,
      standings: createInitialChampionshipStandings(roster, this.playerName, this.playerFlag),
    };
    this._launchCafeChampRound();
  }

  _advanceCafeChampRound() {
    if (!this.activeCafeChamp) return;
    const menu = getCafeMenu(this.activeCafeChamp.menuId);
    const nextIdx = (this.activeCafeChamp.roundIdx || 0) + 1;
    if (nextIdx >= menu.championship.tracks.length) {
      this.activeCafeChamp = null;
      this.state = "CAFE";
      this._populateCafe();
      this._showScreen("CAFE");
      return;
    }
    this.activeCafeChamp.roundIdx = nextIdx;
    this._launchCafeChampRound();
  }

  _launchCafeChampRound() {
    const cc = this.activeCafeChamp;
    if (!cc) return;
    const menu = getCafeMenu(cc.menuId);
    const ch = menu.championship;
    const trackId = ch.tracks[cc.roundIdx || 0];
    const trackDef = TRACK_DEFS.find((t) => t.id === trackId) || TRACK_DEFS[0];

    this.raceMode = "CAFE_CHAMP";
    this.lapCount = trackDef.id === "le_mans" ? Math.min(ch.laps || 3, 2) : (ch.laps || 3);
    this.aiCount = cc.roster.length;
    this.aiTier = ch.aiTier || "PRO";
    this.aiDifficulty = (DIFF_MULTIPLIERS[this.aiTier] || DIFF_MULTIPLIERS.PRO).skill;
    this.selectedTrackIdx = Math.max(0, TRACK_DEFS.findIndex((t) => t.id === trackDef.id));

    this._activeRaceBgmId = this._resolveRaceBgmId(trackDef.id);
    this.audio.startEngine();
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    this.activeMission = null;
    this.missionGeometry = null;
    this.missionRuntime = null;

    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }
    this.trackInstance = buildTrackInstance(this.renderer.gl, trackDef);

    this.cars = [];
    this.particles = [];
    const totalGrid = 1 + cc.roster.length;
    cc.roster.forEach((r, slot) => {
      const oppDef = CAR_DEFS.find((c) => c.id === r.carId) || CAR_DEFS[0];
      const ai = new CarEntity(oppDef, r.colorIdx || 0, false, slot);
      ai.driver = { name: r.name, flag: r.flag };
      ai.driverId = r.driverId;
      ai.aiTier = cc.aiTier;
      const normSlot = cc.roster.length > 1 ? (cc.roster.length - 1 - slot) / (cc.roster.length - 1) : 0.5;
      ai.aiSkill = this.aiDifficulty + (normSlot - 0.5) * 0.026;
      ai.placeOnGrid(this.trackInstance.spline, slot, totalGrid, trackDef);
      this.cars.push(ai);
    });

    const playerDef = CAR_DEFS.find((c) => c.id === cc.playerCarId) || CAR_DEFS[0];
    const playerCar = new CarEntity(playerDef, cc.playerColorIdx || 0, true, totalGrid - 1);
    playerCar.tunedPhysics = getTunedCarStats(playerDef, this.save.upgrades[playerDef.id]).physics;
    playerCar.placeOnGrid(this.trackInstance.spline, totalGrid - 1, totalGrid, trackDef);
    this.cars.push(playerCar);

    document.getElementById("hud-pos-total").textContent = `/${totalGrid}`;
    this.playerCar = playerCar;
    this.countdownTimer = 3.0;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;

    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -7.2), [0, 2.8, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("tip-space").textContent = playerDef.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
    document.getElementById("tc-boost").textContent = playerDef.isF12026 ? "⚡ MOM" : "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.toggle("hidden", !playerDef.isF12026);
    document.getElementById("license-hud-goal").classList.add("hidden");
    document.getElementById("weekend-phase-bar")?.classList.add("hidden");
    document.getElementById("btn-skip-fp-hud")?.classList.add("hidden");
    document.getElementById("btn-pause-skip-fp")?.classList.add("hidden");
    document.getElementById("btn-pause-skip-quali")?.classList.add("hidden");
    document.getElementById("hud-pos-box").classList.remove("hidden");
    document.getElementById("start-lights").classList.remove("hidden");
    document.getElementById("race-banner").classList.add("hidden");
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _populateMissions() {
    const totalStats = getTotalMissionStats(this.save.missions);
    const progPill = document.getElementById("missions-progress-pill");
    if (progPill) progPill.textContent = `通關 ${totalStats.cleared}/${totalStats.total} · 🥇 ${totalStats.golds}`;
    const credPill = document.getElementById("missions-credits-pill");
    if (credPill) credPill.textContent = `CR ${this.save.credits.toLocaleString()}`;

    const chaptersBar = document.getElementById("mission-chapters-bar");
    if (!chaptersBar) return;
    chaptersBar.innerHTML = "";

    MISSION_CHAPTERS.forEach((ch) => {
      const stats = getChapterStats(this.save.missions, ch.id);
      const isSelected = this.selectedMissionChapter === ch.id;
      const allGold = stats.golds === stats.total;
      const tab = document.createElement("div");
      tab.className = "mission-chapter-tab" + (isSelected ? " active" : "") + (allGold ? " all-gold" : "");
      tab.innerHTML = `
        <div class="mch-num" style="color:${ch.badgeColor}">CH.${ch.num} ${allGold ? "★" : ""}</div>
        <div class="mch-title">${ch.title}</div>
        <div class="mch-prog"><span>${stats.cleared}/${stats.total}</span><span>🥇${stats.golds}</span></div>
      `;
      tab.onclick = () => {
        if (this.audio?.ensureContext) this.audio.ensureContext();
        this.selectedMissionChapter = ch.id;
        this._populateMissions();
      };
      chaptersBar.appendChild(tab);
    });

    const activeCh = getMissionChapter(this.selectedMissionChapter);
    const chStats = getChapterStats(this.save.missions, activeCh.id);
    const banner = document.getElementById("mission-chapter-banner");
    if (banner) {
      banner.style.borderLeftColor = activeCh.badgeColor;
      banner.innerHTML = `
        <div class="mcb-left">
          <div class="mcb-title" style="color:${activeCh.badgeColor}">CHAPTER ${activeCh.num} · ${activeCh.title} (${activeCh.enTitle})</div>
          <div class="mcb-desc">${activeCh.description}</div>
        </div>
        <div class="mcb-stats">
          <span class="mcb-pill">通關 ${chStats.cleared}/${chStats.total}</span>
          <span class="mcb-pill">🥇 全金 ${chStats.golds}/${chStats.total}</span>
          <span class="mcb-pill">💰 獎金 ${activeCh.rewards.bronze.toLocaleString()}~${activeCh.rewards.gold.toLocaleString()} Cr</span>
        </div>
      `;
    }

    const grid = document.getElementById("mission-grid");
    if (!grid) return;
    grid.innerHTML = "";
    MISSIONS.filter((m) => m.chapter === activeCh.id).forEach((m) => {
      const tr = TRACK_DEFS.find((t) => t.id === m.trackId);
      const car = CAR_DEFS.find((c) => c.id === m.carId);
      const tMeta = MISSION_TYPE_META[m.type] || { label: m.type, color: "#38b6ff" };
      const rec = this.save.missions[m.id] || { medal: "none", bestValue: null };
      const medalClass = rec.medal !== "none" ? ` medal-${rec.medal}` : "";
      const card = document.createElement("div");
      card.className = "mission-card" + (rec.medal === "gold" ? " cleared-gold" : "");
      card.innerHTML = `
        <div class="license-card-head">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="lic-code" style="background:${activeCh.badgeColor}">${m.code}</span>
            <span class="mission-type-badge" style="background:${tMeta.color}">${tMeta.label}</span>
          </div>
          <span class="lic-medal-pill${medalClass}">${MEDAL_LABELS[rec.medal] || MEDAL_LABELS.none}</span>
        </div>
        <div class="lic-title">${m.title}</div>
        <div class="lic-desc">${m.description}</div>
        <div class="lic-meta-row">
          <span>📍 ${tr ? tr.zhName : m.trackId}</span>
          <span>🚗 ${car ? this._shortCarLabel(car) : m.carId}</span>
        </div>
        <div class="lic-targets">
          <span>🥇 ${formatMissionMetric(m, m.gold, formatTime)}</span>
          <span>🥈 ${formatMissionMetric(m, m.silver, formatTime)}</span>
          <span>🥉 ${formatMissionMetric(m, m.bronze, formatTime)}</span>
        </div>
        <div class="lic-best-row">
          <span>BEST: ${rec.bestValue !== null ? formatMissionMetric(m, rec.bestValue, formatTime) : "--"}</span>
          <span class="lic-start-tag">任務簡報 ▶</span>
        </div>
      `;
      card.onclick = () => {
        if (this.audio?.ensureContext) this.audio.ensureContext();
        this._openMissionBriefing(m.id);
      };
      grid.appendChild(card);
    });
  }

  _openMissionBriefing(missionId) {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m) return;
    this.pendingBriefingMissionId = m.id;
    const ch = getMissionChapter(m.chapter);
    const tr = TRACK_DEFS.find((t) => t.id === m.trackId);
    const car = CAR_DEFS.find((c) => c.id === m.carId);
    const tMeta = MISSION_TYPE_META[m.type] || { label: m.type, color: "#38b6ff" };
    const rewards = getMissionRewards(m);
    const rec = this.save.missions[m.id] || { medal: "none", bestValue: null };

    const codeEl = document.getElementById("mb-code");
    codeEl.textContent = m.code;
    codeEl.style.background = ch.badgeColor;
    const typeEl = document.getElementById("mb-type");
    typeEl.textContent = `${tMeta.label} · ${tMeta.en}`;
    typeEl.style.background = tMeta.color;
    const medalEl = document.getElementById("mb-medal");
    medalEl.className = "lic-medal-pill" + (rec.medal !== "none" ? ` medal-${rec.medal}` : "");
    medalEl.textContent = MEDAL_LABELS[rec.medal] || MEDAL_LABELS.none;

    document.getElementById("mb-title").textContent = m.title;
    document.getElementById("mb-chapter").textContent = `CHAPTER ${ch.num} · ${ch.title} (${ch.enTitle})`;
    document.getElementById("mb-desc").textContent = m.description;
    document.getElementById("mb-specs").innerHTML = `
      <div class="mb-spec-box"><label>指定車輛 CAR (原廠規格)</label><b>${car ? `${car.zhName} (${car.actualHP} PS · ${car.drivetrain})` : m.carId}</b></div>
      <div class="mb-spec-box"><label>任務賽道 CIRCUIT</label><b>${tr ? tr.zhName : m.trackId}${m.laps ? ` · ${m.laps} 圈` : " · 指定區段"}</b></div>
    `;

    const failRules = [];
    if (m.strictNoWall) failRules.push("嚴禁撞牆");
    if (m.strictNoOffTrack) failRules.push("嚴禁衝出賽道");
    if (m.strictNoCarHit) failRules.push("嚴禁碰撞對手車輛");
    if (m.type === "brake_stop") failRules.push("嚴禁衝出紅色停止線");
    if (m.type === "defend") failRules.push("必須以 P1 衝線守住領先");
    const rulesEl = document.getElementById("mb-rules");
    if (failRules.length > 0) {
      rulesEl.classList.remove("hidden");
      rulesEl.textContent = `⚠️ 失格條件：${failRules.join(" · ")}`;
    } else {
      rulesEl.classList.add("hidden");
    }

    document.getElementById("mb-targets").innerHTML = `
      <div class="rb-row"><span>🥇 金牌 GOLD 目標</span><b>${formatMissionMetric(m, m.gold, formatTime)} · +${rewards.gold.toLocaleString()} Cr</b></div>
      <div class="rb-row"><span>🥈 銀牌 SILVER 目標</span><b>${formatMissionMetric(m, m.silver, formatTime)} · +${rewards.silver.toLocaleString()} Cr</b></div>
      <div class="rb-row"><span>🥉 銅牌 BRONZE 目標</span><b>${formatMissionMetric(m, m.bronze, formatTime)} · +${rewards.bronze.toLocaleString()} Cr</b></div>
    `;
    document.getElementById("mb-best").textContent = `目前最高紀錄：${
      rec.bestValue !== null ? formatMissionMetric(m, rec.bestValue, formatTime) : "尚未完成"
    }`;

    this.state = "MISSION_BRIEFING";
    this._showScreen("MISSION_BRIEFING");
  }

  _startMission(missionId) {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;

    this.raceMode = "MISSION";
    this._activeRaceBgmId = this._resolveRaceBgmId(mission.trackId);
    this.audio.startEngine();
    this.activeLicenseTest = null;
    this.licenseGeometry = null;
    this.activeMission = mission;
    this.selectedMissionChapter = mission.chapter;

    if (this.licenseGateMesh) {
      this.licenseGateMesh.destroy();
      this.licenseGateMesh = null;
    }
    if (this.missionGateMesh) {
      this.missionGateMesh.destroy();
      this.missionGateMesh = null;
    }
    if (this.trackInstance) {
      if (this.trackInstance.destroy) this.trackInstance.destroy();
      else this.trackInstance.mesh.destroy();
    }

    const trackDef = TRACK_DEFS.find((t) => t.id === mission.trackId) || TRACK_DEFS[0];
    this.trackInstance = buildTrackInstance(this.renderer.gl, trackDef);
    const spline = this.trackInstance.spline;
    this.missionGeometry = resolveMissionGeometry(spline, mission);
    this.missionGateMesh = buildMissionGateMesh(this.renderer.gl, spline, mission, this.missionGeometry);

    const carDef = CAR_DEFS.find((c) => c.id === mission.carId) || CAR_DEFS[0];
    const rivals = Array.isArray(mission.rivals) ? mission.rivals : [];
    const totalGrid = 1 + rivals.length;
    const playerCar = new CarEntity(carDef, mission.colorIdx || 0, true, 0);
    playerCar.tunedPhysics = null; // Fixed factory spec like GT7 Missions

    const startS = this.missionGeometry.startS;
    const startSample = spline.sampleAtS(startS);
    playerCar.pos = [...startSample.pos];
    playerCar.pos[1] = getRoadSurfaceY(startSample, 0, trackDef) + 0.015;
    playerCar.heading = Math.atan2(startSample.tangent[0], startSample.tangent[2]);
    playerCar.angularVel = 0;
    playerCar.trackS = startS;
    playerCar.prevTrackS = startS;
    playerCar.lap = 1;
    playerCar.crossedStart = !this.missionGeometry.isLapBased;
    playerCar.totalDistance = this.missionGeometry.isLapBased ? -(spline.totalLength - startS) : 0;
    playerCar.lapStartTime = 0;
    playerCar.currentLapTime = 0;
    playerCar.bestLapTime = Infinity;
    playerCar.lapTimes = [];
    playerCar.finished = false;
    playerCar.finishTime = 0;
    playerCar.collisionCount = 0;
    playerCar.lastHitTime = -10;
    playerCar.ersBattery = 1.0;

    const initSpeed = mission.startSpeedMs || 0;
    playerCar.speed = initSpeed;
    playerCar.vel = initSpeed > 0 ? Vec3.scale(startSample.tangent, initSpeed) : [0, 0, 0];
    if (initSpeed > 0) {
      const ratios = carDef.physics.gearRatios || [3.2, 2.1, 1.5, 1.15, 0.92, 0.78];
      let bestG = 1;
      for (let g = 1; g <= ratios.length; g++) {
        const gFrac = (initSpeed / carDef.physics.topSpeedMs) * (ratios[g - 1] / ratios[ratios.length - 1]);
        if (gFrac <= 0.88) {
          bestG = g;
          break;
        }
        bestG = g;
      }
      playerCar.gear = bestG;
      playerCar.rpm = Math.min(carDef.redlineRPM * 0.86, Math.max(carDef.physics.idleRPM || 1200, carDef.redlineRPM * 0.68));
    } else {
      playerCar.gear = 1;
      playerCar.rpm = carDef.physics.idleRPM || (carDef.isF12026 ? 4200 : 1100);
    }

    this.cars = [];
    const driverPool = pickRandomDrivers(rivals.length);
    const tierSkillMap = { AMATEUR: 0.95, PRO: 1.03, GT_LEGEND: 1.10 };
    const aiTier = mission.aiTier || "PRO";
    const baseSkill = tierSkillMap[aiTier] || 1.03;

    rivals.forEach((rv, idx) => {
      const rDef = CAR_DEFS.find((c) => c.id === rv.carId) || CAR_DEFS[0];
      const ai = new CarEntity(rDef, rv.colorIdx ?? (idx % rDef.colors.length), false, idx);
      ai.driver = driverPool[idx] || null;
      ai.aiTier = aiTier;
      ai.aiSkill = baseSkill + (idx % 3) * 0.006;

      const deltaS = rv.aheadDist || 0;
      const rS = ((startS + deltaS) % spline.totalLength + spline.totalLength) % spline.totalLength;
      const rSample = spline.sampleAtS(rS);
      const lat = rv.lane || 0;
      ai.pos = Vec3.add(rSample.pos, Vec3.scale(rSample.right, lat));
      ai.pos[1] = getRoadSurfaceY(rSample, lat, trackDef) + 0.015;
      ai.heading = Math.atan2(rSample.tangent[0], rSample.tangent[2]);
      ai.trackS = rS;
      ai.prevTrackS = rS;
      ai.lap = 1;
      ai.crossedStart = !this.missionGeometry.isLapBased;
      ai.totalDistance = playerCar.totalDistance + deltaS;
      ai.aiTargetOffset = lat * 0.6;
      const rSpd = rv.speedMs !== undefined ? rv.speedMs : initSpeed;
      ai.speed = rSpd;
      ai.vel = rSpd > 0 ? Vec3.scale(rSample.tangent, rSpd) : [0, 0, 0];
      this.cars.push(ai);
    });
    this.cars.push(playerCar);

    this.playerCar = playerCar;
    this.particles = [];
    this.countdownTimer = initSpeed > 0 ? 1.65 : 2.9;
    this._physicsAccum = 0;
    this.raceStarted = false;
    this.raceTime = 0;
    this.bannerTimer = 0;
    this._lastLightCount = 0;

    const initialRank = this._getStandings().indexOf(playerCar) + 1;
    this.missionRuntime = {
      driftScore: 0,
      currentDriftChain: 0,
      driftComboTimer: 0,
      prevCollisions: 0,
      startPos: initialRank,
      totalRivals: rivals.length,
      offRoadTimer: 0,
    };

    const fwd = [Math.sin(playerCar.heading), 0, Math.cos(playerCar.heading)];
    this.camPos = Vec3.add(playerCar.pos, Vec3.add(Vec3.scale(fwd, -6.8), [0, 2.6, 0]));
    this.camTarget = Vec3.add(playerCar.pos, [0, 1.0, 0]);

    document.getElementById("hud-pos-total").textContent = `/${totalGrid}`;
    document.getElementById("tip-space").textContent = carDef.isF12026 ? "MOM 350kW 電能加速" : "手煞車甩尾";
    document.getElementById("tc-boost").textContent = carDef.isF12026 ? "⚡ MOM" : "DRIFT 甩尾";
    this.touchState = { steer: 0, steerLeft: false, steerRight: false, gas: false, brake: false, boost: false, lookBack: false };
    this.activePointers = new Map();
    this._steerPointerId = null;
    this._touchEditorDraft = null;
    this._touchEditorSelected = "gas";
    this._wasLookingBack = false;
    this._lastTowerRender = 0;
    this._lastTowerPos = 0;
    this._syncTouchVisibility();
    document.getElementById("aero-pill").classList.toggle("hidden", !carDef.isF12026);
    document.getElementById("hud-pos-box").classList.toggle("hidden", rivals.length === 0);
    document.getElementById("start-lights").classList.remove("hidden");
    document.getElementById("race-banner").classList.add("hidden");
    this._updateMissionHUDGoal();

    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    this.state = "RACING";
    this._showScreen("RACING");
  }

  _updateMissionHUDGoal() {
    const el = document.getElementById("license-hud-goal");
    if (!el) return;
    if (this.raceMode !== "MISSION" || !this.activeMission || !this.playerCar || !this.missionRuntime) {
      if (this.raceMode !== "LICENSE" && this.raceMode !== "SENNA_DUEL") el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    const m = this.activeMission;
    const g = this.missionGeometry;
    const p = this.playerCar;
    const rt = this.missionRuntime;
    const remDist = Math.max(0, Math.round(g.targetDist - p.totalDistance));

    let text = "";
    let border = "#38b6ff";

    if (m.type === "brake_stop") {
      const remStop = Math.max(0, Math.round(g.stopMinDist - p.totalDistance));
      const hint = p.totalDistance >= g.stopMinDist ? "🛑 進入煞停區！全力煞停！" : `距離煞停區 ${remStop}m`;
      border = this.raceTime <= m.gold ? "#38d67a" : this.raceTime <= m.bronze ? "#ffd15c" : "#ff5263";
      text = `🎯 ${m.code} ｜ 🥇${formatTime(m.gold)} ｜ ⏱ ${formatTime(this.raceTime)} ｜ ${hint}`;
    } else if (m.type === "drift_score") {
      const liveTotal = Math.round(rt.driftScore + rt.currentDriftChain);
      const chainStr = rt.currentDriftChain > 15 ? ` (+${Math.round(rt.currentDriftChain)})` : "";
      border = liveTotal >= m.gold ? "#ffd15c" : liveTotal >= m.bronze ? "#c97bff" : "#5a78b5";
      text = `🎯 ${m.code} ｜ 💨 甩尾分 ${liveTotal.toLocaleString()}${chainStr} ｜ 🥇${m.gold.toLocaleString()} 🥈${m.silver.toLocaleString()} 🥉${m.bronze.toLocaleString()} ｜ 剩餘 ${remDist}m`;
    } else if (m.type === "overtake") {
      const standings = this._getStandings();
      const pos = standings.indexOf(p) + 1;
      const overtaken = Math.max(0, rt.startPos - pos);
      const targetOvertakes = Math.max(1, rt.startPos - 1);
      border = pos <= m.gold ? "#38d67a" : pos <= m.bronze ? "#ffd15c" : "#38b6ff";
      const goalTxt = m.metric === "time" ? `🥇P1 ≤ ${formatTime(m.gold)}` : `🥇P${m.gold} 🥈P${m.silver} 🥉P${m.bronze}`;
      text = `🎯 ${m.code} ｜ 🏎 已超車 ${overtaken}/${targetOvertakes} (目前 P${pos}) ｜ ${goalTxt} ｜ 剩餘 ${remDist}m`;
    } else if (m.type === "defend") {
      const standings = this._getStandings();
      const pos = standings.indexOf(p) + 1;
      const runnerUp = standings.find((c) => !c.isPlayer);
      const refSpd = Math.max(24, Math.abs(p.speed) * 0.65 + (p.def.physics?.topSpeedMs || 70) * 0.35);
      const gap = runnerUp ? (p.totalDistance - runnerUp.totalDistance) / refSpd : 0;
      const statusTxt = pos === 1 ? `🛡 防守領先中 (+${Math.max(0, gap).toFixed(2)}s)` : `⚠️ 已被超越 (目前 P${pos})！快搶回 P1`;
      border = pos === 1 && gap >= m.gold ? "#38d67a" : pos === 1 ? "#ffd15c" : "#ff5263";
      text = `🎯 ${m.code} ｜ ${statusTxt} ｜ 🥇+${m.gold.toFixed(1)}s ｜ 剩餘 ${remDist}m`;
    } else if (m.type === "clean_race") {
      const standings = this._getStandings();
      const pos = standings.indexOf(p) + 1;
      const elapsed = g.isLapBased && g.laps === 1 ? p.currentLapTime : this.raceTime;
      const statusTxt =
        m.metric === "position"
          ? `✨ 零碰撞 ｜ 目前 P${pos} (🥇P${m.gold}) ｜ 剩餘 ${remDist}m`
          : `✨ 零碰撞計時 ｜ 🥇${formatTime(m.gold)} ｜ ⏱ ${formatTime(elapsed)} ｜ 剩餘 ${remDist}m`;
      border = "#4de89a";
      text = `🎯 ${m.code} ｜ ${statusTxt}`;
    } else {
      // sector_time
      const deltaGold = this.raceTime - m.gold;
      const deltaStr = `${deltaGold <= 0 ? "" : "+"}${deltaGold.toFixed(2)}s`;
      border = this.raceTime <= m.gold ? "#38d67a" : this.raceTime <= m.bronze ? "#ffd15c" : "#ff5263";
      text = `🎯 ${m.code} ｜ 🥇${formatTime(m.gold)} 🥈${formatTime(m.silver)} 🥉${formatTime(m.bronze)} ｜ ⏱ ${deltaStr} ｜ 剩餘 ${remDist}m`;
    }

    el.style.borderColor = border;
    el.textContent = text;
  }

  _updateMissionRun(dt) {
    const m = this.activeMission;
    const g = this.missionGeometry;
    const p = this.playerCar;
    const rt = this.missionRuntime;
    if (!m || !g || !p || !rt) return;

    // 1. Check strict fail conditions (wall hit, car collision, off-track, wrong way)
    const proj = this.trackInstance.spline.findClosestNearS(p.pos, p.trackS, 45);
    const hw = proj.sample.w * 0.5;
    const bOff = proj.sample.bridge ? 0.55 : this.trackInstance.def.barrierOffset ?? 4.5;
    const wallLimit = Math.max(hw * 0.5, hw + bOff - 1.32);
    const hitWallNow = Math.abs(proj.lateral) >= wallLimit;
    const newCollision = p.collisionCount > rt.prevCollisions;

    if (m.strictNoWall && (hitWallNow || (newCollision && this.cars.length === 1))) {
      this._finishMission(false, "COLLISION // 撞擊護欄！此任務嚴禁碰牆或靠牆反彈。", 0, false);
      return;
    }
    if (m.strictNoCarHit && newCollision) {
      this._finishMission(false, "COLLISION // 發生碰撞！此任務要求全程零碰撞完成。", 0, false);
      return;
    }
    if (m.strictNoOffTrack && p.offRoad) {
      this._finishMission(false, "OUT OF TRACK // 衝出賽道！偏離柏油路與路肩即判任務失敗。", 0, false);
      return;
    }
    if (p.totalDistance < -45) {
      this._finishMission(false, "偏離起跑方向或逆向行駛！", 0, false);
      return;
    }

    // 2. Drift Score accumulation (for drift_score missions)
    if (m.type === "drift_score") {
      if (newCollision || hitWallNow) {
        // Wall hit cancels unbanked drift chain (classic GT7 drift penalty)
        rt.currentDriftChain = 0;
        rt.driftComboTimer = 0;
      } else if (!p.offRoad && p.speed > 8.5) {
        const slipAngle = Math.atan2(Math.abs(p.lateralSpeed), Math.max(4, Math.abs(p.speed)));
        const isDrifting = slipAngle > 0.13 || (p.slipRatio > 0.28 && Math.abs(p.lateralSpeed) > 1.6);
        if (isDrifting) {
          const angleBonus = Math.min(1.35, slipAngle * 2.4 + p.slipRatio * 0.45);
          const speedFactor = Math.min(48, p.speed);
          rt.currentDriftChain += angleBonus * speedFactor * 30 * dt;
          rt.driftComboTimer = 1.4;
        } else if (rt.driftComboTimer > 0) {
          rt.driftComboTimer -= dt;
          if (rt.driftComboTimer <= 0 && rt.currentDriftChain > 0) {
            rt.driftScore += rt.currentDriftChain;
            rt.currentDriftChain = 0;
          }
        }
      } else if (rt.currentDriftChain > 0 && p.offRoad) {
        rt.driftScore += rt.currentDriftChain * 0.5;
        rt.currentDriftChain = 0;
        rt.driftComboTimer = 0;
      }
    }
    rt.prevCollisions = p.collisionCount;

    this._updateMissionHUDGoal();

    // 3. Check finish condition per mission type
    if (m.type === "brake_stop") {
      if (p.totalDistance > g.stopMaxDist) {
        this._finishMission(false, "衝過紅色終點煞停區！請提早重煞並控制煞車時機。", this.raceTime, false);
      } else if (p.totalDistance >= g.stopMinDist && Math.abs(p.speed) < 0.85) {
        this._finishMission(true, "", this.raceTime, true);
      }
      return;
    }

    const reachedFinish = g.isLapBased ? p.lap > g.laps : p.totalDistance >= g.targetDist;
    if (!reachedFinish) return;

    if (m.type === "drift_score") {
      const totalPts = Math.round(rt.driftScore + rt.currentDriftChain);
      this._finishMission(true, "", totalPts, true);
    } else if (m.type === "sector_time") {
      this._finishMission(true, "", this.raceTime, true);
    } else if (m.type === "clean_race") {
      if (m.metric === "position") {
        const pos = this._getStandings().indexOf(p) + 1;
        this._finishMission(true, "", pos, pos === 1);
      } else {
        const tVal = g.isLapBased && g.laps === 1 && p.lapTimes.length > 0 ? p.lapTimes[0] : this.raceTime;
        this._finishMission(true, "", tVal, true);
      }
    } else if (m.type === "overtake") {
      const standings = this._getStandings();
      const pos = standings.indexOf(p) + 1;
      if (m.metric === "time") {
        if (pos !== 1) {
          this._finishMission(false, `未能超越對手！最終排名 P${pos}，必須以 P1 衝過終點線。`, this.raceTime, false);
        } else {
          this._finishMission(true, "", this.raceTime, true);
        }
      } else {
        this._finishMission(true, "", pos, pos === 1);
      }
    } else if (m.type === "defend") {
      const standings = this._getStandings();
      const pos = standings.indexOf(p) + 1;
      const runnerUp = standings.find((c) => !c.isPlayer);
      const refSpd = Math.max(24, Math.abs(p.speed) * 0.65 + (p.def.physics?.topSpeedMs || 70) * 0.35);
      const gap = runnerUp ? Math.max(0, (p.totalDistance - runnerUp.totalDistance) / refSpd) : 0;
      if (pos !== 1) {
        this._finishMission(false, `領先失守！最終排名 P${pos}，必須死守第 1 位直到終點線。`, 0, false);
      } else {
        this._finishMission(true, "", gap, true);
      }
    }
  }

  _finishMission(passed, reason = "", value = 0, finishedP1 = true) {
    if (this.state !== "RACING") return;
    const m = this.activeMission;
    if (!m) return;
    this.audio.stopEngine();
    this.state = "MISSION_RESULT";

    const titleEl = document.getElementById("lic-res-title");
    const medalEl = document.getElementById("lic-res-medal");
    const timeEl = document.getElementById("lic-res-time-row");
    const reasonEl = document.getElementById("lic-res-reason");
    const targetsEl = document.getElementById("lic-res-targets");
    const rewardEl = document.getElementById("lic-res-reward");
    const nextBtn = document.getElementById("btn-lic-next");
    const backBtn = document.getElementById("btn-lic-back");
    if (backBtn) backBtn.textContent = "◀ 返回任務列表";

    const rewards = getMissionRewards(m);
    targetsEl.innerHTML = `
      <div class="rb-row"><span>🥇 金牌 GOLD 目標</span><b>${formatMissionMetric(m, m.gold, formatTime)} (+${rewards.gold.toLocaleString()} Cr)</b></div>
      <div class="rb-row"><span>🥈 銀牌 SILVER 目標</span><b>${formatMissionMetric(m, m.silver, formatTime)} (+${rewards.silver.toLocaleString()} Cr)</b></div>
      <div class="rb-row"><span>🥉 銅牌 BRONZE 目標</span><b>${formatMissionMetric(m, m.bronze, formatTime)} (+${rewards.bronze.toLocaleString()} Cr)</b></div>
    `;

    let medal = "none";
    if (passed) {
      medal = evaluateMissionMedal(m, value, finishedP1);
      if (medal === "none") {
        passed = false;
        reason = `最終成績 ${formatMissionMetric(m, value, formatTime)} 未達銅牌門檻 (${formatMissionMetric(m, m.bronze, formatTime)})，請再接再厲！`;
      }
    }

    if (!passed) {
      this.audio.playBeep(190, 0.35);
      titleEl.textContent = `${m.code} ${m.title} // MISSION FAILED`;
      medalEl.className = "lic-res-medal failed";
      medalEl.textContent = "❌ FAILED // 任務失敗";
      timeEl.textContent = `RESULT: ${formatMissionMetric(m, value, formatTime)}`;
      reasonEl.classList.remove("hidden");
      reasonEl.textContent = reason;
      rewardEl.classList.add("hidden");
      if (nextBtn) nextBtn.classList.add("hidden");
      this._showScreen("MISSION_RESULT");
      return;
    }

    this.audio.playBeep(880, 0.35);
    const prev = this.save.missions[m.id] || { medal: "none", bestValue: null };
    const prevRank = MEDAL_RANK[prev.medal] || 0;
    const newRank = MEDAL_RANK[medal];

    const rewardParts = [];
    let totalBonus = 0;
    if (prevRank < 1 && newRank >= 1) {
      totalBonus += rewards.bronze;
      rewardParts.push(`🥉 首次銅牌 +${rewards.bronze.toLocaleString()} Cr`);
    }
    if (prevRank < 2 && newRank >= 2) {
      totalBonus += rewards.silver;
      rewardParts.push(`🥈 首次銀牌 +${rewards.silver.toLocaleString()} Cr`);
    }
    if (prevRank < 3 && newRank >= 3) {
      totalBonus += rewards.gold;
      rewardParts.push(`🥇 首次金牌 +${rewards.gold.toLocaleString()} Cr`);
    }
    if (totalBonus === 0) {
      const replayBonus = Math.round((rewards[medal] || rewards.bronze) * 0.2);
      totalBonus = replayBonus;
      rewardParts.push(`🔁 重玩獎勵 +${replayBonus.toLocaleString()} Cr`);
    }

    const improved = isBetterMissionValue(m, value, prev.bestValue);
    this.save.missions[m.id] = {
      medal: newRank > prevRank ? medal : prev.medal,
      bestValue: improved ? value : prev.bestValue,
    };
    this.save.credits += totalBonus;
    writeSave(this.save);
    this._checkTrophies();

    const ch = getMissionChapter(m.chapter);
    const chStats = getChapterStats(this.save.missions, m.chapter);
    const curIdx = MISSIONS.findIndex((x) => x.id === m.id);
    const hasNext = curIdx >= 0 && curIdx < MISSIONS.length - 1;
    if (nextBtn) nextBtn.classList.toggle("hidden", !hasNext);

    titleEl.textContent = `${m.code} ${m.title} // MISSION CLEAR!`;
    medalEl.className = "lic-res-medal";
    medalEl.textContent = `${MEDAL_LABELS[medal]}${newRank > prevRank ? "  ✨ NEW TROPHY!" : ""}`;
    timeEl.textContent = `RESULT: ${formatMissionMetric(m, value, formatTime)}${improved ? "  ⚡ 新紀錄!" : ""}`;
    reasonEl.classList.add("hidden");

    const rewardMsgs = [
      `${rewardParts.join(" · ")} ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`,
      `🏆 CH.${ch.num} ${ch.title} 進度：通關 ${chStats.cleared}/${chStats.total} · 全金 ${chStats.golds}/${chStats.total}`,
    ];
    rewardEl.classList.remove("hidden");
    rewardEl.innerHTML = rewardMsgs.join("<br/>");

    this._showScreen("MISSION_RESULT");
  }

  _onPlayerFinish() {
    this.audio.playBeep(880, 0.35);

    const trackId = this.trackInstance.def.id;
    const pBest = this.playerCar.bestLapTime;
    const prevRecord = this.save.bestLaps[trackId];
    const prevOverallBest = prevRecord ? prevRecord.time : Infinity;
    const wasNewBestLap = isFinite(pBest) && pBest < prevOverallBest;

    if (isFinite(pBest)) {
      const byCar = { ...(prevRecord?.byCar || {}) };
      if (!byCar[this.playerCar.def.id] || pBest < byCar[this.playerCar.def.id]) {
        byCar[this.playerCar.def.id] = pBest;
      }
      this.save.bestLaps[trackId] = wasNewBestLap
        ? { time: pBest, car: this.playerCar.def.zhName, driver: this.playerName, byCar }
        : { ...(prevRecord || { time: pBest, car: this.playerCar.def.zhName }), byCar };
    }

    const sorted = this._getStandings();
    const pos = sorted.indexOf(this.playerCar) + 1;
    const prevBestPos = this.save.bestPositions[trackId];
    if (!prevBestPos || pos < prevBestPos) {
      this.save.bestPositions[trackId] = pos;
    }

    // Record persistent race stats for PlayStation-style Trophy Hall
    const st = this._ensureStats();
    st.racesFinished += 1;
    st.totalDistanceKm = Math.round((st.totalDistanceKm + Math.max(0, this.playerCar.totalDistance || 0) / 1000) * 100) / 100;
    if (!st.tracksCompleted.includes(trackId)) st.tracksCompleted.push(trackId);
    if ((this.playerCar.collisionCount || 0) === 0) st.cleanRaces += 1;
    if (pos === 1) {
      st.wins += 1;
      if (!st.wonTracks.includes(trackId)) st.wonTracks.push(trackId);
      const effDiff =
        (this.raceMode === "GP_WEEKEND" || this.raceMode === "ROAD_OF_LEGEND") && this.activeWeekend
          ? this.activeWeekend.aiTier
          : this.raceMode === "SENNA_DUEL"
            ? "GT_LEGEND"
            : this.aiTier;
      if (effDiff === "PRO" || effDiff === "GT_LEGEND") st.proOrLegendWins += 1;
      if (this.raceMode === "GRAND_PRIX" && (this.aiCount || 0) >= 20) st.ai20Wins += 1;
    }

    const unlockBanner = document.getElementById("results-unlock-banner");
    if (unlockBanner) {
      unlockBanner.classList.add("hidden");
      unlockBanner.textContent = "";
    }
    const champBox = document.getElementById("results-champ-box");
    const btnNextRound = document.getElementById("btn-res-next-round");
    const btnSaveExit = document.getElementById("btn-res-save-exit");
    const btnResRetry = document.getElementById("btn-res-retry");
    const btnResTracks = document.getElementById("btn-res-tracks");
    const btnResGarage = document.getElementById("btn-res-garage");
    champBox?.classList.add("hidden");
    btnNextRound?.classList.add("hidden");
    btnSaveExit?.classList.add("hidden");
    btnResRetry?.classList.remove("hidden");
    btnResTracks?.classList.remove("hidden");
    btnResGarage?.classList.remove("hidden");

    let finishTitle = "";
    let reward = 0;

    if ((this.raceMode === "GP_WEEKEND" || this.raceMode === "ROAD_OF_LEGEND") && this.activeWeekend) {
      const w = this.activeWeekend;
      const diffLabel = GP_WEEKEND_DIFFS[w.aiTier]?.label || w.aiTier || "PRO";
      const posPrize = getWeekendPositionPrize(w.prizeP1, pos);
      const allBestLaps = sorted.map((c) => c.bestLapTime).filter((t) => isFinite(t));
      const raceFastest = allBestLaps.length ? Math.min(...allBestLaps) : Infinity;
      const gotFastestLap = isFinite(pBest) && pBest <= raceFastest + 0.001;
      const lapBonus = gotFastestLap ? w.fastestLapBonus : 0;
      const cleanBonus = this.playerCar.collisionCount === 0 ? w.cleanRaceBonus : 0;
      let champBonusPrize = 0;
      let champRank = 0;
      let isSeriesComplete = false;

      if (this.raceMode === "ROAD_OF_LEGEND") {
        const ser = getLegendSeries(w.seriesId);
        const finishOrder = sorted.map((c) => ({
          isPlayer: !!c.isPlayer,
          driverId: c.driverId || (c.driver ? c.driver.name : c.def.id),
          name: c.isPlayer ? this.playerName : c.driver?.name || c.def.zhName,
          flag: c.isPlayer ? this.playerFlag : c.driver?.flag || "",
        }));
        w.standings = applyRoundPoints(w.standings, finishOrder, this.playerName, this.playerFlag);
        const sortedChamp = getSortedChampionshipStandings(w.standings);
        champRank = sortedChamp.findIndex((x) => x.isPlayer) + 1;
        isSeriesComplete = (w.roundIdx || 0) >= (ser.rounds.length - 1);

        if (isSeriesComplete) {
          champBonusPrize =
            champRank >= 1 && champRank <= ser.champBonus.length
              ? ser.champBonus[champRank - 1]
              : 60000;
          if (champRank === 1) {
            const prevT = this.save.legendTrophies?.[ser.id] || { wins: 0, bestPos: 20 };
            this.save.legendTrophies = {
              ...(this.save.legendTrophies || {}),
              [ser.id]: {
                wins: (prevT.wins || 0) + 1,
                bestPos: 1,
                clearedAt: Date.now(),
              },
            };
          }
          // Series completed — clear in-progress save
          this.save.roadOfLegend = null;
        } else {
          // Persist progress for next round so player can resume anytime
          this.save.roadOfLegend = {
            seriesId: w.seriesId,
            roundIdx: (w.roundIdx || 0) + 1,
            aiTier: w.aiTier,
            phase: "FP",
            roster: w.roster,
            standings: w.standings,
            qualiGrid: null,
          };
        }

        // Render Championship Standings Table
        if (champBox) {
          champBox.classList.remove("hidden");
          const cTitle = document.getElementById("results-champ-title");
          if (cTitle) {
            cTitle.textContent = isSeriesComplete
              ? `🏆 ${ser.title} — 最終錦標賽總積分榜`
              : `👑 ${ser.title} — 第 ${(w.roundIdx || 0) + 1}/${ser.rounds.length} 站後總積分榜`;
          }
          const cTbody = document.getElementById("results-champ-tbody");
          if (cTbody) {
            cTbody.innerHTML = "";
            const topRows = sortedChamp.slice(0, 10);
            if (!topRows.some((r) => r.isPlayer)) {
              const pRow = sortedChamp.find((r) => r.isPlayer);
              if (pRow) topRows.push(pRow);
            }
            topRows.forEach((row) => {
              const rank = sortedChamp.indexOf(row) + 1;
              const tr = document.createElement("tr");
              if (row.isPlayer) tr.className = "player-row";
              const rPos = (idx) => (row.roundPositions[idx] ? `P${row.roundPositions[idx]}` : "—");
              tr.innerHTML = `
                <td><b>${rank}</b></td>
                <td>${row.isPlayer ? "★ " : ""}${row.flag ? `${row.flag} ` : ""}${escapeHtml(row.name)}</td>
                <td>${rPos(0)}</td>
                <td>${rPos(1)}</td>
                <td>${rPos(2)}</td>
                <td><b>${row.points}</b></td>
              `;
              cTbody.appendChild(tr);
            });
          }
        }

        if (!isSeriesComplete) {
          btnNextRound?.classList.remove("hidden");
          btnSaveExit?.classList.remove("hidden");
          btnResRetry?.classList.add("hidden");
          btnResTracks?.classList.add("hidden");
          btnResGarage?.classList.add("hidden");
        }
      }

      reward = posPrize + lapBonus + cleanBonus + champBonusPrize;
      this.save.credits += reward;
      writeSave(this.save);

      const trophies = ["🏆 1ST PLACE — GP WINNER!", "🥈 2ND PLACE!", "🥉 3RD PLACE — PODIUM!"];
      finishTitle =
        this.raceMode === "ROAD_OF_LEGEND" && isSeriesComplete && champRank === 1
          ? "👑 LEGEND WORLD CHAMPION!"
          : trophies[pos - 1] || `🏁 FINISHED P${pos} / 20`;
      document.getElementById("results-trophy").textContent = finishTitle;
      document.getElementById("results-track-title").textContent =
        this.raceMode === "ROAD_OF_LEGEND"
          ? `${this.trackInstance.def.zhName} — ROAD OF LEGEND R${(w.roundIdx || 0) + 1}/${w.totalRounds} (${this.lapCount} LAPS · ${diffLabel})`
          : `${this.trackInstance.def.zhName} — GRAND PRIX WEEKEND (${this.lapCount} LAPS · 20 CARS · ${diffLabel})`;

      if (unlockBanner && this.raceMode === "ROAD_OF_LEGEND" && isSeriesComplete) {
        unlockBanner.classList.remove("hidden");
        unlockBanner.textContent =
          champRank === 1
            ? `🏆 恭喜奪得【傳奇冠軍獎盃】！三站總積分第 1 名，額外頒發總冠軍獎金 +${champBonusPrize.toLocaleString()} Cr！`
            : `🏁 三站傳奇錦標賽完賽！最終總排名第 ${champRank} 名，獲得賽季排名獎金 +${champBonusPrize.toLocaleString()} Cr！`;
      }

      const f1Pts = this.raceMode === "ROAD_OF_LEGEND" ? getF1PointsForPos(pos) : null;
      document.getElementById("results-breakdown").innerHTML = `
        <div class="rb-row"><span>20 車正賽完賽獎金（第 ${pos} 名${f1Pts !== null ? ` · +${f1Pts} 錦標賽積分` : ""}）</span><b>+${posPrize.toLocaleString()} Cr</b></div>
        <div class="rb-row ${lapBonus > 0 ? "bonus" : "muted"}">
          <span>${lapBonus > 0 ? "⚡ 全場最快圈速獎金 (FASTEST LAP)！" : "全場最快圈速獎金"}</span>
          <b>${lapBonus > 0 ? `+${lapBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
        <div class="rb-row ${cleanBonus > 0 ? "bonus" : "muted"}">
          <span>${cleanBonus > 0 ? "✨ 20 車零碰撞完美完賽獎金！" : `零碰撞獎金（本場碰撞 ${this.playerCar.collisionCount} 次）`}</span>
          <b>${cleanBonus > 0 ? `+${cleanBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
        ${
          champBonusPrize > 0
            ? `<div class="rb-row bonus"><span>👑 三站總積分第 ${champRank} 名錦標賽總獎金</span><b>+${champBonusPrize.toLocaleString()} Cr</b></div>`
            : ""
        }
      `;
      document.getElementById("results-reward").textContent =
        `總獲得 +${reward.toLocaleString()} Cr ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`;
    } else if (this.raceMode === "CAFE_CHAMP" && this.activeCafeChamp) {
      const cc = this.activeCafeChamp;
      const menu = getCafeMenu(cc.menuId);
      const ch = menu.championship;
      const posPrize = getWeekendPositionPrize(cc.roundPrizeP1, pos);
      const lapBonus = wasNewBestLap ? 10000 : 0;
      const cleanBonus = this.playerCar.collisionCount === 0 ? 6000 : 0;
      const finishOrder = sorted.map((c) => ({
        isPlayer: !!c.isPlayer,
        driverId: c.isPlayer ? "player" : c.driverId || c.driver?.name || c.def.id,
        name: c.isPlayer ? this.playerName : c.driver?.name || c.def.zhName,
        flag: c.isPlayer ? this.playerFlag : c.driver?.flag || "",
      }));
      cc.standings = applyRoundPoints(cc.standings, finishOrder, this.playerName, this.playerFlag);
      const sortedChamp = getSortedChampionshipStandings(cc.standings);
      const champRank = sortedChamp.findIndex((r) => r.isPlayer) + 1;
      const isFinalRound = (cc.roundIdx || 0) + 1 >= cc.totalRounds;
      let champBonusPrize = 0;

      if (isFinalRound) {
        if (champRank === 1) {
          champBonusPrize = ch.champPrize;
          this.save.cafeChampWon = normalizeCafeChampWon(this.save.cafeChampWon);
          this.save.cafeChampWon[menu.id] = {
            wonAt: new Date().toISOString(),
            carId: cc.playerCarId,
            pp: Math.round((cc.playerPP || 0) * 100) / 100,
          };
          this.audio?.playTrophyChime?.("gold");
        } else {
          champBonusPrize = champRank === 2 ? Math.round(ch.champPrize * 0.45) : champRank === 3 ? Math.round(ch.champPrize * 0.25) : Math.round(ch.champPrize * 0.1);
        }
        this.activeCafeChamp = null;
      } else {
        btnNextRound?.classList.remove("hidden");
        if (btnNextRound) btnNextRound.textContent = `下一站 (R${(cc.roundIdx || 0) + 2}/${cc.totalRounds}) ▸`;
        btnSaveExit?.classList.remove("hidden");
        if (btnSaveExit) btnSaveExit.textContent = "返回 PT CAFÉ";
        btnResRetry?.classList.add("hidden");
        btnResTracks?.classList.add("hidden");
        btnResGarage?.classList.add("hidden");
      }

      if (champBox) {
        champBox.classList.remove("hidden");
        const cTitle = document.getElementById("results-champ-title");
        if (cTitle) {
          cTitle.textContent = isFinalRound
            ? `🏆 ${ch.title} — 最終總積分榜`
            : `☕ ${ch.title} — 第 ${(cc.roundIdx || 0) + 1}/${cc.totalRounds} 站後積分榜`;
        }
        const cTbody = document.getElementById("results-champ-tbody");
        if (cTbody) {
          cTbody.innerHTML = "";
          sortedChamp.forEach((row) => {
            const rank = sortedChamp.indexOf(row) + 1;
            const tr = document.createElement("tr");
            if (row.isPlayer) tr.className = "player-row";
            const rPos = (idx) => (row.roundPositions[idx] ? `P${row.roundPositions[idx]}` : "—");
            tr.innerHTML = `
              <td><b>${rank}</b></td>
              <td>${row.isPlayer ? "★ " : ""}${row.flag ? `${row.flag} ` : ""}${escapeHtml(row.name)}</td>
              <td>${rPos(0)}</td>
              <td>${rPos(1)}</td>
              <td>${rPos(2)}</td>
              <td><b>${row.points}</b></td>
            `;
            cTbody.appendChild(tr);
          });
        }
      }

      reward = posPrize + lapBonus + cleanBonus + champBonusPrize;
      this.save.credits += reward;
      writeSave(this.save);
      this._syncCafeBadges();

      finishTitle =
        isFinalRound && champRank === 1
          ? "🏆 CAFÉ CHAMPION!"
          : ["🏆 1ST PLACE!", "🥈 2ND PLACE!", "🥉 3RD PLACE!"][pos - 1] || `🏁 FINISHED P${pos}`;
      document.getElementById("results-trophy").textContent = finishTitle;
      document.getElementById("results-track-title").textContent =
        `${this.trackInstance.def.zhName} — ${ch.title} (R${(cc.roundIdx || 0) + 1}/${cc.totalRounds} · ${getCafeChampRuleLabel(ch)})`;
      if (unlockBanner && isFinalRound) {
        unlockBanner.classList.remove("hidden");
        unlockBanner.textContent =
          champRank === 1
            ? `🏆 恭喜奪得《${menu.title}》主題三站總冠軍！額外頒發 +${champBonusPrize.toLocaleString()} Cr！`
            : `🏁 錦標賽完賽（總排名 P${champRank}），頒發排名獎金 +${champBonusPrize.toLocaleString()} Cr！`;
      }
      const f1Pts = getF1PointsForPos(pos);
      document.getElementById("results-breakdown").innerHTML = `
        <div class="rb-row"><span>單站完賽獎金（第 ${pos} 名 · +${f1Pts} 積分）</span><b>+${posPrize.toLocaleString()} Cr</b></div>
        <div class="rb-row ${lapBonus > 0 ? "bonus" : "muted"}"><span>${lapBonus > 0 ? "⚡ 打破最快圈速獎金！" : "最快圈速獎金"}</span><b>+${lapBonus.toLocaleString()} Cr</b></div>
        <div class="rb-row ${cleanBonus > 0 ? "bonus" : "muted"}"><span>${cleanBonus > 0 ? "✨ 零碰撞潔淨完賽獎金！" : "零碰撞獎金"}</span><b>+${cleanBonus.toLocaleString()} Cr</b></div>
        ${champBonusPrize > 0 ? `<div class="rb-row bonus"><span>👑 三站總積分第 ${champRank} 名獎金</span><b>+${champBonusPrize.toLocaleString()} Cr</b></div>` : ""}
      `;
      document.getElementById("results-reward").textContent =
        `總獲得 +${reward.toLocaleString()} Cr ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`;
    } else if (this.raceMode === "SENNA_DUEL") {
      const wonDuel = pos === 1;
      const firstUnlock = wonDuel && !this.save.unlockedTracks?.macau;
      if (wonDuel) {
        this.save.unlockedTracks = { ...(this.save.unlockedTracks || {}), macau: true };
        this.save.sennaDuelCleared = true;
      }
      const duelPrize = wonDuel ? (firstUnlock ? 150000 : 35000) : 5000;
      const lapBonus = wonDuel && wasNewBestLap ? 8000 : 0;
      const cleanBonus = wonDuel && this.playerCar.collisionCount === 0 ? 4000 : 0;
      reward = duelPrize + lapBonus + cleanBonus;

      this.save.credits += reward;
      writeSave(this.save);
      this._syncSennaDuelUI();

      finishTitle = wonDuel
        ? firstUnlock
          ? "🏆 LEGEND DUEL WON — MACAU UNLOCKED!"
          : "🏆 1ST PLACE — DEFEATED SENNA!"
        : "🥈 DUEL DEFEAT — P2 (SENNA WINS)";

      document.getElementById("results-trophy").textContent = finishTitle;
      document.getElementById("results-track-title").textContent =
        `${this.trackInstance.def.zhName} — LEGEND DUEL: VS 🇧🇷 SENNA (${this.lapCount} LAPS)`;

      if (unlockBanner) {
        if (firstUnlock) {
          unlockBanner.classList.remove("hidden");
          unlockBanner.textContent =
            "🎉 傳奇達成！成功擊敗車神 🇧🇷 Senna — 已永久解鎖隱藏賽道【澳門 東望洋賽道 (Macau Guia Circuit)】！";
        } else if (wonDuel) {
          unlockBanner.classList.remove("hidden");
          unlockBanner.textContent = "🏆 傳奇再現！你再次於澳門東望洋 1v1 單挑擊敗了車神 🇧🇷 Senna！";
        } else if (!this.save.unlockedTracks?.macau) {
          unlockBanner.classList.remove("hidden");
          unlockBanner.textContent =
            "🔒 尚未解鎖東望洋賽道 — 必須奪得第 1 名（擊敗 🇧🇷 Senna）方可永久解鎖！";
        }
      }

      document.getElementById("results-breakdown").innerHTML = `
        <div class="rb-row ${wonDuel ? "bonus" : "muted"}">
          <span>${
            wonDuel
              ? firstUnlock
                ? "🏆 傳奇對決首通大獎（擊敗 🇧🇷 Senna · 解鎖澳門東望洋）"
                : "🏆 傳奇對決重賽勝利獎金（擊敗 🇧🇷 Senna）"
              : "傳奇對決挑戰津貼（第 2 名 · 未達成解鎖條件）"
          }</span>
          <b>+${duelPrize.toLocaleString()} Cr</b>
        </div>
        <div class="rb-row ${lapBonus > 0 ? "bonus" : "muted"}">
          <span>${lapBonus > 0 ? "⚡ 東望洋個人最快圈速獎勵！" : "東望洋最快圈速獎勵"}</span>
          <b>${lapBonus > 0 ? `+${lapBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
        <div class="rb-row ${cleanBonus > 0 ? "bonus" : "muted"}">
          <span>${cleanBonus > 0 ? "✨ 東望洋零擦撞完美勝利獎勵！" : `零碰撞獎勵（本場擦撞 ${this.playerCar.collisionCount} 次）`}</span>
          <b>${cleanBonus > 0 ? `+${cleanBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
      `;
      document.getElementById("results-reward").textContent =
        `總獲得 +${reward.toLocaleString()} Cr ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`;
    } else {
      // Dynamic Grand Prix Prize Settlement (scaled by Difficulty × Laps × AI Count + Finishing Position)
      const prizeInfo = computeDynamicRacePrize(this.lapCount, this.aiTier, this.aiCount, pos);
      const posPrize = prizeInfo.posPrize;
      const lapBonus = wasNewBestLap ? 8000 : 0;
      const cleanBonus = this.playerCar.collisionCount === 0 ? 4000 : 0;
      reward = posPrize + lapBonus + cleanBonus;

      this.save.credits += reward;
      writeSave(this.save);

      const trophies = ["🏆 1ST PLACE — CHAMPION!", "🥈 2ND PLACE!", "🥉 3RD PLACE — PODIUM!"];
      finishTitle = trophies[pos - 1] || `🏁 FINISHED P${pos}`;
      document.getElementById("results-trophy").textContent = finishTitle;
      document.getElementById("results-track-title").textContent = `${this.trackInstance.def.zhName} — ${this.lapCount} LAPS (${prizeInfo.diffLabel})`;

      document.getElementById("results-breakdown").innerHTML = `
        <div class="rb-row"><span>基礎冠軍獎金基準 (3 LAPS · AMATEUR · 5 AI)</span><b>${prizeInfo.basePrize.toLocaleString()} Cr</b></div>
        <div class="rb-row"><span>賽事動態加成 (${prizeInfo.diffLabel} ${prizeInfo.diffMult.toFixed(2)}× · ${this.lapCount}圈 ${prizeInfo.lapMult.toFixed(2)}× · ${this.aiCount} AI ${prizeInfo.aiMult.toFixed(2)}×)</span><b>獎金池 ${prizeInfo.championPrize.toLocaleString()} Cr</b></div>
        <div class="rb-row"><span>完賽名次分配 (第 ${pos} 名 · ${Math.round(prizeInfo.posShare * 100)}%)</span><b>+${posPrize.toLocaleString()} Cr</b></div>
        <div class="rb-row ${lapBonus > 0 ? "bonus" : "muted"}">
          <span>${lapBonus > 0 ? "⚡ 打破賽道個人最快圈速！" : "賽道最快圈速獎勵（未破紀錄）"}</span>
          <b>${lapBonus > 0 ? `+${lapBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
        <div class="rb-row ${cleanBonus > 0 ? "bonus" : "muted"}">
          <span>${cleanBonus > 0 ? "✨ 零碰撞乾淨完賽獎勵！" : `零碰撞獎勵（本場碰撞 ${this.playerCar.collisionCount} 次）`}</span>
          <b>${cleanBonus > 0 ? `+${cleanBonus.toLocaleString()} Cr` : "+0 Cr"}</b>
        </div>
      `;
      document.getElementById("results-reward").textContent = `總獲得 +${reward.toLocaleString()} Cr ｜ 最新餘額：${this.save.credits.toLocaleString()} Cr`;
    }

    const tbody = document.getElementById("results-tbody");
    tbody.innerHTML = "";
    this._checkTrophies();
    const pFlagPrefix = this.playerFlag ? `${this.playerFlag} ` : "";
    const pNameSafe = escapeHtml(this.playerName || "YOU");
    sorted.forEach((car, i) => {
      const tr = document.createElement("tr");
      if (car.isPlayer) tr.className = "player-row";
      const totalStr = car.finished ? formatTime(car.finishTime) : `+${Math.max(1, Math.round((this.playerCar.totalDistance - car.totalDistance) / 60))}s`;
      const nameHtml = car.isPlayer
        ? `★ ${pFlagPrefix}${pNameSafe} — ${car.def.zhName}`
        : car.isSenna
          ? `🇧🇷 Senna <small style="color:#8ea3c9">(${this._shortCarLabel(car.def)})</small>`
          : this.towerDisplay === "driver" && car.driver
            ? `${car.driver.flag} ${car.driver.name} <small style="color:#8ea3c9">(${this._shortCarLabel(car.def)})</small>`
            : car.def.zhName;
      tr.innerHTML = `
        <td>P${i + 1}</td>
        <td>${nameHtml}</td>
        <td>${Math.min(this.lapCount, car.lap)}/${this.lapCount}</td>
        <td>${totalStr}</td>
        <td>${formatTime(car.bestLapTime)}</td>
      `;
      tbody.appendChild(tr);
    });

    // Enter modern GT post-race victory cooldown camera before revealing Results modal!
    this.finishCinemaTimer = 0;
    this.playerCar.aiSkill = 0.72;
    const initAngle = this.playerCar.heading + 0.42;
    const initDist = this.trackInstance.def.hasHarbor ? 4.8 : 7.2;
    this.camPos = [
      this.playerCar.pos[0] + Math.sin(initAngle) * initDist,
      this.playerCar.pos[1] + 1.05,
      this.playerCar.pos[2] + Math.cos(initAngle) * initDist,
    ];
    this.camTarget = [this.playerCar.pos[0], this.playerCar.pos[1] + 0.68, this.playerCar.pos[2]];
    document.getElementById("cinema-pos-badge").textContent = finishTitle;
    document.getElementById("cinema-car-sub").textContent = `${this.playerCar.def.zhName} // VICTORY COOLDOWN`;
    this.state = "FINISH_CINEMA";
    this._showScreen("FINISH_CINEMA");
  }

  _showResultsModal() {
    this.audio.stopEngine();
    this.state = "RESULTS";
    this._showScreen("RESULTS");
  }

  _updateFinishCinema(dt, inResults = false) {
    this.raceTime += dt;
    this.finishCinemaTimer += dt;

    for (const car of this.cars) {
      const origSkill = car.aiSkill;
      if (car.isPlayer) car.aiSkill = 0.72;
      const input = computeAIInput(car, this.trackInstance, this.cars, dt);
      car.aiSkill = origSkill;
      stepCarPhysics(car, input, this.trackInstance, dt, this.raceTime, this.particles, this.cars);
    }

    resolveCarCollisions(this.cars);
    for (const car of this.cars) {
      enforceTrackBounds(car, this.trackInstance);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.pos[0] += p.vel[0] * dt;
        p.pos[1] += p.vel[1] * dt;
        p.pos[2] += p.vel[2] * dt;
        p.size = Math.min(0.55, p.size + dt * 0.22);
      }
    }

    if (!inResults) {
      this.audio.updateEngine(this.playerCar);
      if (this.finishCinemaTimer >= this.finishCinemaDuration) {
        this._showResultsModal();
      }
    }
  }

  _getStandings() {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalDistance - a.totalDistance;
    });
  }

  _getHoodCamMount(carDef) {
    if (carDef.isF12026 || carDef.isOpenWheel) return { y: 0.96, z: 0.72, roofY: 1.04 };
    switch (carDef.bodyStyle) {
      case "lemans_gt1":
      case "lemans_classic":
      case "xj220":
        return { y: 1.02, z: 0.68, roofY: 1.32 };
      case "wedge_mr":
      case "wedge_extreme":
      case "hyper_lm":
        return { y: 1.08, z: 0.66, roofY: 1.38 };
      case "viper":
        return { y: 1.18, z: 0.42, roofY: 1.46 };
      case "rally_sedan":
      case "hot_hatch":
        return { y: 1.28, z: 0.62, roofY: 1.60 };
      case "boxy_coupe":
        return { y: 1.24, z: 0.62, roofY: 1.54 };
      case "roadster_na":
        return { y: 1.12, z: 0.56, roofY: 1.32 };
      case "ae86_hatch":
        // Clear of raised pop-up headlights (top y~0.85, z~1.75) & windshield
        return { y: 1.20, z: 0.62, roofY: 1.50 };
      case "porsche_911":
        return { y: 1.20, z: 0.60, roofY: 1.52 };
      default:
        return { y: 1.22, z: 0.62, roofY: 1.54 };
    }
  }

  _shortCarLabel(carDef) {
    const map = {
      r34_gtr: "GT-R R34",
      r35_nismo: "GT-R R35",
      supra_a80: "SUPRA RZ",
      nsx_r: "NSX-R",
      rx7_fd: "RX-7 FD",
      subaru_22b: "22B STI",
      evo6_tme: "EVO VI",
      ae86_trueno: "AE86",
      porsche_gt3rs: "911 GT3RS",
      ferrari_f40: "F40",
      countach_qv: "COUNTACH",
      mclaren_f1_lm: "F1 LM",
      viper_gts: "VIPER GTS",
      ford_gt40: "GT40 MkII",
      toyota_gt_one: "GT-ONE",
      f1_2026_proto: "APEX-26",
      mazda_mx5_na: "MX-5 NA",
      honda_civic_ek9: "CIVIC EK9",
      lancia_delta_hf: "DELTA HF",
      bmw_m3_e30: "M3 E30",
      nissan_silvia_s15: "SILVIA S15",
      jaguar_xj220: "XJ220",
      pagani_zonda_c12: "ZONDA C12",
      ferrari_f8: "F8 TRIBUTO",
      mercedes_clk_gtr: "CLK GTR",
      mazda_787b: "787B",
      mclaren_mp4_4: "MP4/4",
      williams_fw14b: "FW14B",
      brawn_bgp001: "BGP 001",
      ferrari_f2007: "F2007",
    };
    return map[carDef.id] || carDef.name.slice(0, 9).toUpperCase();
  }

  _renderRace(isFinishCinema = false) {
    if (!this.trackInstance || !this.playerCar) return;
    const p = this.playerCar;
    const renderAlpha = !isFinishCinema && this.state === "RACING" ? (this._renderAlpha ?? 1.0) : 1.0;
    const pPose = this._getInterpolatedCarPose(p, renderAlpha);
    const fwd = [Math.sin(pPose.heading), 0, Math.cos(pPose.heading)];
    const sSample = this.trackInstance.spline.sampleAtS(pPose.trackS);
    const kbLook = normalizeKeybindings(this.keybindings || this.save?.settings?.keybindings).lookBack;
    const lookingBack =
      !isFinishCinema &&
      this.state === "RACING" &&
      !!(this.keys[kbLook] || this.touchState.lookBack || this.gamepadState?.lookBack);
    const hoodMount = this._getHoodCamMount(p.def);
    const inCockpitPOV = this.camMode === 3 && !isFinishCinema && !lookingBack;
    const playerCarIdx = CAR_DEFS.indexOf(p.def);
    const playerCockpit = inCockpitPOV ? this._getCockpitMeshes(playerCarIdx, p.colorIdx) : null;

    // Smooth camera heading & vertical slope with dt-independent exponential damping,
    // then place chase camera at a RIGID offset from interpolated pPose.pos so distance NEVER jitters!
    const camDt = Math.min(0.05, Math.max(0.001, this._lastFrameDt || FIXED_DT));
    const snapCam = lookingBack || this._wasLookingBack || this.camMode >= 2 || this.camHeading === undefined || !isFinite(this.camHeading);
    if (snapCam) {
      this.camHeading = pPose.heading;
      this.camSlopeY = sSample.tangent[1] || 0;
    } else {
      let hErr = pPose.heading - this.camHeading;
      while (hErr > Math.PI) hErr -= Math.PI * 2;
      while (hErr < -Math.PI) hErr += Math.PI * 2;
      const headBlend = 1 - Math.exp(-9.0 * camDt);
      const slopeBlend = 1 - Math.exp(-5.5 * camDt);
      this.camHeading += hErr * headBlend;
      this.camSlopeY = (this.camSlopeY || 0) + ((sSample.tangent[1] || 0) - (this.camSlopeY || 0)) * slopeBlend;
    }
    const camFwd = Vec3.norm([Math.sin(this.camHeading), (this.camSlopeY || 0) * 0.72, Math.cos(this.camHeading)]);

    // Smooth dt-independent G-force micro-dynamics for Cockpit POV (zero 1080p jitter)
    const gBlend = 1 - Math.exp(-10.0 * camDt);
    const targetCockpitPitch = Math.max(-0.045, Math.min(0.045, (pPose.bodyPitch || 0) * 0.72));
    const targetCockpitRoll = Math.max(-0.055, Math.min(0.055, (pPose.bodyRoll || 0) * 0.72));
    if (this.camMode !== 3 || lookingBack || isFinishCinema) {
      this.cockpitPitch = 0;
      this.cockpitRoll = 0;
    } else {
      this.cockpitPitch = (this.cockpitPitch || 0) + (targetCockpitPitch - (this.cockpitPitch || 0)) * gBlend;
      this.cockpitRoll = (this.cockpitRoll || 0) + (targetCockpitRoll - (this.cockpitRoll || 0)) * gBlend;
    }

    let desiredEye, desiredTarget, fov = 62, nearPlane = 0.28;
    if (isFinishCinema) {
      // Modern GT-style post-race hero shot: sweeping from front-three-quarter looking at the player's car!
      const t = this.finishCinemaTimer;
      const orbitAngle =
        pPose.heading +
        0.42 -
        (this.state === "RESULTS"
          ? 1.52 + (t - this.finishCinemaDuration) * 0.18
          : Math.min(1.52, t * 0.28));
      const camDist = this.trackInstance.def.hasHarbor ? 4.8 : Math.max(5.1, 7.2 - Math.min(2.0, t * 0.36));
      const camHeight = 1.05 + Math.min(0.85, t * 0.14);
      desiredEye = [
        pPose.pos[0] + Math.sin(orbitAngle) * camDist,
        pPose.pos[1] + camHeight,
        pPose.pos[2] + Math.cos(orbitAngle) * camDist,
      ];
      desiredTarget = [pPose.pos[0], pPose.pos[1] + 0.68, pPose.pos[2]];
      fov = 48;
      // Lock directly to the smooth orbiting offset around the moving car so high speed never causes lag behind the car
      this.camPos = desiredEye;
      this.camTarget = desiredTarget;
    } else if (lookingBack) {
      // Rearview / Look Back camera (instant snap, clear of car roof/wing)
      if (this.camMode >= 2) {
        const ry = hoodMount.roofY + 0.34;
        desiredEye = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, -0.35), [0, ry, 0]));
        desiredTarget = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, -26), [0, ry - 0.25 - sSample.tangent[1] * 8, 0]));
        fov = 72;
      } else {
        desiredEye = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, 5.8), [0, 2.25, 0]));
        desiredTarget = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, -12.0), [0, 0.9, 0]));
        fov = 66;
      }
    } else if (this.camMode === 0) {
      // Chase Near (Classic GT — rigid slope-aligned distance, smooth trailing heading!)
      desiredEye = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(camFwd, -6.6), [0, 2.28, 0]));
      desiredTarget = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(camFwd, 6.0), [0, 0.95, 0]));
      fov = 64 + Math.min(12, Math.abs(pPose.speed) * 0.12);
    } else if (this.camMode === 1) {
      // Chase Far (rigid slope-aligned distance so uphills never detach the car visually!)
      desiredEye = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(camFwd, -9.4), [0, 3.15, 0]));
      desiredTarget = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(camFwd, 7.5), [0, 1.05, 0]));
      fov = 66;
    } else if (this.camMode === 2) {
      // Hood Cam: per-car cowl height & hard lock so high speed never lags into cabin/windshield/headlights
      const hy = hoodMount.y;
      const hzCam = hoodMount.z;
      desiredEye = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, hzCam), [0, hy, 0]));
      desiredTarget = Vec3.add(pPose.pos, Vec3.add(Vec3.scale(fwd, 24), [0, hy - 0.16 + sSample.tangent[1] * 8, 0]));
      fov = 72;
    } else {
      // REAL 3D COCKPIT / DRIVER POV: seated inside the 3D cockpit geometry with smooth 120Hz G-force micro-dynamics
      const hX = Math.sin(pPose.heading);
      const hZ = Math.cos(pPose.heading);
      const slopeAlongH = -(hX * sSample.up[0] + hZ * sSample.up[2]) / Math.max(0.25, sSample.up[1]);
      const pFwd = Vec3.norm([hX, slopeAlongH, hZ]);
      const pLeft = Vec3.norm(Vec3.cross(sSample.up, pFwd)); // matches car-local +X!
      const pUp = Vec3.norm(Vec3.cross(pFwd, pLeft));

      const ep = playerCockpit.eyePos;
      const lx = ep[0] + this.cockpitRoll * 0.34;
      const ly = ep[1] - this.cockpitPitch * 0.20;
      const lz = ep[2];
      desiredEye = Vec3.add(
        pPose.pos,
        Vec3.add(
          Vec3.scale(pFwd, lz),
          Vec3.add(Vec3.scale(pUp, ly), Vec3.scale(pLeft, lx))
        )
      );
      desiredTarget = Vec3.add(
        desiredEye,
        Vec3.add(
          Vec3.scale(pFwd, 24.0),
          Vec3.add(
            Vec3.scale(pUp, -0.58 - this.cockpitPitch * 2.1),
            Vec3.scale(pLeft, -this.cockpitRoll * 0.85)
          )
        )
      );
      fov = playerCockpit.fov + Math.min(5, Math.abs(pPose.speed) * 0.045);
      nearPlane = 0.08;
    }

    if (!isFinishCinema) {
      this.camPos = desiredEye;
      this.camTarget = desiredTarget;
    }
    this._wasLookingBack = lookingBack;

    const baseTheme = this.trackInstance.def.theme;
    const activeTheme = sSample.tunnel
      ? {
          ...baseTheme,
          fogColor: [0.18, 0.20, 0.25],
          fogStart: 85,
          fogEnd: 340,
        }
      : baseTheme;

    // Precompute interpolated car transforms once for optional 2-Cascade CSM pass & main scene pass
    const carRenderItems = this.cars.map((car) => {
      const pose = car.isPlayer ? pPose : this._getInterpolatedCarPose(car, renderAlpha);
      const cs = this.trackInstance.spline.sampleAtS(pose.trackS);
      const hX = Math.sin(pose.heading);
      const hZ = Math.cos(pose.heading);
      const slopeAlongHeading = -(hX * cs.up[0] + hZ * cs.up[2]) / Math.max(0.25, cs.up[1]);
      const cFwd = Vec3.norm([hX, slopeAlongHeading, hZ]);
      const cRight = Vec3.norm(Vec3.cross(cs.up, cFwd));
      const cUp = Vec3.norm(Vec3.cross(cFwd, cRight));

      const baseMat = Mat4.fromBasisPos(cRight, cUp, cFwd, pose.pos);
      let bodyMat = Mat4.multiply(baseMat, Mat4.rotateZ(pose.bodyRoll));
      bodyMat = Mat4.multiply(bodyMat, Mat4.rotateX(pose.bodyPitch));
      const carIdx = CAR_DEFS.indexOf(car.def);
      const meshes = this._getCarMeshes(carIdx, car.colorIdx);
      return { car, pose, baseMat, bodyMat, meshes };
    });

    // Optional 2-Cascade Shadow Map (CSM) depth pass (0 overhead when disabled)
    if (this.renderer.fxShadows && !sSample.tunnel) {
      const sunDir = activeTheme.sunDir || [0.5, 0.85, 0.3];
      const camFwdFlat = Vec3.norm([this.camTarget[0] - this.camPos[0], 0, this.camTarget[2] - this.camPos[2]]);
      const c0Center = [pPose.pos[0] + camFwdFlat[0] * 6.0, pPose.pos[1], pPose.pos[2] + camFwdFlat[2] * 6.0];
      const c1Center = [pPose.pos[0] + camFwdFlat[0] * 48.0, pPose.pos[1], pPose.pos[2] + camFwdFlat[2] * 48.0];

      const lightVP0 = this.renderer.computeCascadeLightVP(sunDir, c0Center, 24.0, 170.0);
      this.renderer.beginShadowPass(0, lightVP0);
      this._drawTrackGeometry({ shadow: true, refPos: c0Center, maxDist: 45.0 });
      // Grounded soft contact shadows directly beneath every car's tires & floor (eliminates floating illusion on uphills/shadows!)
    this.renderer.drawContactShadows(
      carRenderItems.map((item) => ({
        baseMat: item.baseMat,
        halfW: item.car.def.isOpenWheel ? 1.18 : 1.12,
        halfL: item.car.def.isOpenWheel ? 2.55 : 2.35,
        alpha: 0.62,
      }))
    );

    for (const item of carRenderItems) {
        const dx = item.pose.pos[0] - c0Center[0];
        const dz = item.pose.pos[2] - c0Center[2];
        if (dx * dx + dz * dz < 34 * 34) {
          this._drawCarShadowModel(item.meshes, item.bodyMat, item.car.activeWingOpen);
        }
      }

      const lightVP1 = this.renderer.computeCascadeLightVP(sunDir, c1Center, 115.0, 260.0);
      this.renderer.beginShadowPass(1, lightVP1);
      this._drawTrackGeometry({ shadow: true, refPos: c1Center, maxDist: 165.0 });
      // Grounded soft contact shadows directly beneath every car's tires & floor (eliminates floating illusion on uphills/shadows!)
    this.renderer.drawContactShadows(
      carRenderItems.map((item) => ({
        baseMat: item.baseMat,
        halfW: item.car.def.isOpenWheel ? 1.18 : 1.12,
        halfL: item.car.def.isOpenWheel ? 2.55 : 2.35,
        alpha: 0.62,
      }))
    );

    for (const item of carRenderItems) {
        const dx = item.pose.pos[0] - c1Center[0];
        const dz = item.pose.pos[2] - c1Center[2];
        if (dx * dx + dz * dz < 145 * 145) {
          this._drawCarShadowModel(item.meshes, item.bodyMat, item.car.activeWingOpen);
        }
      }
      this.renderer.endShadowPass();
    }

    this.renderer.beginFrame(activeTheme, this.camPos, this.camTarget, fov, this.raceTime || 0, nearPlane);
    this._drawTrackGeometry({ shadow: false, refPos: this.camPos, maxDist: (activeTheme.fogEnd || 1100) + 220 });
    if (this.trackInstance.animatedWheel && this.trackInstance.animatedWheel.mesh) {
      const aw = this.trackInstance.animatedWheel;
      const wMat = Mat4.multiply(
        Mat4.translation(aw.pos[0], aw.pos[1], aw.pos[2]),
        Mat4.rotateZ((this.raceTime || 0) * aw.speed)
      );
      this.renderer.drawMesh(aw.mesh, wMat);
    }
    if (this.assistLineMode === "both" && this.trackInstance.racingLineMesh) {
      this.renderer.drawMesh(this.trackInstance.racingLineMesh, Mat4.identity(), true);
    }
    if ((this.assistLineMode === "both" || this.assistLineMode === "braking") && this.trackInstance.brakingZoneMesh) {
      this.renderer.drawMesh(this.trackInstance.brakingZoneMesh, Mat4.identity(), true);
    }
    if (this.trackInstance.tunnelLightsMesh && this.trackInstance.tunnelLightsMesh.vertexCount > 0) {
      this.renderer.drawMesh(this.trackInstance.tunnelLightsMesh, Mat4.identity(), true);
    }
    if (this.trackInstance.gantryLights) {
      const glLights = this.trackInstance.gantryLights;
      const showGreen = this.raceStarted && this.bannerTimer > 0 && this.raceTime < 1.2;
      const litRed = !this.raceStarted && this.state === "RACING" ? this._lastLightCount : 0;
      glLights.podMatrices.forEach((pm, idx) => {
        if (showGreen) {
          this.renderer.drawMesh(glLights.podGreenMesh, pm, true);
        } else if (idx < litRed) {
          this.renderer.drawMesh(glLights.podRedMesh, pm, true);
        } else {
          this.renderer.drawMesh(glLights.podOffMesh, pm, false);
        }
      });
    }
    if (this.raceMode === "LICENSE" && this.licenseGateMesh) {
      this.renderer.drawMesh(this.licenseGateMesh, Mat4.identity());
    } else if (this.raceMode === "MISSION" && this.missionGateMesh) {
      this.renderer.drawMesh(this.missionGateMesh, Mat4.identity());
    }

    // Grounded soft contact shadows directly beneath every car's tires & floor (eliminates floating illusion on uphills/shadows!)
    this.renderer.drawContactShadows(
      carRenderItems.map((item) => ({
        baseMat: item.baseMat,
        halfW: item.car.def.isOpenWheel ? 1.18 : 1.12,
        halfL: item.car.def.isOpenWheel ? 2.55 : 2.35,
        alpha: 0.62,
      }))
    );

    for (const item of carRenderItems) {
      const { car, pose, baseMat, bodyMat, meshes } = item;
      if (car.isPlayer && inCockpitPOV && playerCockpit) {
        this._draw3DCockpitCar(car, pose, baseMat, bodyMat, meshes, playerCockpit);
      } else {
        this._drawCarModel(
          car.def,
          meshes,
          bodyMat,
          pose.steerAngle,
          pose.wheelSpin,
          car.braking,
          car.activeWingOpen,
          baseMat,
          !!car.isPlayer
        );
      }
    }

    // Render translucent cyan-blue Time Trial Ghost Car (zero collision, depthWrite: false)
    const ghostTagEl = document.getElementById("ghost-world-tag");
    let showGhostTag = false;
    if (
      this.raceMode === "TIME_TRIAL" &&
      this.ghostEnabled &&
      this._activeGhost &&
      this.raceStarted &&
      this.state === "RACING"
    ) {
      const gPose = sampleGhostPose(this._activeGhost, this.playerCar.currentLapTime || 0);
      if (gPose) {
        const gCarDef = CAR_DEFS.find((c) => c.id === this._activeGhost.carId) || this.playerCar.def;
        const gMeshes = this._getCarMeshes(gCarDef, 0);
        const gMat = Mat4.multiply(
          Mat4.translation(gPose.pos[0], gPose.pos[1], gPose.pos[2]),
          Mat4.rotateY(gPose.yaw)
        );
        const gSpin = (gPose.dist || 0) * 3.1;
        this._drawCarModel(gCarDef, gMeshes, gMat, 0, gSpin, false, 0, gMat, false, { alpha: 0.42, ghost: true });
        if (ghostTagEl && !isFinishCinema) {
          const proj = Mat4.projectToUV(
            [gPose.pos[0], gPose.pos[1] + 1.55, gPose.pos[2]],
            this.renderer.proj,
            this.renderer.view
          );
          if (proj.inFront && proj.u >= 0.04 && proj.u <= 0.96 && proj.v >= 0.06 && proj.v <= 0.94) {
            ghostTagEl.style.left = `${(proj.u * 100).toFixed(2)}%`;
            ghostTagEl.style.top = `${((1 - proj.v) * 100).toFixed(2)}%`;
            const label =
              this._activeGhost.source === "code"
                ? this._activeGhost.playerName || "CHALLENGER"
                : "PB GHOST";
            ghostTagEl.textContent = `👻 ${label}`;
            showGhostTag = true;
          }
        }
      }
    }
    if (ghostTagEl) ghostTagEl.classList.toggle("hidden", !showGhostTag);

    // Translucent FIA Catch Fencing pass (drawn double-sided after opaque scene & cars for clean wire transparency!)
    if (this.trackInstance.fenceChunks && this.trackInstance.fenceChunks.length > 0) {
      this._drawChunkList(this.trackInstance.fenceChunks, this.camPos, (activeTheme.fogEnd || 1100) + 160, false, {
        alpha: 0.94,
        doubleSided: true,
      });
    } else if (this.trackInstance.fenceMesh && this.trackInstance.fenceMesh.vertexCount > 0) {
      this.renderer.drawMesh(this.trackInstance.fenceMesh, Mat4.identity(), false, {
        alpha: 0.94,
        doubleSided: true,
      });
    }

    this.renderer.drawParticles(this.particles);

    // Compute lightweight screen-space Post-FX parameters (Per-Object Speed Blur, God Rays)
    const postFx = { timeSec: this.raceTime || 0, speedBlur: 0, sunVisible: 0 };

    if (this.renderer.fxMotionBlur && !isFinishCinema && this.state === "RACING") {
      const spd = Math.abs(pPose.speed || 0);
      postFx.speedBlur = Math.max(0, Math.min(1, (spd - 38) / 56));
    }

    if (this.renderer.fxGodRays && !sSample.tunnel) {
      const sunDir = Vec3.norm(activeTheme.sunDir || [0.5, 0.85, 0.3]);
      const camDir = Vec3.norm(Vec3.sub(this.camTarget, this.camPos));
      const facingSun = Vec3.dot(camDir, sunDir);
      if (facingSun > 0.12) {
        const sunWorld = Vec3.add(this.camPos, Vec3.scale(sunDir, 800));
        const sp = Mat4.projectToUV(sunWorld, this.renderer.proj, this.renderer.view);
        if (sp.inFront) {
          const lowSunBoost = 0.72 + Math.max(0, 1.0 - sunDir[1] * 1.45) * 0.68;
          postFx.sunScreenPos = [sp.u, sp.v];
          postFx.sunVisible = Math.min(1.0, ((facingSun - 0.12) / 0.75) * lowSunBoost);
          const isTwilight = (activeTheme.skyTop?.[2] ?? 0.6) < 0.36;
          postFx.sunColor = isTwilight ? [1.0, 0.68, 0.38] : [1.0, 0.93, 0.76];
        }
      }
    }

    this.renderer.endFrame(postFx);
    const hudEl = document.getElementById("hud");
    if (hudEl) hudEl.classList.toggle("cockpit-active", inCockpitPOV && (this.state === "RACING" || this.state === "PAUSED"));
  }

  _drawChunkList(chunks, refPos, maxDist, shadow = false, opts = null) {
    const idMat = Mat4.identity();
    const rx = refPos[0];
    const rz = refPos[2];
    const fdx = (this.camTarget?.[0] || 0) - (this.camPos?.[0] || 0);
    const fdz = (this.camTarget?.[2] || 0) - (this.camPos?.[2] || 0);
    const fl = Math.hypot(fdx, fdz) || 1;
    const fx = fdx / fl;
    const fz = fdz / fl;
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      const dx = ch.cx - rx;
      const dz = ch.cz - rz;
      const dist = Math.hypot(dx, dz);
      if (dist - ch.radius > maxDist) continue;
      // Frustum behind-camera culling (skip distant chunks fully behind camera!)
      if (!shadow && dist > ch.radius + 95) {
        const fwdProj = dx * fx + dz * fz;
        if (fwdProj < -(ch.radius + 70)) continue;
      }
      if (shadow) this.renderer.drawShadowMesh(ch.mesh, idMat);
      else this.renderer.drawMesh(ch.mesh, idMat, false, opts);
    }
  }

  _drawTrackGeometry({ shadow = false, refPos = this.camPos, maxDist = 1350 } = {}) {
    const ti = this.trackInstance;
    if (!ti) return;
    if (ti.chunks && ti.chunks.length > 0) {
      this._drawChunkList(ti.chunks, refPos, maxDist, shadow, null);
    } else if (ti.mesh) {
      if (shadow) this.renderer.drawShadowMesh(ti.mesh, Mat4.identity());
      else this.renderer.drawMesh(ti.mesh, Mat4.identity());
    }
  }

  _draw3DCockpitCar(car, pose, baseMat, bodyMat, meshes, cockpit) {
    const bodyOpts = { isCar: true, isPlayerCar: true };
    const partOpts = { isCar: false, isPlayerCar: true };
    const assets = this.cockpitDisplayAssets;

    // 1. Real 3D forward cockpit chassis (open tub + nose/hood + suspension/A-pillars + mirrors)
    this.renderer.drawMesh(cockpit.chassis, bodyMat, false, bodyOpts);

    // 2. For F1 / Open-Wheel: render the car's real 3D front wheels spinning & steering at the ends of the wishbones!
    if (cockpit.isF1) {
      for (const [wx, wy, wz, isFront] of meshes.wheelPositions) {
        if (!isFront) continue;
        let wm = Mat4.multiply(baseMat, Mat4.translation(wx, wy, wz));
        if (Math.abs(pose.steerAngle) > 0.001) {
          wm = Mat4.multiply(wm, Mat4.rotateY(pose.steerAngle));
        }
        wm = Mat4.multiply(wm, Mat4.rotateX(pose.wheelSpin));
        this.renderer.drawMesh(meshes.wheel, wm, false, partOpts);
      }
    }

    // 3. Real 3D rotating steering wheel mounted at cockpit.wheelPos
    const wp = cockpit.wheelPos;
    let wheelMat = Mat4.multiply(bodyMat, Mat4.translation(wp[0], wp[1], wp[2]));
    wheelMat = Mat4.multiply(wheelMat, Mat4.rotateX(cockpit.wheelTilt));
    wheelMat = Mat4.multiply(wheelMat, Mat4.rotateZ(-(pose.steerAngle || 0) * cockpit.steerGain));
    this.renderer.drawMesh(cockpit.wheel, wheelMat, false, partOpts);

    // 4. Live 3D cockpit telemetry (3D LEDs + 3D 7-segment Gear & Speed on F1 wheel; shift LED on GT dash)
    const redline = car.def.redlineRPM || 8500;
    const rpmFrac = Math.max(0, Math.min(1, (car.rpm || 1200) / redline));

    if (cockpit.isF1 && assets) {
      // 15 tiny 3D shift LEDs along the top brow of the F1 wheel (x from +0.068 left to -0.068 right)
      const ledCount = 15;
      const flash = rpmFrac > 0.94 && Math.floor((this.raceTime || 0) * 16) % 2 === 0;
      for (let i = 0; i < ledCount; i++) {
        const lx = 0.068 - (i / (ledCount - 1)) * 0.136;
        const threshold = 0.52 + (i / ledCount) * 0.44;
        let ledMesh = assets.ledOff;
        if (rpmFrac >= threshold) {
          if (flash) ledMesh = assets.ledWhite;
          else if (i < 5) ledMesh = assets.ledGreen;
          else if (i < 10) ledMesh = assets.ledRed;
          else ledMesh = assets.ledCyan;
        }
        const lm = Mat4.multiply(wheelMat, Mat4.translation(lx, 0.064, -0.0155));
        this.renderer.drawMesh(ledMesh, lm, true, partOpts);
      }

      // 3D 7-segment Gear indicator on the left side of the wheel LCD (+X is screen left)
      const gearChar = car.gear === -1 ? "R" : car.gear === 0 ? "N" : String(Math.min(9, Math.max(1, car.gear || 1)));
      const gearSet = rpmFrac > 0.92 ? assets.digitsRed : assets.digitsCyan;
      const gearMesh = gearSet[gearChar] || gearSet["1"];
      if (gearMesh) {
        const gm = Mat4.multiply(
          wheelMat,
          Mat4.multiply(Mat4.translation(0.030, 0.008, -0.0168), Mat4.scale(1.32, 1.32, 1.0))
        );
        this.renderer.drawMesh(gearMesh, gm, true, partOpts);
      }

      // 3D 7-segment 3-digit KM/H speed on the right side of the wheel LCD
      const spdStr = String(Math.min(999, Math.round(Math.abs(pose.speed || 0) * 3.6))).padStart(3, "0");
      for (let d = 0; d < 3; d++) {
        const dMesh = assets.digitsWhite[spdStr[d]];
        if (!dMesh) continue;
        const dx = 0.000 - d * 0.0165;
        const dm = Mat4.multiply(
          wheelMat,
          Mat4.multiply(Mat4.translation(dx, 0.010, -0.0168), Mat4.scale(0.82, 0.82, 1.0))
        );
        this.renderer.drawMesh(dMesh, dm, true, partOpts);
      }

      // 3D ERS / RPM bar along bottom of LCD
      const barFrac = car.def.isF12026 ? Math.max(0.02, Math.min(1, car.ersCharge ?? 1)) : Math.max(0.02, rpmFrac);
      const bgM = Mat4.multiply(wheelMat, Mat4.translation(0, -0.0155, -0.0162));
      this.renderer.drawMesh(assets.barBg, bgM, true, partOpts);
      const fillMesh = car.def.isF12026 && car.momActive ? assets.barOrange : assets.barCyan;
      const fillX = (1 - barFrac) * 0.044; // anchor left edge (+X)
      const fillM = Mat4.multiply(
        wheelMat,
        Mat4.multiply(Mat4.translation(fillX, -0.0155, -0.0170), Mat4.scale(barFrac, 1, 1))
      );
      this.renderer.drawMesh(fillMesh, fillM, true, partOpts);
    } else if (!cockpit.isF1 && assets && cockpit.shiftLedPos && rpmFrac > 0.86) {
      // GT dashboard 3D shift-light LED above gauge binnacle
      const blink = rpmFrac < 0.94 || Math.floor((this.raceTime || 0) * 14) % 2 === 0;
      if (blink) {
        const slp = cockpit.shiftLedPos;
        const slm = Mat4.multiply(bodyMat, Mat4.translation(slp[0], slp[1], slp[2]));
        this.renderer.drawMesh(rpmFrac > 0.94 ? assets.ledRed : assets.ledYellow, slm, true, partOpts);
      }
    }

    // 5. Modern F1 3D Halo: solid upper hoop + configurable center pillar (transparent / hidden / solid)
    if (cockpit.hasHalo) {
      if (cockpit.haloRing) {
        this.renderer.drawMesh(cockpit.haloRing, bodyMat, false, bodyOpts);
      }
      if (cockpit.haloPillar && this.haloMode !== "hidden") {
        const pillarAlpha = this.haloMode === "solid" ? 1.0 : 0.28;
        this.renderer.drawMesh(cockpit.haloPillar, bodyMat, false, {
          isCar: true,
          isPlayerCar: true,
          alpha: pillarAlpha,
        });
      }
    }
  }

  _updateHUD() {
    const p = this.playerCar;
    const standings = this._getStandings();
    const pos = standings.indexOf(p) + 1;

    document.getElementById("hud-pos").textContent = pos;
    let lapText = `${Math.min(this.lapCount, p.lap)}/${this.lapCount}`;
    let lapTimeDisp = p.currentLapTime;
    let bestTimeDisp = p.bestLapTime;
    if (this.raceMode === "TIME_TRIAL") {
      lapText = `${p.lap} / ∞`;
    } else if (this.raceMode === "LICENSE" && this.activeLicenseTest) {
      lapText = this.activeLicenseTest.code;
      lapTimeDisp = this.activeLicenseTest.type === "FULL_LAP" ? p.currentLapTime : this.raceTime;
      const savedBest = this.save.licenses[this.activeLicenseTest.id]?.bestTime;
      bestTimeDisp = savedBest !== null && savedBest !== undefined ? savedBest : this.activeLicenseTest.gold;
    } else if (this.raceMode === "MISSION" && this.activeMission) {
      const g = this.missionGeometry;
      lapText = g && g.isLapBased ? `${this.activeMission.code} · ${Math.min(g.laps, p.lap)}/${g.laps}` : this.activeMission.code;
      lapTimeDisp = g && g.isLapBased && g.laps === 1 ? p.currentLapTime : this.raceTime;
      const savedBest = this.save.missions[this.activeMission.id]?.bestValue;
      bestTimeDisp =
        this.activeMission.metric === "time"
          ? savedBest !== null && savedBest !== undefined
            ? savedBest
            : this.activeMission.gold
          : Infinity;
    }
    document.getElementById("hud-lap").textContent = lapText;
    document.getElementById("hud-lap-time").textContent = formatTime(lapTimeDisp);
    document.getElementById("hud-best-time").textContent = formatTime(bestTimeDisp);

    // Live Time Trial Ghost Delta Time (-0.24s green ahead / +0.31s red behind)
    const gRow = document.getElementById("hud-ghost-delta-row");
    const gVal = document.getElementById("hud-ghost-delta");
    if (gRow && gVal) {
      if (this.raceMode === "TIME_TRIAL" && this.ghostEnabled && this._activeGhost && this.raceStarted) {
        const delta = computeGhostDelta(this._activeGhost, p.currentLapTime || 0, this._ghostLapDist);
        if (delta !== null && Number.isFinite(delta)) {
          const sign = delta <= 0 ? "-" : "+";
          gVal.textContent = `${sign}${Math.abs(delta).toFixed(2)}s`;
          gVal.className = delta <= 0 ? "ahead" : "behind";
          gRow.classList.remove("hidden");
        } else {
          gRow.classList.add("hidden");
        }
      } else {
        gRow.classList.add("hidden");
      }
    }

    if (this.raceMode === "SENNA_DUEL") {
      this._updateSennaDuelHUD(pos);
    }

    // GT7-style Live Position & Gap Timing Tower (replaces legacy single DIFF line)
    this._updateTimingTower(standings, pos);

    if (p.def.isF12026) {
      const pill = document.getElementById("aero-pill");
      if (p.momActive) {
        pill.textContent = "⚡ MOM 350kW OVERRIDE BOOST!";
        pill.classList.add("mom");
        if (Math.abs(p.speed || 0) * 3.6 >= 350 && !this.save.stats?.mom350Achieved) {
          this._ensureStats().mom350Achieved = true;
          writeSave(this.save);
          this._checkTrophies();
        }
      } else {
        pill.textContent = p.aeroMode === "X" ? "ACTIVE AERO: X-MODE (LOW DRAG)" : "ACTIVE AERO: Z-MODE (DOWNFORCE)";
        pill.classList.remove("mom");
      }
    }

    this._drawMinimap();
    this._drawTacho(p);
  }

  _updateTimingTower(standings, playerPos) {
    const tower = document.getElementById("hud-timing-tower");
    if (!tower) return;
    if (
      (this.raceMode !== "GRAND_PRIX" &&
        this.raceMode !== "MISSION" &&
        this.raceMode !== "SENNA_DUEL" &&
        this.raceMode !== "CAFE_CHAMP") ||
      standings.length <= 1
    ) {
      tower.classList.add("hidden");
      return;
    }
    tower.classList.remove("hidden");

    const now = performance.now();
    if (this._lastTowerRender && now - this._lastTowerRender < 110 && this._lastTowerPos === playerPos) {
      return;
    }
    this._lastTowerRender = now;
    this._lastTowerPos = playerPos;

    const compact = (window.innerHeight || 800) <= 520;
    const maxRows = compact ? 5 : Math.min(10, standings.length);
    const leader = standings[0];
    const refSpeed = Math.max(24, Math.abs(leader.speed) * 0.65 + (leader.def.physics?.topSpeedMs || 70) * 0.35);

    const indices = [];
    for (let i = 0; i < Math.min(maxRows, standings.length); i++) indices.push(i);
    const pIdx = playerPos - 1;
    if (pIdx >= maxRows && pIdx < standings.length) {
      indices[indices.length - 1] = pIdx;
    }

    let html = "";
    for (let k = 0; k < indices.length; k++) {
      const idx = indices[k];
      const car = standings[idx];
      const rank = idx + 1;
      const isPlayer = car.isPlayer;
      const pFlagPrefix = this.playerFlag ? `${this.playerFlag} ` : "";
      const pNameSafe = escapeHtml(this.playerName || "YOU");
      const label = isPlayer
        ? this.towerDisplay === "driver"
          ? `${pFlagPrefix}${pNameSafe}`
          : `${pNameSafe} · ${this._shortCarLabel(car.def)}`
        : car.isSenna
          ? "🇧🇷 Senna"
          : this.towerDisplay === "driver" && car.driver
            ? `${car.driver.flag} ${car.driver.name}`
            : this._shortCarLabel(car.def);
      let gapText = "LEADER";
      let gapCls = "gt-gap-leader";
      if (idx > 0) {
        if (!this.raceStarted) {
          gapText = "--.--";
          gapCls = "gt-gap-wait";
        } else {
          const gapSec = Math.max(0.01, (leader.totalDistance - car.totalDistance) / refSpeed);
          gapText = gapSec >= 60 ? `+${Math.floor(gapSec / 60)}:${String(Math.floor(gapSec % 60)).padStart(2, "0")}` : `+${gapSec.toFixed(2)}s`;
          gapCls = isPlayer ? "gt-gap-you" : "gt-gap";
        }
      }
      html += `<div class="gt-row${isPlayer ? " is-player" : ""}${rank === 1 ? " is-leader" : ""}"><span class="gt-pos">${rank}</span><span class="gt-name">${label}</span><span class="${gapCls}">${gapText}</span></div>`;
    }
    tower.innerHTML = html;
  }

  _syncHudCanvasDPR(canvas, ctx, logicalW, logicalH) {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || logicalW;
    const ch = canvas.clientHeight || logicalH;
    const pw = Math.max(logicalW, Math.round(cw * dpr));
    const ph = Math.max(logicalH, Math.round(ch * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(pw / logicalW, 0, 0, ph / logicalH, 0, 0);
  }

  _handleViewportResize() {
    this.renderer?.resizeCanvas?.();
    this._syncHudCanvasDPR(this.minimapCanvas, this.minimapCtx, 142, 142);
    this._syncHudCanvasDPR(this.tachoCanvas, this.tachoCtx, 300, 214);
    this._syncTouchVisibility();
    if (this._tutActive) this._updateTutorialSpotlight();
    this._staticFrameDirty = true;
  }

  _drawMinimap() {
    const ctx = this.minimapCtx;
    const w = 142;
    const h = 142;
    this._syncHudCanvasDPR(this.minimapCanvas, ctx, w, h);
    ctx.clearRect(0, 0, w, h);

    const spline = this.trackInstance.spline;
    const b = spline.bounds;
    const bw = b.maxX - b.minX || 1;
    const bh = b.maxZ - b.minZ || 1;
    const pad = 14;
    const scale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
    const ox = (w - bw * scale) * 0.5 - b.minX * scale;
    const oy = (h - bh * scale) * 0.5 - b.minZ * scale;

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < spline.samples.length; i += 3) {
      const sp = spline.samples[i].pos;
      const x = sp[0] * scale + ox;
      const y = sp[2] * scale + oy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = "#0a1224";
    ctx.lineWidth = 5.4;
    ctx.stroke();
    ctx.strokeStyle = "#5282cc";
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Re-stroke figure-8 overpass bridge cleanly over underpass (Suzuka)
    let inBridge = false;
    ctx.beginPath();
    for (let i = 0; i < spline.samples.length; i += 2) {
      const s = spline.samples[i];
      if (s.bridge) {
        const x = s.pos[0] * scale + ox;
        const y = s.pos[2] * scale + oy;
        if (!inBridge) {
          ctx.moveTo(x, y);
          inBridge = true;
        } else {
          ctx.lineTo(x, y);
        }
      } else {
        inBridge = false;
      }
    }
    if (inBridge || spline.samples.some((s) => s.bridge)) {
      ctx.strokeStyle = "#080e1c";
      ctx.lineWidth = 5.8;
      ctx.stroke();
      ctx.strokeStyle = "#88c8ff";
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    // Start line marker
    const s0 = spline.samples[0].pos;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s0[0] * scale + ox - 3, s0[2] * scale + oy - 3, 6, 6);

    // Cars (Blue = Player, Red = Opponents)
    for (const car of this.cars) {
      if (car.isPlayer) continue;
      const cx = car.pos[0] * scale + ox;
      const cy = car.pos[2] * scale + oy;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ff3d47";
      ctx.fill();
      ctx.strokeStyle = "#090c14";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (this.playerCar) {
      const px = this.playerCar.pos[0] * scale + ox;
      const py = this.playerCar.pos[2] * scale + oy;
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = "#38b6ff";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  _drawTacho(car) {
    const ctx = this.tachoCtx;
    const w = 300;
    const h = 214;
    this._syncHudCanvasDPR(this.tachoCanvas, ctx, w, h);
    ctx.clearRect(0, 0, w, h);

    // Translucent GT Cluster Backing Plate (CSS handles responsive placement & safe-area offsets)
    ctx.fillStyle = "rgba(8, 13, 24, 0.86)";
    ctx.strokeStyle = "#3f5887";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(4, 4, w - 8, h - 8, 14);
    } else {
      ctx.rect(4, 4, w - 8, h - 8);
    }
    ctx.fill();
    ctx.stroke();

    const cx = 104;
    const cy = 110;
    const r = 82;

    // Dial Inner Ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(12, 18, 34, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "#2b3e63";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.15;
    const spanA = endA - startA;
    const maxTickK = Math.max(7, Math.ceil(car.def.redlineRPM / 1000));
    const maxDialRPM = maxTickK * 1000;
    const rpmFrac = Math.max(0, Math.min(1.02, car.rpm / maxDialRPM));
    const redlineFrac = Math.min(0.95, (car.def.redlineRPM * 0.86) / maxDialRPM);

    // Track Arc
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, startA, endA);
    ctx.strokeStyle = "#202d48";
    ctx.lineWidth = 9;
    ctx.stroke();

    // Redline Band
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, startA + spanA * redlineFrac, endA);
    ctx.strokeStyle = "#d9222b";
    ctx.lineWidth = 9;
    ctx.stroke();

    // Active RPM Arc
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, startA, startA + spanA * Math.min(1, rpmFrac));
    ctx.strokeStyle = rpmFrac >= redlineFrac ? "#ff4752" : "#38e4ff";
    ctx.lineWidth = 9;
    ctx.stroke();

    // Radial Ticks & Scale Numbers (x1000 RPM)
    ctx.font = "700 10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let k = 0; k <= maxTickK; k++) {
      const f = k / maxTickK;
      const a = startA + spanA * f;
      const isRed = f >= redlineFrac;
      const ox = cx + Math.cos(a) * (r - 1);
      const oy = cy + Math.sin(a) * (r - 1);
      const ix = cx + Math.cos(a) * (r - 13);
      const iy = cy + Math.sin(a) * (r - 13);
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
      ctx.strokeStyle = isRed ? "#ff5c66" : "#b8cae8";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const lx = cx + Math.cos(a) * (r - 23);
      const ly = cy + Math.sin(a) * (r - 23);
      ctx.fillStyle = isRed ? "#ff707a" : "#9db3d8";
      ctx.fillText(String(k), lx, ly);
    }

    // Glowing Red Needle
    const ang = startA + spanA * Math.min(1, rpmFrac);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(ang) * 10, cy - Math.sin(ang) * 10);
    ctx.lineTo(cx + Math.cos(ang) * (r - 10), cy + Math.sin(ang) * (r - 10));
    ctx.strokeStyle = "#ff3b47";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#dce6f7";
    ctx.fill();

    // Shift Light Indicator (synced with each car's upshiftFrac, rev-limiter & shiftFlash)
    const revFrac = car.rpm / car.def.redlineRPM;
    const upshiftThresh = car.tunedPhysics?.upshiftFrac || car.def.physics?.upshiftFrac || 0.95;
    const shiftBlink =
      ((revFrac >= upshiftThresh - 0.03 || car.revLimiterTimer > 0) && Math.floor(performance.now() / 60) % 2 === 0) ||
      car.shiftFlash > 0;
    const shiftHot = revFrac >= upshiftThresh - 0.08 || car.shiftFlash > 0;
    ctx.beginPath();
    ctx.arc(cx, cy - 35, 6, 0, Math.PI * 2);
    ctx.fillStyle = shiftBlink ? "#ffffff" : shiftHot ? "#ff2a38" : "#241922";
    ctx.fill();
    ctx.strokeStyle = shiftHot ? "#ff8890" : "#44587c";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Prominent Center Gear Box (R / N / 1..8)
    const isNeutral = Math.abs(car.speed) < 0.45 && (car.throttleInput || 0) < 0.05 && car.gear === 1;
    const gearStr = car.gear === 0 ? "R" : isNeutral ? "N" : String(car.gear);
    ctx.fillStyle = "rgba(8, 12, 22, 0.9)";
    ctx.fillRect(cx - 17, cy + 8, 34, 30);
    ctx.strokeStyle = car.gear === 0 ? "#ff4752" : isNeutral ? "#ffd15c" : "#4f72b0";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 17, cy + 8, 34, 30);

    ctx.fillStyle = car.gear === 0 ? "#ff5c66" : isNeutral ? "#ffd15c" : "#ffd15c";
    ctx.font = "900 24px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(gearStr, cx, cy + 24);

    // Digital KM/H below Gear
    const kmh = Math.max(0, Math.round(Math.abs(car.speed) * 3.6));
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 22px monospace";
    ctx.fillText(String(kmh).padStart(3, "0"), cx, cy + 54);
    ctx.fillStyle = "#8ea3c9";
    ctx.font = "700 9px monospace";
    ctx.fillText("KM/H", cx, cy + 69);

    // Right-side Telemetry Bars: THR (Green), BRK (Red), BOOST/MOM (Cyan-Amber)
    const rx = 202;
    const rw = 82;
    const drawBar = (y, label, valText, frac, fillCol, borderCol) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#9fb4d9";
      ctx.font = "800 10px monospace";
      ctx.fillText(label, rx, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e6eefc";
      ctx.fillText(valText, rx + rw, y);

      ctx.fillStyle = "#10182b";
      ctx.fillRect(rx, y + 8, rw, 12);
      const clamped = Math.max(0, Math.min(1, frac));
      if (clamped > 0.01) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(rx + 1, y + 9, (rw - 2) * clamped, 10);
      }
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx, y + 8, rw, 12);
    };

    const thr = Math.max(0, Math.min(1, car.throttleInput || 0));
    const brk = Math.max(0, Math.min(1, (car.brakeInput || 0) > 0 ? car.brakeInput : (car.brakeLevel || 0)));
    drawBar(26, "GAS", `${Math.round(thr * 100)}%`, thr, "#35e67a", "#2b7a4f");
    drawBar(68, "BRK", `${Math.round(brk * 100)}%`, brk, "#ff4250", "#8a2d37");

    if (car.def.isF12026) {
      const ers = Math.max(0, Math.min(1, car.ersBattery ?? 1));
      drawBar(
        110,
        car.momActive ? "MOM!" : "ERS",
        `${Math.round(ers * 100)}%`,
        ers,
        car.momActive ? "#ffffff" : "#1ae0f0",
        "#1b7b8f"
      );
    } else if (car.def.engineType.includes("turbo") || car.def.engineType === "rotary") {
      const bst = Math.max(0, Math.min(1, car.boostPressure || 0));
      const barVal = (bst * 1.6 - 0.2).toFixed(1);
      drawBar(110, "BOOST", `${bst > 0.08 ? barVal : "0.0"}b`, bst, bst > 0.78 ? "#ffb838" : "#38c8ff", "#2e658f");
    } else {
      const load = Math.max(0, Math.min(1, car.rpm / car.def.redlineRPM));
      drawBar(110, "REV", `${Math.round(load * 100)}%`, load, "#7a98d6", "#394d78");
    }

    // Shift Light Pill Status at Bottom Right
    ctx.fillStyle = shiftHot ? "rgba(220, 35, 48, 0.9)" : "rgba(16, 24, 42, 0.9)";
    ctx.fillRect(rx, 152, rw, 22);
    ctx.strokeStyle = shiftHot ? "#ff8890" : "#32466e";
    ctx.strokeRect(rx, 152, rw, 22);
    ctx.textAlign = "center";
    ctx.fillStyle = shiftHot ? "#ffffff" : "#6f86ad";
    ctx.font = "900 10px monospace";
    ctx.fillText(shiftHot ? "⚡ SHIFT NOW" : "SHIFT LIGHT", rx + rw * 0.5, 164);

    // Powertrain badge (reflects active garage upgrades when not in License mode)
    const activePS =
      this.raceMode === "LICENSE" || this.raceMode === "MISSION"
        ? car.def.actualHP
        : getTunedCarStats(car.def, this.save.upgrades[car.def.id]).actualPS;
    ctx.fillStyle = "#8ea3c9";
    ctx.font = "700 9px monospace";
    ctx.fillText(`${car.def.drivetrain} · ${activePS}PS`, rx + rw * 0.5, 190);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const app = new PixelTurismoApp();

  window.addEventListener("gesturestart", (e) => {
    if (app.state === "RACING") {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener("touchmove", (e) => {
    if (app.state === "RACING" && e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });
});
