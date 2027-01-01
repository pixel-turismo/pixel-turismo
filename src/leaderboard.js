// Time Trial Ghost Recorder/Player, Local Top-5 Leaderboard, Ghost Challenge Codes & Pluggable Cloud Upload
import { CAR_DEFS, calcCarPP } from "./cars.js?v=32";

export const GHOST_SAMPLE_DT = 0.1; // 10 Hz lightweight recording
const LOCAL_LB_KEY = "pt_tt_leaderboard_v1";
const GHOST_CODE_PREFIX = "PTG1:";

// Pluggable Cloud Leaderboard Config (leave apiUrl/apiKey empty to run cleanly in Local + Benchmark mode)
export const CLOUD_CONFIG = {
  enabled: false,
  provider: "supabase", // "supabase" | "firestore"
  apiUrl: "", // e.g. "https://YOUR_PROJECT.supabase.co/rest/v1/lap_times"
  apiKey: "", // Supabase anon key or Firestore API key
  table: "lap_times",
};

// Realistic benchmark target times (seconds) for the 10 circuits so every board feels alive offline
const BENCHMARK_RECORDS = {
  monza: [
    { playerName: "L. Rossi", playerFlag: "🇮🇹", carId: "f1_2026_proto", lapSec: 52.84 },
    { playerName: "M. Weber", playerFlag: "🇩🇪", carId: "mercedes_w11", lapSec: 54.12 },
    { playerName: "K. Tanaka", playerFlag: "🇯🇵", carId: "toyota_gt_one", lapSec: 59.45 },
    { playerName: "C. Wong", playerFlag: "🇭🇰", carId: "porsche_gt3rs", lapSec: 63.80 },
  ],
  silverstone: [
    { playerName: "O. Bennett", playerFlag: "🇬🇧", carId: "mercedes_w11", lapSec: 67.25 },
    { playerName: "D. Miller", playerFlag: "🇺🇸", carId: "f1_2026_proto", lapSec: 68.14 },
    { playerName: "H. Sato", playerFlag: "🇯🇵", carId: "redbull_rb9", lapSec: 70.92 },
    { playerName: "A. Silva", playerFlag: "🇧🇷", carId: "mclaren_f1_lm", lapSec: 78.30 },
  ],
  spa: [
    { playerName: "T. Moreau", playerFlag: "🇫🇷", carId: "mercedes_w11", lapSec: 75.88 },
    { playerName: "M. Vermeer", playerFlag: "🇳🇱", carId: "f1_2026_proto", lapSec: 76.62 },
    { playerName: "S. Keller", playerFlag: "🇨🇭", carId: "ferrari_f2007", lapSec: 80.15 },
    { playerName: "R. Kato", playerFlag: "🇯🇵", carId: "mazda_787b", lapSec: 84.90 },
  ],
  suzuka: [
    { playerName: "K. Takahashi", playerFlag: "🇯🇵", carId: "f1_2026_proto", lapSec: 64.10 },
    { playerName: "F. Gruber", playerFlag: "🇦🇹", carId: "redbull_rb9", lapSec: 65.85 },
    { playerName: "J. Park", playerFlag: "🇰🇷", carId: "williams_fw14b", lapSec: 67.40 },
    { playerName: "A. Wong", playerFlag: "🇭🇰", carId: "r34_gtr", lapSec: 81.20 },
  ],
  monaco: [
    { playerName: "L. Lawson", playerFlag: "🇬🇧", carId: "f1_2026_proto", lapSec: 61.35 },
    { playerName: "N. Tremblay", playerFlag: "🇨🇦", carId: "mclaren_mp4_4", lapSec: 64.80 },
    { playerName: "C. Navarro", playerFlag: "🇪🇸", carId: "ferrari_f2007", lapSec: 65.95 },
    { playerName: "E. Laurent", playerFlag: "🇫🇷", carId: "ferrari_f40", lapSec: 76.40 },
  ],
  macau: [
    { playerName: "A. Senna", playerFlag: "🇧🇷", carId: "mclaren_mp4_4", lapSec: 72.18 },
    { playerName: "L. Richter", playerFlag: "🇩🇪", carId: "f1_2026_proto", lapSec: 73.45 },
    { playerName: "A. Wong", playerFlag: "🇭🇰", carId: "mercedes_clk_gtr", lapSec: 82.10 },
    { playerName: "K. Leung", playerFlag: "🇭🇰", carId: "r35_nismo", lapSec: 88.65 },
  ],
  yas_marina: [
    { playerName: "L. Hamilton", playerFlag: "🇬🇧", carId: "mercedes_w11", lapSec: 69.52 },
    { playerName: "M. Vermeer", playerFlag: "🇳🇱", carId: "f1_2026_proto", lapSec: 70.48 },
    { playerName: "C. Navarro", playerFlag: "🇪🇸", carId: "ferrari_f2007", lapSec: 73.90 },
    { playerName: "J. Cooper", playerFlag: "🇦🇺", carId: "ferrari_enzo", lapSec: 82.75 },
  ],
  red_bull_ring: [
    { playerName: "F. Gruber", playerFlag: "🇦🇹", carId: "redbull_rb9", lapSec: 55.82 },
    { playerName: "M. Vermeer", playerFlag: "🇳🇱", carId: "f1_2026_proto", lapSec: 56.14 },
    { playerName: "L. Richter", playerFlag: "🇩🇪", carId: "mercedes_w11", lapSec: 56.40 },
    { playerName: "S. Bauer", playerFlag: "🇦🇹", carId: "porsche_gt3rs", lapSec: 66.20 },
  ],
  interlagos: [
    { playerName: "G. Silva", playerFlag: "🇧🇷", carId: "mclaren_mp4_4", lapSec: 59.95 },
    { playerName: "L. Richter", playerFlag: "🇩🇪", carId: "redbull_rb9", lapSec: 60.42 },
    { playerName: "J. Cooper", playerFlag: "🇦🇺", carId: "f1_2026_proto", lapSec: 61.18 },
    { playerName: "M. Rossi", playerFlag: "🇮🇹", carId: "pagani_zonda_c12", lapSec: 72.10 },
  ],
  las_vegas: [
    { playerName: "D. Miller", playerFlag: "🇺🇸", carId: "f1_2026_proto", lapSec: 71.90 },
    { playerName: "C. Navarro", playerFlag: "🇪🇸", carId: "mercedes_w11", lapSec: 72.55 },
    { playerName: "T. Moreau", playerFlag: "🇫🇷", carId: "ferrari_f2007", lapSec: 75.80 },
    { playerName: "B. Davis", playerFlag: "🇺🇸", carId: "viper_gts", lapSec: 86.45 },
  ],
  le_mans: [
    { playerName: "T. Moreau", playerFlag: "🇫🇷", carId: "f1_2026_proto", lapSec: 196.40 },
    { playerName: "K. Tanaka", playerFlag: "🇯🇵", carId: "toyota_gt_one", lapSec: 208.85 },
    { playerName: "R. Kato", playerFlag: "🇯🇵", carId: "mazda_787b", lapSec: 212.30 },
    { playerName: "L. Richter", playerFlag: "🇩🇪", carId: "mercedes_clk_gtr", lapSec: 216.90 },
  ],
  albert_park: [
    { playerName: "J. Cooper", playerFlag: "🇦🇺", carId: "f1_2026_proto", lapSec: 66.85 },
    { playerName: "L. Hamilton", playerFlag: "🇬🇧", carId: "mercedes_w11", lapSec: 67.42 },
    { playerName: "F. Gruber", playerFlag: "🇦🇹", carId: "redbull_rb9", lapSec: 69.18 },
    { playerName: "O. Bennett", playerFlag: "🇬🇧", carId: "mclaren_p1", lapSec: 76.50 },
  ],
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function wrapAngleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function isCloudConfigured() {
  return Boolean(CLOUD_CONFIG.enabled && CLOUD_CONFIG.apiUrl && CLOUD_CONFIG.apiKey);
}

/**
 * Sample compact ghost tuple: [t, x, y, z, yaw, dist]
 */
export function makeGhostSample(t, pos, yaw, lapDist) {
  return [
    round2(t),
    round2(pos[0]),
    round2(pos[1]),
    round2(pos[2]),
    round2(yaw),
    round1(Math.max(0, lapDist || 0)),
  ];
}

/**
 * Interpolate Ghost pose smoothly at any lapTime (lerp XYZ + shortest-arc yaw).
 */
export function sampleGhostPose(ghost, lapTime) {
  const samples = ghost && Array.isArray(ghost.samples) ? ghost.samples : null;
  if (!samples || samples.length === 0) return null;
  if (lapTime <= samples[0][0]) {
    const s = samples[0];
    return { pos: [s[1], s[2], s[3]], yaw: s[4], dist: s[5] ?? 0, finished: false };
  }
  const last = samples[samples.length - 1];
  if (lapTime >= last[0]) {
    return { pos: [last[1], last[2], last[3]], yaw: last[4], dist: last[5] ?? 0, finished: true };
  }
  // Binary search for bracketing samples
  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid][0] <= lapTime) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const dt = Math.max(0.0001, b[0] - a[0]);
  const f = Math.max(0, Math.min(1, (lapTime - a[0]) / dt));
  return {
    pos: [
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f,
      a[3] + (b[3] - a[3]) * f,
    ],
    yaw: a[4] + wrapAngleDiff(a[4], b[4]) * f,
    dist: (a[5] ?? 0) + ((b[5] ?? 0) - (a[5] ?? 0)) * f,
    finished: false,
  };
}

