// Grand Prix Weekend (Single-Round 3-Phase F1 Event) & Road of Legend (3-Weekend F1 Championship)
import { CAR_DEFS, DRIVER_ROSTER, isF1Car } from "./cars.js?v=32";

export const F1_POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const GP_WEEKEND_DIFFS = {
  AMATEUR: {
    id: "AMATEUR",
    label: "AMATEUR",
    zhLabel: "新手 AMATEUR",
    entryFee: 25000,
    laps: 5,
    prizeP1: 115000,
    fastestLapBonus: 20000,
    cleanRaceBonus: 15000,
    skill: 0.96,
    paceMult: 1.075,
    qualiSpread: 0.048,
  },
  PRO: {
    id: "PRO",
    label: "PRO",
    zhLabel: "專業 PRO",
    entryFee: 50000,
    laps: 7,
    prizeP1: 245000,
    fastestLapBonus: 30000,
    cleanRaceBonus: 20000,
    skill: 1.03,
    paceMult: 1.020,
    qualiSpread: 0.032,
  },
  GT_LEGEND: {
    id: "GT_LEGEND",
    label: "GT LEGEND",
    zhLabel: "傳奇 GT LEGEND",
    entryFee: 100000,
    laps: 10,
    prizeP1: 540000,
    fastestLapBonus: 50000,
    cleanRaceBonus: 35000,
    skill: 1.10,
    paceMult: 0.976,
    qualiSpread: 0.022,
  },
};

