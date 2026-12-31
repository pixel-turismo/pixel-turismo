import { Vec3 } from "./math.js";
import { MeshBuilder } from "./renderer.js";

export const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };
export const MEDAL_REWARDS = { bronze: 3000, silver: 6000, gold: 12000 };
export const MEDAL_LABELS = {
  none: "未獲得",
  bronze: "🥉 銅牌 BRONZE",
  silver: "🥈 銀牌 SILVER",
  gold: "🥇 金牌 GOLD",
};

export const LICENSE_TIERS = [
  {
    id: "B",
    name: "國內 B 級執照",
    enName: "NATIONAL B LICENSE",
    unlocksDesc: "完成核心 3 關（B-1～B-3）銅牌以上 → 解鎖【英國 銀石 & 奧地利 紅牛賽道】",
    badgeColor: "#38d67a",
  },
  {
    id: "A",
    name: "國內 A 級執照",
    enName: "NATIONAL A LICENSE",
    unlocksDesc: "完成核心 3 關（A-1～A-3）銅牌以上 → 解鎖【比利時 斯帕、阿布扎比 & 巴西 英特拉格斯】",
    badgeColor: "#3d8bff",
  },
  {
    id: "S",
    name: "國際超級執照",
    enName: "SUPER LICENSE",
    unlocksDesc: "完成核心 3 關（S-1～S-3）銅牌以上 → 解鎖【日本 鈴鹿、摩納哥 & 美國 拉斯維加斯】",
    badgeColor: "#ffd15c",
  },
];

