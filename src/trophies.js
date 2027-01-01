// PlayStation-style Trophy Achievement System for Pixel Turismo (28 Trophies: 11B / 10S / 6G / 1P)
import { CAR_DEFS } from "./cars.js?v=32";
import { hasPassedTier, MEDAL_RANK } from "./licenses.js?v=21";
import { MISSIONS } from "./missions.js?v=23";
import { LEGEND_SERIES } from "./weekends.js?v=3";

export const TROPHY_TIERS = {
  platinum: { id: "platinum", label: "白金", en: "PLATINUM", icon: "🏆", color: "#8ee8ff", order: 0 },
  gold: { id: "gold", label: "金盃", en: "GOLD", icon: "🥇", color: "#ffd15c", order: 1 },
  silver: { id: "silver", label: "銀盃", en: "SILVER", icon: "🥈", color: "#cfd9e8", order: 2 },
  bronze: { id: "bronze", label: "銅盃", en: "BRONZE", icon: "🥉", color: "#d68d54", order: 3 },
};

const ALL_TRACK_IDS = [
  "monza",
  "silverstone",
  "spa",
  "suzuka",
  "monaco",
  "macau",
  "yas_marina",
  "red_bull_ring",
  "interlagos",
  "las_vegas",
  "le_mans",
  "albert_park",
];

const STARTER_CAR_COUNT = CAR_DEFS.filter((c) => c.price === 0).length;

export function defaultStats() {
  return {
    racesFinished: 0,
    wins: 0,
    cleanRaces: 0,
    proOrLegendWins: 0,
    ai20Wins: 0,
    carsBought: 0,
    partsBought: 0,
    totalDistanceKm: 0,
    mom350Achieved: false,
    ghostsBeaten: 0,
    customizedStyle: false,
    camModesUsed: [],
    tracksCompleted: [],
    wonTracks: [],
  };
}

export function normalizeStats(raw) {
  const base = defaultStats();
  if (!raw || typeof raw !== "object") return base;
  const num = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
  const strArr = (arr, limit = 64) =>
    Array.isArray(arr) ? Array.from(new Set(arr.filter((x) => typeof x === "string" || typeof x === "number").map(String))).slice(0, limit) : [];
  return {
    racesFinished: Math.floor(num(raw.racesFinished)),
    wins: Math.floor(num(raw.wins)),
    cleanRaces: Math.floor(num(raw.cleanRaces)),
    proOrLegendWins: Math.floor(num(raw.proOrLegendWins)),
    ai20Wins: Math.floor(num(raw.ai20Wins)),
    carsBought: Math.floor(num(raw.carsBought)),
    partsBought: Math.floor(num(raw.partsBought)),
    totalDistanceKm: Math.round(num(raw.totalDistanceKm) * 100) / 100,
    mom350Achieved: !!raw.mom350Achieved,
    ghostsBeaten: Math.floor(num(raw.ghostsBeaten)),
    customizedStyle: !!raw.customizedStyle,
    camModesUsed: strArr(raw.camModesUsed, 12),
    tracksCompleted: strArr(raw.tracksCompleted, 32),
    wonTracks: strArr(raw.wonTracks, 32),
  };
}

export function normalizeTrophies(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!TROPHIES.some((t) => t.id === k)) continue;
    if (v && typeof v === "object" && typeof v.unlockedAt === "string") {
      out[k] = { unlockedAt: v.unlockedAt };
    } else if (v === true) {
      out[k] = { unlockedAt: new Date().toISOString() };
    }
  }
  return out;
}