export const LEGEND_SERIES = [
  {
    id: "senna_mp4_4",
    title: "Senna & MP4/4 1988 傳奇三部曲",
    subtitle: "1988 WORLD CHAMPIONSHIP TRIBUTE · 3-WEEKEND SERIES",
    badge: "🏆 預設傳奇系列",
    carId: "mclaren_mp4_4",
    colorIdx: 0,
    entryFee: 300000,
    ownerDiscountFee: 240000,
    roundLaps: 6,
    roundPrizeP1: 260000,
    fastestLapBonus: 35000,
    cleanRaceBonus: 25000,
    champBonus: [1500000, 800000, 450000, 240000, 140000],
    description:
      "駕馭 1988 年 16 戰 15 勝嘅傳奇渦輪怪獸 McLaren MP4/4，由摩納哥街道統治戰出發，致敬澳門東望洋 F3 起源地，最終於蒙札高速殿堂爭奪三站總冠軍獎盃！",
    rounds: [
      {
        trackId: "monaco",
        name: "WEEKEND 1 · 摩納哥站",
        subtitle: "1988 招牌排位賽與街道統治戰",
      },
      {
        trackId: "macau",
        name: "WEEKEND 2 · 澳門東望洋站",
        subtitle: "傳奇東望洋大賽 F3 起源地致敬站",
      },
      {
        trackId: "monza",
        name: "WEEKEND 3 · 蒙札站",
        subtitle: "高速殿堂收官終極對決",
      },
    ],
  },
  {
    id: "mansell_fw14b",
    title: "Mansell & FW14B 1992 主動懸掛霸權",
    subtitle: "1992 ACTIVE SUSPENSION DOMINANCE · 3-WEEKEND SERIES",
    badge: "⚡ 經典 V10 系列",
    carId: "williams_fw14b",
    colorIdx: 0,
    entryFee: 300000,
    ownerDiscountFee: 240000,
    roundLaps: 6,
    roundPrizeP1: 260000,
    fastestLapBonus: 35000,
    cleanRaceBonus: 25000,
    champBonus: [1500000, 800000, 450000, 240000, 140000],
    description:
      "體驗 1992 年高轉自然吸氣 V10 引擎與主動懸掛神車 Williams FW14B，連戰銀石主場、摩納哥街道與斯帕紅水彎！",
    rounds: [
      {
        trackId: "silverstone",
        name: "WEEKEND 1 · 銀石主場站",
        subtitle: "英倫高速 S 彎極限下壓力展演",
      },
      {
        trackId: "monaco",
        name: "WEEKEND 2 · 摩納哥站",
        subtitle: "紅獅與車神經典街道攻防戰",
      },
      {
        trackId: "spa",
        name: "WEEKEND 3 · 斯帕站",
        subtitle: "阿登森林 Eau Rouge 終極收官戰",
      },
    ],
  },
  {
    id: "raikkonen_f2007",
    title: "Räikkönen & F2007 紅魔封王之路",
    subtitle: "2007 V8 19,000 RPM CHAMPIONSHIP · 3-WEEKEND SERIES",
    badge: "🔥 19,000 RPM V8 系列",
    carId: "ferrari_f2007",
    colorIdx: 0,
    entryFee: 300000,
    ownerDiscountFee: 240000,
    roundLaps: 6,
    roundPrizeP1: 260000,
    fastestLapBonus: 35000,
    cleanRaceBonus: 25000,
    champBonus: [1500000, 800000, 450000, 240000, 140000],
    description:
      "拉爆 19,000 RPM 天籟自然吸氣 V8！駕駛法拉利 F2007 征服蒙札、斯帕與鈴鹿三大殿堂級 F1 賽道，衝擊百萬 Cr 總冠軍獎金！",
    rounds: [
      {
        trackId: "monza",
        name: "WEEKEND 1 · 蒙札主場站",
        subtitle: "躍馬 Tifosi 紅海主場極速之戰",
      },
      {
        trackId: "spa",
        name: "WEEKEND 2 · 斯帕站",
        subtitle: "冰人最擅長的阿登高速王者賽道",
      },
      {
        trackId: "suzuka",
        name: "WEEKEND 3 · 鈴鹿站",
        subtitle: "8 字形技術殿堂總冠軍收官戰",
      },
    ],
  },
  {
    id: "vettel_rb9",
    title: "Vettel & RB9 (2013) 紅牛四連霸之路",
    subtitle: "2013 BLOWN DIFFUSER DOMINANCE · 3-WEEKEND SERIES",
    badge: "🐂 2013 四連霸系列",
    carId: "redbull_rb9",
    colorIdx: 0,
    entryFee: 320000,
    ownerDiscountFee: 256000,
    roundLaps: 6,
    roundPrizeP1: 280000,
    fastestLapBonus: 35000,
    cleanRaceBonus: 25000,
    champBonus: [1600000, 850000, 480000, 260000, 150000],
    description:
      "駕馭吹氣擴散器巔峰之作 Red Bull RB9，由施皮爾貝格紅牛主場高山起伏出發，征服日本鈴鹿 S 彎，最後於巴西英特拉格斯收官問鼎！",
    rounds: [
      {
        trackId: "red_bull_ring",
        name: "WEEKEND 1 · 紅牛賽道主場站",
        subtitle: "阿爾卑斯山谷 T1–T3 上坡重煞大戰",
      },
      {
        trackId: "suzuka",
        name: "WEEKEND 2 · 鈴鹿站",
        subtitle: "極致下壓力征服 S 彎與 130R",
      },
      {
        trackId: "interlagos",
        name: "WEEKEND 3 · 英特拉格斯站",
        subtitle: "聖保羅洗拿 S 彎與長上坡總決賽",
      },
    ],
  },
  {
    id: "hamilton_w11",
    title: "Hamilton & W11 (2020) 銀箭極致統治",
    subtitle: "2020 ALL-TIME DOWNFORCE RECORD · 3-WEEKEND SERIES",
    badge: "⭐ 2020 史上最快 F1",
    carId: "mercedes_w11",
    colorIdx: 0,
    entryFee: 350000,
    ownerDiscountFee: 280000,
    roundLaps: 6,
    roundPrizeP1: 300000,
    fastestLapBonus: 40000,
    cleanRaceBonus: 30000,
    champBonus: [1800000, 950000, 520000, 280000, 160000],
    description:
      "體驗 F1 史上最強抓地力與圈速機器 Mercedes-AMG W11！從銀石主場高速極限、紅牛山地衝刺一路統治至阿布扎比亞斯碼頭黃昏夜景！",
    rounds: [
      {
        trackId: "silverstone",
        name: "WEEKEND 1 · 銀石主場站",
        subtitle: "Maggotts-Becketts 史上最快過彎速度",
      },
      {
        trackId: "red_bull_ring",
        name: "WEEKEND 2 · 紅牛賽道站",
        subtitle: "高山直路雙重重煞節奏攻防",
      },
      {
        trackId: "yas_marina",
        name: "WEEKEND 3 · 亞斯碼頭收官站",
        subtitle: "黃昏入夜 W 酒店穹頂總冠軍決戰",
      },
    ],
  },
  {
    id: "apex26_world_tour",
    title: "2026 新世代 Apex-26 全球巡迴",
    subtitle: "2026 ACTIVE AERO WORLD TOUR · 3-WEEKEND SERIES",
    badge: "🌐 2026 全球巡迴",
    carId: "f1_2026_proto",
    colorIdx: 0,
    entryFee: 360000,
    ownerDiscountFee: 288000,
    roundLaps: 6,
    roundPrizeP1: 320000,
    fastestLapBonus: 45000,
    cleanRaceBonus: 30000,
    champBonus: [2000000, 1050000, 580000, 300000, 180000],
    description:
      "啟動 2026 X/Z 主動空力與 MOM 350kW 電能加速！橫跨歐洲紅牛山谷、南美聖保羅與北美拉斯維加斯霓虹長街，搶奪新世代世界巡迴冠軍！",
    rounds: [
      {
        trackId: "red_bull_ring",
        name: "WEEKEND 1 · 奧地利紅牛站",
        subtitle: "X-Mode 上坡極速與 Z-Mode 下坡重煞",
      },
      {
        trackId: "interlagos",
        name: "WEEKEND 2 · 巴西聖保羅站",
        subtitle: "逆時針高低起伏技術混戰",
      },
      {
        trackId: "las_vegas",
        name: "WEEKEND 3 · 拉斯維加斯夜戰",
        subtitle: "Strip 超長直路尾流反超終極夜賽",
      },
    ],
  },
];