export const LICENSE_TESTS = [
  // === NATIONAL B ===
  {
    id: "B1",
    tier: "B",
    code: "B-1",
    title: "直線加速與終點煞停",
    subtitle: "蒙札大直線 · 萬事得 RX-7 Spirit R",
    description: "從靜止全力加速，並於終點黃黑方格煞停區內將車輛完全煞停（不得衝出紅線或偏離賽道）。",
    trackId: "monza",
    carId: "rx7_fd",
    colorIdx: 0,
    type: "BRAKE_STOP",
    startFrac: 0.960,
    endFrac: 0.055,
    stopZoneLen: 75, // [targetDist .. targetDist + 75m]
    startSpeedMs: 0,
    bronze: 13.4,
    silver: 11.6,
    gold: 10.7,
  },
  {
    id: "B2",
    tier: "B",
    code: "B-2",
    title: "單一 90° 彎道限時通過",
    subtitle: "蒙札 Lesmo 1 · 豐田 Supra RZ",
    description: "以動態起跑進入 90 度右彎，控制煞車點與出彎路線，在時限內衝過終點線。",
    trackId: "monza",
    carId: "supra_a80",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.342,
    endFrac: 0.415,
    startSpeedMs: 44,
    bronze: 8.6,
    silver: 7.2,
    gold: 6.5,
  },
  {
    id: "B3",
    tier: "B",
    code: "B-3",
    title: "連續 S 彎節奏通過",
    subtitle: "銀石 Maggotts–Becketts · 富士 Impreza 22B",
    description: "不觸碰草地或護欄，高速切換左右重心穿越銀石著名連續 S 彎。",
    trackId: "silverstone",
    carId: "subaru_22b",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.560,
    endFrac: 0.690,
    startSpeedMs: 46,
    bronze: 17.6,
    silver: 15.5,
    gold: 14.3,
  },

  // === NATIONAL A ===
  {
    id: "A1",
    tier: "A",
    code: "A-1",
    title: "髮夾彎重煞與出彎加速",
    subtitle: "鈴鹿髮夾彎 · 日產 Skyline GT-R (BNR34)",
    description: "精準重煞進入 180 度髮夾彎，善用四輪驅動抓地力提早全油門出彎。",
    trackId: "suzuka",
    carId: "r34_gtr",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.412,
    endFrac: 0.500,
    startSpeedMs: 50,
    bronze: 14.8,
    silver: 12.9,
    gold: 11.9,
  },
  {
    id: "A2",
    tier: "A",
    code: "A-2",
    title: "高速坡道連續彎計時",
    subtitle: "斯帕紅水彎 Eau Rouge · 本田 NSX Type R",
    description: "高速俯衝進入紅水彎並全油門爬升拉迪永坡道，嚴禁切出路緣石外。",
    trackId: "spa",
    carId: "nsx_r",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.078,
    endFrac: 0.185,
    startSpeedMs: 54,
    bronze: 11.4,
    silver: 9.8,
    gold: 9.0,
  },
  {
    id: "A3",
    tier: "A",
    code: "A-3",
    title: "中段賽道高速衝刺",
    subtitle: "蒙札 Roggia → Ascari · 法拉利 F40",
    description: "駕馭狂野雙渦輪 F40 連續攻克 Roggia、雙 Lesmo 與 Ascari 減速彎。",
    trackId: "monza",
    carId: "ferrari_f40",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.300,
    endFrac: 0.655,
    startSpeedMs: 56,
    bronze: 38.0,
    silver: 34.0,
    gold: 31.5,
  },

  // === SUPER LICENSE ===
  {
    id: "S1",
    tier: "S",
    code: "S-1",
    title: "高架橋與 130R 高速維持",
    subtitle: "鈴鹿高架段 → 130R · 保時捷 911 GT3 RS",
    description: "從湯匙彎出彎全速衝上高架橋，維持極高彎速一次通過 130R。",
    trackId: "suzuka",
    carId: "porsche_gt3rs",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.720,
    endFrac: 0.895,
    startSpeedMs: 58,
    bronze: 16.4,
    silver: 14.2,
    gold: 13.1,
  },
  {
    id: "S2",
    tier: "S",
    code: "S-2",
    title: "零碰撞完美單圈計時",
    subtitle: "銀石全場單圈 · 麥拿倫 F1 LM",
    description: "駕駛 680 PS 麥拿倫 F1 LM 跑完銀石完整一圈，任何擦牆或衝出賽道即判失敗！",
    trackId: "silverstone",
    carId: "mclaren_f1_lm",
    colorIdx: 0,
    type: "FULL_LAP",
    startSpeedMs: 0,
    bronze: 106.0,
    silver: 96.5,
    gold: 90.0,
  },
  {
    id: "S3",
    tier: "S",
    code: "S-3",
    title: "2026 F1 原型車終極單圈",
    subtitle: "摩納哥街道全場單圈 · 2026 F1 原型車",
    description: "駕駛 1020 PS 2026 F1 原型車挑戰最狹窄摩納哥街道賽道，善用 X/Z 主動空力與 SPACE MOM 加速！",
    trackId: "monaco",
    carId: "f1_2026_proto",
    colorIdx: 0,
    type: "FULL_LAP",
    startSpeedMs: 0,
    bronze: 85.0,
    silver: 76.5,
    gold: 71.0,
  },

  // === EXPANSION LICENSE TESTS (OPTIONAL FOR TIER GATING — PRESERVES LEGACY SUPER SAVES) ===
  {
    id: "B4",
    tier: "B",
    code: "B-4",
    isExpansion: true,
    title: "【擴充】紅牛 T1–T3 上坡煞車與出彎",
    subtitle: "奧地利 紅牛賽道 T1–T3 · 富士 Impreza 22B",
    description: "挑戰紅牛賽道招牌上坡重煞！精準攻克 Castrol Edge (T1) 並全油門衝向 Remus 髮夾彎 (T3) 出彎。（擴充挑戰，不影響舊存檔 B 級資格）",
    trackId: "red_bull_ring",
    carId: "subaru_22b",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.060,
    endFrac: 0.365,
    startSpeedMs: 44,
    bronze: 25.0,
    silver: 22.0,
    gold: 20.0,
  },
  {
    id: "A4",
    tier: "A",
    code: "A-4",
    isExpansion: true,
    title: "【擴充】英特拉格斯洗拿 S 彎重心轉移",
    subtitle: "巴西 聖保羅 Senna S · 日產 Skyline GT-R (BNR34)",
    description: "下坡急切左—右—左連續洗拿 S 彎（Senna S），精準控制煞車重心轉移與四驅出彎加速。（擴充挑戰，不影響舊存檔 A 級資格）",
    trackId: "interlagos",
    carId: "r34_gtr",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.015,
    endFrac: 0.175,
    startSpeedMs: 48,
    bronze: 15.5,
    silver: 13.5,
    gold: 12.2,
  },
  {
    id: "A5",
    tier: "A",
    code: "A-5",
    isExpansion: true,
    title: "【擴充】亞斯碼頭遊艇港與酒店彎道節奏",
    subtitle: "阿布扎比 Marina → W Hotel · 保時捷 911 GT3 RS",
    description: "穿梭遊艇碼頭連續中高速彎與 W 酒店穹頂下方路段，保持流暢出彎牽引力衝線。（擴充挑戰，不影響舊存檔 A 級資格）",
    trackId: "yas_marina",
    carId: "porsche_gt3rs",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.625,
    endFrac: 0.960,
    startSpeedMs: 48,
    bronze: 30.5,
    silver: 27.5,
    gold: 25.5,
  },
  {
    id: "S4",
    tier: "S",
    code: "S-4",
    isExpansion: true,
    title: "【擴充】拉斯維加斯大道盡頭 T14 重煞減速彎",
    subtitle: "美國 Strip → T14–T16 · 2026 F1 原型車",
    description: "沿著霓虹賭城大道逼近極速，精準踩中 T14 晚煞點並高速彈射穿過左—右減速彎衝線！（擴充挑戰，不影響舊存檔超級執照資格）",
    trackId: "las_vegas",
    carId: "f1_2026_proto",
    colorIdx: 0,
    type: "SECTOR_TIME",
    startFrac: 0.720,
    endFrac: 0.905,
    startSpeedMs: 74,
    bronze: 14.5,
    silver: 12.8,
    gold: 11.6,
  },
];