/**
 * Compute live Delta Time (seconds): negative = player ahead (green), positive = player behind (red).
 */
export function computeGhostDelta(ghost, playerLapTime, playerLapDist) {
  const samples = ghost && Array.isArray(ghost.samples) ? ghost.samples : null;
  if (!samples || samples.length < 2) return null;
  if (typeof samples[0][5] !== "number") return null;
  const d = Math.max(0, playerLapDist || 0);
  if (d < 8) return 0;

  let lo = 0;
  let hi = samples.length - 1;
  if (d >= samples[hi][5]) {
    return playerLapTime - samples[hi][0];
  }
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid][5] <= d) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const dd = b[5] - a[5];
  const f = dd > 0.01 ? Math.max(0, Math.min(1, (d - a[5]) / dd)) : 0;
  const ghostTimeAtD = a[0] + (b[0] - a[0]) * f;
  return playerLapTime - ghostTimeAtD;
}

// === Ghost Challenge Code Codec (Base64url with "PTG1:" header, zero external deps) ===
function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64u) {
  const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeGhostCode(ghost) {
  if (!ghost || !Array.isArray(ghost.samples) || ghost.samples.length < 2) {
    throw new Error("無效的 Ghost 錄影數據");
  }
  const payload = {
    v: 1,
    t: String(ghost.trackId || "monza"),
    c: String(ghost.carId || "r34_gtr"),
    n: String(ghost.playerName || "RIVAL").slice(0, 16),
    f: String(ghost.playerFlag || "").slice(0, 8),
    ms: Math.round(Number(ghost.lapTimeMs) || 0),
    s: ghost.samples,
  };
  return GHOST_CODE_PREFIX + toBase64Url(JSON.stringify(payload));
}

export function decodeGhostCode(rawCode) {
  const trimmed = String(rawCode || "").trim();
  if (!trimmed.startsWith(GHOST_CODE_PREFIX)) {
    throw new Error("挑戰碼格式錯誤（須以 PTG1: 開頭）");
  }
  let parsed;
  try {
    parsed = JSON.parse(fromBase64Url(trimmed.slice(GHOST_CODE_PREFIX.length)));
  } catch (_) {
    throw new Error("挑戰碼解析失敗，請確認複製完整");
  }
  if (!parsed || parsed.v !== 1 || !parsed.t || !Array.isArray(parsed.s) || parsed.s.length < 2) {
    throw new Error("挑戰碼內容不完整或版本不符");
  }
  const samples = parsed.s.filter(
    (pt) => Array.isArray(pt) && pt.length >= 5 && pt.every((v) => typeof v === "number" && Number.isFinite(v))
  );
  if (samples.length < 2) {
    throw new Error("挑戰碼內沒有有效的 Ghost 軌跡點");
  }
  const carDef = CAR_DEFS.find((c) => c.id === parsed.c);
  return {
    id: `code_${parsed.t}_${parsed.ms}_${Date.now()}`,
    trackId: String(parsed.t),
    carId: carDef ? carDef.id : CAR_DEFS[0].id,
    carName: carDef ? carDef.zhName : String(parsed.c),
    playerName: String(parsed.n || "CHALLENGER").slice(0, 16),
    playerFlag: String(parsed.f || ""),
    lapTimeMs: Math.max(1000, Math.round(Number(parsed.ms) || samples[samples.length - 1][0] * 1000)),
    createdAt: new Date().toISOString(),
    source: "code",
    samples,
  };
}

// === Local Top-5 Leaderboard Storage (kept separate from main save backup so backup codes stay compact) ===
export function loadLocalLeaderboardStore() {
  try {
    const raw = localStorage.getItem(LOCAL_LB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

export function saveLocalLeaderboardStore(store) {
  try {
    localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(store));
    return true;
  } catch (_) {
    // Graceful quota fallback: drop oldest non-PB ghost sample arrays and retry
    try {
      const slim = {};
      for (const [tid, list] of Object.entries(store || {})) {
        if (!Array.isArray(list)) continue;
        slim[tid] = list.slice(0, 5).map((e, i) => (i === 0 ? e : { ...e, ghost: null }));
      }
      localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(slim));
      return true;
    } catch (__) {
      return false;
    }
  }
}

export function recordLocalTimeTrialLap({
  trackId,
  playerName,
  playerFlag,
  carId,
  carName,
  pp,
  lapTimeMs,
  ghost,
}) {
  const store = loadLocalLeaderboardStore();
  const prev = Array.isArray(store[trackId]) ? store[trackId] : [];
  const prevBestMs = prev.length > 0 ? prev[0].lapTimeMs : Infinity;
  const isNewPB = lapTimeMs < prevBestMs;
  const entry = {
    id: `local_${trackId}_${Math.round(lapTimeMs)}_${Date.now()}`,
    trackId,
    playerName: String(playerName || "YOU").slice(0, 16),
    playerFlag: String(playerFlag || ""),
    carId,
    carName: carName || carId,
    pp: Math.round((Number(pp) || 0) * 100) / 100,
    lapTimeMs: Math.round(lapTimeMs),
    timestamp: new Date().toISOString(),
    source: "local",
    ghost: ghost || null,
  };
  const next = [...prev, entry]
    .sort((a, b) => a.lapTimeMs - b.lapTimeMs)
    .slice(0, 5)
    .map((item, idx) => (idx < 3 ? item : { ...item, ghost: item.ghost && idx === 0 ? item.ghost : null }));
  store[trackId] = next;
  saveLocalLeaderboardStore(store);
  return { isNewPB, prevBestMs, entry, top5: next };
}

export function getBestLocalGhost(trackId) {
  const store = loadLocalLeaderboardStore();
  const list = Array.isArray(store[trackId]) ? store[trackId] : [];
  const withGhost = list.find((e) => e && e.ghost && Array.isArray(e.ghost.samples) && e.ghost.samples.length >= 2);
  return withGhost ? { ...withGhost.ghost, playerName: withGhost.playerName, lapTimeMs: withGhost.lapTimeMs } : null;
}

export function getMergedLeaderboard(trackId, cloudEntries = []) {
  const store = loadLocalLeaderboardStore();
  const local = (Array.isArray(store[trackId]) ? store[trackId] : []).map((e) => ({
    ...e,
    source: e.source || "local",
  }));
  const mocks = (BENCHMARK_RECORDS[trackId] || []).map((b, i) => {
    const car = CAR_DEFS.find((c) => c.id === b.carId);
    return {
      id: `bench_${trackId}_${i}`,
      trackId,
      playerName: b.playerName,
      playerFlag: b.playerFlag,
      carId: b.carId,
      carName: car ? car.zhName : b.carId,
      pp: car ? calcCarPP(car, null) : 0,
      lapTimeMs: Math.round(b.lapSec * 1000),
      timestamp: "",
      source: "global_mock",
      ghost: null,
    };
  });
  const cloud = Array.isArray(cloudEntries) ? cloudEntries : [];
  return [...local, ...cloud, ...mocks].sort((a, b) => a.lapTimeMs - b.lapTimeMs);
}

// === Pluggable Cloud Upload / Fetch (Gracefully no-ops when CLOUD_CONFIG not set) ===
export async function submitLapToCloud(entry) {
  if (!isCloudConfigured() || typeof fetch !== "function") {
    return { uploaded: false, reason: "offline_local_mode" };
  }
  const body = {
    trackId: entry.trackId,
    playerName: entry.playerName,
    carId: entry.carId,
    carName: entry.carName,
    lapTimeMs: Math.round(entry.lapTimeMs),
    timestamp: entry.timestamp || new Date().toISOString(),
  };
  try {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    const headers = { "Content-Type": "application/json" };
    if (CLOUD_CONFIG.provider === "supabase") {
      headers.apikey = CLOUD_CONFIG.apiKey;
      headers.Authorization = `Bearer ${CLOUD_CONFIG.apiKey}`;
      headers.Prefer = "return=minimal";
    }
    const res = await fetch(CLOUD_CONFIG.apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined,
    });
    if (timer) clearTimeout(timer);
    return { uploaded: res.ok, status: res.status };
  } catch (_) {
    return { uploaded: false, reason: "network_error" };
  }
}

export async function fetchCloudLeaderboard(trackId) {
  if (!isCloudConfigured() || typeof fetch !== "function") return [];
  try {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    const sep = CLOUD_CONFIG.apiUrl.includes("?") ? "&" : "?";
    const url =
      CLOUD_CONFIG.provider === "supabase"
        ? `${CLOUD_CONFIG.apiUrl}${sep}trackId=eq.${encodeURIComponent(trackId)}&order=lapTimeMs.asc&limit=20`
        : `${CLOUD_CONFIG.apiUrl}${sep}trackId=${encodeURIComponent(trackId)}`;
    const headers = {};
    if (CLOUD_CONFIG.provider === "supabase") {
      headers.apikey = CLOUD_CONFIG.apiKey;
      headers.Authorization = `Bearer ${CLOUD_CONFIG.apiKey}`;
    }
    const res = await fetch(url, { headers, signal: controller ? controller.signal : undefined });
    if (timer) clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter((r) => r && Number.isFinite(Number(r.lapTimeMs)))
      .map((r, i) => {
        const car = CAR_DEFS.find((c) => c.id === r.carId);
        return {
          id: r.id || `cloud_${trackId}_${i}`,
          trackId: r.trackId || trackId,
          playerName: String(r.playerName || "DRIVER").slice(0, 16),
          playerFlag: String(r.playerFlag || ""),
          carId: r.carId || "",
          carName: r.carName || (car ? car.zhName : ""),
          pp: car ? calcCarPP(car, null) : 0,
          lapTimeMs: Math.round(Number(r.lapTimeMs)),
          timestamp: r.timestamp || "",
          source: "cloud",
          ghost: null,
        };
      });
  } catch (_) {
    return [];
  }
}