function getDerivedContext(save) {
  const stats = normalizeStats(save?.stats);
  const unlockedCars = Array.isArray(save?.unlockedCars) ? save.unlockedCars : [];
  const ownedCount = unlockedCars.length;
  const licenses = save?.licenses || {};
  const missions = save?.missions || {};
  const bestLaps = save?.bestLaps && typeof save.bestLaps === "object" ? save.bestLaps : {};
  const bestPositions = save?.bestPositions && typeof save.bestPositions === "object" ? save.bestPositions : {};
  const upgrades = save?.upgrades && typeof save.upgrades === "object" ? save.upgrades : {};
  const legendTrophies = save?.legendTrophies && typeof save.legendTrophies === "object" ? save.legendTrophies : {};

  // Retroactive mission clears
  let missionsCleared = 0;
  for (const m of MISSIONS) {
    const rec = missions[m.id];
    if (rec && (MEDAL_RANK[rec.medal] || 0) >= 1) missionsCleared++;
  }

  // Retroactive purchased upgrade parts (Lv.2+)
  let retroParts = 0;
  for (const u of Object.values(upgrades)) {
    if (!u || typeof u !== "object") continue;
    if (u.owned && typeof u.owned === "object") {
      for (const arr of Object.values(u.owned)) {
        if (Array.isArray(arr)) {
          for (const lv of arr) if (Number(lv) >= 2) retroParts++;
        }
      }
    } else {
      for (const k of ["engine", "turbo", "brakes", "tires"]) {
        if (Number(u[k]) >= 2) retroParts++;
      }
    }
  }

  // Retroactive completed & won tracks
  const completedSet = new Set(stats.tracksCompleted.filter((id) => ALL_TRACK_IDS.includes(id)));
  const wonSet = new Set(stats.wonTracks.filter((id) => ALL_TRACK_IDS.includes(id)));
  for (const id of ALL_TRACK_IDS) {
    if (bestLaps[id] && Number.isFinite(bestLaps[id].time) && bestLaps[id].time > 0) completedSet.add(id);
    if (bestPositions[id] && bestPositions[id] > 0) {
      completedSet.add(id);
      if (bestPositions[id] === 1) wonSet.add(id);
    }
  }
  const sennaCleared = Boolean(save?.sennaDuelCleared || save?.unlockedTracks?.macau);
  if (sennaCleared) {
    completedSet.add("macau");
    wonSet.add("macau");
  }

  // Retroactive Road of Legend wins
  let legendSeriesWon = 0;
  for (const ser of LEGEND_SERIES) {
    if (legendTrophies[ser.id] && Number(legendTrophies[ser.id].wins) > 0) {
      legendSeriesWon++;
    }
  }

  // Retroactive PT Café Menu Books claimed & theme championships won
  const cafeClaimed = save?.cafeClaimed && typeof save.cafeClaimed === "object" ? save.cafeClaimed : {};
  let cafeBooksCompleted = 0;
  for (const v of Object.values(cafeClaimed)) {
    if (v === true || (v && typeof v === "object" && v.claimedAt)) cafeBooksCompleted++;
  }
  const cafeChampWon = save?.cafeChampWon && typeof save.cafeChampWon === "object" ? save.cafeChampWon : {};
  let cafeChampsWon = 0;
  for (const v of Object.values(cafeChampWon)) {
    if (v === true || (v && typeof v === "object" && (v.wonAt || v.championshipWon))) cafeChampsWon++;
  }

  const racesCompletedRetro = Math.max(stats.racesFinished, completedSet.size);
  const winsRetro = Math.max(stats.wins, wonSet.size, legendSeriesWon > 0 ? 1 : 0);
  const partsRetro = Math.max(stats.partsBought, retroParts);
  const boughtCarsRetro = Math.max(stats.carsBought, Math.max(0, ownedCount - STARTER_CAR_COUNT));
  const styleDone =
    stats.customizedStyle ||
    stats.camModesUsed.length >= 3 ||
    (save?.settings?.accentTheme && save.settings.accentTheme !== "red") ||
    (typeof save?.settings?.hudOpacity === "number" && save.settings.hudOpacity !== 100);

  return {
    stats,
    ownedCount,
    totalCars: CAR_DEFS.length,
    boughtCarsRetro,
    partsRetro,
    styleDone,
    camModesCount: stats.camModesUsed.length,
    racesCompletedRetro,
    winsRetro,
    completedSet,
    wonSet,
    sennaCleared,
    missionsCleared,
    totalMissions: MISSIONS.length,
    legendSeriesWon,
    totalLegendSeries: LEGEND_SERIES.length,
    cafeBooksCompleted,
    cafeChampsWon,
    hasB: hasPassedTier(licenses, "B"),
    hasA: hasPassedTier(licenses, "A"),
    hasS: hasPassedTier(licenses, "S"),
  };
}