export function hasPassedTier(licenses, tierId) {
  const tierTests = LICENSE_TESTS.filter((t) => t.tier === tierId);
  const coreTests = tierTests.filter((t) => !t.isExpansion);
  const requiredTests = coreTests.length > 0 ? coreTests : tierTests;
  return requiredTests.every((t) => {
    const rec = licenses && licenses[t.id];
    return rec && MEDAL_RANK[rec.medal] >= MEDAL_RANK.bronze;
  });
}

export function isTrackUnlocked(trackDef, licenses, unlockedTracks = null) {
  if (!trackDef) return false;
  if (trackDef.unlockSpecial === "senna_duel") {
    return !!(unlockedTracks && unlockedTracks.macau);
  }
  if (!trackDef.unlockLicense) return true;
  return hasPassedTier(licenses, trackDef.unlockLicense);
}

export function findClosestSampleS(spline, x, z) {
  let best = spline.samples[0];
  let bestD = Infinity;
  for (const sp of spline.samples) {
    const dx = sp.pos[0] - x;
    const dz = sp.pos[2] - z;
    const d = dx * dx + dz * dz;
    if (d < bestD) {
      bestD = d;
      best = sp;
    }
  }
  return best.s;
}

export function resolveLicenseTestGeometry(spline, testDef) {
  if (testDef.type === "FULL_LAP") {
    const startS = (spline.totalLength - 18 + spline.totalLength) % spline.totalLength;
    return {
      startS,
      targetDist: spline.totalLength + 18,
      stopMinDist: 0,
      stopMaxDist: 0,
      gateS: 0,
      endGateS: 0,
    };
  }

  const startS =
    typeof testDef.startFrac === "number"
      ? ((testDef.startFrac % 1) + 1) % 1 * spline.totalLength
      : findClosestSampleS(spline, testDef.startPos[0], testDef.startPos[1]);
  const endS =
    typeof testDef.endFrac === "number"
      ? ((testDef.endFrac % 1) + 1) % 1 * spline.totalLength
      : findClosestSampleS(spline, testDef.targetPos[0], testDef.targetPos[1]);
  const dist = (endS - startS + spline.totalLength) % spline.totalLength;

  if (testDef.type === "BRAKE_STOP") {
    return {
      startS,
      targetDist: dist,
      stopMinDist: dist,
      stopMaxDist: dist + testDef.stopZoneLen,
      gateS: endS,
      endGateS: (endS + testDef.stopZoneLen) % spline.totalLength,
    };
  }

  return {
    startS,
    targetDist: dist,
    stopMinDist: dist,
    stopMaxDist: dist,
    gateS: endS,
    endGateS: endS,
  };
}