// Realistic reference lap times (seconds) calibrated to Pixel Turismo physics
const TRACK_BENCHMARK_APEX26 = {
  monza: 53.5,
  silverstone: 68.5,
  spa: 77.0,
  suzuka: 65.0,
  monaco: 62.0,
  macau: 73.0,
  yas_marina: 70.5,
  red_bull_ring: 56.5,
  interlagos: 60.5,
  las_vegas: 72.5,
  le_mans: 198.0,
  albert_park: 68.4,
};

export function getLegendSeries(seriesId) {
  return LEGEND_SERIES.find((s) => s.id === seriesId) || LEGEND_SERIES[0];
}

export function getLegendEntryFee(series, unlockedCars = []) {
  const ownsCar = Array.isArray(unlockedCars) && unlockedCars.includes(series.carId);
  return ownsCar && series.ownerDiscountFee ? series.ownerDiscountFee : series.entryFee;
}

export function getWeekendPositionPrize(prizeP1, pos) {
  const shares = [1.0, 0.65, 0.45, 0.32, 0.25, 0.20, 0.17, 0.15, 0.13, 0.11];
  const share = pos >= 1 && pos <= shares.length ? shares[pos - 1] : 0.08;
  return Math.round(prizeP1 * share);
}

export function getF1PointsForPos(pos) {
  return pos >= 1 && pos <= F1_POINTS_TABLE.length ? F1_POINTS_TABLE[pos - 1] : 0;
}

export function buildWeekendRoster(mode, lockedCarId, aiCount = 19) {
  // Shuffle all 20 named drivers and take 19 unique rivals
  const drivers = [...DRIVER_ROSTER];
  for (let i = drivers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drivers[i], drivers[j]] = [drivers[j], drivers[i]];
  }
  const picked = drivers.slice(0, aiCount);

  // Pick F1 opponent pool matching era (modern Apex-26 for GP Weekend; classic F1 pool for Road of Legend)
  const f1Cars = CAR_DEFS.filter((c) => isF1Car(c));
  const classicF1 = f1Cars.filter((c) => !c.isF12026);
  const pool = mode === "ROAD_OF_LEGEND" && classicF1.length > 0 ? classicF1 : f1Cars;

  return picked.map((drv, idx) => {
    // Spread baseline driver talent across the 19-car F1 field (front-runners, midfield, backmarkers)
    const tierFrac = idx / Math.max(1, aiCount - 1); // 0 = fastest rival, 1 = slowest rival
    const carDef =
      mode === "GP_WEEKEND"
        ? CAR_DEFS.find((c) => c.id === lockedCarId) || f1Cars[0]
        : pool[idx % pool.length];
    return {
      driverId: `ai_${idx}_${drv.name.replace(/[^a-zA-Z0-9]/g, "")}`,
      name: drv.name,
      flag: drv.flag,
      carId: carDef.id,
      colorIdx: idx % Math.max(1, carDef.colors.length),
      tierFrac, // 0..1
      skillBias: (0.5 - tierFrac) * 0.042, // top rivals slightly faster in both Quali & Race
    };
  });
}