export const TROPHIES = [
  // === BRONZE (11) ===
  {
    id: "first_race",
    tier: "bronze",
    icon: "🏁",
    title: "初試啼聲",
    desc: "完成人生中首場比賽。",
    progress: (ctx) => [Math.min(1, ctx.racesCompletedRetro), 1],
  },
  {
    id: "first_win",
    tier: "bronze",
    icon: "🥇",
    title: "首場勝利",
    desc: "於任意賽事奪得第 1 名（P1）。",
    progress: (ctx) => [Math.min(1, ctx.winsRetro), 1],
  },
  {
    id: "clean_driver",
    tier: "bronze",
    icon: "✨",
    title: "潔淨駕駛者",
    desc: "於任意比賽零碰撞（Clean Race）完賽。",
    progress: (ctx) => [Math.min(1, ctx.stats.cleanRaces), 1],
  },
  {
    id: "first_tune",
    tier: "bronze",
    icon: "🔧",
    title: "改裝初體驗",
    desc: "首次於車庫購買 Lv.2 或以上改裝零件。",
    progress: (ctx) => [Math.min(1, ctx.partsRetro), 1],
  },
  {
    id: "first_purchase",
    tier: "bronze",
    icon: "🔑",
    title: "第一把車匙",
    desc: "於車庫購入第 1 輛新名車。",
    progress: (ctx) => [Math.min(1, ctx.boughtCarsRetro), 1],
  },
  {
    id: "style_tuner",
    tier: "bronze",
    icon: "📸",
    title: "攝影／調校愛好者",
    desc: "切換過 3 種不同視角，或自訂過塗裝／HUD 風格。",
    progress: (ctx) => [ctx.styleDone ? 3 : Math.min(2, ctx.camModesCount), 3],
  },
  {
    id: "license_b",
    tier: "bronze",
    icon: "📗",
    title: "國內 B 級駕照",
    desc: "通過執照中心國內 B 級全部核心測驗（銅牌以上）。",
    progress: (ctx) => [ctx.hasB ? 1 : 0, 1],
  },
  {
    id: "garage_10",
    tier: "bronze",
    icon: "🚗",
    title: "新晉收藏家",
    desc: "於車庫擁有 10 輛名車。",
    progress: (ctx) => [Math.min(10, ctx.ownedCount), 10],
  },
  {
    id: "missions_5",
    tier: "bronze",
    icon: "🎯",
    title: "任務入門",
    desc: "於 MISSIONS 完成 5 關挑戰。",
    progress: (ctx) => [Math.min(5, ctx.missionsCleared), 5],
  },
  {
    id: "world_explorer_5",
    tier: "bronze",
    icon: "🧭",
    title: "賽道探索者",
    desc: "於 5 條不同賽道各完成至少 1 場比賽。",
    progress: (ctx) => [Math.min(5, ctx.completedSet.size), 5],
  },
  {
    id: "distance_50",
    tier: "bronze",
    icon: "🛣",
    title: "熱血試車手",
    desc: "累積賽道行駛里程達 50 km。",
    progress: (ctx) => [Math.min(50, Math.floor(ctx.stats.totalDistanceKm)), 50],
    unit: "km",
  },

  // === SILVER (10) ===
  {
    id: "license_a",
    tier: "silver",
    icon: "📘",
    title: "國內 A 級駕照",
    desc: "通過執照中心國內 A 級全部核心測驗（銅牌以上）。",
    progress: (ctx) => [ctx.hasA ? 1 : 0, 1],
  },
  {
    id: "garage_25",
    tier: "silver",
    icon: "🏎",
    title: "車庫大亨",
    desc: "於車庫擁有 25 輛名車。",
    progress: (ctx) => [Math.min(25, ctx.ownedCount), 25],
  },
  {
    id: "missions_20",
    tier: "silver",
    icon: "🎖",
    title: "任務專家",
    desc: "於 MISSIONS 完成 20 關挑戰。",
    progress: (ctx) => [Math.min(20, ctx.missionsCleared), 20],
  },
  {
    id: "pro_winner",
    tier: "silver",
    icon: "⚔",
    title: "零失誤冠軍",
    desc: "以 PRO 或 GT LEGEND 難度贏得任意賽事冠軍。",
    progress: (ctx) => [Math.min(1, ctx.stats.proOrLegendWins), 1],
  },
  {
    id: "street_king",
    tier: "silver",
    icon: "🌃",
    title: "街道霸王",
    desc: "贏得摩納哥、澳門東望洋或拉斯維加斯街道賽冠軍。",
    progress: (ctx) => [
      ["monaco", "macau", "las_vegas", "albert_park"].some((id) => ctx.wonSet.has(id)) ? 1 : 0,
      1,
    ],
  },
  {
    id: "alpine_conqueror",
    tier: "silver",
    icon: "⛰",
    title: "阿爾卑斯征服者",
    desc: "贏得奧地利 Red Bull Ring 賽事冠軍。",
    progress: (ctx) => [ctx.wonSet.has("red_bull_ring") ? 1 : 0, 1],
  },
  {
    id: "mom_350",
    tier: "silver",
    icon: "⚡",
    title: "2026 電能爆發",
    desc: "駕駛 Apex-26 使用 MOM 電能加速突破 350 km/h。",
    progress: (ctx) => [ctx.stats.mom350Achieved ? 1 : 0, 1],
  },
  {
    id: "pack_20_win",
    tier: "silver",
    icon: "🔥",
    title: "20 車大混戰",
    desc: "於 20 AI（滿編 21 車）賽事中奪得冠軍。",
    progress: (ctx) => [Math.min(1, ctx.stats.ai20Wins), 1],
  },
  {
    id: "clean_5",
    tier: "silver",
    icon: "🛡",
    title: "紳士車手",
    desc: "累積完成 5 場零碰撞（Clean Race）完賽。",
    progress: (ctx) => [Math.min(5, ctx.stats.cleanRaces), 5],
  },
  {
    id: "senna_duel",
    tier: "silver",
    icon: "🇧🇷",
    title: "擊敗車神 Senna",
    desc: "贏得澳門東望洋 VS SENNA 1v1 傳奇對決。",
    progress: (ctx) => [ctx.sennaCleared ? 1 : 0, 1],
  },
  {
    id: "cafe_regular",
    tier: "silver",
    icon: "☕",
    title: "咖啡廳常客",
    desc: "於 PT CAFÉ 完成並領取 5 本收藏手冊。",
    progress: (ctx) => [Math.min(5, ctx.cafeBooksCompleted), 5],
  },
  {
    id: "beat_ghost",
    tier: "silver",
    icon: "👻",
    title: "超越自我",
    desc: "於 TIME TRIAL 單圈計時賽中擊敗 Ghost 幽靈車一次。",
    progress: (ctx) => [Math.min(1, ctx.stats.ghostsBeaten), 1],
  },

  // === GOLD (6) ===
  {
    id: "license_s",
    tier: "gold",
    icon: "👑",
    title: "國際超級執照",
    desc: "通過執照中心 Super License 全部核心測驗（銅牌以上）。",
    progress: (ctx) => [ctx.hasS ? 1 : 0, 1],
  },
  {
    id: "world_tour_10",
    tier: "gold",
    icon: "🌍",
    title: "環遊世界",
    desc: "於全部 12 條賽道各完成至少 1 場比賽。",
    progress: (ctx) => [Math.min(ALL_TRACK_IDS.length, ctx.completedSet.size), ALL_TRACK_IDS.length],
  },
  {
    id: "missions_44",
    tier: "gold",
    icon: "⭐",
    title: "任務制霸",
    desc: "完成 MISSIONS 全部 44 關挑戰。",
    progress: (ctx) => [Math.min(ctx.totalMissions, ctx.missionsCleared), ctx.totalMissions],
  },
  {
    id: "legend_one",
    tier: "gold",
    icon: "🏆",
    title: "傳奇之路制霸",
    desc: "贏得任一 ROAD OF LEGEND 三站系列總冠軍。",
    progress: (ctx) => [Math.min(1, ctx.legendSeriesWon), 1],
  },
  {
    id: "legend_all",
    tier: "gold",
    icon: "💫",
    title: "傳奇大滿貫",
    desc: "贏得全部 ROAD OF LEGEND 系列總冠軍。",
    progress: (ctx) => [Math.min(ctx.totalLegendSeries, ctx.legendSeriesWon), ctx.totalLegendSeries],
  },
  {
    id: "garage_40",
    tier: "gold",
    icon: "🏛",
    title: "傳奇館長",
    desc: "收集並擁有車庫全部 40 輛名車。",
    progress: (ctx) => [Math.min(ctx.totalCars, ctx.ownedCount), ctx.totalCars],
  },
  {
    id: "cafe_master",
    tier: "gold",
    icon: "📚",
    title: "汽車文化大師",
    desc: "於 PT CAFÉ 完成並領取全部 10 本收藏手冊。",
    progress: (ctx) => [Math.min(10, ctx.cafeBooksCompleted), 10],
  },
  {
    id: "cafe_champion",
    tier: "gold",
    icon: "🏅",
    title: "咖啡廳車神",
    desc: "贏得全部 10 項 PT CAFÉ 主題三站錦標賽總冠軍。",
    progress: (ctx) => [Math.min(10, ctx.cafeChampsWon), 10],
  },

  // === PLATINUM (1) ===
  {
    id: "platinum_legend",
    tier: "platinum",
    icon: "💎",
    title: "Pixel Turismo 傳奇",
    desc: "解鎖其他全部 31 個獎盃，成為真正的傳奇車手。",
    isPlatinum: true,
    progress: (_ctx, unlockedMap) => {
      const others = TROPHIES.filter((t) => !t.isPlatinum);
      const count = others.filter((t) => !!unlockedMap?.[t.id]).length;
      return [count, others.length];
    },
  },
];