export function buildLicenseGateMesh(gl, spline, testDef, geom) {
  const mb = new MeshBuilder();

  if (testDef.type === "BRAKE_STOP") {
    // Draw glowing yellow/black stopping zone strip on asphalt + red boundary line at stopMaxDist
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const s0 = (geom.gateS + (i / steps) * testDef.stopZoneLen) % spline.totalLength;
      const s1 = (geom.gateS + ((i + 1) / steps) * testDef.stopZoneLen) % spline.totalLength;
      const sp0 = spline.sampleAtS(s0);
      const sp1 = spline.sampleAtS(s1);
      const hw0 = sp0.w * 0.44;
      const hw1 = sp1.w * 0.44;
      const p0L = Vec3.add(Vec3.sub(sp0.pos, Vec3.scale(sp0.right, hw0)), [0, 0.06, 0]);
      const p0R = Vec3.add(Vec3.add(sp0.pos, Vec3.scale(sp0.right, hw0)), [0, 0.06, 0]);
      const p1L = Vec3.add(Vec3.sub(sp1.pos, Vec3.scale(sp1.right, hw1)), [0, 0.06, 0]);
      const p1R = Vec3.add(Vec3.add(sp1.pos, Vec3.scale(sp1.right, hw1)), [0, 0.06, 0]);
      const col = i % 2 === 0 ? [0.98, 0.82, 0.14] : [0.16, 0.18, 0.22];
      mb.addQuad(p0L, p0R, p1R, p1L, col, [2, 2], [0, 0, 1, 1], sp0.up);
    }
    // Entry pylons (yellow) & End-of-box pylons (red)
    [
      [geom.gateS, [1.0, 0.84, 0.15]],
      [geom.endGateS, [1.0, 0.2, 0.2]],
    ].forEach(([gs, col]) => {
      const sp = spline.sampleAtS(gs);
      const hw = sp.w * 0.5 + 0.6;
      const pl = Vec3.sub(sp.pos, Vec3.scale(sp.right, hw));
      const pr = Vec3.add(sp.pos, Vec3.scale(sp.right, hw));
      mb.addOrientedBox(Vec3.add(pl, [0, 2.5, 0]), sp.right, sp.up, sp.tangent, 0.8, 5.0, 0.8, col);
      mb.addOrientedBox(Vec3.add(pr, [0, 2.5, 0]), sp.right, sp.up, sp.tangent, 0.8, 5.0, 0.8, col);
      mb.addOrientedBox(Vec3.add(sp.pos, [0, 5.2, 0]), sp.right, sp.up, sp.tangent, sp.w + 2.0, 0.8, 0.8, col);
    });
  } else if (testDef.type === "SECTOR_TIME") {
    const sp = spline.sampleAtS(geom.gateS);
    const hw = sp.w * 0.5 + 0.6;
    const pl = Vec3.sub(sp.pos, Vec3.scale(sp.right, hw));
    const pr = Vec3.add(sp.pos, Vec3.scale(sp.right, hw));
    const gold = [1.0, 0.84, 0.18];
    mb.addOrientedBox(Vec3.add(pl, [0, 2.8, 0]), sp.right, sp.up, sp.tangent, 0.9, 5.6, 0.9, gold);
    mb.addOrientedBox(Vec3.add(pr, [0, 2.8, 0]), sp.right, sp.up, sp.tangent, 0.9, 5.6, 0.9, gold);
    mb.addOrientedBox(Vec3.add(sp.pos, [0, 5.4, 0]), sp.right, sp.up, sp.tangent, sp.w + 2.2, 1.1, 1.0, [0.15, 0.2, 0.3], [0, 1]);
  }

  return mb.build(gl);
}