export function simulateQualifyingGrid({
  roster,
  trackId,
  carDef,
  aiTier = "PRO",
  playerBestLap = null,
  playerName = "YOU",
  playerFlag = "🇭🇰",
}) {
  const diff = GP_WEEKEND_DIFFS[aiTier] || GP_WEEKEND_DIFFS.PRO;
  const baseApex = TRACK_BENCHMARK_APEX26[trackId] || 65.0;
  // Classic F1 cars are ~8-10% slower than 2026 Apex-26 prototype
  const eraScale = carDef?.isF12026 ? 1.0 : 1.095;
  const poleTarget = baseApex * eraScale * diff.paceMult;

  const entries = roster.map((r) => {
    const jitter = (Math.random() - 0.5) * 0.011;
    const lapTime = poleTarget * (1.0 + r.tierFrac * diff.qualiSpread + jitter);
    return {
      isPlayer: false,
      driverId: r.driverId,
      name: r.name,
      flag: r.flag,
      carId: r.carId,
      colorIdx: r.colorIdx,
      lapTime,
      aiSkill: diff.skill + r.skillBias,
    };
  });

  const validPlayerLap = typeof playerBestLap === "number" && isFinite(playerBestLap) && playerBestLap > 10;
  entries.push({
    isPlayer: true,
    driverId: "player",
    name: playerName || "YOU",
    flag: playerFlag || "",
    carId: carDef?.id || "f1_2026_proto",
    colorIdx: 0,
    lapTime: validPlayerLap ? playerBestLap : null,
    aiSkill: diff.skill,
  });

  entries.sort((a, b) => {
    const aValid = a.lapTime !== null && isFinite(a.lapTime);
    const bValid = b.lapTime !== null && isFinite(b.lapTime);
    if (aValid && bValid) return a.lapTime - b.lapTime;
    if (aValid) return -1;
    if (bValid) return 1;
    return 0;
  });

  const poleTime = entries[0]?.lapTime || poleTarget;
  return entries.map((e, idx) => ({
    ...e,
    pos: idx + 1,
    gap: e.lapTime !== null && isFinite(e.lapTime) ? Math.max(0, e.lapTime - poleTime) : null,
  }));
}

export function createInitialChampionshipStandings(roster, playerName = "YOU", playerFlag = "🇭🇰") {
  const standings = {};
  standings.player = {
    driverId: "player",
    name: playerName || "YOU",
    flag: playerFlag || "",
    isPlayer: true,
    points: 0,
    wins: 0,
    podiums: 0,
    roundPositions: [],
  };
  for (const r of roster) {
    standings[r.driverId] = {
      driverId: r.driverId,
      name: r.name,
      flag: r.flag,
      isPlayer: false,
      points: 0,
      wins: 0,
      podiums: 0,
      roundPositions: [],
    };
  }
  return standings;
}

export function applyRoundPoints(standings, raceFinishOrder, playerName = "YOU", playerFlag = "🇭🇰") {
  const next = {};
  for (const [k, v] of Object.entries(standings || {})) {
    next[k] = {
      ...v,
      roundPositions: Array.isArray(v.roundPositions) ? [...v.roundPositions] : [],
    };
  }
  if (next.player) {
    next.player.name = playerName || next.player.name || "YOU";
    next.player.flag = playerFlag ?? next.player.flag;
  }

  raceFinishOrder.forEach((entry, idx) => {
    const pos = idx + 1;
    const pts = getF1PointsForPos(pos);
    const id = entry.isPlayer ? "player" : entry.driverId;
    if (!next[id]) {
      next[id] = {
        driverId: id,
        name: entry.name || id,
        flag: entry.flag || "",
        isPlayer: !!entry.isPlayer,
        points: 0,
        wins: 0,
        podiums: 0,
        roundPositions: [],
      };
    }
    next[id].points += pts;
    if (pos === 1) next[id].wins += 1;
    if (pos <= 3) next[id].podiums += 1;
    next[id].roundPositions.push(pos);
  });

  return next;
}

export function getSortedChampionshipStandings(standings) {
  return Object.values(standings || {}).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    return a.isPlayer ? -1 : b.isPlayer ? 1 : 0;
  });
}