export function evaluateTrophies(save) {
  const ctx = getDerivedContext(save);
  const current = normalizeTrophies(save?.trophies);
  const newlyUnlocked = [];
  const nowIso = new Date().toISOString();

  // Pass 1: evaluate all non-platinum trophies
  for (const t of TROPHIES) {
    if (t.isPlatinum || current[t.id]) continue;
    const [cur, tgt] = t.progress(ctx, current);
    if (cur >= tgt) {
      current[t.id] = { unlockedAt: nowIso };
      newlyUnlocked.push(t);
    }
  }

  // Pass 2: platinum auto-unlocks once all other trophies are earned
  const plat = TROPHIES.find((t) => t.isPlatinum);
  if (plat && !current[plat.id]) {
    const [cur, tgt] = plat.progress(ctx, current);
    if (cur >= tgt) {
      current[plat.id] = { unlockedAt: nowIso };
      newlyUnlocked.push(plat);
    }
  }

  return { trophies: current, newlyUnlocked, ctx };
}

export function getTrophySummary(save) {
  const ctx = getDerivedContext(save);
  const unlocked = normalizeTrophies(save?.trophies);
  const counts = { platinum: 0, gold: 0, silver: 0, bronze: 0 };
  const totals = { platinum: 0, gold: 0, silver: 0, bronze: 0 };
  let earned = 0;
  for (const t of TROPHIES) {
    totals[t.tier] = (totals[t.tier] || 0) + 1;
    if (unlocked[t.id]) {
      counts[t.tier] = (counts[t.tier] || 0) + 1;
      earned++;
    }
  }
  const total = TROPHIES.length;
  return {
    earned,
    total,
    pct: total > 0 ? Math.round((earned / total) * 100) : 0,
    counts,
    totals,
    unlocked,
    ctx,
  };
}

export function formatTrophyDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}/${m}/${day} ${hh}:${mm}`;
  } catch (_) {
    return "";
  }
}
