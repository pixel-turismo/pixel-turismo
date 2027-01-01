import { MeshBuilder } from "./renderer.js";
import { Vec3 } from "./math.js";

export const DRIVER_ROSTER = [
  { id: "jp_takahashi", name: "K. Takahashi", flag: "🇯🇵", country: "JPN" },
  { id: "hk_wong", name: "A. Wong", flag: "🇭🇰", country: "HKG" },
  { id: "gb_bennett", name: "O. Bennett", flag: "🇬🇧", country: "GBR" },
  { id: "de_richter", name: "L. Richter", flag: "🇩🇪", country: "DEU" },
  { id: "it_rossi", name: "M. Rossi", flag: "🇮🇹", country: "ITA" },
  { id: "fr_moreau", name: "T. Moreau", flag: "🇫🇷", country: "FRA" },
  { id: "br_silva", name: "G. Silva", flag: "🇧🇷", country: "BRA" },
  { id: "au_cooper", name: "J. Cooper", flag: "🇦🇺", country: "AUS" },
  { id: "nl_vermeer", name: "M. Vermeer", flag: "🇳🇱", country: "NLD" },
  { id: "fi_hakkinen", name: "K. Hakkinen", flag: "🇫🇮", country: "FIN" },
  { id: "es_navarro", name: "C. Navarro", flag: "🇪🇸", country: "ESP" },
  { id: "us_miller", name: "D. Miller", flag: "🇺🇸", country: "USA" },
  { id: "kr_park", name: "J. Park", flag: "🇰🇷", country: "KOR" },
  { id: "ca_tremblay", name: "N. Tremblay", flag: "🇨🇦", country: "CAN" },
  { id: "mc_bianchi", name: "L. Bianchi", flag: "🇲🇨", country: "MCO" },
  { id: "ch_keller", name: "S. Keller", flag: "🇨🇭", country: "CHE" },
  { id: "at_gruber", name: "F. Gruber", flag: "🇦🇹", country: "AUT" },
  { id: "be_peeters", name: "T. Peeters", flag: "🇧🇪", country: "BEL" },
  { id: "nz_lawson", name: "L. Lawson", flag: "🇳🇿", country: "NZL" },
  { id: "se_lindqvist", name: "E. Lindqvist", flag: "🇸🇪", country: "SWE" },
];

export function pickRandomDrivers(count) {
  const pool = [...DRIVER_ROSTER];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const UPGRADE_BASE_COSTS = [0, 5000, 10000, 18000, 30000]; // index 1 = Lv.2, 2 = Lv.3, 3 = Lv.4, 4 = Lv.5

export const UPGRADE_STAGE_NAMES = {
  1: "原廠 Stock",
  2: "街道版 Street",
  3: "運動版 Sport",
  4: "賽道版 Racing",
  5: "終極版 Ultimate",
};

export const UPGRADE_PARTS = [
  { key: "engine", label: "引擎 ENGINE", hint: "馬力/極速" },
  { key: "drivetrain", label: "傳動/渦輪 DRIVETRAIN", hint: "加速/轉波" },
  { key: "brakes", label: "煞車 BRAKES", hint: "制動力" },
  { key: "tires", label: "輪胎懸掛 TIRES & GRIP", hint: "抓地/轉向" },
];

export function defaultUpgrades() {
  return {
    engine: 1,
    drivetrain: 1,
    brakes: 1,
    tires: 1,
    owned: { engine: [1], drivetrain: [1], brakes: [1], tires: [1] },
    equipped: { engine: 1, drivetrain: 1, brakes: 1, tires: 1 },
  };
}

export function normalizeCarUpgrades(raw) {
  const res = defaultUpgrades();
  if (!raw || typeof raw !== "object") return res;
  for (const part of UPGRADE_PARTS) {
    const k = part.key;
    const legacyLv = Math.max(1, Math.min(5, Math.floor(Number(raw[k]) || 1)));
    let ownedSet = new Set([1]);
    if (raw.owned && Array.isArray(raw.owned[k])) {
      for (const lv of raw.owned[k]) {
        const n = Math.floor(Number(lv));
        if (n >= 1 && n <= 5) ownedSet.add(n);
      }
    } else {
      // Legacy save compatibility: levels 1..legacyLv are owned & equipped
      for (let i = 1; i <= legacyLv; i++) ownedSet.add(i);
    }
    const rawEq = raw.equipped && typeof raw.equipped[k] === "number" ? Math.floor(raw.equipped[k]) : legacyLv;
    const eq = Math.max(1, Math.min(5, rawEq));
    ownedSet.add(eq);
    res.owned[k] = Array.from(ownedSet).sort((a, b) => a - b);
    res.equipped[k] = eq;
    res[k] = eq;
  }
  return res;
}

export function isUpgradeOwned(carUpgrades, partKey, level) {
  if (level <= 1) return true;
  const norm = normalizeCarUpgrades(carUpgrades);
  return norm.owned[partKey].includes(level);
}

export function getUpgradeStageCost(carDef, targetLevel) {
  if (targetLevel <= 1 || targetLevel > 5) return 0;
  const base = UPGRADE_BASE_COSTS[targetLevel - 1] || 30000;
  return Math.round(base * (carDef.tuneMult || 1));
}

export function getUpgradeCost(carDef, currentLevel) {
  if (currentLevel >= 5) return 0;
  return getUpgradeStageCost(carDef, currentLevel + 1);
}

export function getTunedCarStats(carDef, upgrades = null) {
  const norm = normalizeCarUpgrades(upgrades);
  const engLv = norm.equipped.engine - 1;
  const drvLv = norm.equipped.drivetrain - 1;
  const brkLv = norm.equipped.brakes - 1;
  const tirLv = norm.equipped.tires - 1;

  const topMult = 1 + engLv * 0.04;      // up to +16%
  const accelMult = 1 + drvLv * 0.07;    // up to +28%
  const brakeMult = 1 + brkLv * 0.08;    // up to +32%
  const gripMult = 1 + tirLv * 0.055;    // up to +22%
  const steerMult = 1 + tirLv * 0.05;    // up to +20%

  const baseSteer = carDef.physics.steerResponse || 1.0;
  const baseShift = carDef.physics.shiftTime || 0.16;

  const actualPS = Math.round(carDef.actualHP * (1 + engLv * 0.05 + drvLv * 0.03));
  const weightKg = Math.round(carDef.weightKg * (1 - tirLv * 0.015)); // Lightweight race suspension/wheels
  const topSpeedKmh = Math.round(carDef.topSpeedKmh * topMult);
  const physics = {
    ...carDef.physics,
    topSpeedMs: carDef.physics.topSpeedMs * topMult,
    accel: carDef.physics.accel * accelMult,
    brakePower: carDef.physics.brakePower * brakeMult,
    grip: carDef.physics.grip * gripMult,
    steerResponse: baseSteer * steerMult,
    shiftTime: Math.max(0.035, baseShift * (1 - drvLv * 0.08)),
  };

  return {
    actualPS,
    weightKg,
    topSpeedKmh,
    physics,
    pp: calcCarPP(carDef, norm, { actualPS, weightKg, topSpeedKmh, physics }),
  };
}

export function calcCarPP(carDef, equippedUpgrades = null, precomputed = null) {
  const stats = precomputed || getTunedCarStats(carDef, equippedUpgrades);
  const p = stats.physics;
  const pwr = stats.actualPS / Math.max(0.42, stats.weightKg / 1000); // PS per metric ton

  // GT7-style composite Performance Points from real dynamic physics parameters
  const pwrScore = Math.pow(pwr, 0.415) * 20.4;
  const accelScore = p.accel * 5.2;
  const speedScore = stats.topSpeedKmh * 0.46;
  const gripScore = p.grip * 76.0;
  const aeroScore = (p.downforce || 0) * 104.0;
  const brakeScore = p.brakePower * 1.48;
  const shiftBonus = Math.max(0, 0.28 - (p.shiftTime || 0.16)) * 56.0;

  let driveBonus = 0;
  if (carDef.drivetrain === "FF") driveBonus = -12;
  else if (carDef.drivetrain === "FR") driveBonus = 0;
  else if (carDef.drivetrain === "4WD") driveBonus = 10;
  else if (carDef.drivetrain === "MR" || carDef.drivetrain === "RR") driveBonus = 15;
  else if (carDef.drivetrain === "F1") driveBonus = 4;
  else if (carDef.drivetrain === "F1 HYBRID") driveBonus = 18;

  const rawPP = pwrScore + accelScore + speedScore + gripScore + aeroScore + brakeScore + shiftBonus + driveBonus - 82;
  return Math.round(Math.max(250, rawPP) * 100) / 100;
}

export function getPPBadgeTier(pp) {
  if (pp >= 930) return { cls: "pp-f1", color: "#1ae0f0", label: "F1" };
  if (pp >= 830) return { cls: "pp-proto", color: "#ffd15c", label: "GT1" };
  if (pp >= 660) return { cls: "pp-super", color: "#c97bff", label: "SUPER" };
  if (pp >= 480) return { cls: "pp-sport", color: "#38b6ff", label: "SPORT" };
  return { cls: "pp-street", color: "#4de89a", label: "STREET" };
}

export function isF1Car(carDef) {
  return !!(
    carDef &&
    (carDef.isF1 ||
      carDef.isOpenWheel ||
      carDef.isF12026 ||
      (typeof carDef.category === "string" && carDef.category.includes("F1")))
  );
}

export const CAR_DEFS = [
  {
    id: "r34_gtr",
    price: 45000,
    tuneMult: 1.5,
    name: "Nissan Skyline GT-R V-Spec II",
    zhName: "日產 Skyline GT-R (BNR34)",
    year: 2002,
    origin: "JAPAN",
    category: "JDM LEGEND",
    drivetrain: "4WD",
    powerHP: 280,
    actualHP: 330,
    weightKg: 1560,
    topSpeedKmh: 285,
    redlineRPM: 8200,
    engineType: "i6_turbo",
    bodyStyle: "jdm_coupe",
    wingStyle: "gt",
    dualRoundTail: true,
    exhaustStyle: "dual_split",
    wheelStyle: "nismo6",
    colors: [
      { name: "Bayside Blue", hex: "#1b56c6", rim: "#d2d6de" },
      { name: "Midnight Purple II", hex: "#4a236b", rim: "#e2c87a" },
      { name: "White Pearl", hex: "#e8ebf0", rim: "#b8bec8" },
    ],
    physics: {
      accel: 19.5,
      topSpeedMs: 79,
      grip: 1.18,
      downforce: 0.28,
      driftFactor: 0.92,
      brakePower: 34.5,
      gears: 6,
      gearRatios: [3.82, 2.36, 1.68, 1.31, 1.00, 0.79],
      idleRPM: 1050,
      shiftTime: 0.19,
      upshiftFrac: 0.95,
      downshiftFrac: 0.50,
      torqueProfile: "turbo_lag",
      turboLag: 0.62,
      engineBrake: 1.05,
      aeroDragCoeff: 0.000165,
      suspStiff: 1.15,
      turnInBias: 0.99,
      oversteerBias: -0.04,
      wheelspinFactor: 0.18,
      steerResponse: 1.02,
    },
    description: "RB26DETT 雙渦輪直列六缸引擎搭配 ATTESA E-TS PRO 四輪驅動系統，東瀛戰神巔峰代表。",
  },
  {
    id: "r35_nismo",
    price: 130000,
    tuneMult: 2,
    name: "Nissan GT-R NISMO",
    zhName: "日產 GT-R NISMO (R35)",
    year: 2024,
    origin: "JAPAN",
    category: "SUPERCAR",
    drivetrain: "4WD",
    powerHP: 600,
    actualHP: 600,
    weightKg: 1725,
    topSpeedKmh: 318,
    redlineRPM: 7200,
    engineType: "v6_turbo",
    bodyStyle: "modern_coupe",
    wingStyle: "gt",
    dualRoundTail: true,
    exhaustStyle: "quad",
    wheelStyle: "nismo6",
    accentHex: "#d91e2a",
    colors: [
      { name: "Brilliant White", hex: "#eef1f5", rim: "#262a32" },
      { name: "NISMO Stealth Grey", hex: "#5b6472", rim: "#262a32" },
      { name: "Jet Black", hex: "#1e2026", rim: "#d4222c" },
    ],
    physics: {
      accel: 24.5,
      topSpeedMs: 88,
      grip: 1.26,
      downforce: 0.44,
      driftFactor: 0.94,
      brakePower: 39,
      gears: 6,
      gearRatios: [4.05, 2.30, 1.59, 1.25, 1.00, 0.79],
      idleRPM: 1000,
      shiftTime: 0.09,
      upshiftFrac: 0.96,
      downshiftFrac: 0.50,
      torqueProfile: "turbo_modern",
      turboLag: 0.24,
      engineBrake: 1.12,
      aeroDragCoeff: 0.00017,
      suspStiff: 1.55,
      turnInBias: 1.01,
      oversteerBias: -0.05,
      wheelspinFactor: 0.14,
      steerResponse: 1.06,
    },
    description: "VR38DETT 3.8L V6 雙渦輪增壓搭配碳纖維空力套件，出彎加速極為兇猛。",
  },
  {
    id: "supra_a80",
    price: 0,
    tuneMult: 1,
    name: "Toyota Supra RZ",
    zhName: "豐田 Supra RZ (A80)",
    year: 1997,
    origin: "JAPAN",
    category: "JDM LEGEND",
    drivetrain: "FR",
    powerHP: 280,
    actualHP: 325,
    weightKg: 1510,
    topSpeedKmh: 282,
    redlineRPM: 7200,
    engineType: "i6_turbo",
    bodyStyle: "curvy_coupe",
    wingStyle: "hoop",
    exhaustStyle: "dual_split",
    wheelStyle: "nismo6",
    colors: [
      { name: "Renaissance Red", hex: "#d62229", rim: "#cfd5de" },
      { name: "Quicksilver", hex: "#9aa3b2", rim: "#cfd5de" },
      { name: "Royal Sapphire", hex: "#1c347a", rim: "#d9c27e" },
    ],
    physics: {
      accel: 19.2,
      topSpeedMs: 78,
      grip: 1.08,
      downforce: 0.22,
      driftFactor: 0.83,
      brakePower: 33,
      gears: 6,
      gearRatios: [3.82, 2.36, 1.68, 1.31, 1.00, 0.79],
      idleRPM: 950,
      shiftTime: 0.21,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.72,
      engineBrake: 0.95,
      aeroDragCoeff: 0.000148,
      suspStiff: 0.98,
      turnInBias: 1.03,
      oversteerBias: 0.16,
      wheelspinFactor: 0.68,
      steerResponse: 1.0,
    },
    description: "搭載傳奇 2JZ-GTE 直列六缸雙渦輪引擎，高轉後段加速渾厚，FR 漂移樂趣十足。",
  },
  {
    id: "nsx_r",
    price: 45000,
    tuneMult: 1.5,
    name: "Honda NSX Type R",
    zhName: "本田 NSX Type R (NA2)",
    year: 2002,
    origin: "JAPAN",
    category: "JDM LEGEND",
    drivetrain: "MR",
    powerHP: 290,
    actualHP: 310,
    weightKg: 1270,
    topSpeedKmh: 278,
    redlineRPM: 8400,
    engineType: "v6_na",
    bodyStyle: "wedge_mr",
    wingStyle: "gt",
    blackRoof: true,
    exhaustStyle: "dual_split",
    wheelStyle: "classic5",
    colors: [
      { name: "Championship White", hex: "#f2efe6", rim: "#f2efe6" },
      { name: "Formula Red", hex: "#d42027", rim: "#cfd5de" },
      { name: "Imola Orange", hex: "#eb5e1a", rim: "#cfd5de" },
    ],
    physics: {
      accel: 20.0,
      topSpeedMs: 77,
      grip: 1.21,
      downforce: 0.35,
      driftFactor: 0.9,
      brakePower: 36.5,
      gears: 6,
      gearRatios: [3.07, 1.96, 1.43, 1.13, 0.91, 0.72],
      idleRPM: 1100,
      shiftTime: 0.17,
      upshiftFrac: 0.96,
      downshiftFrac: 0.52,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.18,
      aeroDragCoeff: 0.000152,
      suspStiff: 1.38,
      turnInBias: 1.14,
      oversteerBias: 0.10,
      wheelspinFactor: 0.44,
      steerResponse: 1.12,
    },
    description: "冼拿參與調校的中置引擎純種跑車，輕量化鋁合金車身與高轉自然進氣 VTEC 反應精準。",
  },
  {
    id: "rx7_fd",
    price: 0,
    tuneMult: 1,
    name: "Mazda RX-7 Spirit R",
    zhName: "萬事得 RX-7 Spirit R (FD3S)",
    year: 2002,
    origin: "JAPAN",
    category: "JDM LEGEND",
    drivetrain: "FR",
    powerHP: 280,
    actualHP: 295,
    weightKg: 1270,
    topSpeedKmh: 272,
    redlineRPM: 8500,
    engineType: "rotary",
    bodyStyle: "curvy_coupe",
    wingStyle: "gt",
    exhaustStyle: "single_r",
    wheelStyle: "nismo6",
    colors: [
      { name: "Sunburst Yellow", hex: "#ebc31e", rim: "#cfd5de" },
      { name: "Titanium Grey", hex: "#68707d", rim: "#a5acb8" },
      { name: "Pure White", hex: "#eef0f4", rim: "#d2d6de" },
    ],
    physics: {
      accel: 19.0,
      topSpeedMs: 75.5,
      grip: 1.15,
      downforce: 0.28,
      driftFactor: 0.81,
      brakePower: 35,
      gears: 5,
      gearRatios: [3.48, 2.02, 1.39, 1.00, 0.72],
      idleRPM: 1300,
      shiftTime: 0.18,
      upshiftFrac: 0.96,
      downshiftFrac: 0.48,
      torqueProfile: "rotary",
      turboLag: 0.42,
      engineBrake: 0.92,
      aeroDragCoeff: 0.00015,
      suspStiff: 1.22,
      turnInBias: 1.11,
      oversteerBias: 0.18,
      wheelspinFactor: 0.56,
      steerResponse: 1.1,
    },
    description: "13B-REW 雙轉子雙渦輪引擎與完美 50:50 前後配重，極致靈活的彎道舞者。",
  },
  {
    id: "subaru_22b",
    price: 0,
    tuneMult: 1,
    name: "Subaru Impreza 22B-STI",
    zhName: "富士 Impreza 22B STI",
    year: 1998,
    origin: "JAPAN",
    category: "RALLY ICON",
    drivetrain: "4WD",
    powerHP: 280,
    actualHP: 315,
    weightKg: 1270,
    topSpeedKmh: 266,
    redlineRPM: 7900,
    engineType: "boxer_turbo",
    bodyStyle: "rally_sedan",
    wingStyle: "rally",
    hoodScoop: true,
    exhaustStyle: "single_r",
    wheelStyle: "rally_gold",
    colors: [
      { name: "Sonic Blue Mica", hex: "#1b4ec4", rim: "#e0b83a" },
      { name: "Feather White", hex: "#edeff2", rim: "#e0b83a" },
    ],
    physics: {
      accel: 21.0,
      topSpeedMs: 74,
      grip: 1.23,
      downforce: 0.28,
      driftFactor: 0.91,
      brakePower: 35,
      gears: 5,
      gearRatios: [3.08, 2.06, 1.54, 1.15, 0.83],
      idleRPM: 1050,
      shiftTime: 0.19,
      upshiftFrac: 0.95,
      downshiftFrac: 0.50,
      torqueProfile: "turbo_lag",
      turboLag: 0.50,
      engineBrake: 1.08,
      aeroDragCoeff: 0.00018,
      suspStiff: 1.05,
      turnInBias: 1.02,
      oversteerBias: -0.02,
      wheelspinFactor: 0.16,
      steerResponse: 1.06,
    },
    description: "為紀念 WRC 三連霸打造的寬體限量神車，水平對臥渦輪與四驅抓地力在髮夾彎如魚得水。",
  },
  {
    id: "evo6_tme",
    price: 0,
    tuneMult: 1,
    name: "Mitsubishi Lancer Evo VI T.M.E.",
    zhName: "三菱 Lancer Evo VI (CP9A)",
    year: 2000,
    origin: "JAPAN",
    category: "RALLY ICON",
    drivetrain: "4WD",
    powerHP: 280,
    actualHP: 315,
    weightKg: 1360,
    topSpeedKmh: 268,
    redlineRPM: 7800,
    engineType: "i4_turbo",
    bodyStyle: "rally_sedan",
    wingStyle: "rally",
    stripeHex: "#f4f6fa",
    exhaustStyle: "single_r",
    wheelStyle: "rally_gold",
    colors: [
      { name: "Passion Red", hex: "#cf2228", rim: "#f2f4f8" },
      { name: "Scotia White", hex: "#eef0f4", rim: "#d2d6de" },
      { name: "Canal Blue", hex: "#2156b5", rim: "#f2f4f8" },
    ],
    physics: {
      accel: 21.2,
      topSpeedMs: 74.5,
      grip: 1.24,
      downforce: 0.3,
      driftFactor: 0.9,
      brakePower: 35.5,
      gears: 5,
      gearRatios: [2.79, 1.95, 1.44, 1.10, 0.82],
      idleRPM: 1050,
      shiftTime: 0.18,
      upshiftFrac: 0.95,
      downshiftFrac: 0.50,
      torqueProfile: "turbo_lag",
      turboLag: 0.48,
      engineBrake: 1.1,
      aeroDragCoeff: 0.00018,
      suspStiff: 1.14,
      turnInBias: 1.05,
      oversteerBias: 0.0,
      wheelspinFactor: 0.16,
      steerResponse: 1.09,
    },
    description: "Tommi Mäkinen 冠軍特別版！4G63T 渦輪引擎搭配 AYC 主動舵角控制，攻克連續 S 彎利器。",
  },
  {
    id: "ae86_trueno",
    price: 20000,
    tuneMult: 1,
    name: "Toyota Sprinter Trueno GT-APEX (AE86)",
    zhName: "豐田 Sprinter Trueno GT-APEX (AE86)",
    year: 1983,
    origin: "JAPAN",
    category: "TOUGE LEGEND",
    drivetrain: "FR",
    powerHP: 130,
    actualHP: 130,
    weightKg: 940,
    topSpeedKmh: 205,
    redlineRPM: 7800,
    engineType: "i4_na",
    bodyStyle: "ae86_hatch",
    wingStyle: "lip",
    wheelSpokes: 8,
    exhaustStyle: "single_r",
    wheelStyle: "watanabe8",
    accentHex: "#16181e",
    colors: [
      { name: "High-Tech Two-Tone (Panda)", hex: "#f4f6fa", accent: "#16181e", rim: "#2c3038" },
      { name: "Crimson & Black Two-Tone", hex: "#cc2228", accent: "#16181e", rim: "#2c3038" },
      { name: "Sparkling Silver / Black", hex: "#aeb7c6", accent: "#16181e", rim: "#9ea6b2" },
    ],
    physics: {
      accel: 15.8,
      topSpeedMs: 57.0,
      grip: 1.06,
      downforce: 0.08,
      driftFactor: 0.72,
      brakePower: 29.5,
      gears: 5,
      gearRatios: [3.59, 2.02, 1.38, 1.00, 0.86],
      idleRPM: 950,
      shiftTime: 0.26,
      upshiftFrac: 0.96,
      downshiftFrac: 0.48,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 0.95,
      aeroDragCoeff: 0.000175,
      suspStiff: 0.76,
      turnInBias: 1.12,
      oversteerBias: 0.24,
      wheelspinFactor: 0.52,
      steerResponse: 1.16,
    },
    description: "940 kg 極輕量 FR 經典山道戰車！搭載 4A-GE 高轉雙凸引擎與標誌性黑白熊貓塗裝、經典跳燈及 8 輻深唇輪圈，指哪打哪、甩尾動態極為順滑。",
  },
  {
    id: "porsche_gt3rs",
    price: 130000,
    tuneMult: 2,
    name: "Porsche 911 GT3 RS (992)",
    zhName: "保時捷 911 GT3 RS",
    year: 2023,
    origin: "GERMANY",
    category: "TRACK WEAPON",
    drivetrain: "RR",
    powerHP: 525,
    actualHP: 525,
    weightKg: 1450,
    topSpeedKmh: 298,
    redlineRPM: 9000,
    engineType: "flat6_na",
    bodyStyle: "porsche_911",
    wingStyle: "swan_gt3",
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    colors: [
      { name: "Ice Grey / Pyro Red", hex: "#cfd6e0", rim: "#cf262b" },
      { name: "Shark Blue", hex: "#1b78d4", rim: "#262a32" },
      { name: "Python Green", hex: "#2ea845", rim: "#262a32" },
    ],
    physics: {
      accel: 23.8,
      topSpeedMs: 83,
      grip: 1.35,
      downforce: 0.72,
      driftFactor: 0.95,
      brakePower: 43,
      gears: 7,
      gearRatios: [3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84],
      idleRPM: 1300,
      shiftTime: 0.08,
      upshiftFrac: 0.965,
      downshiftFrac: 0.54,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.38,
      aeroDragCoeff: 0.00021,
      suspStiff: 1.95,
      turnInBias: 1.09,
      oversteerBias: 0.08,
      wheelspinFactor: 0.32,
      steerResponse: 1.12,
    },
    description: "9000 RPM 自然進氣水平對臥六缸高轉嘶吼，配備天鵝頸巨型尾翼，高速彎下壓力驚人。",
  },
  {
    id: "ferrari_f40",
    price: 130000,
    tuneMult: 2,
    name: "Ferrari F40",
    zhName: "法拉利 F40",
    year: 1987,
    origin: "ITALY",
    category: "SUPERCAR",
    drivetrain: "MR",
    powerHP: 478,
    actualHP: 490,
    weightKg: 1100,
    topSpeedKmh: 324,
    redlineRPM: 7800,
    engineType: "v8_turbo",
    bodyStyle: "wedge_mr",
    wingStyle: "f40",
    dualRoundTail: true,
    exhaustStyle: "center_triple",
    wheelStyle: "classic5",
    colors: [
      { name: "Rosso Corsa", hex: "#d91b22", rim: "#d2d6de" },
      { name: "Giallo Modena", hex: "#edc41c", rim: "#d2d6de" },
    ],
    physics: {
      accel: 23.2,
      topSpeedMs: 90,
      grip: 1.15,
      downforce: 0.36,
      driftFactor: 0.85,
      brakePower: 37,
      gears: 5,
      gearRatios: [2.77, 1.71, 1.23, 0.96, 0.77],
      idleRPM: 1150,
      shiftTime: 0.24,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.85,
      engineBrake: 1.08,
      aeroDragCoeff: 0.000155,
      suspStiff: 1.42,
      turnInBias: 1.15,
      oversteerBias: 0.22,
      wheelspinFactor: 0.78,
      steerResponse: 1.1,
    },
    description: "恩佐·法拉利最後的遺作！1100 公斤極輕車重與雙渦輪 V8 帶來最純粹狂野的機械操控。",
  },
  {
    id: "countach_qv",
    price: 130000,
    tuneMult: 2,
    name: "Lamborghini Countach LP5000 QV",
    zhName: "林寶堅尼 Countach QV",
    year: 1985,
    origin: "ITALY",
    category: "SUPERCAR",
    drivetrain: "MR",
    powerHP: 455,
    actualHP: 455,
    weightKg: 1490,
    topSpeedKmh: 300,
    redlineRPM: 7500,
    engineType: "v12_na",
    bodyStyle: "wedge_extreme",
    wingStyle: "gt",
    exhaustStyle: "quad",
    wheelStyle: "classic5",
    colors: [
      { name: "Bianco Perlato", hex: "#f0f1f4", rim: "#d9b95b" },
      { name: "Giallo Fly", hex: "#f0c818", rim: "#cfd5de" },
      { name: "Rosso Siviglia", hex: "#cf2027", rim: "#cfd5de" },
    ],
    physics: {
      accel: 21.5,
      topSpeedMs: 83.5,
      grip: 1.1,
      downforce: 0.28,
      driftFactor: 0.84,
      brakePower: 34,
      gears: 5,
      gearRatios: [2.23, 1.62, 1.09, 0.85, 0.71],
      idleRPM: 1050,
      shiftTime: 0.27,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "v12_na",
      turboLag: 0,
      engineBrake: 1.12,
      aeroDragCoeff: 0.000185,
      suspStiff: 1.18,
      turnInBias: 1.08,
      oversteerBias: 0.20,
      wheelspinFactor: 0.70,
      steerResponse: 1.02,
    },
    description: "甘迪尼經典楔形美學與自然進氣 5.2L V12 引擎，80 年代海報超跑的永恆圖騰。",
  },
  {
    id: "mclaren_f1_lm",
    price: 130000,
    tuneMult: 2,
    name: "McLaren F1 LM",
    zhName: "麥拿倫 F1 LM",
    year: 1995,
    origin: "UK",
    category: "HYPERCAR",
    drivetrain: "MR",
    powerHP: 680,
    actualHP: 680,
    weightKg: 1062,
    topSpeedKmh: 362,
    redlineRPM: 8500,
    engineType: "v12_na",
    bodyStyle: "hyper_lm",
    wingStyle: "gt",
    roofScoop: true,
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    colors: [
      { name: "Papaya Orange", hex: "#f06816", rim: "#262a32" },
      { name: "Historic Silver", hex: "#b8c0cc", rim: "#262a32" },
    ],
    physics: {
      accel: 26.8,
      topSpeedMs: 100.5,
      grip: 1.25,
      downforce: 0.50,
      driftFactor: 0.9,
      brakePower: 40.5,
      gears: 6,
      gearRatios: [3.23, 2.19, 1.71, 1.39, 1.16, 0.93],
      idleRPM: 1250,
      shiftTime: 0.13,
      upshiftFrac: 0.96,
      downshiftFrac: 0.52,
      torqueProfile: "v12_na",
      turboLag: 0,
      engineBrake: 1.32,
      aeroDragCoeff: 0.000142,
      suspStiff: 1.78,
      turnInBias: 1.17,
      oversteerBias: 0.16,
      wheelspinFactor: 0.72,
      steerResponse: 1.15,
    },
    description: "紀念 1995 勒芒冠軍的輕量化神獸，中央駕駛座與 BMW 6.1L 自然進氣 V12 爆發 680 匹馬力。",
  },
  {
    id: "viper_gts",
    price: 45000,
    tuneMult: 1.5,
    name: "Dodge Viper GTS",
    zhName: "道奇 Viper GTS (SR II)",
    year: 1996,
    origin: "USA",
    category: "MUSCLE GT",
    drivetrain: "FR",
    powerHP: 450,
    actualHP: 455,
    weightKg: 1530,
    topSpeedKmh: 298,
    redlineRPM: 6200,
    engineType: "v10_na",
    bodyStyle: "viper",
    wingStyle: "none",
    racingStripes: "#f2f4f8",
    exhaustStyle: "center_dual",
    wheelStyle: "classic5",
    colors: [
      { name: "GTS Blue / White Stripes", hex: "#1b44b8", rim: "#d2d6de" },
      { name: "Viper Red / White Stripes", hex: "#c81e24", rim: "#d2d6de" },
    ],
    physics: {
      accel: 22.0,
      topSpeedMs: 82.8,
      grip: 1.06,
      downforce: 0.22,
      driftFactor: 0.80,
      brakePower: 34,
      gears: 6,
      gearRatios: [2.66, 1.78, 1.30, 1.00, 0.74, 0.58],
      idleRPM: 850,
      shiftTime: 0.25,
      upshiftFrac: 0.94,
      downshiftFrac: 0.46,
      torqueProfile: "muscle_v10",
      turboLag: 0,
      engineBrake: 1.22,
      aeroDragCoeff: 0.000168,
      suspStiff: 1.06,
      turnInBias: 1.04,
      oversteerBias: 0.26,
      wheelspinFactor: 0.88,
      steerResponse: 1.02,
    },
    description: "8.0L V10 巨獸級大排量與經典藍底白雙條紋塗裝，充滿初代 GT 封面記憶的美式毒蛇。",
  },
  {
    id: "ford_gt40",
    price: 130000,
    tuneMult: 2,
    name: "Ford GT40 Mk II",
    zhName: "福特 GT40 Mk II",
    year: 1966,
    origin: "USA",
    category: "LE MANS CLASSIC",
    drivetrain: "MR",
    powerHP: 485,
    actualHP: 485,
    weightKg: 1217,
    topSpeedKmh: 335,
    redlineRPM: 6800,
    engineType: "v8_na",
    bodyStyle: "lemans_classic",
    wingStyle: "none",
    racingStripes: "#eb6b1c",
    exhaustStyle: "center_dual",
    wheelStyle: "classic5",
    colors: [
      { name: "Gulf Sky Blue / Orange", hex: "#5cb2e0", rim: "#2a2e38" },
      { name: "Black / Silver Stripes", hex: "#20242c", rim: "#cfd5de" },
    ],
    physics: {
      accel: 22.6,
      topSpeedMs: 93,
      grip: 1.12,
      downforce: 0.3,
      driftFactor: 0.85,
      brakePower: 34,
      gears: 4,
      gearRatios: [2.20, 1.56, 1.18, 0.92],
      idleRPM: 1000,
      shiftTime: 0.26,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "v8_classic",
      turboLag: 0,
      engineBrake: 1.15,
      aeroDragCoeff: 0.000145,
      suspStiff: 0.88,
      turnInBias: 1.08,
      oversteerBias: 0.18,
      wheelspinFactor: 0.74,
      steerResponse: 1.04,
    },
    description: "1966 年稱霸勒芒 24 小時耐力賽的傳奇低矮戰車，427 立方英吋 7.0L V8 聲浪震耳欲聾。",
  },
  {
    id: "toyota_gt_one",
    price: 130000,
    tuneMult: 2,
    name: "Toyota GT-One (TS020)",
    zhName: "豐田 GT-One TS020",
    year: 1999,
    origin: "JAPAN",
    category: "GT1 PROTOTYPE",
    drivetrain: "MR",
    powerHP: 600,
    actualHP: 630,
    weightKg: 900,
    topSpeedKmh: 358,
    redlineRPM: 8200,
    engineType: "v8_turbo",
    bodyStyle: "lemans_gt1",
    wingStyle: "gt1",
    accentHex: "#f4f6fa",
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    colors: [
      { name: "Team TTE Red & White", hex: "#d61e26", rim: "#cfd5de" },
      { name: "Test Carbon Black", hex: "#22252c", rim: "#d9b95b" },
    ],
    physics: {
      accel: 28.0,
      topSpeedMs: 99.5,
      grip: 1.48,
      downforce: 0.88,
      driftFactor: 0.96,
      brakePower: 47,
      gears: 6,
      gearRatios: [2.85, 2.08, 1.62, 1.30, 1.08, 0.90],
      idleRPM: 1800,
      shiftTime: 0.09,
      upshiftFrac: 0.96,
      downshiftFrac: 0.54,
      torqueProfile: "turbo_modern",
      turboLag: 0.32,
      engineBrake: 1.48,
      aeroDragCoeff: 0.00019,
      suspStiff: 2.35,
      turnInBias: 1.18,
      oversteerBias: 0.06,
      wheelspinFactor: 0.42,
      steerResponse: 1.16,
    },
    description: "GT2 最強代表原型賽車！僅 900 公斤的碳纖維底盤與地面效應下壓力，直道極速逼近 360 km/h。",
  },
  {
    id: "f1_2026_proto",
    price: 300000,
    tuneMult: 3,
    name: "Apex-26 F1 Prototype (2026 Spec)",
    zhName: "2026年F1原型車 (Apex-26)",
    year: 2026,
    origin: "FIA 2026",
    category: "2026 F1 PROTOTYPE",
    drivetrain: "F1 HYBRID",
    powerHP: 1020,
    actualHP: 1020,
    weightKg: 768,
    topSpeedKmh: 372,
    redlineRPM: 13500,
    engineType: "f1_2026",
    bodyStyle: "f1_2026",
    wingStyle: "f1_active",
    exhaustStyle: "center_f1",
    wheelStyle: "aero_f1",
    isF12026: true,
    isOpenWheel: true,
    colors: [
      { name: "Carbon Papaya / Cyan", hex: "#1b1f29", accent: "#ff6a18", accent2: "#1ae0f0", rim: "#1ae0f0" },
      { name: "Silver Arrows 26", hex: "#c8d0dc", accent: "#00d4be", accent2: "#181c22", rim: "#00d4be" },
      { name: "Scuderia Rosso 26", hex: "#d81b22", accent: "#f2c628", accent2: "#181a20", rim: "#f2c628" },
    ],
    physics: {
      accel: 34.5,
      topSpeedMs: 103.5,
      grip: 1.72,
      downforce: 1.38,
      driftFactor: 0.98,
      brakePower: 58,
      gears: 8,
      gearRatios: [3.10, 2.42, 1.94, 1.58, 1.32, 1.13, 0.98, 0.86],
      idleRPM: 4200,
      shiftTime: 0.04,
      upshiftFrac: 0.965,
      downshiftFrac: 0.56,
      torqueProfile: "f1_hybrid",
      turboLag: 0.08,
      engineBrake: 1.65,
      aeroDragCoeff: 0.000225,
      suspStiff: 3.1,
      turnInBias: 1.24,
      oversteerBias: 0.03,
      wheelspinFactor: 0.36,
      steerResponse: 1.24,
    },
    description: "符合 2026 年 F1 新世代規則的原型賽車！更輕巧靈活底盤、50/50 油電混合動力，搭載主動式 X/Z 雙模式空力尾翼與 MOM (Manual Override Mode) 350kW 電能超車加速鍵！",
  },
  // === 14 NEW LEGENDARY CARS (#17 - #30) ===
  {
    id: "mazda_mx5_na",
    price: 15000,
    tuneMult: 1,
    name: "Mazda MX-5 / Roadster (NA8C)",
    zhName: "萬事得 MX-5 Roadster (NA8C)",
    year: 1993,
    origin: "JAPAN",
    category: "LIGHTWEIGHT ROADSTER",
    drivetrain: "FR",
    powerHP: 130,
    actualHP: 130,
    weightKg: 990,
    topSpeedKmh: 202,
    redlineRPM: 7200,
    engineType: "i4_na",
    bodyStyle: "roadster_na",
    wingStyle: "none",
    exhaustStyle: "single_r",
    wheelStyle: "watanabe8",
    colors: [
      { name: "Classic Red", hex: "#d62229", rim: "#cfd5de" },
      { name: "Mariner Blue", hex: "#1b68cc", rim: "#cfd5de" },
      { name: "Crystal White", hex: "#f0f2f5", rim: "#cfd5de" },
      { name: "Sakura Pink", hex: "#f472b6", accent: "#1c1f26", rim: "#e2e6ee" },
    ],
    physics: {
      accel: 15.2,
      topSpeedMs: 56.2,
      grip: 1.09,
      downforce: 0.06,
      driftFactor: 0.78,
      brakePower: 29.0,
      gears: 5,
      gearRatios: [3.14, 1.89, 1.33, 1.00, 0.81],
      idleRPM: 900,
      shiftTime: 0.25,
      upshiftFrac: 0.96,
      downshiftFrac: 0.48,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 0.92,
      aeroDragCoeff: 0.000178,
      suspStiff: 0.74,
      turnInBias: 1.15,
      oversteerBias: 0.17,
      wheelspinFactor: 0.42,
      steerResponse: 1.18,
    },
    description: "人馬一體開篷輕量 FR 經典！僅 990 kg 車重配搭經典跳燈與 50:50 前後配重，彎道指向輕盈易控。",
  },
  {
    id: "honda_civic_ek9",
    price: 22000,
    tuneMult: 1,
    name: "Honda Civic Type R (EK9)",
    zhName: "本田 Civic Type R (EK9)",
    year: 1997,
    origin: "JAPAN",
    category: "FF HOT HATCH",
    drivetrain: "FF",
    powerHP: 185,
    actualHP: 185,
    weightKg: 1050,
    topSpeedKmh: 225,
    redlineRPM: 8900,
    engineType: "i4_na",
    bodyStyle: "hot_hatch",
    wingStyle: "hatch_wing",
    exhaustStyle: "single_r",
    wheelStyle: "nismo6",
    accentHex: "#d61e26",
    colors: [
      { name: "Championship White", hex: "#f2efe6", rim: "#f2efe6", accent: "#d61e26" },
      { name: "Sunlight Yellow", hex: "#f0c618", rim: "#cfd5de", accent: "#d61e26" },
      { name: "Starlight Black", hex: "#1c1f26", rim: "#f2efe6", accent: "#d61e26" },
    ],
    physics: {
      accel: 17.4,
      topSpeedMs: 62.5,
      grip: 1.13,
      downforce: 0.14,
      driftFactor: 0.93,
      brakePower: 32.5,
      gears: 5,
      gearRatios: [3.23, 2.11, 1.46, 1.11, 0.85],
      idleRPM: 1050,
      shiftTime: 0.21,
      upshiftFrac: 0.965,
      downshiftFrac: 0.50,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.06,
      aeroDragCoeff: 0.000172,
      suspStiff: 1.24,
      turnInBias: 1.13,
      oversteerBias: -0.06,
      wheelspinFactor: 0.36,
      steerResponse: 1.15,
    },
    description: "初代紅章神車！B16B 1.6L 自然進氣高轉 VTEC 爆發 8,900 RPM 嘶吼，極致前驅輕量鋼砲手感。",
  },
  {
    id: "lancia_delta_hf",
    price: 32000,
    tuneMult: 1.2,
    name: "Lancia Delta HF Integrale Evo II",
    zhName: "領先 Delta HF Integrale Evo II",
    year: 1993,
    origin: "ITALY",
    category: "RALLY ICON",
    drivetrain: "4WD",
    powerHP: 215,
    actualHP: 215,
    weightKg: 1340,
    topSpeedKmh: 224,
    redlineRPM: 6800,
    engineType: "i4_turbo",
    bodyStyle: "hot_hatch",
    wingStyle: "rally_hatch",
    exhaustStyle: "single_r",
    wheelStyle: "rally_gold",
    accentHex: "#d61e26",
    colors: [
      { name: "Rosso Monza", hex: "#cc1e26", rim: "#e4e7ee", accent: "#1b44b8" },
      { name: "Bianco Martini", hex: "#f2f4f8", rim: "#e4e7ee", accent: "#1b44b8" },
      { name: "Giallo Ginestra", hex: "#f0c818", rim: "#cfd5de", accent: "#1c2028" },
    ],
    physics: {
      accel: 18.2,
      topSpeedMs: 62.2,
      grip: 1.17,
      downforce: 0.16,
      driftFactor: 0.91,
      brakePower: 32.0,
      gears: 5,
      gearRatios: [3.50, 2.18, 1.52, 1.16, 0.92],
      idleRPM: 950,
      shiftTime: 0.23,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.58,
      engineBrake: 1.0,
      aeroDragCoeff: 0.00019,
      suspStiff: 1.08,
      turnInBias: 1.04,
      oversteerBias: -0.02,
      wheelspinFactor: 0.15,
      steerResponse: 1.07,
    },
    description: "WRC 六連霸傳奇拉力戰車！經典寬體外拋輪拱、四圓頭燈與可調傾角尾翼，全時四驅出彎咬地穩健。",
  },
  {
    id: "bmw_m3_e30",
    price: 35000,
    tuneMult: 1.2,
    name: "BMW M3 Sport Evolution (E30)",
    zhName: "寶馬 M3 Sport Evolution (E30)",
    year: 1990,
    origin: "GERMANY",
    category: "TOURING LEGEND",
    drivetrain: "FR",
    powerHP: 238,
    actualHP: 238,
    weightKg: 1200,
    topSpeedKmh: 248,
    redlineRPM: 7500,
    engineType: "i4_na",
    bodyStyle: "boxy_coupe",
    wingStyle: "dtm",
    exhaustStyle: "dual_split",
    wheelStyle: "watanabe8",
    accentHex: "#d61e26",
    colors: [
      { name: "Brilliant Red", hex: "#cf2027", rim: "#cfd5de", accent: "#181c22" },
      { name: "Jet Black / M-Trim", hex: "#1b1e24", rim: "#d2d6de", accent: "#d61e26" },
      { name: "Alpine White", hex: "#eef0f4", rim: "#cfd5de", accent: "#1b4ec4" },
    ],
    physics: {
      accel: 18.0,
      topSpeedMs: 68.8,
      grip: 1.14,
      downforce: 0.20,
      driftFactor: 0.84,
      brakePower: 33.0,
      gears: 5,
      gearRatios: [3.72, 2.40, 1.77, 1.26, 1.00],
      idleRPM: 950,
      shiftTime: 0.23,
      upshiftFrac: 0.96,
      downshiftFrac: 0.48,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.08,
      aeroDragCoeff: 0.000175,
      suspStiff: 1.22,
      turnInBias: 1.10,
      oversteerBias: 0.14,
      wheelspinFactor: 0.48,
      steerResponse: 1.11,
    },
    description: "DTM 房車賽統治者！2.5L S14 高轉直四引擎與經典方正寬體車身，純粹精準嘅德系 FR 彎道機器。",
  },
  {
    id: "nissan_silvia_s15",
    price: 36000,
    tuneMult: 1.2,
    name: "Nissan Silvia Spec-R (S15)",
    zhName: "日產 Silvia Spec-R (S15)",
    year: 1999,
    origin: "JAPAN",
    category: "JDM DRIFT ICON",
    drivetrain: "FR",
    powerHP: 250,
    actualHP: 250,
    weightKg: 1240,
    topSpeedKmh: 255,
    redlineRPM: 7500,
    engineType: "i4_turbo",
    bodyStyle: "curvy_coupe",
    wingStyle: "gt",
    exhaustStyle: "single_r",
    wheelStyle: "nismo6",
    colors: [
      { name: "Pewter Grey", hex: "#8e96a3", rim: "#d2d6de" },
      { name: "Brilliant Blue", hex: "#1b5ac8", rim: "#e0b83a" },
      { name: "Lightning Yellow", hex: "#efc61e", rim: "#262a32" },
    ],
    physics: {
      accel: 18.8,
      topSpeedMs: 70.8,
      grip: 1.12,
      downforce: 0.22,
      driftFactor: 0.75,
      brakePower: 33.5,
      gears: 6,
      gearRatios: [3.63, 2.20, 1.54, 1.21, 1.00, 0.77],
      idleRPM: 950,
      shiftTime: 0.20,
      upshiftFrac: 0.955,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.46,
      engineBrake: 0.98,
      aeroDragCoeff: 0.000155,
      suspStiff: 1.15,
      turnInBias: 1.10,
      oversteerBias: 0.22,
      wheelspinFactor: 0.60,
      steerResponse: 1.10,
    },
    description: "SR20DET 渦輪引擎配 6 速手波，流線修長車身與極佳後輪寬容度，公認最平衡嘅 FR 甩尾跑車。",
  },
  {
    id: "jaguar_xj220",
    price: 115000,
    tuneMult: 1.8,
    name: "Jaguar XJ220",
    zhName: "積架 XJ220",
    year: 1992,
    origin: "UK",
    category: "90S SUPERCAR",
    drivetrain: "MR",
    powerHP: 542,
    actualHP: 542,
    weightKg: 1470,
    topSpeedKmh: 342,
    redlineRPM: 7500,
    engineType: "v6_turbo",
    bodyStyle: "xj220",
    wingStyle: "none",
    exhaustStyle: "dual_split",
    wheelStyle: "classic5",
    colors: [
      { name: "Spa Silver", hex: "#b4bcc9", rim: "#cfd5de" },
      { name: "Le Mans Blue", hex: "#1e3d82", rim: "#cfd5de" },
      { name: "British Racing Green", hex: "#14472c", rim: "#d9b95b" },
    ],
    physics: {
      accel: 23.0,
      topSpeedMs: 95.0,
      grip: 1.15,
      downforce: 0.34,
      driftFactor: 0.87,
      brakePower: 35.5,
      gears: 5,
      gearRatios: [3.00, 1.95, 1.42, 1.09, 0.85],
      idleRPM: 1000,
      shiftTime: 0.22,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.76,
      engineBrake: 1.02,
      aeroDragCoeff: 0.000138,
      suspStiff: 1.25,
      turnInBias: 1.07,
      oversteerBias: 0.16,
      wheelspinFactor: 0.66,
      steerResponse: 1.04,
    },
    description: "90 年代極速紀錄保持者！超修長低風阻鋁合金中置車身，3.5L V6 雙渦輪後段極速直逼 342 km/h。",
  },
  {
    id: "pagani_zonda_c12",
    price: 145000,
    tuneMult: 2,
    name: "Pagani Zonda C12",
    zhName: "帕加尼 Zonda C12",
    year: 1999,
    origin: "ITALY",
    category: "HYPERCAR",
    drivetrain: "MR",
    powerHP: 602,
    actualHP: 602,
    weightKg: 1230,
    topSpeedKmh: 335,
    redlineRPM: 7800,
    engineType: "v12_na",
    bodyStyle: "hyper_lm",
    wingStyle: "zonda",
    exhaustStyle: "center_quad",
    wheelStyle: "centerlock",
    colors: [
      { name: "Argento Metallic", hex: "#c0c8d4", rim: "#d4d8e0", accent: "#22262e" },
      { name: "Blu Francia", hex: "#1b56b8", rim: "#cfd5de", accent: "#1b1e24" },
      { name: "Giallo Pagani", hex: "#f0c818", rim: "#262a32", accent: "#1b1e24" },
    ],
    physics: {
      accel: 25.0,
      topSpeedMs: 93.0,
      grip: 1.23,
      downforce: 0.46,
      driftFactor: 0.90,
      brakePower: 39.5,
      gears: 6,
      gearRatios: [3.15, 2.15, 1.56, 1.20, 0.96, 0.78],
      idleRPM: 1100,
      shiftTime: 0.16,
      upshiftFrac: 0.96,
      downshiftFrac: 0.50,
      torqueProfile: "v12_na",
      turboLag: 0,
      engineBrake: 1.24,
      aeroDragCoeff: 0.000148,
      suspStiff: 1.65,
      turnInBias: 1.15,
      oversteerBias: 0.15,
      wheelspinFactor: 0.64,
      steerResponse: 1.13,
    },
    description: "藝術品級碳纖維超跑！搭載 AMG 自然進氣 V12 與標誌性圓形中置四出排氣管，聲浪與機械質感絕頂。",
  },
  {
    id: "ferrari_f8",
    price: 165000,
    tuneMult: 2,
    name: "Ferrari F8 Tributo",
    zhName: "法拉利 F8 Tributo",
    year: 2019,
    origin: "ITALY",
    category: "MODERN SUPERCAR",
    drivetrain: "MR",
    powerHP: 720,
    actualHP: 720,
    weightKg: 1435,
    topSpeedKmh: 340,
    redlineRPM: 8000,
    engineType: "v8_turbo",
    bodyStyle: "wedge_mr",
    wingStyle: "lip",
    dualRoundTail: true,
    exhaustStyle: "dual_split",
    wheelStyle: "classic5",
    colors: [
      { name: "Rosso Corsa", hex: "#dc1c24", rim: "#cfd5de" },
      { name: "Giallo Modena", hex: "#f0c618", rim: "#262a32" },
      { name: "Blu Corsa", hex: "#1958c4", rim: "#cfd5de" },
    ],
    physics: {
      accel: 26.8,
      topSpeedMs: 94.5,
      grip: 1.29,
      downforce: 0.54,
      driftFactor: 0.93,
      brakePower: 42.5,
      gears: 7,
      gearRatios: [3.34, 2.34, 1.72, 1.32, 1.04, 0.85, 0.69],
      idleRPM: 1150,
      shiftTime: 0.08,
      upshiftFrac: 0.965,
      downshiftFrac: 0.52,
      torqueProfile: "turbo_modern",
      turboLag: 0.18,
      engineBrake: 1.28,
      aeroDragCoeff: 0.000156,
      suspStiff: 1.78,
      turnInBias: 1.16,
      oversteerBias: 0.12,
      wheelspinFactor: 0.52,
      steerResponse: 1.15,
    },
    description: "致敬法拉利史上最強中置 V8！720 PS 雙渦輪極速 340 km/h，配備 S-Duct 車頭氣道、雙圓尾燈與閃電 7 速雙離合。",
  },
  {
    id: "mercedes_clk_gtr",
    price: 210000,
    tuneMult: 2.5,
    name: "Mercedes-Benz CLK GTR",
    zhName: "平治 CLK GTR",
    year: 1998,
    origin: "GERMANY",
    category: "GT1 PROTOTYPE",
    drivetrain: "MR",
    powerHP: 612,
    actualHP: 612,
    weightKg: 1000,
    topSpeedKmh: 344,
    redlineRPM: 8000,
    engineType: "v12_na",
    bodyStyle: "lemans_gt1",
    wingStyle: "gt1",
    roofScoop: true,
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    accentHex: "#20242c",
    colors: [
      { name: "FIA GT1 Silver Arrow", hex: "#c8d0dc", rim: "#cfd5de", accent: "#22262e" },
      { name: "D2 Privat Silver / Black", hex: "#aeb6c4", rim: "#262a32", accent: "#d61e26" },
    ],
    physics: {
      accel: 27.0,
      topSpeedMs: 95.6,
      grip: 1.44,
      downforce: 0.80,
      driftFactor: 0.95,
      brakePower: 45.0,
      gears: 6,
      gearRatios: [2.88, 2.08, 1.58, 1.26, 1.04, 0.86],
      idleRPM: 1500,
      shiftTime: 0.10,
      upshiftFrac: 0.96,
      downshiftFrac: 0.54,
      torqueProfile: "v12_na",
      turboLag: 0,
      engineBrake: 1.42,
      aeroDragCoeff: 0.000182,
      suspStiff: 2.25,
      turnInBias: 1.17,
      oversteerBias: 0.07,
      wheelspinFactor: 0.44,
      steerResponse: 1.15,
    },
    description: "稱霸 1998 FIA GT1 錦標賽嘅銀箭戰車！1000 kg 碳纖寬體配 6.0L V12 與巨型後尾翼，高速彎極致穩定。",
  },
  {
    id: "mazda_787b",
    price: 230000,
    tuneMult: 2.5,
    name: "Mazda 787B",
    zhName: "萬事得 787B",
    year: 1991,
    origin: "JAPAN",
    category: "GROUP C LEGEND",
    drivetrain: "MR",
    powerHP: 700,
    actualHP: 700,
    weightKg: 830,
    topSpeedKmh: 352,
    redlineRPM: 9000,
    engineType: "rotary_4",
    bodyStyle: "lemans_gt1",
    wingStyle: "gt1",
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    accentHex: "#0f8c44",
    colors: [
      { name: "Renown Orange / Green #55", hex: "#f25818", accent: "#0f8c44", accent2: "#f4f6fa", rim: "#e0b83a" },
      { name: "Mazdaspeed White / Blue", hex: "#eef0f5", accent: "#1b56c6", accent2: "#d61e26", rim: "#cfd5de" },
    ],
    physics: {
      accel: 28.4,
      topSpeedMs: 97.8,
      grip: 1.47,
      downforce: 0.86,
      driftFactor: 0.96,
      brakePower: 46.5,
      gears: 5,
      gearRatios: [2.62, 1.88, 1.44, 1.14, 0.90],
      idleRPM: 2200,
      shiftTime: 0.12,
      upshiftFrac: 0.965,
      downshiftFrac: 0.54,
      torqueProfile: "rotary",
      turboLag: 0,
      engineBrake: 1.38,
      aeroDragCoeff: 0.00018,
      suspStiff: 2.45,
      turnInBias: 1.19,
      oversteerBias: 0.06,
      wheelspinFactor: 0.44,
      steerResponse: 1.17,
    },
    description: "1991 勒芒 24 小時冠軍！日本首部奪冠神車，830 kg 極輕車身與 R26B 四轉子 9,000 RPM 傳奇高頻聲浪。",
  },
  {
    id: "mclaren_mp4_4",
    price: 260000,
    tuneMult: 2.8,
    name: "McLaren MP4/4 (1988)",
    zhName: "麥拿倫 MP4/4 (1988)",
    year: 1988,
    origin: "UK",
    category: "CLASSIC F1 TURBO",
    drivetrain: "F1",
    powerHP: 685,
    actualHP: 685,
    weightKg: 540,
    topSpeedKmh: 336,
    redlineRPM: 12500,
    engineType: "v6_turbo",
    bodyStyle: "f1_classic",
    f1Era: "mp4_4",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "classic5",
    isOpenWheel: true,
    colors: [
      { name: "Classic Red & White #12", hex: "#f2f4f8", accent: "#e62424", accent2: "#f0c818", rim: "#22252c" },
      { name: "Classic Red & White #11", hex: "#f2f4f8", accent: "#e62424", accent2: "#1b56c6", rim: "#22252c" },
    ],
    physics: {
      accel: 30.2,
      topSpeedMs: 93.5,
      grip: 1.56,
      downforce: 1.08,
      driftFactor: 0.97,
      brakePower: 52.0,
      gears: 6,
      gearRatios: [2.95, 2.25, 1.78, 1.44, 1.18, 0.96],
      idleRPM: 3600,
      shiftTime: 0.14,
      upshiftFrac: 0.96,
      downshiftFrac: 0.54,
      torqueProfile: "turbo_lag",
      turboLag: 0.68,
      engineBrake: 1.48,
      aeroDragCoeff: 0.000215,
      suspStiff: 2.75,
      turnInBias: 1.22,
      oversteerBias: 0.08,
      wheelspinFactor: 0.52,
      steerResponse: 1.21,
    },
    description: "1988 賽季 16 戰 15 勝神話！540 kg 超輕低矮車身配搭本田 1.5L V6 雙渦輪與傳統 6 速手波，渦輪爆發極為狂暴。",
  },
  {
    id: "williams_fw14b",
    price: 280000,
    tuneMult: 2.8,
    name: "Williams FW14B (1992)",
    zhName: "威廉士 FW14B (1992)",
    year: 1992,
    origin: "UK",
    category: "CLASSIC F1 V10",
    drivetrain: "F1",
    powerHP: 760,
    actualHP: 760,
    weightKg: 505,
    topSpeedKmh: 342,
    redlineRPM: 14200,
    engineType: "f1_v10",
    bodyStyle: "f1_classic",
    f1Era: "fw14b",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "classic5",
    isOpenWheel: true,
    colors: [
      { name: "Blue / Yellow / White #5", hex: "#1438a8", accent: "#f2c618", accent2: "#e62424", rim: "#22252c" },
      { name: "Blue / Yellow / White #6", hex: "#1438a8", accent: "#f2c618", accent2: "#f2f4f8", rim: "#22252c" },
    ],
    physics: {
      accel: 31.6,
      topSpeedMs: 95.0,
      grip: 1.66,
      downforce: 1.18,
      driftFactor: 0.98,
      brakePower: 54.0,
      gears: 6,
      gearRatios: [3.05, 2.34, 1.85, 1.50, 1.22, 1.00],
      idleRPM: 4000,
      shiftTime: 0.06,
      upshiftFrac: 0.965,
      downshiftFrac: 0.56,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.58,
      aeroDragCoeff: 0.00022,
      suspStiff: 2.95,
      turnInBias: 1.24,
      oversteerBias: 0.04,
      wheelspinFactor: 0.36,
      steerResponse: 1.23,
    },
    description: "主動懸掛黑科技神車！僅 505 kg 配搭雷諾 3.5L 高轉 V10 引擎與 6 速半自動撥片波箱，過彎抓地力驚人。",
  },
  {
    id: "brawn_bgp001",
    price: 275000,
    tuneMult: 2.8,
    name: "Brawn BGP 001 (2009)",
    zhName: "布朗 BGP 001 (2009)",
    year: 2009,
    origin: "UK",
    category: "MODERN F1 V8",
    drivetrain: "F1",
    powerHP: 750,
    actualHP: 750,
    weightKg: 605,
    topSpeedKmh: 345,
    redlineRPM: 18000,
    engineType: "f1_v8",
    bodyStyle: "f1_classic",
    f1Era: "bgp001",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "aero_f1",
    isOpenWheel: true,
    colors: [
      { name: "White / Fluo Yellow #22", hex: "#f4f6fa", accent: "#d8ff1e", accent2: "#16181e", rim: "#1c2028" },
      { name: "White / Fluo Yellow #23", hex: "#f4f6fa", accent: "#d8ff1e", accent2: "#e62424", rim: "#1c2028" },
    ],
    physics: {
      accel: 31.2,
      topSpeedMs: 95.8,
      grip: 1.63,
      downforce: 1.22,
      driftFactor: 0.98,
      brakePower: 55.0,
      gears: 7,
      gearRatios: [3.10, 2.40, 1.92, 1.56, 1.28, 1.07, 0.90],
      idleRPM: 4400,
      shiftTime: 0.045,
      upshiftFrac: 0.965,
      downshiftFrac: 0.56,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.62,
      aeroDragCoeff: 0.000222,
      suspStiff: 3.0,
      turnInBias: 1.23,
      oversteerBias: 0.03,
      wheelspinFactor: 0.34,
      steerResponse: 1.23,
    },
    description: "2009 雙層擴散器奇蹟冠軍車！簡約白黑螢光黃塗裝，750 PS 高轉 V8 引擎與極致平衡下壓力。",
  },
  {
    id: "ferrari_f2007",
    price: 290000,
    tuneMult: 3,
    name: "Ferrari F2007 (2007)",
    zhName: "法拉利 F2007 (2007)",
    year: 2007,
    origin: "ITALY",
    category: "MODERN F1 V8",
    drivetrain: "F1",
    powerHP: 785,
    actualHP: 785,
    weightKg: 605,
    topSpeedKmh: 350,
    redlineRPM: 19000,
    engineType: "f1_v8",
    bodyStyle: "f1_classic",
    f1Era: "f2007",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "aero_f1",
    isOpenWheel: true,
    colors: [
      { name: "Rosso Scuderia Metallic #6", hex: "#c8141c", accent: "#f4f6fa", accent2: "#181a20", rim: "#1c2028" },
      { name: "Rosso Scuderia Metallic #5", hex: "#c8141c", accent: "#f2c618", accent2: "#181a20", rim: "#1c2028" },
    ],
    physics: {
      accel: 32.4,
      topSpeedMs: 97.2,
      grip: 1.67,
      downforce: 1.28,
      driftFactor: 0.98,
      brakePower: 56.5,
      gears: 7,
      gearRatios: [3.12, 2.42, 1.94, 1.58, 1.30, 1.09, 0.92],
      idleRPM: 4500,
      shiftTime: 0.04,
      upshiftFrac: 0.968,
      downshiftFrac: 0.56,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.65,
      aeroDragCoeff: 0.000226,
      suspStiff: 3.05,
      turnInBias: 1.25,
      oversteerBias: 0.03,
      wheelspinFactor: 0.34,
      steerResponse: 1.24,
    },
    description: "紅魔最後一座車手世界冠軍座駕！金屬紅塗裝、19,000 RPM 2.4L 自然進氣 V8、極高下壓力與無縫 7 速波箱。",
  },
  {
    id: "porsche_carrera_gt",
    price: 185000,
    tuneMult: 2.2,
    name: "Porsche Carrera GT",
    zhName: "保時捷 Carrera GT",
    year: 2004,
    origin: "GERMANY",
    category: "V10 HYPERCAR",
    drivetrain: "MR",
    powerHP: 612,
    actualHP: 612,
    weightKg: 1380,
    topSpeedKmh: 330,
    redlineRPM: 8400,
    engineType: "v10_highrev",
    bodyStyle: "wedge_mr",
    openTarga: true,
    wingStyle: "lip",
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    colors: [
      { name: "GT Silver Metallic", hex: "#bcc4cf", rim: "#d4d8e0", accent: "#22262e" },
      { name: "Guards Red", hex: "#d91e26", rim: "#d4d8e0", accent: "#1e222a" },
      { name: "Fayence Yellow", hex: "#f0c418", rim: "#2a2e36", accent: "#1e222a" },
    ],
    physics: {
      accel: 25.4,
      topSpeedMs: 91.7,
      grip: 1.26,
      downforce: 0.48,
      driftFactor: 0.89,
      brakePower: 41.5,
      gears: 6,
      gearRatios: [3.20, 2.12, 1.54, 1.20, 0.97, 0.80],
      idleRPM: 1150,
      shiftTime: 0.14,
      upshiftFrac: 0.96,
      downshiftFrac: 0.52,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.32,
      aeroDragCoeff: 0.000148,
      suspStiff: 1.82,
      turnInBias: 1.17,
      oversteerBias: 0.16,
      wheelspinFactor: 0.62,
      steerResponse: 1.15,
    },
    description: "源自利曼原型賽車的 5.7L 自然進氣 V10 名機！配搭純粹 6 速手排、陶瓷離合器與碳纖單體車殼，聲浪與操控極限令人敬畏。",
  },
  {
    id: "lexus_lfa",
    price: 168000,
    tuneMult: 2,
    name: "Lexus LFA",
    zhName: "凌志 LFA",
    year: 2010,
    origin: "JAPAN",
    category: "V10 SUPERCAR",
    drivetrain: "FR",
    powerHP: 560,
    actualHP: 560,
    weightKg: 1480,
    topSpeedKmh: 325,
    redlineRPM: 9000,
    engineType: "v10_highrev",
    bodyStyle: "modern_coupe",
    wingStyle: "lip",
    exhaustStyle: "center_triple",
    wheelStyle: "nismo6",
    colors: [
      { name: "Whitest White", hex: "#f2f4f8", rim: "#8892a2", accent: "#1e222a" },
      { name: "Pearl Yellow", hex: "#f2c218", rim: "#262a32", accent: "#1e222a" },
      { name: "Nürburgring Orange", hex: "#f0621a", rim: "#22262e", accent: "#181a20" },
    ],
    physics: {
      accel: 24.4,
      topSpeedMs: 90.3,
      grip: 1.25,
      downforce: 0.44,
      driftFactor: 0.90,
      brakePower: 40.5,
      gears: 6,
      gearRatios: [3.24, 2.19, 1.61, 1.23, 0.97, 0.79],
      idleRPM: 1150,
      shiftTime: 0.11,
      upshiftFrac: 0.968,
      downshiftFrac: 0.54,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.28,
      aeroDragCoeff: 0.000145,
      suspStiff: 1.72,
      turnInBias: 1.13,
      oversteerBias: 0.11,
      wheelspinFactor: 0.50,
      steerResponse: 1.13,
    },
    description: "Yamaha 聯手調音的天使之吼！4.8L V10 自然進氣 0.6 秒直衝 9,000 rpm，配搭碳纖車體與標誌性倒三角中置三出排氣管。",
  },
  {
    id: "honda_s2000_ap1",
    price: 34000,
    tuneMult: 1.2,
    name: "Honda S2000 (AP1)",
    zhName: "本田 S2000 (AP1)",
    year: 1999,
    origin: "JAPAN",
    category: "JDM ROADSTER",
    drivetrain: "FR",
    powerHP: 250,
    actualHP: 250,
    weightKg: 1240,
    topSpeedKmh: 248,
    redlineRPM: 9000,
    engineType: "i4_na",
    bodyStyle: "roadster_modern",
    wingStyle: "none",
    exhaustStyle: "dual_split",
    wheelStyle: "classic5",
    colors: [
      { name: "New Formula Red", hex: "#d62027", rim: "#cfd5de" },
      { name: "Grand Prix White", hex: "#f2f3f5", rim: "#cfd5de" },
      { name: "Indy Yellow Pearl", hex: "#eec218", rim: "#262a32" },
    ],
    physics: {
      accel: 17.6,
      topSpeedMs: 68.9,
      grip: 1.15,
      downforce: 0.18,
      driftFactor: 0.86,
      brakePower: 33.5,
      gears: 6,
      gearRatios: [3.13, 2.05, 1.48, 1.16, 0.97, 0.81],
      idleRPM: 1050,
      shiftTime: 0.15,
      upshiftFrac: 0.968,
      downshiftFrac: 0.54,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.18,
      aeroDragCoeff: 0.000155,
      suspStiff: 1.24,
      turnInBias: 1.14,
      oversteerBias: 0.14,
      wheelspinFactor: 0.44,
      steerResponse: 1.13,
    },
    description: "本田創廠 50 週年獻禮！F20C 2.0L 自然進氣 VTEC 飆上 9,000 rpm，前中置後驅 50:50 配重帶來刀鋒般開篷過彎快感。",
  },
  {
    id: "evo9_gsr",
    price: 46000,
    tuneMult: 1.5,
    name: "Mitsubishi Lancer Evolution IX GSR",
    zhName: "三菱 Lancer Evo IX GSR (CT9A)",
    year: 2005,
    origin: "JAPAN",
    category: "RALLY LEGEND",
    drivetrain: "4WD",
    powerHP: 280,
    actualHP: 315,
    weightKg: 1410,
    topSpeedKmh: 268,
    redlineRPM: 7600,
    engineType: "i4_turbo",
    bodyStyle: "rally_sedan",
    wingStyle: "rally",
    exhaustStyle: "single_r",
    wheelStyle: "nismo6",
    colors: [
      { name: "Palma Red", hex: "#d41e26", rim: "#565d68" },
      { name: "Wicked White", hex: "#eef1f5", rim: "#565d68" },
      { name: "Cool Silver Metallic", hex: "#b8c0cc", rim: "#323742" },
    ],
    physics: {
      accel: 19.9,
      topSpeedMs: 74.5,
      grip: 1.22,
      downforce: 0.28,
      driftFactor: 0.90,
      brakePower: 35.8,
      gears: 6,
      gearRatios: [2.91, 1.94, 1.43, 1.10, 0.87, 0.70],
      idleRPM: 1000,
      shiftTime: 0.16,
      upshiftFrac: 0.95,
      downshiftFrac: 0.50,
      torqueProfile: "turbo_modern",
      turboLag: 0.34,
      engineBrake: 1.10,
      aeroDragCoeff: 0.000168,
      suspStiff: 1.28,
      turnInBias: 1.11,
      oversteerBias: 0.03,
      wheelspinFactor: 0.16,
      steerResponse: 1.11,
    },
    description: "名機 4G63T 最終完全體！導入 MIVEC 可變氣門正時搭配 Super AYC 電子主動偏航四驅與 6 速手排，彎道指向犀利無比。",
  },
  {
    id: "fairlady_240z",
    price: 28000,
    tuneMult: 1.1,
    name: "Nissan Fairlady Z (S30 / 240Z)",
    zhName: "日產 Fairlady Z (S30 / 240Z)",
    year: 1971,
    origin: "JAPAN",
    category: "CLASSIC JDM",
    drivetrain: "FR",
    powerHP: 151,
    actualHP: 155,
    weightKg: 1040,
    topSpeedKmh: 212,
    redlineRPM: 7000,
    engineType: "i6_na",
    bodyStyle: "classic_fastback",
    wingStyle: "lip",
    exhaustStyle: "single_r",
    wheelStyle: "watanabe8",
    colors: [
      { name: "Grand Prix Maroon", hex: "#8e1c24", rim: "#3a3e47" },
      { name: "Safari Gold / Orange", hex: "#e45618", rim: "#3a3e47" },
      { name: "Midnight Blue", hex: "#162a5e", rim: "#c4c9d2" },
    ],
    physics: {
      accel: 14.2,
      topSpeedMs: 59.0,
      grip: 1.04,
      downforce: 0.12,
      driftFactor: 0.80,
      brakePower: 28.5,
      gears: 5,
      gearRatios: [3.32, 2.08, 1.31, 1.00, 0.85],
      idleRPM: 900,
      shiftTime: 0.22,
      upshiftFrac: 0.94,
      downshiftFrac: 0.48,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.02,
      aeroDragCoeff: 0.000158,
      suspStiff: 0.94,
      turnInBias: 1.05,
      oversteerBias: 0.19,
      wheelspinFactor: 0.56,
      steerResponse: 1.03,
    },
    description: "70 年代日本跑車走向世界的開山祖師！經典長車頭短斜背、圓形凹陷頭燈與僅 1,040 kg 輕盈車身，L24 直六聲浪純粹迷人。",
  },
  {
    id: "audi_sport_quattro",
    price: 78000,
    tuneMult: 1.7,
    name: "Audi Sport quattro (B2)",
    zhName: "奧迪 Sport quattro (B2)",
    year: 1984,
    origin: "GERMANY",
    category: "GROUP B LEGEND",
    drivetrain: "4WD",
    powerHP: 306,
    actualHP: 306,
    weightKg: 1300,
    topSpeedKmh: 252,
    redlineRPM: 7200,
    engineType: "i5_turbo",
    bodyStyle: "boxy_coupe",
    wingStyle: "dtm",
    exhaustStyle: "dual_split",
    wheelStyle: "classic5",
    colors: [
      { name: "Tornado Red", hex: "#d61e24", rim: "#f0f2f6" },
      { name: "Alpine White", hex: "#f0f2f6", rim: "#f0f2f6" },
      { name: "Copenhagen Blue", hex: "#1d4b9e", rim: "#e8ecf2" },
    ],
    physics: {
      accel: 19.8,
      topSpeedMs: 70.0,
      grip: 1.17,
      downforce: 0.24,
      driftFactor: 0.88,
      brakePower: 33.8,
      gears: 5,
      gearRatios: [3.60, 2.13, 1.46, 1.07, 0.83],
      idleRPM: 1000,
      shiftTime: 0.20,
      upshiftFrac: 0.95,
      downshiftFrac: 0.48,
      torqueProfile: "turbo_lag",
      turboLag: 0.66,
      engineBrake: 1.08,
      aeroDragCoeff: 0.000182,
      suspStiff: 1.18,
      turnInBias: 1.04,
      oversteerBias: 0.02,
      wheelspinFactor: 0.22,
      steerResponse: 1.06,
    },
    description: "WRC Group B 短軸距認證怪獸！大幅縮短 320mm 軸距配搭克維拉寬體與 2.1L 直列五缸渦輪引擎，高增壓爆發力十足。",
  },
  {
    id: "ferrari_enzo",
    price: 195000,
    tuneMult: 2.3,
    name: "Ferrari Enzo Ferrari",
    zhName: "法拉利 Enzo Ferrari",
    year: 2002,
    origin: "ITALY",
    category: "V12 HYPERCAR",
    drivetrain: "MR",
    powerHP: 660,
    actualHP: 660,
    weightKg: 1365,
    topSpeedKmh: 355,
    redlineRPM: 8200,
    engineType: "v12_na",
    bodyStyle: "hyper_lm",
    wingStyle: "lip",
    dualRoundTail: true,
    exhaustStyle: "quad",
    wheelStyle: "classic5",
    colors: [
      { name: "Rosso Corsa", hex: "#dc1c24", rim: "#cfd5de" },
      { name: "Giallo Modena", hex: "#f2c618", rim: "#cfd5de" },
      { name: "Nero Daytona", hex: "#1c1e24", rim: "#cfd5de" },
    ],
    physics: {
      accel: 26.2,
      topSpeedMs: 98.6,
      grip: 1.30,
      downforce: 0.56,
      driftFactor: 0.92,
      brakePower: 43.0,
      gears: 6,
      gearRatios: [3.15, 2.18, 1.57, 1.19, 0.94, 0.76],
      idleRPM: 1150,
      shiftTime: 0.11,
      upshiftFrac: 0.965,
      downshiftFrac: 0.52,
      torqueProfile: "v12_na",
      turboLag: 0,
      engineBrake: 1.34,
      aeroDragCoeff: 0.000146,
      suspStiff: 1.92,
      turnInBias: 1.17,
      oversteerBias: 0.12,
      wheelspinFactor: 0.54,
      steerResponse: 1.15,
    },
    description: "以創辦人之名加冕的千禧世代旗艦馬王！直接移植 F1 賽車錐形車鼻、地面效應底盤與 6.0L 自然進氣 V12，極速高達 355 km/h。",
  },
  {
    id: "mclaren_p1",
    price: 225000,
    tuneMult: 2.5,
    name: "McLaren P1",
    zhName: "麥拿倫 P1",
    year: 2013,
    origin: "UK",
    category: "HYBRID HYPERCAR",
    drivetrain: "MR",
    powerHP: 916,
    actualHP: 916,
    weightKg: 1490,
    topSpeedKmh: 350,
    redlineRPM: 8500,
    engineType: "v8_turbo",
    bodyStyle: "hyper_lm",
    blackRoof: true,
    roofScoop: true,
    wingStyle: "swan_gt3",
    exhaustStyle: "center_dual",
    wheelStyle: "centerlock",
    colors: [
      { name: "Volcano Orange", hex: "#f26a14", rim: "#22262e", accent: "#1c2028" },
      { name: "Volcano Yellow", hex: "#f2c814", rim: "#22262e", accent: "#1c2028" },
      { name: "Supernova Silver", hex: "#bcc4d0", rim: "#22262e", accent: "#f26a14" },
    ],
    physics: {
      accel: 28.6,
      topSpeedMs: 97.2,
      grip: 1.38,
      downforce: 0.72,
      driftFactor: 0.94,
      brakePower: 45.5,
      gears: 7,
      gearRatios: [3.33, 2.28, 1.68, 1.30, 1.03, 0.84, 0.69],
      idleRPM: 1150,
      shiftTime: 0.065,
      upshiftFrac: 0.965,
      downshiftFrac: 0.54,
      torqueProfile: "f1_hybrid",
      turboLag: 0.08,
      engineBrake: 1.38,
      aeroDragCoeff: 0.000158,
      suspStiff: 2.18,
      turnInBias: 1.18,
      oversteerBias: 0.10,
      wheelspinFactor: 0.46,
      steerResponse: 1.17,
    },
    description: "三大混能神車「Holy Trinity」之一！3.8L 雙渦輪 V8 結合 IPAS 電機爆發 916 PS，Race 模式帶來媲美 GT3 賽車的 600 kg 下壓力。",
  },
  {
    id: "redbull_rb9",
    price: 295000,
    tuneMult: 3,
    name: "Red Bull RB9 (2013)",
    zhName: "紅牛 RB9 (2013)",
    year: 2013,
    origin: "AUSTRIA",
    category: "MODERN F1 V8",
    drivetrain: "F1",
    powerHP: 750,
    actualHP: 750,
    weightKg: 642,
    topSpeedKmh: 346,
    redlineRPM: 18000,
    engineType: "f1_v8",
    bodyStyle: "f1_classic",
    f1Era: "rb9",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "aero_f1",
    isOpenWheel: true,
    colors: [
      { name: "Infiniti Red Bull Purple #1", hex: "#1e205e", accent: "#f2c618", accent2: "#e01e28", rim: "#1c2028" },
      { name: "Infiniti Red Bull Purple #2", hex: "#281e62", accent: "#e01e28", accent2: "#f2c618", rim: "#1c2028" },
    ],
    physics: {
      accel: 32.0,
      topSpeedMs: 96.2,
      grip: 1.70,
      downforce: 1.34,
      driftFactor: 0.98,
      brakePower: 57.0,
      gears: 7,
      gearRatios: [3.14, 2.44, 1.95, 1.59, 1.31, 1.10, 0.93],
      idleRPM: 4400,
      shiftTime: 0.038,
      upshiftFrac: 0.968,
      downshiftFrac: 0.56,
      torqueProfile: "na_highrev",
      turboLag: 0,
      engineBrake: 1.66,
      aeroDragCoeff: 0.000224,
      suspStiff: 3.10,
      turnInBias: 1.26,
      oversteerBias: 0.02,
      wheelspinFactor: 0.30,
      steerResponse: 1.25,
    },
    description: "V8 自然吸氣時代終極霸主！Adrian Newey 吹氣擴散器巔峰之作，助 Sebastian Vettel 締造單季跨洲九連勝與四連霸神話。",
  },
  {
    id: "mercedes_w11",
    price: 320000,
    tuneMult: 3,
    name: "Mercedes-AMG F1 W11 EQ Performance (2020)",
    zhName: "平治-AMG F1 W11 (2020)",
    year: 2020,
    origin: "GERMANY",
    category: "F1 TURBO HYBRID",
    drivetrain: "F1 HYBRID",
    powerHP: 1025,
    actualHP: 1025,
    weightKg: 746,
    topSpeedKmh: 360,
    redlineRPM: 13200,
    engineType: "f1_2026",
    bodyStyle: "f1_halo_2020",
    wingStyle: "f1_classic",
    exhaustStyle: "center_f1",
    wheelStyle: "aero_f1",
    isOpenWheel: true,
    colors: [
      { name: "Black Arrow / Petronas #44", hex: "#15181e", accent: "#00d2be", accent2: "#c8d0dc", rim: "#1a1e26" },
      { name: "Silver Arrow / Petronas #77", hex: "#b8c2ce", accent: "#00d2be", accent2: "#161920", rim: "#1a1e26" },
    ],
    physics: {
      accel: 33.8,
      topSpeedMs: 100.0,
      grip: 1.76,
      downforce: 1.44,
      driftFactor: 0.99,
      brakePower: 59.5,
      gears: 8,
      gearRatios: [3.22, 2.52, 2.02, 1.66, 1.38, 1.16, 0.99, 0.86],
      idleRPM: 4200,
      shiftTime: 0.032,
      upshiftFrac: 0.97,
      downshiftFrac: 0.58,
      torqueProfile: "f1_hybrid",
      turboLag: 0.05,
      engineBrake: 1.70,
      aeroDragCoeff: 0.000216,
      suspStiff: 3.20,
      turnInBias: 1.28,
      oversteerBias: 0.02,
      wheelspinFactor: 0.28,
      steerResponse: 1.27,
    },
    description: "F1 史上最快排位賽單圈神車！破千匹 1.6L V6 渦輪混能動力結合 DAS 雙軸轉向與恐怖下壓力，助咸美頓追平七冠王傳奇。",
  },
];

export function getCarExhaustOffsets(carDef) {
  const style = carDef.exhaustStyle || "dual_split";
  if (style === "center_f1") return [[0, 0.34, -1.96]];
  if (style === "center_quad") return [[-0.08, 0.34, -2.22], [0.08, 0.34, -2.22], [-0.08, 0.24, -2.22], [0.08, 0.24, -2.22]];
  if (style === "center_triple") return [[-0.14, 0.25, -2.22], [0, 0.25, -2.22], [0.14, 0.25, -2.22]];
  if (style === "center_dual") return [[-0.13, 0.24, -2.24], [0.13, 0.24, -2.24]];
  if (style === "quad") return [[-0.56, 0.24, -2.22], [-0.40, 0.24, -2.22], [0.40, 0.24, -2.22], [0.56, 0.24, -2.22]];
  if (style === "single_r") return [[0.46, 0.24, -2.18]];
  return [[-0.48, 0.24, -2.20], [0.48, 0.24, -2.20]];
}

export function buildCarMeshes(gl, carDef, colorIndex = 0) {
  const palette = carDef.colors[colorIndex % carDef.colors.length];
  const primary = hexToRgb(palette.hex);
  const rim = hexToRgb(palette.rim || "#cfd5de");
  const accent = hexToRgb(palette.accent || carDef.accentHex || "#e6242c");
  const accent2 = hexToRgb(palette.accent2 || "#1c2028");
  const darkGlass = [0.1, 0.14, 0.2];
  const carbon = [0.14, 0.15, 0.18];
  const headlight = [1.0, 0.96, 0.78];

  const body = new MeshBuilder();
  const brakeLights = new MeshBuilder();
  const activeWing = new MeshBuilder();

  const addF1SuspensionAndAero = (frontZ, rearZ, frontX, rearX, hasHalo, haloCol, haloAccent, mirrorCol, mirrorAccent) => {
    const metalCol = [0.62, 0.66, 0.72];
    for (const s of [-1, 1]) {
      // Real exposed V-shaped Front Double Wishbones + Diagonal Pushrod + Steering Arm + Brake Duct
      const fHubX = s * (frontX - 0.14);
      const fMonoX = s * 0.20;
      addCockpitStrut(body, [fMonoX, 0.41, frontZ + 0.20], [fHubX, 0.39, frontZ], 0.026, 0.018, carbon);
      addCockpitStrut(body, [fMonoX, 0.41, frontZ - 0.24], [fHubX, 0.39, frontZ], 0.026, 0.018, carbon);
      addCockpitStrut(body, [fMonoX, 0.21, frontZ + 0.18], [fHubX, 0.23, frontZ], 0.028, 0.018, carbon);
      addCockpitStrut(body, [fMonoX, 0.21, frontZ - 0.22], [fHubX, 0.23, frontZ], 0.028, 0.018, carbon);
      addCockpitStrut(body, [fMonoX * 0.92, 0.44, frontZ - 0.08], [fHubX, 0.25, frontZ], 0.020, 0.018, metalCol);
      body.addBox(s * (frontX - 0.16), 0.33, frontZ, 0.06, 0.22, 0.22, carbon);

      // Real exposed V-shaped Rear Double Wishbones + Pullrod + Driveshaft
      const rHubX = s * (rearX - 0.16);
      const rGearX = s * 0.18;
      addCockpitStrut(body, [rGearX, 0.40, rearZ + 0.24], [rHubX, 0.39, rearZ], 0.026, 0.018, carbon);
      addCockpitStrut(body, [rGearX, 0.40, rearZ - 0.18], [rHubX, 0.39, rearZ], 0.026, 0.018, carbon);
      addCockpitStrut(body, [rGearX, 0.21, rearZ + 0.22], [rHubX, 0.23, rearZ], 0.028, 0.018, carbon);
      addCockpitStrut(body, [rGearX, 0.21, rearZ - 0.16], [rHubX, 0.23, rearZ], 0.028, 0.018, carbon);
      addCockpitStrut(body, [rGearX, 0.31, rearZ], [rHubX, 0.31, rearZ], 0.024, 0.024, metalCol);

      // Sculpted Aero Wing Mirrors on slim stalks (anchored firmly into monocoque flank)
      addCockpitStrut(body, [s * 0.24, 0.48, 0.56], [s * 0.52, 0.62, 0.62], 0.020, 0.020, carbon);
      body.addBox(s * 0.54, 0.63, 0.63, 0.13, 0.055, 0.08, mirrorCol, [2, 2], mirrorAccent);
    }

    if (hasHalo) {
      // Smooth curved 3D Titanium HALO ring + central front pillar
      const pts = [
        [0.32, 0.60, 0.08],
        [0.29, 0.74, 0.32],
        [0.18, 0.82, 0.52],
        [0.0, 0.84, 0.62],
        [-0.18, 0.82, 0.52],
        [-0.29, 0.74, 0.32],
        [-0.32, 0.60, 0.08],
      ];
      for (let i = 0; i < pts.length - 1; i++) {
        addCockpitStrut(body, pts[i], pts[i + 1], 0.044, 0.036, haloCol, haloAccent);
      }
      addCockpitStrut(body, [0, 0.52, 0.70], [0, 0.84, 0.62], 0.036, 0.044, haloCol, haloCol);
    }
  };

  if (carDef.bodyStyle === "f1_2026") {
    // === 2026 F1 PROTOTYPE (Sculpted Open-Wheel, Curved Halo, Exposed Wishbones, Active Aero) ===
    // Survival cell / tub & 2-stage needle-tapered nose (+Z front)
    body.addPrism(0, 0.20, 0.56, -0.34, -0.82, 0.34, 0.86, -0.25, -0.72, 0.25, 0.76, primary, accent);
    body.addPrism(0, 0.19, 0.50, -0.24, 0.86, 0.24, 1.56, -0.15, 0.86, 0.15, 1.56, primary, accent);
    body.addPrism(0, 0.16, 0.36, -0.16, 1.56, 0.16, 2.12, -0.07, 1.56, 0.07, 2.12, primary, accent);
    // Venturi Floor / Plank + sculpted floor edge fences
    body.addPrism(0, 0.10, 0.15, -0.70, -1.45, 0.70, 0.92, -0.66, -1.42, 0.66, 0.88, carbon);
    body.addBox(-0.69, 0.17, 0.05, 0.04, 0.11, 1.52, accent);
    body.addBox(0.69, 0.17, 0.05, 0.04, 0.11, 1.52, accent);
    // Sculpted undercut sidepods + coke-bottle rear taper
    for (const s of [-1, 1]) {
      body.addPrism(s * 0.48, 0.18, 0.52, -0.22, -0.50, 0.22, 0.44, -0.16, -0.46, 0.16, 0.36, primary, accent2);
      body.addPrism(s * 0.36, 0.16, 0.46, -0.20, -1.32, 0.20, -0.50, -0.11, -1.28, 0.11, -0.50, primary, primary);
      body.addBox(s * 0.48, 0.36, 0.43, 0.28, 0.18, 0.06, [0.04, 0.05, 0.07]);
    }
    // Tapered engine cover, shark fin, roll-hoop airbox & FIA T-Cam
    body.addPrism(0, 0.48, 0.88, -0.23, -1.48, 0.23, -0.14, -0.09, -1.42, 0.09, -0.14, primary, accent);
    body.addBox(0, 0.74, -0.92, 0.045, 0.34, 1.06, accent);
    body.addPrism(0, 0.68, 0.90, -0.13, -0.34, 0.13, -0.04, -0.10, -0.30, 0.10, -0.06, primary, carbon);
    body.addBox(0, 0.80, -0.04, 0.16, 0.14, 0.05, [0.04, 0.05, 0.07]);
    body.addBox(0, 0.95, -0.14, 0.34, 0.035, 0.07, accent);
    body.addBox(0, 0.92, -0.14, 0.05, 0.08, 0.12, carbon);
    // Sculpted Driver Helmet & Visor
    body.addPrism(0, 0.54, 0.72, -0.12, 0.05, 0.12, 0.30, -0.09, 0.08, 0.09, 0.27, accent2, accent2);
    body.addBox(0, 0.63, 0.28, 0.18, 0.07, 0.07, [0.05, 0.07, 0.11]);
    // Multi-element Swept Front Wing + Nose Pylons + Sculpted Endplates
    body.addBox(0, 0.13, 2.04, 1.78, 0.05, 0.36, carbon);
    body.addPrism(0, 0.17, 0.23, -0.86, 1.84, 0.86, 2.04, -0.84, 1.86, 0.84, 1.98, accent, accent);
    body.addBox(-0.10, 0.22, 1.98, 0.03, 0.14, 0.22, carbon);
    body.addBox(0.10, 0.22, 1.98, 0.03, 0.14, 0.22, carbon);
    body.addPrism(-0.89, 0.13, 0.37, -0.03, 1.76, 0.03, 2.22, -0.02, 1.84, 0.02, 2.16, accent, accent);
    body.addPrism(0.89, 0.13, 0.37, -0.03, 1.76, 0.03, 2.22, -0.02, 1.84, 0.02, 2.16, accent, accent);
    // Exposed 3D Double-Wishbone Suspension + Curved Halo + Aero Mirrors
    addF1SuspensionAndAero(1.42, -1.32, 0.82, 0.84, true, carbon, accent, primary, accent);
    // Rear Wing endplates, lower beam, central swan pylon & DRS pod
    body.addPrism(-0.52, 0.38, 1.04, -0.03, -2.14, 0.03, -1.66, -0.025, -2.10, 0.025, -1.72, carbon, accent);
    body.addPrism(0.52, 0.38, 1.04, -0.03, -2.14, 0.03, -1.66, -0.025, -2.10, 0.025, -1.72, carbon, accent);
    body.addBox(0, 0.48, -1.92, 1.02, 0.055, 0.22, carbon);
    body.addBox(0, 0.72, -1.86, 0.05, 0.42, 0.18, carbon);
    body.addBox(0, 0.86, -1.86, 0.08, 0.14, 0.24, carbon);
    // Sculpted Rear Diffuser + Gearbox Crash Structure + Center F1 Exhaust + Rain LED
    body.addPrism(0, 0.12, 0.26, -0.50, -1.96, 0.50, -1.58, -0.44, -1.94, 0.44, -1.62, carbon);
    body.addPrism(0, 0.14, 0.50, -0.16, -1.88, 0.16, -1.36, -0.09, -1.84, 0.09, -1.36, carbon);
    body.addBox(0, 0.36, -1.94, 0.11, 0.11, 0.14, [0.58, 0.60, 0.65]);
    activeWing.addBox(0, 0, 0, 1.04, 0.055, 0.30, accent);
    brakeLights.addBox(0, 0.30, -1.98, 0.13, 0.14, 0.08, [1.0, 0.15, 0.15]);

    const wheelMesh = buildWheelMesh(gl, 0.34, 0.34, carbon, rim, 16, false, "aero_f1", [0.14, 0.88, 0.96]);
    return {
      body: body.build(gl),
      brakeLights: brakeLights.build(gl),
      activeWing: activeWing.build(gl),
      wheel: wheelMesh,
      wheelPositions: [
        [-0.82, 0.34, 1.42, true],
        [0.82, 0.34, 1.42, true],
        [-0.84, 0.34, -1.32, false],
        [0.84, 0.34, -1.32, false],
      ],
    };
  }

  if (carDef.bodyStyle === "f1_classic") {
    // === CLASSIC & 2000s FORMULA 1 (Sculpted Open Cockpit, Exposed Wishbones, Era-Authentic Wings) ===
    const era = carDef.f1Era || "mp4_4";
    const is80s90s = era === "mp4_4" || era === "fw14b";
    const isBgp = era === "bgp001";
    const isRb9 = era === "rb9";
    const isF2007 = era === "f2007";
    const isMp4 = era === "mp4_4";
    const isFw14 = era === "fw14b";

    // Low monocoque survival cell & 2-stage needle-tapered nose
    const noseTopCol = isMp4 ? accent : isFw14 ? accent : isRb9 ? accent : primary;
    const noseSideCol = isFw14 ? accent : isMp4 ? accent : primary;
    body.addPrism(0, 0.18, isRb9 ? 0.54 : 0.50, -0.34, -0.82, 0.34, 0.86, -0.24, -0.74, 0.24, 0.78, primary, noseTopCol);
    body.addPrism(0, 0.17, is80s90s ? 0.42 : isRb9 ? 0.50 : 0.45, -0.23, 0.86, 0.23, 1.54, -0.15, 0.86, 0.15, 1.54, noseSideCol, isBgp ? accent : noseTopCol);
    body.addPrism(0, 0.15, is80s90s ? 0.32 : isRb9 ? 0.42 : 0.35, -0.15, 1.54, 0.15, 2.08, -0.07, 1.54, 0.07, 2.08, noseSideCol, isBgp ? accent : noseTopCol);
    // Flat floor / diffuser plank
    body.addPrism(0, 0.09, 0.14, -0.72, -1.42, 0.72, 0.84, -0.68, -1.40, 0.68, 0.80, carbon);
    // Sculpted undercut sidepods + coke-bottle taper
    const podTopCol = isMp4 || isFw14 || isBgp ? accent : accent;
    for (const s of [-1, 1]) {
      body.addPrism(s * 0.50, 0.14, is80s90s ? 0.44 : 0.50, -0.23, -0.52, 0.23, 0.42, -0.16, -0.48, 0.16, 0.34, primary, podTopCol);
      body.addPrism(s * 0.36, 0.14, is80s90s ? 0.40 : 0.45, -0.20, -1.28, 0.20, -0.52, -0.11, -1.24, 0.11, -0.52, primary, primary);
      body.addBox(s * 0.50, 0.31, 0.41, 0.30, 0.18, 0.05, [0.04, 0.05, 0.07]);
    }
    // Engine cover & classic roll hoop / overhead airbox
    const coverH = isMp4 ? 0.68 : 0.86;
    const coverCol = isMp4 ? accent : primary;
    body.addPrism(0, 0.42, coverH, -0.22, -1.46, 0.22, -0.14, -0.08, -1.42, 0.08, -0.14, coverCol, accent);
    if (!isMp4) {
      body.addPrism(0, coverH - 0.14, coverH + 0.02, -0.12, -0.32, 0.12, -0.04, -0.09, -0.28, 0.09, -0.06, primary, carbon);
      body.addBox(0, coverH - 0.05, -0.04, 0.15, 0.13, 0.05, [0.04, 0.05, 0.07]);
      body.addBox(0, coverH + 0.03, -0.15, 0.045, 0.09, 0.11, carbon);
      body.addBox(0, coverH + 0.07, -0.15, 0.28, 0.035, 0.065, accent2);
    } else {
      body.addPrism(0, 0.58, 0.74, -0.11, -0.22, 0.11, -0.06, -0.07, -0.20, 0.07, -0.08, carbon);
    }
    if (isF2007) {
      body.addBox(-0.56, 0.54, -0.25, 0.12, 0.18, 0.32, primary);
      body.addBox(0.56, 0.54, -0.25, 0.12, 0.18, 0.32, primary);
      body.addBox(0, 0.56, -0.82, 0.36, 0.18, 0.56, accent);
    } else if (isBgp) {
      body.addBox(-0.70, 0.18, -0.18, 0.04, 0.10, 1.38, accent2);
      body.addBox(0.70, 0.18, -0.18, 0.04, 0.10, 1.38, accent2);
      body.addBox(-0.68, 0.28, -0.18, 0.04, 0.06, 1.32, accent);
      body.addBox(0.68, 0.28, -0.18, 0.04, 0.06, 1.32, accent);
    } else if (isFw14) {
      body.addBox(0, 0.50, -0.95, 0.36, 0.08, 0.72, [0.95, 0.96, 0.98]);
      body.addBox(-0.68, 0.28, -0.20, 0.04, 0.08, 1.25, accent2);
      body.addBox(0.68, 0.28, -0.20, 0.04, 0.08, 1.25, accent2);
    } else if (isRb9) {
      body.addBox(0, 0.82, -0.34, 0.24, 0.20, 0.42, accent);
      body.addBox(0, 0.64, -0.90, 0.045, 0.30, 0.92, accent2);
      body.addBox(-0.56, 0.32, -0.35, 0.06, 0.16, 0.96, accent2);
      body.addBox(0.56, 0.32, -0.35, 0.06, 0.16, 0.96, accent2);
    }
    // Open-cockpit Driver Helmet (NO Halo!)
    body.addPrism(0, 0.50, 0.68, -0.12, 0.05, 0.12, 0.29, -0.09, 0.08, 0.09, 0.26, accent2, accent2);
    body.addBox(0, 0.59, 0.27, 0.18, 0.07, 0.07, [0.05, 0.07, 0.11]);
    // Era-accurate Multi-Element Front Wing + Endplates
    const fwW = isBgp || isRb9 ? 1.88 : isF2007 ? 1.66 : 1.56;
    const fwCol = isBgp ? accent : isRb9 ? primary : isMp4 ? accent : isFw14 ? accent : primary;
    body.addBox(0, 0.12, 2.02, fwW, 0.05, 0.34, carbon);
    body.addPrism(0, 0.16, 0.22, -fwW * 0.47, 1.84, fwW * 0.47, 2.00, -fwW * 0.46, 1.86, fwW * 0.46, 1.96, fwCol, fwCol);
    body.addPrism(-fwW * 0.49, 0.12, 0.34, -0.025, 1.76, 0.025, 2.18, -0.02, 1.82, 0.02, 2.12, isBgp || isRb9 ? accent2 : fwCol);
    body.addPrism(fwW * 0.49, 0.12, 0.34, -0.025, 1.76, 0.025, 2.18, -0.02, 1.82, 0.02, 2.12, isBgp || isRb9 ? accent2 : fwCol);
    // Exposed 3D Double-Wishbone Suspension + Aero Mirrors (NO Halo!)
    addF1SuspensionAndAero(1.40, -1.30, 0.82, 0.85, false, carbon, accent, primary, accent);
    // Era-accurate Rear Wing
    const rwW = isBgp || isRb9 ? 0.86 : is80s90s ? 1.12 : 1.02;
    const rwY = isBgp || isRb9 ? 0.96 : is80s90s ? 0.82 : 0.88;
    const rwEndCol = isBgp ? accent2 : isRb9 ? primary : isMp4 ? primary : isF2007 ? accent : primary;
    body.addPrism(-rwW * 0.5, rwY - 0.46, rwY + 0.08, -0.025, -2.08, 0.025, -1.64, -0.02, -2.04, 0.02, -1.68, rwEndCol);
    body.addPrism(rwW * 0.5, rwY - 0.46, rwY + 0.08, -0.025, -2.08, 0.025, -1.64, -0.02, -2.04, 0.02, -1.68, rwEndCol);
    body.addBox(0, rwY, -1.88, rwW, 0.06, 0.32, isBgp ? accent : isMp4 ? accent : isFw14 ? accent : primary);
    body.addBox(0, rwY - 0.26, -1.88, rwW * 0.96, 0.055, 0.20, carbon);
    // Rear diffuser + gearbox crash structure + central wing pylon + exhaust + rain light
    body.addPrism(0, 0.11, 0.25, -0.48, -1.94, 0.48, -1.56, -0.42, -1.92, 0.42, -1.60, carbon);
    body.addPrism(0, 0.14, rwY - 0.24, -0.15, -1.88, 0.15, -1.36, -0.08, -1.84, 0.08, -1.36, carbon);
    body.addBox(0, rwY - 0.14, -1.88, 0.05, 0.30, 0.16, carbon);
    body.addBox(0, 0.34, -1.92, 0.11, 0.11, 0.14, [0.58, 0.60, 0.65]);
    brakeLights.addBox(0, 0.28, -1.96, 0.13, 0.14, 0.08, [1.0, 0.15, 0.15]);

    const wStyle = carDef.wheelStyle || "classic5";
    const wheelMesh = buildWheelMesh(gl, 0.335, is80s90s ? 0.36 : 0.34, [0.10, 0.10, 0.12], rim, 14, is80s90s, wStyle, [0.90, 0.16, 0.18]);
    return {
      body: body.build(gl),
      brakeLights: brakeLights.build(gl),
      activeWing: null,
      wheel: wheelMesh,
      wheelPositions: [
        [-0.82, 0.335, 1.40, true],
        [0.82, 0.335, 1.40, true],
        [-0.85, 0.335, -1.30, false],
        [0.85, 0.335, -1.30, false],
      ],
    };
  }

  if (carDef.bodyStyle === "f1_halo_2020") {
    // === 2020 MERCEDES-AMG F1 W11 (Wide 2.0m High-Downforce Curved Halo Chassis & Exposed Wishbones) ===
    body.addPrism(0, 0.19, 0.54, -0.35, -0.90, 0.35, 0.92, -0.25, -0.80, 0.25, 0.80, primary, primary);
    body.addPrism(0, 0.18, 0.48, -0.22, 0.92, 0.22, 1.62, -0.14, 0.92, 0.14, 1.62, primary, accent);
    body.addPrism(0, 0.15, 0.34, -0.14, 1.62, 0.14, 2.18, -0.07, 1.62, 0.07, 2.18, primary, accent);
    // Wide high-rake 2020 carbon floor & bargeboard aero slats
    body.addPrism(0, 0.10, 0.14, -0.77, -1.52, 0.77, 0.96, -0.73, -1.48, 0.73, 0.92, carbon);
    body.addBox(-0.66, 0.24, 0.62, 0.12, 0.24, 0.46, carbon);
    body.addBox(0.66, 0.24, 0.62, 0.12, 0.24, 0.46, carbon);
    // Tightly packaged undercut sidepods + coke-bottle taper + Petronas Teal ribbons
    for (const s of [-1, 1]) {
      body.addPrism(s * 0.50, 0.16, 0.50, -0.24, -0.56, 0.24, 0.44, -0.16, -0.52, 0.16, 0.36, primary, primary);
      body.addPrism(s * 0.36, 0.15, 0.45, -0.20, -1.40, 0.20, -0.56, -0.11, -1.36, 0.11, -0.56, primary, primary);
      body.addBox(s * 0.50, 0.34, 0.43, 0.28, 0.16, 0.05, [0.04, 0.05, 0.07]);
      body.addBox(s * 0.74, 0.27, -0.20, 0.04, 0.07, 1.62, accent);
    }
    // Engine cover, shark fin, airbox & T-Cam
    body.addPrism(0, 0.46, 0.88, -0.24, -1.56, 0.24, -0.16, -0.09, -1.50, 0.09, -0.16, primary, accent2);
    body.addBox(0, 0.74, -0.98, 0.045, 0.34, 1.12, primary);
    body.addPrism(0, 0.68, 0.90, -0.13, -0.34, 0.13, -0.04, -0.10, -0.30, 0.10, -0.06, primary, carbon);
    body.addBox(0, 0.80, -0.04, 0.16, 0.14, 0.05, [0.04, 0.05, 0.07]);
    body.addBox(0, 0.91, -0.16, 0.045, 0.09, 0.11, carbon);
    body.addBox(0, 0.95, -0.16, 0.34, 0.035, 0.07, accent);
    // Sculpted Driver Helmet + Visor
    body.addPrism(0, 0.52, 0.70, -0.12, 0.05, 0.12, 0.30, -0.09, 0.08, 0.09, 0.27, [0.46, 0.14, 0.62]);
    body.addBox(0, 0.61, 0.28, 0.18, 0.07, 0.07, [0.05, 0.07, 0.11]);
    // Wide 2.0m 2020 Multi-Element Front Wing + Endplates
    body.addBox(0, 0.12, 2.10, 1.98, 0.05, 0.38, carbon);
    body.addPrism(0, 0.16, 0.22, -0.96, 1.90, 0.96, 2.08, -0.94, 1.92, 0.94, 2.02, accent, accent);
    body.addPrism(-0.98, 0.12, 0.36, -0.025, 1.82, 0.025, 2.28, -0.02, 1.88, 0.02, 2.22, primary, accent);
    body.addPrism(0.98, 0.12, 0.36, -0.025, 1.82, 0.025, 2.28, -0.02, 1.88, 0.02, 2.22, primary, accent);
    // Exposed 3D Double-Wishbone Suspension + Curved Halo + Aero Mirrors
    addF1SuspensionAndAero(1.48, -1.38, 0.86, 0.88, true, primary, accent, primary, accent);
    // Wide Low-Slung 2020 High-Downforce Rear Wing + Diffuser
    body.addPrism(-0.56, 0.36, 0.98, -0.025, -2.18, 0.025, -1.72, -0.02, -2.14, 0.02, -1.76, primary, accent);
    body.addPrism(0.56, 0.36, 0.98, -0.025, -2.18, 0.025, -1.72, -0.02, -2.14, 0.02, -1.76, primary, accent);
    body.addBox(0, 0.90, -1.98, 1.12, 0.06, 0.32, accent);
    body.addBox(0, 0.62, -1.98, 1.08, 0.055, 0.22, carbon);
    body.addPrism(0, 0.11, 0.26, -0.54, -2.02, 0.54, -1.62, -0.46, -2.00, 0.46, -1.66, carbon);
    body.addPrism(0, 0.14, 0.64, -0.16, -1.94, 0.16, -1.42, -0.08, -1.90, 0.08, -1.42, carbon);
    body.addBox(0, 0.76, -1.98, 0.05, 0.30, 0.16, carbon);
    body.addBox(0, 0.35, -2.00, 0.12, 0.12, 0.15, [0.58, 0.60, 0.65]);
    brakeLights.addBox(0, 0.28, -2.04, 0.13, 0.14, 0.08, [1.0, 0.15, 0.15]);

    const wheelMesh = buildWheelMesh(gl, 0.34, 0.38, [0.10, 0.10, 0.12], rim, 16, false, "aero_f1", accent);
    return {
      body: body.build(gl),
      brakeLights: brakeLights.build(gl),
      activeWing: null,
      wheel: wheelMesh,
      wheelPositions: [
        [-0.86, 0.34, 1.48, true],
        [0.86, 0.34, 1.48, true],
        [-0.88, 0.34, -1.38, false],
        [0.88, 0.34, -1.38, false],
      ],
    };
  }

  // === CLOSED-WHEEL GT / SUPERCAR / LE MANS / RALLY MESHES ===
  let bodyLen = 4.3;
  let bodyWidth = 1.84;
  let bodyHeight = 0.62;
  let cabinHeight = 0.52;
  let cabinZ0 = -1.05;
  let cabinZ1 = 0.75;
  let noseHeight = 0.56;

  if (carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "lemans_classic") {
    bodyLen = 4.6;
    bodyWidth = 1.94;
    bodyHeight = 0.46;
    cabinHeight = 0.44;
    cabinZ0 = -0.85;
    cabinZ1 = 0.85;
    noseHeight = 0.38;
  } else if (carDef.bodyStyle === "wedge_mr" || carDef.bodyStyle === "wedge_extreme" || carDef.bodyStyle === "hyper_lm") {
    bodyLen = 4.35;
    bodyWidth = 1.92;
    bodyHeight = 0.52;
    cabinHeight = 0.44;
    cabinZ0 = -0.95;
    cabinZ1 = 0.85;
    noseHeight = 0.42;
  } else if (carDef.bodyStyle === "viper") {
    bodyLen = 4.45;
    bodyWidth = 1.9;
    bodyHeight = 0.58;
    cabinHeight = 0.46;
    cabinZ0 = -1.45;
    cabinZ1 = 0.1; // Long hood!
    noseHeight = 0.52;
  } else if (carDef.bodyStyle === "rally_sedan") {
    bodyLen = 4.25;
    bodyWidth = 1.82;
    bodyHeight = 0.66;
    cabinHeight = 0.56;
    cabinZ0 = -1.15;
    cabinZ1 = 0.75;
    noseHeight = 0.62;
  } else if (carDef.bodyStyle === "ae86_hatch") {
    bodyLen = 4.18;
    bodyWidth = 1.72;
    bodyHeight = 0.56;
    cabinHeight = 0.49;
    cabinZ0 = -1.62;
    cabinZ1 = 0.46;
    noseHeight = 0.48;
  } else if (carDef.bodyStyle === "roadster_na" || carDef.bodyStyle === "roadster_modern") {
    bodyLen = carDef.bodyStyle === "roadster_modern" ? 4.13 : 3.98;
    bodyWidth = carDef.bodyStyle === "roadster_modern" ? 1.75 : 1.70;
    bodyHeight = 0.51;
    cabinHeight = 0.40;
    cabinZ0 = -0.95;
    cabinZ1 = 0.35;
    noseHeight = 0.45;
  } else if (carDef.bodyStyle === "classic_fastback") {
    // Classic 1971 Nissan Fairlady Z (S30 / 240Z): long front hood + short rear fastback cabin!
    bodyLen = 4.14;
    bodyWidth = 1.68;
    bodyHeight = 0.54;
    cabinHeight = 0.46;
    cabinZ0 = -1.68;
    cabinZ1 = 0.12;
    noseHeight = 0.49;
  } else if (carDef.bodyStyle === "hot_hatch") {
    bodyLen = 4.10;
    bodyWidth = 1.76;
    bodyHeight = 0.62;
    cabinHeight = 0.54;
    cabinZ0 = -1.86;
    cabinZ1 = 0.58;
    noseHeight = 0.54;
  } else if (carDef.bodyStyle === "boxy_coupe") {
    bodyLen = 4.28;
    bodyWidth = 1.78;
    bodyHeight = 0.60;
    cabinHeight = 0.52;
    cabinZ0 = -1.25;
    cabinZ1 = 0.58;
    noseHeight = 0.56;
  } else if (carDef.bodyStyle === "xj220") {
    bodyLen = 4.68;
    bodyWidth = 1.96;
    bodyHeight = 0.46;
    cabinHeight = 0.42;
    cabinZ0 = -1.05;
    cabinZ1 = 0.85;
    noseHeight = 0.38;
  }

  const hw = bodyWidth * 0.5;
  const hz = bodyLen * 0.5;
  const zF = hz * 0.62;
  const zR = -hz * 0.62;

  // Per-bodyStyle wheel sizing & flush X track fitment (no body cutouts!)
  let wheelRadius = 0.31;
  let wheelWidth = 0.22;
  let frontTrackMult = 0.90;
  let rearTrackMult = 0.92;

  if (carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "lemans_classic" || carDef.bodyStyle === "xj220") {
    wheelRadius = 0.305;
    wheelWidth = 0.22;
    frontTrackMult = 0.89;
    rearTrackMult = 0.915;
  } else if (
    carDef.bodyStyle === "porsche_911" ||
    carDef.bodyStyle === "wedge_mr" ||
    carDef.bodyStyle === "wedge_extreme" ||
    carDef.bodyStyle === "hyper_lm" ||
    carDef.bodyStyle === "viper"
  ) {
    wheelRadius = 0.31;
    wheelWidth = 0.225;
    frontTrackMult = 0.90;
    rearTrackMult = 0.925;
  } else if (
    carDef.bodyStyle === "ae86_hatch" ||
    carDef.bodyStyle === "roadster_na" ||
    carDef.bodyStyle === "roadster_modern" ||
    carDef.bodyStyle === "classic_fastback" ||
    carDef.bodyStyle === "hot_hatch"
  ) {
    wheelRadius = 0.295;
    wheelWidth = 0.205;
    frontTrackMult = 0.90;
    rearTrackMult = 0.92;
  } else {
    wheelRadius = 0.31;
    wheelWidth = 0.215;
    frontTrackMult = 0.90;
    rearTrackMult = 0.92;
  }

  // Lower chassis floor & sculpted diffuser tray
  body.addPrism(0, 0.19, 0.25, -hw * 0.90, -hz + 0.08, hw * 0.90, hz - 0.08, -hw * 0.94, -hz + 0.05, hw * 0.94, hz - 0.05, carbon);

  // === SCULPTED MULTI-SECTION BEVELED & TAPERED BODY SHELL (Zero Boxy Slabs!) ===
  const beltY = 0.26 + bodyHeight * 0.44;
  const topY = 0.26 + bodyHeight;
  const hoodStartZ = 0.55;
  const cowlSlopeEndZ = Math.min(hoodStartZ + 0.22, hoodStartZ + (hz - hoodStartZ) * 0.22);
  const noseMidZ = hoodStartZ + (hz - hoodStartZ) * 0.60;
  const noseTipEndZ = hz - 0.08;
  const noseMidY = 0.26 + noseHeight * 0.96;
  const noseTipY = 0.26 + noseHeight * 0.68;

  // Exact piecewise height of the sloped front hood surface at any Z (used by all stripes, pop-ups, vents & scoops)
  const hoodYAt = (z) => {
    if (z <= hoodStartZ) return topY;
    if (z <= cowlSlopeEndZ) {
      const t = (z - hoodStartZ) / Math.max(0.01, cowlSlopeEndZ - hoodStartZ);
      return topY + (noseMidY - topY) * t;
    }
    if (z <= noseMidZ) return noseMidY;
    if (z >= noseTipEndZ) return noseTipY;
    const t = (z - noseMidZ) / Math.max(0.01, noseTipEndZ - noseMidZ);
    return noseMidY + (noseTipY - noseMidY) * t;
  };

  // Renders a flat or sloped patch flush against hoodYAt(z) across any Z span (zero floating, zero clipping)
  const addHoodPatch = (cx, z0, z1, width, thick, color, lift = 0) => {
    const a0 = Math.min(z0, z1);
    const b1 = Math.max(z0, z1);
    if (b1 - a0 < 0.005) return;
    const cuts = [a0];
    for (const bp of [hoodStartZ, cowlSlopeEndZ, noseMidZ, noseTipEndZ]) {
      if (bp > a0 + 0.005 && bp < b1 - 0.005) cuts.push(bp);
    }
    cuts.push(b1);
    for (let i = 0; i < cuts.length - 1; i++) {
      const za = cuts[i];
      const zb = cuts[i + 1];
      const ya = hoodYAt(za) + lift;
      const yb = hoodYAt(zb) + lift;
      const dz = zb - za;
      const dy = yb - ya;
      const segLen = Math.hypot(dz, dy);
      if (segLen < 0.004) continue;
      const fwd = [0, dy / segLen, dz / segLen];
      const up = [0, dz / segLen, -dy / segLen];
      // Embed bottom 25% slightly inside hood shell so there is never an edge gap or z-fighting
      const off = thick * 0.25;
      const center = [
        cx,
        (ya + yb) * 0.5 + up[1] * off,
        (za + zb) * 0.5 + up[2] * off,
      ];
      body.addOrientedBox(center, [1, 0, 0], up, fwd, width, thick, segLen + 0.006, color);
    }
  };

  // Renders a thin solid shark fin blade spanning [zRear..zFront] from yBot up to tapered [yTopRear..yTopFront]
  const addTaperedFin = (cx, thickness, zRear, zFront, yBot, yTopRear, yTopFront, color) => {
    const hx = thickness * 0.5;
    const r0 = [cx - hx, yBot, zRear];
    const r1 = [cx + hx, yBot, zRear];
    const f0 = [cx - hx, yBot, zFront];
    const f1 = [cx + hx, yBot, zFront];
    const tr0 = [cx - hx, yTopRear, zRear];
    const tr1 = [cx + hx, yTopRear, zRear];
    const tf0 = [cx - hx, yTopFront, zFront];
    const tf1 = [cx + hx, yTopFront, zFront];
    const dark = [color[0] * 0.86, color[1] * 0.86, color[2] * 0.86];
    // Left & right blade faces
    body.addQuad(r0, f0, tf0, tr0, dark, [2, 2]);
    body.addQuad(f1, r1, tr1, tf1, dark, [2, 2]);
    // Top spine, rear edge & front edge
    body.addQuad(tf0, tf1, tr1, tr0, color, [2, 2]);
    body.addQuad(r1, r0, tr0, tr1, color, [2, 2]);
    body.addQuad(f0, f1, tf1, tf0, color, [2, 2]);
  };

  // 1. Lower rocker undercut (tapers inward at bottom like real sculpted side sills & bumper aprons)
  body.addPrism(
    0, 0.23, beltY,
    -hw * 0.92, -hz + 0.10, hw * 0.92, 0.58,
    -hw * 1.00, -hz + 0.02, hw * 1.00, 0.58,
    primary
  );
  // 2. Upper shoulder / tumblehome body (curves inward cleanly toward cabin & narrows slightly at tail)
  body.addPrism(
    0, beltY, topY,
    -hw * 1.00, -hz + 0.02, hw * 1.00, 0.58,
    -hw * 0.89, -hz + 0.12, hw * 0.89, hoodStartZ,
    primary
  );
  // 3. Seamless 3-segment aerodynamic sloped hood & beveled nose (matches hoodYAt(z) 1:1!)
  if (topY > noseMidY + 0.008) {
    body.addPrism(
      0, noseMidY - 0.02, topY,
      -hw * 0.91, hoodStartZ - 0.02, hw * 0.91, cowlSlopeEndZ,
      -hw * 0.89, hoodStartZ - 0.02, hw * 0.89, hoodStartZ + 0.01,
      primary
    );
  }
  body.addPrism(
    0, 0.23, noseMidY,
    -hw * 0.93, hoodStartZ, hw * 0.93, noseMidZ,
    -hw * 0.90, hoodStartZ, hw * 0.90, noseMidZ,
    primary
  );
  body.addPrism(
    0, 0.22, noseTipY,
    -hw * 0.92, noseMidZ, hw * 0.92, hz,
    -hw * 0.82, noseMidZ, hw * 0.82, noseTipEndZ,
    primary
  );
  // Upper sloped hood wedge bridging flat mid-nose cleanly down to nose tip (zero shelf, zero gap!)
  body.addPrism(
    0, noseTipY, noseMidY,
    -hw * 0.86, hoodStartZ, hw * 0.86, noseTipEndZ,
    -hw * 0.86, hoodStartZ, hw * 0.86, noseMidZ,
    primary
  );

  // Flush wheel track positions strictly tucked inside body fenders (|wx| + wheelWidth/2 <= hw - 0.02)
  // Front track gets an extra 1.2cm inward margin so steered tires stay crisp inside closed fenders
  const maxFlushX = hw - 0.02 - wheelWidth * 0.5;
  const frontX = Math.min(hw * frontTrackMult, maxFlushX - 0.012);
  const rearX = Math.min(hw * rearTrackMult, maxFlushX);

  // Cabin / Greenhouse (Streamlined multi-facet windshield, fastback rear glass, pillars & roof crown)
  const roofY0 = 0.26 + bodyHeight - 0.04;
  const roofY1 = roofY0 + cabinHeight;
  const roofCol = carDef.blackRoof ? carbon : primary;
  const isAE86 = carDef.bodyStyle === "ae86_hatch";
  const isRoadster = carDef.bodyStyle === "roadster_na" || carDef.bodyStyle === "roadster_modern";
  const isOpenTarga = !!carDef.openTarga;
  const isHotHatch = carDef.bodyStyle === "hot_hatch";
  const isFastback240 = carDef.bodyStyle === "classic_fastback";

  // Helper for classic pop-up headlight pods seated snugly into sloped hood (zero air gap!)
  const addPopUpHeadlight = (cx, popZ, podW, podD, podRise) => {
    const zBack = popZ - podD * 0.5;
    const zFront = popZ + podD * 0.5;
    const yBack = hoodYAt(zBack);
    const yFront = hoodYAt(zFront);
    const yBot = Math.min(yBack, yFront) - 0.04;
    const yTop = Math.max(yBack, yFront) + podRise;
    const hwPod = podW * 0.5;
    body.addPrism(
      cx, yBot, yTop,
      -hwPod, zBack, hwPod, zFront,
      -hwPod * 0.94, zBack, hwPod * 0.94, zFront - 0.02,
      primary
    );
    // Glowing lens flush on front face of the exposed upper portion above the sloped hood
    const lensH = Math.max(0.055, (yTop - yFront) * 0.68);
    const lensY = yFront + lensH * 0.5 + 0.008;
    body.addBox(cx, lensY, zFront - 0.012, podW * 0.78, lensH, 0.028, [0.08, 0.09, 0.12]);
    body.addBox(cx, lensY, zFront + 0.002, podW * 0.70, lensH * 0.76, 0.022, headlight);
  };

  if (isRoadster || isOpenTarga) {
    // Open-top Roadster / Targa (MX-5 NA8C, Honda S2000 AP1, Porsche Carrera GT)
    const wZ1 = isOpenTarga ? 0.80 : 0.42;
    const wZ0 = isOpenTarga ? 0.32 : 0.16;
    body.addPrism(0, roofY0, roofY1, -hw * 0.78, wZ0, hw * 0.78, wZ1, -hw * 0.68, wZ0 - 0.14, hw * 0.68, wZ1 - 0.26, darkGlass, carbon);
    // Angled A-pillar windshield frame rails
    for (const s of [-1, 1]) {
      addCockpitStrut(body, [s * hw * 0.76, roofY0, wZ1 - 0.04], [s * hw * 0.68, roofY1, wZ1 - 0.26], 0.045, 0.045, primary);
    }
    body.addBox(0, roofY0 + 0.02, isOpenTarga ? -0.10 : -0.45, bodyWidth * 0.72, 0.06, 0.96, [0.10, 0.11, 0.14]);
    body.addBox(-0.32, roofY0 + 0.16, isOpenTarga ? -0.28 : -0.62, 0.34, 0.28, 0.22, carbon);
    body.addBox(0.32, roofY0 + 0.16, isOpenTarga ? -0.28 : -0.62, 0.34, 0.28, 0.22, carbon);
    if (isOpenTarga) {
      // Porsche Carrera GT twin sculpted speedster humps & silver mesh V10 engine deck!
      body.addPrism(-0.34, roofY0, roofY0 + 0.30, -0.20, -1.20, 0.20, -0.30, -0.13, -1.06, 0.13, -0.34, primary, [0.74, 0.77, 0.82]);
      body.addPrism(0.34, roofY0, roofY0 + 0.30, -0.20, -1.20, 0.20, -0.30, -0.13, -1.06, 0.13, -0.34, primary, [0.74, 0.77, 0.82]);
      body.addBox(0, roofY0 + 0.06, -0.82, 0.34, 0.04, 0.78, [0.68, 0.72, 0.78]);
    } else {
      // Twin roll hoops behind S2000 / chrome rollbar on MX-5
      body.addBox(0, roofY0 + 0.30, -0.82, 0.96, 0.05, 0.06, [0.80, 0.82, 0.86]);
      body.addBox(-0.46, roofY0 + 0.16, -0.82, 0.05, 0.28, 0.06, [0.80, 0.82, 0.86]);
      body.addBox(0.46, roofY0 + 0.16, -0.82, 0.05, 0.28, 0.06, [0.80, 0.82, 0.86]);
    }
    if (carDef.bodyStyle === "roadster_na") {
      // Classic Raised Pop-Up Headlights ONLY on MX-5 NA8C (seated flush into sloped hood)
      addPopUpHeadlight(-hw * 0.56, hz - 0.38, 0.25, 0.20, 0.068);
      addPopUpHeadlight(hw * 0.56, hz - 0.38, 0.25, 0.20, 0.068);
    }
  } else {
    const cabBotW = hw * (isAE86 || isHotHatch ? 0.84 : 0.80);
    const cabTopW = hw * (isAE86 || isHotHatch ? 0.72 : 0.62);
    const topZ0 = isAE86 ? -0.92 : isHotHatch ? cabinZ0 + 0.18 : isFastback240 ? cabinZ0 + 0.56 : cabinZ0 + 0.38;
    const topZ1 = cabinZ1 - (isAE86 || isHotHatch ? 0.30 : 0.44);
    body.addPrism(
      0, roofY0, roofY1,
      -cabBotW, cabinZ0, cabBotW, cabinZ1,
      -cabTopW, topZ0, cabTopW, topZ1,
      darkGlass, roofCol
    );
    // Crisp sculpted roof crown & body-colored A/C pillars (breaks up boxy trapezoid look!)
    body.addPrism(
      0, roofY1 - 0.02, roofY1 + 0.035,
      -cabTopW, topZ0, cabTopW, topZ1,
      -cabTopW * 0.90, topZ0 + 0.06, cabTopW * 0.90, topZ1 - 0.06,
      roofCol, roofCol
    );
    for (const s of [-1, 1]) {
      addCockpitStrut(body, [s * cabBotW * 0.98, roofY0 + 0.02, cabinZ1 - 0.04], [s * cabTopW * 0.98, roofY1, topZ1], 0.042, 0.042, primary);
      addCockpitStrut(body, [s * cabBotW * 0.98, roofY0 + 0.02, cabinZ0 + 0.06], [s * cabTopW * 0.98, roofY1, topZ0], 0.055, 0.048, primary);
    }
    if (isFastback240) {
      // Fairlady 240Z iconic long sloped fastback rear hatch blending smoothly into tail!
      body.addPrism(0, roofY0, roofY1 - 0.04, -hw * 0.72, -hz + 0.12, hw * 0.72, cabinZ0 + 0.18, -hw * 0.56, -hz + 0.38, hw * 0.56, topZ0, primary, darkGlass);
    }
  }

  // Toyota AE86 Panda Two-Tone Bumpers, Beltline Cladding, Pop-Up Headlights & Rear Lip Spoiler
  if (isAE86) {
    // Classic Black Panda Two-Tone lower rocker cladding + beltline stripe along continuous solid sides
    body.addBox(0, 0.29, 0, bodyWidth + 0.02, 0.14, bodyLen - 0.04, accent);
    body.addBox(-hw - 0.012, 0.56, -0.05, 0.03, 0.06, bodyLen - 0.12, accent);
    body.addBox(hw + 0.012, 0.56, -0.05, 0.03, 0.06, bodyLen - 0.12, accent);
    // Front & Rear Black Polyurethane Bumpers + Front Chin Lip
    body.addBox(0, 0.36, hz + 0.03, bodyWidth + 0.03, 0.20, 0.18, accent);
    body.addBox(0, 0.23, hz + 0.05, bodyWidth + 0.01, 0.07, 0.14, carbon);
    body.addBox(0, 0.37, -hz - 0.03, bodyWidth + 0.03, 0.22, 0.18, accent);
    // Classic Raised Pop-Up Headlights (跳燈) — seated flush into sloped hood
    addPopUpHeadlight(-hw * 0.58, hz - 0.36, 0.27, 0.21, 0.072);
    addPopUpHeadlight(hw * 0.58, hz - 0.36, 0.27, 0.21, 0.072);
    // Black Rear Ducktail Lip Spoiler + Hatch Louver Strip (anchored firmly into rear deck)
    body.addBox(0, 0.26 + bodyHeight + 0.03, -hz + 0.16, bodyWidth * 0.90, 0.09, 0.22, accent);
    body.addBox(0, 0.26 + bodyHeight - 0.02, -hz + 0.06, bodyWidth * 0.88, 0.18, 0.08, carbon);
  }

  // Porsche 911 sloped fastback rear + iconic raised round headlight pods + roof strakes
  if (carDef.bodyStyle === "porsche_911") {
    body.addPrism(0, 0.55, roofY1 - 0.08, -hw * 0.72, -hz + 0.15, hw * 0.72, cabinZ0 + 0.1, -hw * 0.58, -hz + 0.4, hw * 0.58, cabinZ0 + 0.1, primary);
    const podZ0 = hz - 0.70;
    const podZ1 = hz - 0.18;
    const podBot = Math.min(hoodYAt(podZ0), hoodYAt(podZ1)) - 0.03;
    const podTop = Math.max(hoodYAt(podZ0), hoodYAt(podZ1)) + 0.055;
    body.addPrism(-hw * 0.64, podBot, podTop, -0.15, podZ0, 0.15, podZ1, -0.12, podZ0 + 0.04, 0.12, podZ1 - 0.12, primary);
    body.addPrism(hw * 0.64, podBot, podTop, -0.15, podZ0, 0.15, podZ1, -0.12, podZ0 + 0.04, 0.12, podZ1 - 0.12, primary);
    body.addBox(-0.36, roofY1 + 0.03, -0.25, 0.04, 0.07, 0.9, carbon);
    body.addBox(0.36, roofY1 + 0.03, -0.25, 0.04, 0.07, 0.9, carbon);
  }

  // Sculpted Side Mirrors on angled stalks + subtle door handle / side intake accents
  const mirrorCol = carDef.id === "r35_nismo" || carDef.id === "toyota_gt_one" || carDef.id === "mclaren_p1" ? carbon : primary;
  for (const s of [-1, 1]) {
    addCockpitStrut(body, [s * hw * 0.86, roofY0 + 0.02, 0.48], [s * (hw + 0.10), roofY0 + 0.10, 0.44], 0.026, 0.024, carbon);
    body.addBox(s * (hw + 0.12), roofY0 + 0.11, 0.44, 0.15, 0.085, 0.12, mirrorCol);
    body.addBox(s * (hw + 0.12), roofY0 + 0.11, 0.378, 0.12, 0.065, 0.01, [0.58, 0.72, 0.86]);
    // Recessed mid-engine side air intake duct on MR supercars
    if (carDef.drivetrain === "MR") {
      body.addBox(s * (hw * 0.99), beltY + 0.06, -0.32, 0.04, 0.18, 0.46, [0.06, 0.07, 0.09]);
    }
  }

  // Front Splitter / Chin Lip, Intercooler Grille, Side Skirts & Rear Carbon Diffuser
  body.addBox(0, 0.32, hz - 0.01, bodyWidth * 0.58, 0.18, 0.06, [0.06, 0.07, 0.09]);
  if (!isAE86) {
    const splitterCol = carDef.id === "r35_nismo" ? accent : carbon;
    body.addBox(0, 0.19, hz + 0.03, bodyWidth * 0.94, 0.05, 0.24, splitterCol);
    // Side skirts strictly between rear and front wheel arches (never extending into front/rear wheels)
    const skirtZ0 = zR + wheelRadius + 0.04;
    const skirtZ1 = zF - wheelRadius - 0.04;
    const skirtLen = Math.max(0.4, skirtZ1 - skirtZ0);
    const skirtCenterZ = (skirtZ0 + skirtZ1) * 0.5;
    body.addBox(-hw - 0.004, 0.21, skirtCenterZ, 0.05, 0.07, skirtLen, splitterCol);
    body.addBox(hw + 0.004, 0.21, skirtCenterZ, 0.05, 0.07, skirtLen, splitterCol);
  }
  body.addBox(0, 0.23, -hz - 0.01, bodyWidth * 0.68, 0.14, 0.1, carbon);
  // Diffuser vertical strakes on high-aero GT / Supercars / Le Mans
  if (
    carDef.id === "r35_nismo" ||
    carDef.id === "porsche_gt3rs" ||
    carDef.id === "mclaren_f1_lm" ||
    carDef.id === "toyota_gt_one" ||
    carDef.id === "ferrari_f40" ||
    carDef.id === "ferrari_f8" ||
    carDef.id === "pagani_zonda_c12" ||
    carDef.id === "mercedes_clk_gtr" ||
    carDef.id === "mazda_787b"
  ) {
    for (const fx of [-0.42, -0.21, 0.21, 0.42]) {
      body.addBox(fx, 0.21, -hz - 0.04, 0.03, 0.12, 0.14, [0.08, 0.09, 0.11]);
    }
  }

  // Authentic Car-Specific Exhaust Pipes (matched to getCarExhaustOffsets)
  const metal = [0.76, 0.78, 0.82];
  const exhaustInner = [0.08, 0.08, 0.10];
  const exhaustStyle = carDef.exhaustStyle || "dual_split";
  const addTailpipe = (ex, ey, w = 0.11, h = 0.09) => {
    body.addBox(ex, ey, -hz - 0.045, w, h, 0.13, metal);
    body.addBox(ex, ey, -hz - 0.095, w * 0.65, h * 0.65, 0.04, exhaustInner);
  };
  if (exhaustStyle === "center_quad") {
    // Iconic Pagani Zonda 2x2 center quad exhaust cluster!
    body.addBox(0, 0.34, -hz - 0.02, 0.32, 0.24, 0.06, carbon);
    addTailpipe(-0.08, 0.39, 0.09, 0.08);
    addTailpipe(0.08, 0.39, 0.09, 0.08);
    addTailpipe(-0.08, 0.29, 0.09, 0.08);
    addTailpipe(0.08, 0.29, 0.09, 0.08);
  } else if (exhaustStyle === "center_triple") {
    // Iconic Ferrari F40 triple center exhaust
    addTailpipe(-0.14, 0.24, 0.10, 0.09);
    addTailpipe(0, 0.24, 0.10, 0.09);
    addTailpipe(0.14, 0.24, 0.10, 0.09);
  } else if (exhaustStyle === "center_dual") {
    // GT3 RS / McLaren F1 LM / Ford GT40 / Toyota GT-One / Viper GTS
    addTailpipe(-0.13, 0.24, 0.11, 0.09);
    addTailpipe(0.13, 0.24, 0.11, 0.09);
  } else if (exhaustStyle === "quad") {
    // R35 NISMO / Countach QV
    addTailpipe(-0.56, 0.24, 0.10, 0.09);
    addTailpipe(-0.41, 0.24, 0.10, 0.09);
    addTailpipe(0.41, 0.24, 0.10, 0.09);
    addTailpipe(0.56, 0.24, 0.10, 0.09);
  } else if (exhaustStyle === "single_r") {
    // AE86 / Impreza 22B / Evo VI / RX-7 single right cannon muffler
    addTailpipe(0.46, 0.24, 0.13, 0.11);
  } else {
    // Dual split (R34 / Supra / NSX-R)
    addTailpipe(-0.48, 0.24, 0.12, 0.10);
    addTailpipe(0.48, 0.24, 0.12, 0.10);
  }

  // Per-Model Signature Body Details (NACA ducts, intakes, hood vents, fog lamps)
  if (carDef.id === "ferrari_f40") {
    // F40 side NACA intakes & flush hood extractor vent
    body.addBox(-hw - 0.008, 0.50, -0.35, 0.03, 0.12, 0.48, carbon);
    body.addBox(hw + 0.008, 0.50, -0.35, 0.03, 0.12, 0.48, carbon);
    addHoodPatch(0, 0.93, 1.17, 0.34, 0.024, carbon);
  } else if (carDef.id === "countach_qv") {
    // Countach iconic rear-quarter upper airbox scoops + side vents (anchored solidly into deckY)
    body.addBox(-hw * 0.78, topY + 0.055, -0.78, 0.24, 0.15, 0.62, primary);
    body.addBox(hw * 0.78, topY + 0.055, -0.78, 0.24, 0.15, 0.62, primary);
    body.addBox(-hw * 0.78, topY + 0.055, -0.46, 0.18, 0.11, 0.05, carbon);
    body.addBox(hw * 0.78, topY + 0.055, -0.46, 0.18, 0.11, 0.05, carbon);
  } else if (carDef.id === "porsche_gt3rs") {
    // GT3 RS front hood nostrils (flush with hood slope)
    addHoodPatch(-0.28, 1.15, 1.49, 0.22, 0.028, carbon);
    addHoodPatch(0.28, 1.15, 1.49, 0.22, 0.028, carbon);
  } else if (carDef.id === "mclaren_f1_lm") {
    // McLaren F1 LM front fender louvers & central seat headrest silhouette
    addHoodPatch(-hw * 0.64, zF - 0.19, zF + 0.19, 0.24, 0.024, carbon);
    addHoodPatch(hw * 0.64, zF - 0.19, zF + 0.19, 0.24, 0.024, carbon);
    body.addBox(0, roofY0 + 0.22, -0.05, 0.22, 0.22, 0.14, accent);
  } else if (carDef.id === "viper_gts") {
    // Viper GTS hood NACA scoop + twin extractor vents (flush on sloped hood!)
    addHoodPatch(0, 1.20, 1.54, 0.26, 0.030, carbon);
    addHoodPatch(-0.46, 0.78, 1.08, 0.20, 0.024, carbon);
    addHoodPatch(0.46, 0.78, 1.08, 0.20, 0.024, carbon);
  } else if (carDef.id === "ford_gt40") {
    // GT40 twin front radiator nostrils (flush on sloped hood!)
    addHoodPatch(-0.34, 1.08, 1.48, 0.26, 0.026, carbon);
    addHoodPatch(0.34, 1.08, 1.48, 0.26, 0.026, carbon);
  } else if (carDef.id === "subaru_22b" || carDef.id === "evo6_tme") {
    // Rally front fog lights & hood extraction vents
    body.addBox(-hw * 0.58, 0.34, hz + 0.01, 0.20, 0.12, 0.04, [1.0, 0.92, 0.55]);
    body.addBox(hw * 0.58, 0.34, hz + 0.01, 0.20, 0.12, 0.04, [1.0, 0.92, 0.55]);
    if (carDef.id === "evo6_tme") {
      addHoodPatch(0, 0.92, 1.24, 0.50, 0.030, carbon);
    }
  } else if (carDef.id === "r34_gtr" || carDef.id === "supra_a80" || carDef.id === "nissan_silvia_s15") {
    // Exposed metallic front-mount intercooler behind bumper grille
    body.addBox(0, 0.30, hz + 0.005, bodyWidth * 0.44, 0.13, 0.04, [0.70, 0.74, 0.80]);
  } else if (carDef.id === "ferrari_f8") {
    // F8 Tributo front S-Duct hood channel & side aero intakes
    addHoodPatch(0, 1.16, 1.54, 0.44, 0.026, carbon);
    body.addBox(-hw - 0.008, 0.48, -0.25, 0.03, 0.14, 0.50, carbon);
    body.addBox(hw + 0.008, 0.48, -0.25, 0.03, 0.14, 0.50, carbon);
  } else if (carDef.id === "mazda_787b") {
    // Iconic Renown #55 Orange/Green Group C livery stripes flush on sloped nose & engine deck
    addHoodPatch(0, 0.86, 1.76, bodyWidth * 0.62, 0.024, accent);
    addHoodPatch(0, 0.78, 0.87, bodyWidth * 0.68, 0.026, accent2);
    body.addBox(-hw * 0.56, topY + 0.006, -1.46, 0.40, 0.024, 1.22, accent);
    body.addBox(hw * 0.56, topY + 0.006, -1.46, 0.40, 0.024, 1.22, accent);
  } else if (carDef.id === "mercedes_clk_gtr") {
    // Iconic silver Mercedes front grille bar & fender louvers (flush on nose)
    body.addBox(0, 0.44, hz + 0.005, 0.56, 0.12, 0.04, [0.85, 0.88, 0.92]);
    addHoodPatch(-hw * 0.64, zF - 0.18, zF + 0.18, 0.24, 0.024, carbon);
    addHoodPatch(hw * 0.64, zF - 0.18, zF + 0.18, 0.24, 0.024, carbon);
  } else if (carDef.id === "bmw_m3_e30") {
    // BMW twin kidney grille + front splitter lip
    body.addBox(-0.11, 0.50, hz + 0.01, 0.14, 0.16, 0.04, [0.06, 0.07, 0.09]);
    body.addBox(0.11, 0.50, hz + 0.01, 0.14, 0.16, 0.04, [0.06, 0.07, 0.09]);
    body.addBox(0, 0.21, hz + 0.05, bodyWidth * 0.96, 0.06, 0.20, accent);
  } else if (carDef.id === "lancia_delta_hf") {
    // Delta HF hood louver vents + rally front bumper fogs
    addHoodPatch(0, 1.00, 1.30, 0.64, 0.026, carbon);
    body.addBox(-hw * 0.56, 0.35, hz + 0.01, 0.18, 0.11, 0.04, [1.0, 0.92, 0.55]);
    body.addBox(hw * 0.56, 0.35, hz + 0.01, 0.18, 0.11, 0.04, [1.0, 0.92, 0.55]);
  } else if (carDef.id === "honda_civic_ek9") {
    // Civic Type R iconic red front badge & front chin lip
    body.addBox(0, 0.54, hz + 0.01, 0.14, 0.10, 0.03, accent);
    body.addBox(0, 0.20, hz + 0.04, bodyWidth * 0.95, 0.06, 0.18, primary);
  } else if (carDef.id === "pagani_zonda_c12") {
    // Zonda twin front intake ducts & side air scoops
    body.addBox(-0.46, 0.34, hz + 0.005, 0.38, 0.14, 0.05, [0.06, 0.07, 0.09]);
    body.addBox(0.46, 0.34, hz + 0.005, 0.38, 0.14, 0.05, [0.06, 0.07, 0.09]);
    body.addBox(-hw - 0.008, 0.48, -0.35, 0.03, 0.14, 0.44, carbon);
    body.addBox(hw + 0.008, 0.48, -0.35, 0.03, 0.14, 0.44, carbon);
  } else if (carDef.id === "lexus_lfa") {
    // Lexus LFA hood intake slit, rear quarter radiator scoops & rear under-tail vents
    addHoodPatch(0, hz - 0.44, hz - 0.34, 0.58, 0.022, carbon);
    body.addBox(-hw - 0.008, 0.56, -0.46, 0.04, 0.14, 0.38, carbon);
    body.addBox(hw + 0.008, 0.56, -0.46, 0.04, 0.14, 0.38, carbon);
    body.addBox(-0.56, 0.42, -hz - 0.008, 0.34, 0.12, 0.04, carbon);
    body.addBox(0.56, 0.42, -hz - 0.008, 0.34, 0.12, 0.04, carbon);
  } else if (carDef.id === "evo9_gsr") {
    // Evo IX CT9A signature carbon hood extractor vent + exposed front-mount intercooler
    addHoodPatch(0, 0.98, 1.32, 0.54, 0.026, carbon);
    body.addBox(0, 0.30, hz + 0.006, bodyWidth * 0.46, 0.14, 0.04, [0.72, 0.76, 0.82]);
  } else if (carDef.id === "fairlady_240z") {
    // S30 240Z recessed "sugar-scoop" headlamp buckets, chrome bumper bar & classic fender mirrors
    body.addBox(-hw * 0.64, 0.46, hz - 0.06, 0.26, 0.18, 0.18, [0.10, 0.11, 0.14]);
    body.addBox(hw * 0.64, 0.46, hz - 0.06, 0.26, 0.18, 0.18, [0.10, 0.11, 0.14]);
    body.addBox(0, 0.36, hz + 0.03, bodyWidth * 0.94, 0.06, 0.08, [0.80, 0.83, 0.88]);
    const fmY = hoodYAt(1.22);
    body.addBox(-hw * 0.72, fmY + 0.05, 1.22, 0.075, 0.12, 0.085, carbon);
    body.addBox(hw * 0.72, fmY + 0.05, 1.22, 0.075, 0.12, 0.085, carbon);
  } else if (carDef.id === "audi_sport_quattro") {
    // Audi Sport quattro Group B widebody box flares, asymmetrical hood cooling slots & black four-ring grille
    body.addBox(0, 0.50, hz + 0.01, bodyWidth * 0.76, 0.15, 0.04, [0.07, 0.08, 0.10]);
    body.addBox(0, 0.50, hz + 0.025, 0.28, 0.07, 0.02, [0.82, 0.85, 0.90]);
    addHoodPatch(0.24, 1.02, 1.34, 0.40, 0.026, carbon);
  } else if (carDef.id === "ferrari_enzo") {
    // Ferrari Enzo iconic F1-style raised central nose cone & twin deep front intakes!
    body.addPrism(0, 0.30, hoodYAt(1.20) + 0.04, -0.24, 0.75, 0.24, hz + 0.06, -0.11, 0.85, 0.11, hz + 0.04, primary);
    body.addBox(-0.54, 0.34, hz + 0.005, 0.44, 0.16, 0.06, [0.05, 0.06, 0.08]);
    body.addBox(0.54, 0.34, hz + 0.005, 0.44, 0.16, 0.06, [0.05, 0.06, 0.08]);
  } else if (carDef.id === "mclaren_p1") {
    // McLaren P1 sculpted carbon lower door channels & twin hood nostrils
    addHoodPatch(-0.26, 1.06, 1.42, 0.20, 0.026, carbon);
    addHoodPatch(0.26, 1.06, 1.42, 0.20, 0.026, carbon);
    body.addBox(-hw - 0.006, 0.42, -0.15, 0.04, 0.22, 0.96, carbon);
    body.addBox(hw + 0.006, 0.42, -0.15, 0.04, 0.22, 0.96, carbon);
  }

  // Mid-engine rear deck cooling louvers (F40 / Countach / F1 LM / NSX-R / GT40 / GT-One / 787B)
  if (carDef.drivetrain === "MR") {
    for (let l = 0; l < 3; l++) {
      body.addBox(0, topY + 0.006, -hz + 0.65 + l * 0.28, bodyWidth * 0.50, 0.022, 0.12, carbon);
    }
  }

  // Sleek Tapered Roof Scoop (GT1 / Hyper LM / Group C) — anchored flush into roof crown!
  if (carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "hyper_lm" || carDef.roofScoop) {
    const scoopColor = carDef.id === "toyota_gt_one" ? accent : carDef.id === "mazda_787b" ? accent : accent;
    const scZ0 = cabinZ0 + 0.12;
    const scZ1 = cabinZ0 + 0.62;
    body.addPrism(
      0, roofY1 - 0.015, roofY1 + 0.095,
      -0.13, scZ0, 0.13, scZ1,
      -0.08, scZ0 + 0.02, 0.08, scZ1 - 0.08,
      scoopColor
    );
    // Dark recessed front air intake mouth
    body.addBox(0, roofY1 + 0.045, scZ1 - 0.03, 0.14, 0.072, 0.04, [0.05, 0.06, 0.08]);
  }
  if (carDef.bodyStyle === "lemans_gt1") {
    // Low-profile sculpted front wheel-arch blisters (zero boxy protruding cubes!)
    const fArchTop = Math.max(noseMidY + 0.025, wheelRadius * 2 + 0.03);
    for (const s of [-1, 1]) {
      body.addPrism(
        s * hw * 0.66, noseTipY - 0.03, fArchTop,
        -0.21, zF - 0.44, 0.21, zF + 0.36,
        -0.15, zF - 0.32, 0.15, zF + 0.10,
        primary
      );
    }
    // Thin, sleek, fully grounded dorsal shark fin anchored into rear deckY (-0.02), roof back & rear wing!
    const finRearZ = -hz + 0.26;
    const finFrontZ = cabinZ0 + 0.36;
    const finColor = carDef.id === "mazda_787b" ? accent : accent;
    addTaperedFin(
      0,
      0.026,
      finRearZ,
      finFrontZ,
      topY - 0.02,
      topY + 0.30,
      roofY1 - 0.02,
      finColor
    );
  }

  // Racing Stripes (Viper GTS / Ford GT40 — 100% flush along rear deck, roof, cowl & sloped hood!)
  if (carDef.racingStripes) {
    const sc = hexToRgb(carDef.racingStripes);
    const hoodEndZ = hz - 0.14;
    const rearDeckZ0 = -hz + 0.10;
    const rearDeckZ1 = cabinZ0 + 0.04;
    const roofStripeZ0 = cabinZ0 + 0.38;
    const roofStripeZ1 = cabinZ1 - 0.44;
    if (carDef.id === "viper_gts") {
      const cowlZ0 = Math.min(cabinZ1 - 0.02, hoodStartZ);
      for (const sx of [-0.2, 0.2]) {
        // Rear deck stripes
        body.addBox(sx, topY + 0.006, (rearDeckZ0 + rearDeckZ1) * 0.5, 0.18, 0.022, rearDeckZ1 - rearDeckZ0, sc);
        // Roof stripes
        body.addBox(sx, roofY1 + 0.036, (roofStripeZ0 + roofStripeZ1) * 0.5, 0.18, 0.022, Math.max(0.1, roofStripeZ1 - roofStripeZ0), sc);
        // Continuous cowl + 3-segment sloped front hood stripes (zero floating!)
        addHoodPatch(sx, cowlZ0, hoodEndZ, 0.18, 0.022, sc, 0.005);
      }
    } else {
      const hoodStartStripe = Math.max(hoodStartZ, cabinZ1 - 0.02);
      body.addBox(0, topY + 0.006, (rearDeckZ0 + rearDeckZ1) * 0.5, 0.42, 0.022, rearDeckZ1 - rearDeckZ0, sc);
      body.addBox(0, roofY1 + 0.036, (roofStripeZ0 + roofStripeZ1) * 0.5, 0.42, 0.022, Math.max(0.1, roofStripeZ1 - roofStripeZ0), sc);
      addHoodPatch(0, hoodStartStripe, hoodEndZ, 0.42, 0.022, sc, 0.005);
    }
  }

  // Rally Hood Scoop & Livery Stripe (22B / Evo VI)
  if (carDef.hoodScoop) {
    addHoodPatch(0, 1.00, 1.40, 0.44, 0.095, primary);
  }
  if (carDef.stripeHex) {
    const sc = hexToRgb(carDef.stripeHex);
    body.addBox(-hw - 0.01, 0.52, -0.02, 0.04, 0.18, 1.82, sc);
    body.addBox(hw + 0.01, 0.52, -0.02, 0.04, 0.18, 1.82, sc);
  }

  // Sculpted Rear Wings / Spoilers with tapered aero foils & endplates (all struts grounded at deckY - 0.02)
  const rearZ = -hz + 0.25;
  const deckY = 0.26 + bodyHeight;
  if (carDef.wingStyle === "gt" || carDef.wingStyle === "swan_gt3") {
    const wy = carDef.wingStyle === "swan_gt3" ? deckY + 0.42 : deckY + 0.30;
    addCockpitStrut(body, [-0.46, deckY - 0.02, rearZ + 0.06], [-0.46, wy, rearZ - 0.04], 0.05, 0.16, carbon);
    addCockpitStrut(body, [0.46, deckY - 0.02, rearZ + 0.06], [0.46, wy, rearZ - 0.04], 0.05, 0.16, carbon);
    body.addPrism(0, wy - 0.03, wy + 0.035, -hw * 0.92, rearZ - 0.20, hw * 0.92, rearZ + 0.12, -hw * 0.90, rearZ - 0.18, hw * 0.90, rearZ + 0.08, carbon);
    body.addPrism(-hw * 0.93, wy - 0.12, wy + 0.13, -0.025, rearZ - 0.22, 0.025, rearZ + 0.14, -0.02, rearZ - 0.18, 0.02, rearZ + 0.10, primary);
    body.addPrism(hw * 0.93, wy - 0.12, wy + 0.13, -0.025, rearZ - 0.22, 0.025, rearZ + 0.14, -0.02, rearZ - 0.18, 0.02, rearZ + 0.10, primary);
  } else if (carDef.wingStyle === "hoop" || carDef.wingStyle === "f40" || carDef.wingStyle === "rally") {
    const wy = deckY + 0.34;
    body.addPrism(-hw * 0.80, deckY - 0.02, wy, -0.06, rearZ - 0.14, 0.06, rearZ + 0.14, -0.045, rearZ - 0.12, 0.045, rearZ + 0.10, primary);
    body.addPrism(hw * 0.80, deckY - 0.02, wy, -0.06, rearZ - 0.14, 0.06, rearZ + 0.14, -0.045, rearZ - 0.12, 0.045, rearZ + 0.10, primary);
    body.addPrism(0, wy - 0.03, wy + 0.04, -hw * 0.88, rearZ - 0.15, hw * 0.88, rearZ + 0.13, -hw * 0.86, rearZ - 0.13, hw * 0.86, rearZ + 0.09, primary);
  } else if (carDef.wingStyle === "gt1") {
    // Grounded twin wing endplates + center rear foil meeting the dorsal shark fin seamlessly
    const wy = deckY + 0.33;
    body.addPrism(-hw * 0.90, deckY - 0.02, wy + 0.07, -0.025, rearZ - 0.20, 0.025, rearZ + 0.14, -0.02, rearZ - 0.16, 0.02, rearZ + 0.10, accent);
    body.addPrism(hw * 0.90, deckY - 0.02, wy + 0.07, -0.025, rearZ - 0.20, 0.025, rearZ + 0.14, -0.02, rearZ - 0.16, 0.02, rearZ + 0.10, accent);
    body.addPrism(-0.46, deckY - 0.02, wy, -0.025, rearZ - 0.14, 0.025, rearZ + 0.10, -0.02, rearZ - 0.12, 0.02, rearZ + 0.08, accent);
    body.addPrism(0.46, deckY - 0.02, wy, -0.025, rearZ - 0.14, 0.025, rearZ + 0.10, -0.02, rearZ - 0.12, 0.02, rearZ + 0.08, accent);
    body.addPrism(0, wy - 0.025, wy + 0.04, -hw * 0.92, rearZ - 0.22, hw * 0.92, rearZ + 0.08, -hw * 0.90, rearZ - 0.18, hw * 0.90, rearZ + 0.04, primary);
  } else if (carDef.wingStyle === "dtm") {
    body.addPrism(-hw * 0.78, deckY - 0.02, deckY + 0.28, -0.045, rearZ - 0.12, 0.045, rearZ + 0.12, -0.035, rearZ - 0.10, 0.035, rearZ + 0.08, primary);
    body.addPrism(hw * 0.78, deckY - 0.02, deckY + 0.28, -0.045, rearZ - 0.12, 0.045, rearZ + 0.12, -0.035, rearZ - 0.10, 0.035, rearZ + 0.08, primary);
    body.addBox(0, deckY + 0.28, rearZ, bodyWidth * 0.88, 0.055, 0.26, primary);
    body.addBox(0, deckY + 0.31, rearZ - 0.10, bodyWidth * 0.86, 0.04, 0.06, accent);
  } else if (carDef.wingStyle === "hatch_wing" || carDef.wingStyle === "rally_hatch") {
    const wy = roofY1 + (carDef.wingStyle === "rally_hatch" ? 0.10 : 0.04);
    body.addBox(-hw * 0.62, roofY1 + 0.02, cabinZ0 + 0.20, 0.06, 0.14, 0.20, primary);
    body.addBox(hw * 0.62, roofY1 + 0.02, cabinZ0 + 0.20, 0.06, 0.14, 0.20, primary);
    body.addPrism(0, wy - 0.03, wy + 0.04, -hw * 0.76, cabinZ0 - 0.02, hw * 0.76, cabinZ0 + 0.24, -hw * 0.74, cabinZ0, hw * 0.74, cabinZ0 + 0.20, primary);
  } else if (carDef.wingStyle === "zonda") {
    body.addBox(-0.48, deckY + 0.12, rearZ, 0.05, 0.28, 0.20, carbon);
    body.addBox(0.48, deckY + 0.12, rearZ, 0.05, 0.28, 0.20, carbon);
    body.addPrism(0, deckY + 0.24, deckY + 0.30, -hw * 0.88, rearZ - 0.16, hw * 0.88, rearZ + 0.10, -hw * 0.86, rearZ - 0.14, hw * 0.86, rearZ + 0.08, primary);
  } else if (carDef.wingStyle === "lip" && !isAE86) {
    body.addPrism(0, deckY - 0.01, deckY + 0.08, -hw * 0.86, -hz + 0.04, hw * 0.86, -hz + 0.24, -hw * 0.82, -hz + 0.02, hw * 0.82, -hz + 0.14, primary);
  }

  // Sculpted Headlights with dark recessed bezels & bright lenses
  const hlY = 0.24 + noseHeight * 0.56;
  if (carDef.bodyStyle === "ae86_hatch" || carDef.bodyStyle === "roadster_na") {
    body.addBox(-hw * 0.62, 0.35, hz - 0.01, 0.22, 0.06, 0.04, [0.95, 0.58, 0.12]);
    body.addBox(hw * 0.62, 0.35, hz - 0.01, 0.22, 0.06, 0.04, [0.95, 0.58, 0.12]);
  } else if (carDef.id === "lancia_delta_hf" || carDef.id === "bmw_m3_e30") {
    [-0.64, -0.46, 0.46, 0.64].forEach((hx) => {
      body.addBox(hx, hlY, hz - 0.04, 0.15, 0.14, 0.05, [0.08, 0.09, 0.12]);
      body.addBox(hx, hlY, hz - 0.015, 0.12, 0.11, 0.04, headlight);
    });
  } else {
    for (const s of [-1, 1]) {
      body.addBox(s * hw * 0.60, hlY, hz - 0.05, 0.34, 0.14, 0.06, [0.08, 0.10, 0.14]);
      body.addBox(s * hw * 0.60, hlY, hz - 0.025, 0.29, 0.10, 0.04, headlight);
    }
  }

  // Taillights (Model-Specific, seated strictly flush into sloped rear panel Z — zero floating!)
  const tailY = 0.26 + bodyHeight * 0.65;
  const tailPanelZ = -hz + 0.02 + Math.max(0, Math.min(1, (tailY - beltY) / Math.max(0.01, topY - beltY))) * 0.10;
  if (carDef.dualRoundTail) {
    body.addBox(-0.54, tailY, tailPanelZ + 0.01, 0.42, 0.18, 0.06, carbon);
    body.addBox(0.54, tailY, tailPanelZ + 0.01, 0.42, 0.18, 0.06, carbon);
    [-0.64, -0.44, 0.44, 0.64].forEach((tx) => {
      brakeLights.addBox(tx, tailY, tailPanelZ - 0.015, 0.13, 0.13, 0.05, [1.0, 0.14, 0.14]);
    });
  } else if (carDef.id === "porsche_gt3rs" || carDef.id === "nsx_r") {
    // Full-width illuminated rear lightbar
    body.addBox(0, tailY, tailPanelZ + 0.01, bodyWidth * 0.86, 0.14, 0.06, carbon);
    brakeLights.addBox(0, tailY, tailPanelZ - 0.015, bodyWidth * 0.82, 0.08, 0.05, [1.0, 0.12, 0.14]);
  } else if (carDef.id === "rx7_fd") {
    // Smoked rear taillight strip housing with triple-pod glow
    body.addBox(0, tailY, tailPanelZ + 0.01, bodyWidth * 0.82, 0.15, 0.06, carbon);
    brakeLights.addBox(-hw * 0.58, tailY, tailPanelZ - 0.015, 0.36, 0.09, 0.05, [1.0, 0.14, 0.14]);
    brakeLights.addBox(hw * 0.58, tailY, tailPanelZ - 0.015, 0.36, 0.09, 0.05, [1.0, 0.14, 0.14]);
  } else if (carDef.id === "ford_gt40") {
    // Classic twin round Le Mans tail lamps
    brakeLights.addBox(-hw * 0.58, tailY, tailPanelZ - 0.005, 0.16, 0.16, 0.07, [1.0, 0.14, 0.14]);
    brakeLights.addBox(hw * 0.58, tailY, tailPanelZ - 0.005, 0.16, 0.16, 0.07, [1.0, 0.14, 0.14]);
  } else {
    brakeLights.addBox(-hw * 0.62, tailY, tailPanelZ - 0.005, 0.34, 0.12, 0.07, [1.0, 0.14, 0.14]);
    brakeLights.addBox(hw * 0.62, tailY, tailPanelZ - 0.005, 0.34, 0.12, 0.07, [1.0, 0.14, 0.14]);
  }

  const wStyle = carDef.wheelStyle || "nismo6";
  const wheelSegs =
    wStyle === "watanabe8" ? 16 : wStyle === "classic5" ? 12 : wStyle === "centerlock" ? 14 : 12;
  const deepDish = wStyle === "watanabe8" || wStyle === "classic5";
  const isYellowCaliper =
    carDef.id === "porsche_gt3rs" ||
    carDef.id === "porsche_carrera_gt" ||
    carDef.id === "ferrari_f8" ||
    carDef.id === "ferrari_enzo" ||
    carDef.id === "mclaren_p1" ||
    carDef.id === "lexus_lfa";
  const isGoldCaliper =
    carDef.id === "r34_gtr" ||
    carDef.id === "subaru_22b" ||
    carDef.id === "evo6_tme" ||
    carDef.id === "evo9_gsr";
  const caliperCol = isYellowCaliper
    ? [0.96, 0.78, 0.10]
    : isGoldCaliper
      ? [0.88, 0.68, 0.18]
      : [0.92, 0.16, 0.18];
  const wheelMesh = buildWheelMesh(gl, wheelRadius, wheelWidth, [0.11, 0.11, 0.13], rim, wheelSegs, deepDish, wStyle, caliperCol);
  return {
    body: body.build(gl),
    brakeLights: brakeLights.build(gl),
    activeWing: null,
    wheel: wheelMesh,
    wheelPositions: [
      [-frontX, wheelRadius, zF, true],
      [frontX, wheelRadius, zF, true],
      [-rearX, wheelRadius, zR, false],
      [rearX, wheelRadius, zR, false],
    ],
  };
}

function buildWheelMesh(gl, radius, width, tireCol, rimCol, segs = 12, deepDish = false, wheelStyle = "nismo6", caliperCol = [0.90, 0.16, 0.18]) {
  const mb = new MeshBuilder();
  const spokeCount =
    wheelStyle === "watanabe8" ? 8 :
    wheelStyle === "nismo6" ? 6 :
    wheelStyle === "rally_gold" ? 7 :
    wheelStyle === "centerlock" ? 7 :
    wheelStyle === "aero_f1" ? 6 : 5;
  mb.addWheel(0, 0, 0, radius, width, segs, tireCol, rimCol, deepDish, caliperCol, spokeCount);
  // Centerlock racing nut hub accent for GT3 RS / McLaren F1 LM / Toyota GT-One / F1
  if (wheelStyle === "centerlock" || wheelStyle === "aero_f1") {
    const nutCol = wheelStyle === "aero_f1" ? rimCol : [0.92, 0.18, 0.20];
    mb.addBox(0, 0, 0, width * 0.90, radius * 0.22, radius * 0.22, nutCol);
  }
  return mb.build(gl);
}

function addCockpitStrut(mb, pA, pB, thickX, thickY, color, topColor = null) {
  const diff = Vec3.sub(pB, pA);
  const len = Vec3.len(diff);
  if (len < 0.0005) return;
  const fwd = Vec3.scale(diff, 1 / len);
  const refUp = Math.abs(fwd[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
  const right = Vec3.norm(Vec3.cross(refUp, fwd));
  const up = Vec3.norm(Vec3.cross(fwd, right));
  const center = [
    (pA[0] + pB[0]) * 0.5,
    (pA[1] + pB[1]) * 0.5,
    (pA[2] + pB[2]) * 0.5,
  ];
  mb.addOrientedBox(center, right, up, fwd, thickX, thickY, len, color, [2, 2], topColor);
}

/**
 * Builds dedicated real-3D first-person cockpit meshes in car-local space:
 * - F1 / Open-Wheel: open monocoque tub, cockpit rim/headrest, tapered nose cone,
 *   front wing endplates, double-wishbone suspension, wing mirrors, curved 3D Halo
 *   (separated into haloRing + haloPillar for transparent/hidden/solid mode), and
 *   a 3D butterfly F1 steering wheel with steering column.
 * - Road / GT / Le Mans: sculpted 3D hood & front fenders, full-width 3D dashboard
 *   with gauge binnacle & center console, angled 3D A-pillars & roof header, 3D
 *   interior & exterior mirrors with reflective glass, and a 3D 3-spoke sport wheel.
 */
export function buildCockpitMeshes(gl, carDef, colorIdx = 0) {
  const col = carDef.colors[colorIdx] || carDef.colors[0];
  const primary = hexToRgb(col.hex);
  const accent = hexToRgb(col.accent || col.hex);
  const accent2 = hexToRgb(col.accent2 || col.accent || col.hex);
  const carbon = [0.11, 0.12, 0.15];
  const alcantara = [0.08, 0.09, 0.11];
  const darkTrim = [0.14, 0.16, 0.20];
  const metal = [0.56, 0.60, 0.66];
  const mirrorGlass = [0.62, 0.76, 0.90];
  const dialFace = [0.05, 0.07, 0.11];

  const isF1 = !!(carDef.isF12026 || carDef.isOpenWheel);

  if (isF1) {
    const hasHalo = !!(carDef.isF12026 || carDef.bodyStyle === "f1_halo_2020");
    const isW11 = carDef.bodyStyle === "f1_halo_2020";
    const frontWheelZ = isW11 ? 1.48 : carDef.isF12026 ? 1.42 : 1.40;
    const frontWheelX = isW11 ? 0.86 : 0.82;
    const fwHalfW = isW11 ? 0.98 : carDef.isF12026 ? 0.89 : 0.84;

    const chassis = new MeshBuilder();

    // Open monocoque survival cell floor & inner carbon tub walls
    chassis.addBox(0, 0.23, 0.36, 0.62, 0.06, 1.10, carbon);
    // Left (+X) & Right (-X) sculpted cockpit side walls (outer painted, inner carbon)
    for (const s of [-1, 1]) {
      chassis.addBox(s * 0.36, 0.44, 0.42, 0.08, 0.34, 1.04, primary, [2, 2], accent);
      chassis.addBox(s * 0.31, 0.45, 0.40, 0.04, 0.28, 0.98, carbon);
      // Padded headrest / cockpit rim collar
      chassis.addBox(s * 0.29, 0.61, 0.12, 0.07, 0.10, 0.56, alcantara, [2, 2], accent);
      // Cockpit coaming ridge sloping into nose deck
      chassis.addPrism(
        s * 0.32, 0.52, 0.62,
        -0.05, 0.38, 0.05, 0.92,
        -0.04, 0.42, 0.04, 0.86,
        primary, accent
      );
      // Sidepod leading edge visible in peripheral lower corners
      chassis.addPrism(
        s * 0.58, 0.22, 0.50,
        -0.18, 0.12, 0.18, 0.66,
        -0.14, 0.16, 0.14, 0.58,
        primary, primary
      );
      chassis.addBox(s * 0.58, 0.36, 0.64, 0.24, 0.16, 0.06, [0.05, 0.06, 0.08]);
    }

    // Forward cockpit bulkhead & upper nose cowl
    chassis.addPrism(
      0, 0.24, 0.55,
      -0.33, 0.60, 0.33, 0.94,
      -0.25, 0.62, 0.25, 0.92,
      primary, primary
    );
    chassis.addBox(0, 0.555, 0.78, 0.12, 0.012, 0.32, accent);

    // Tapered F1 Nose Cone extending forward to front wing
    chassis.addPrism(
      0, 0.17, 0.51,
      -0.23, 0.92, 0.23, 2.14,
      -0.09, 0.92, 0.09, 2.14,
      primary, primary
    );
    // Center livery racing stripe down the nose cone
    chassis.addPrism(
      0, 0.28, 0.518,
      -0.065, 0.92, 0.065, 2.08,
      -0.04, 0.92, 0.04, 2.08,
      accent, accent
    );
    // Nose tip accent & pitot sensor mast
    chassis.addBox(0, 0.22, 2.14, 0.17, 0.09, 0.08, accent2);
    chassis.addBox(0, 0.54, 1.04, 0.012, 0.055, 0.012, metal);

    // 3D Double-Wishbone Front Suspension + Pushrods + Brake Ducts
    for (const s of [-1, 1]) {
      const hubX = s * (frontWheelX - 0.14);
      const monoX = s * 0.20;
      // Upper wishbone V-arms
      addCockpitStrut(chassis, [monoX, 0.44, frontWheelZ + 0.18], [hubX, 0.42, frontWheelZ], 0.024, 0.018, carbon);
      addCockpitStrut(chassis, [monoX, 0.44, frontWheelZ - 0.24], [hubX, 0.42, frontWheelZ], 0.024, 0.018, carbon);
      // Lower wishbone V-arms
      addCockpitStrut(chassis, [monoX, 0.22, frontWheelZ + 0.18], [hubX, 0.24, frontWheelZ], 0.026, 0.018, carbon);
      addCockpitStrut(chassis, [monoX, 0.22, frontWheelZ - 0.22], [hubX, 0.24, frontWheelZ], 0.026, 0.018, carbon);
      // Diagonal pushrod
      addCockpitStrut(chassis, [monoX * 0.95, 0.46, frontWheelZ - 0.08], [hubX, 0.26, frontWheelZ], 0.018, 0.018, darkTrim);
      // Steering track rod
      addCockpitStrut(chassis, [monoX, 0.35, frontWheelZ + 0.04], [hubX, 0.34, frontWheelZ + 0.04], 0.016, 0.016, metal);
      // Carbon brake duct scoop beside wheel
      chassis.addBox(s * (frontWheelX - 0.16), 0.34, frontWheelZ, 0.06, 0.22, 0.22, carbon);
    }

    // Front Wing Mainplane, Flaps & Endplates (visible cleanly at far front edges)
    const wingZ = isW11 ? 2.08 : 2.02;
    chassis.addBox(0, 0.14, wingZ, fwHalfW * 2, 0.05, 0.38, carbon);
    chassis.addBox(0, 0.19, wingZ - 0.06, fwHalfW * 1.94, 0.04, 0.20, accent);
    for (const s of [-1, 1]) {
      chassis.addBox(s * fwHalfW, 0.25, wingZ, 0.045, 0.24, 0.44, isW11 ? primary : accent);
    }

    // Left & Right 3D F1 Wing Mirrors on sleek aero stalks
    for (const s of [-1, 1]) {
      addCockpitStrut(chassis, [s * 0.35, 0.56, 0.64], [s * 0.49, 0.63, 0.69], 0.018, 0.018, carbon);
      chassis.addBox(s * 0.51, 0.64, 0.70, 0.115, 0.048, 0.065, primary, [2, 2], accent);
      // Reflective mirror glass facing driver (-Z)
      chassis.addBox(s * 0.51, 0.64, 0.664, 0.098, 0.036, 0.008, mirrorGlass);
    }

    // Steering column shaft extending from bulkhead toward steering wheel
    chassis.addBox(0, 0.51, 0.66, 0.032, 0.032, 0.22, carbon);

    // 3D Halo (split into upper hoop ring + central vertical pillar for transparent/hidden/solid toggle)
    let haloRingMesh = null;
    let haloPillarMesh = null;
    if (hasHalo) {
      const hRing = new MeshBuilder();
      const hCol = isW11 ? primary : carbon;
      const hTop = accent;
      const pts = [
        [0.34, 0.62, 0.10],
        [0.31, 0.77, 0.34],
        [0.20, 0.89, 0.57],
        [0.0, 0.93, 0.68],
        [-0.20, 0.89, 0.57],
        [-0.31, 0.77, 0.34],
        [-0.34, 0.62, 0.10],
      ];
      for (let i = 0; i < pts.length - 1; i++) {
        addCockpitStrut(hRing, pts[i], pts[i + 1], 0.042, 0.036, hCol, hTop);
      }
      haloRingMesh = hRing.build(gl);

      const hPillar = new MeshBuilder();
      addCockpitStrut(hPillar, [0, 0.54, 0.75], [0, 0.93, 0.68], 0.032, 0.040, hCol, hCol);
      haloPillarMesh = hPillar.build(gl);
    }

    // 3D Butterfly F1 Steering Wheel (centered at local origin, faces -Z toward driver)
    const wheel = new MeshBuilder();
    // Main sculpted carbon plate
    wheel.addBox(0, 0, 0, 0.25, 0.125, 0.022, carbon);
    // Top brow bar (houses 15 shift LEDs) & bottom bar
    wheel.addBox(0, 0.064, -0.002, 0.19, 0.020, 0.026, darkTrim);
    wheel.addBox(0, -0.062, 0, 0.17, 0.018, 0.022, darkTrim);
    // Ergonomic sculpted left & right grips
    for (const s of [-1, 1]) {
      wheel.addBox(s * 0.128, 0.0, -0.005, 0.032, 0.118, 0.034, alcantara);
      wheel.addBox(s * 0.122, 0.048, -0.007, 0.030, 0.018, 0.030, accent);
      // Rear carbon shift paddles
      wheel.addBox(s * 0.095, 0.01, 0.024, 0.055, 0.022, 0.008, metal);
    }
    // Recessed dark LCD display bezel facing -Z
    wheel.addBox(0, 0.005, -0.012, 0.116, 0.064, 0.006, [0.18, 0.23, 0.32]);
    wheel.addBox(0, 0.005, -0.014, 0.106, 0.056, 0.004, [0.03, 0.05, 0.09]);
    // 3D colored rotary dials & pushbuttons on left/right cheeks
    wheel.addBox(0.084, 0.024, -0.016, 0.014, 0.014, 0.010, [0.95, 0.18, 0.18]);
    wheel.addBox(0.084, -0.018, -0.016, 0.014, 0.014, 0.010, [0.98, 0.78, 0.12]);
    wheel.addBox(-0.084, 0.024, -0.016, 0.014, 0.014, 0.010, [0.16, 0.85, 0.38]);
    wheel.addBox(-0.084, -0.018, -0.016, 0.014, 0.014, 0.010, [0.12, 0.78, 0.96]);
    // Bottom center rotary selector dials
    wheel.addBox(-0.034, -0.044, -0.016, 0.016, 0.016, 0.012, metal);
    wheel.addBox(0.0, -0.044, -0.016, 0.016, 0.016, 0.012, accent);
    wheel.addBox(0.034, -0.044, -0.016, 0.016, 0.016, 0.012, metal);
    // Quick-release hub behind wheel
    wheel.addBox(0, 0, 0.035, 0.046, 0.046, 0.055, metal);

    return {
      isF1: true,
      hasHalo,
      eyePos: [0, hasHalo ? 0.81 : 0.77, 0.08],
      wheelPos: [0, 0.565, 0.54],
      wheelTilt: 0.28,
      fov: 62,
      steerGain: 1.85,
      chassis: chassis.build(gl),
      wheel: wheel.build(gl),
      haloRing: haloRingMesh,
      haloPillar: haloPillarMesh,
    };
  }

  // === ROAD / GT / LE MANS REAL 3D COCKPIT ===
  const isCenterSeat =
    carDef.id === "mclaren_f1_lm" ||
    carDef.bodyStyle === "lemans_gt1" ||
    carDef.bodyStyle === "lemans_classic";
  const origin = (carDef.origin || "").toUpperCase();
  const isRHD =
    !isCenterSeat &&
    (origin.includes("JAPAN") ||
      origin.includes("UK") ||
      origin.includes("BRITAIN") ||
      origin.includes("ENGLAND"));
  // +X is driver's LEFT, -X is driver's RIGHT
  const seatX = isCenterSeat ? 0 : isRHD ? -0.26 : 0.26;

  const isLowCabin =
    carDef.bodyStyle === "lemans_gt1" ||
    carDef.bodyStyle === "lemans_classic" ||
    carDef.bodyStyle === "xj220" ||
    carDef.bodyStyle === "wedge_mr" ||
    carDef.bodyStyle === "wedge_extreme" ||
    carDef.bodyStyle === "hyper_lm";

  const eyeY = isLowCabin ? 0.96 : 1.06;
  const dashY = isLowCabin ? 0.74 : 0.83;
  const roofY = eyeY + 0.24;
  const hoodY = isLowCabin ? 0.67 : 0.78;
  const cabinHalfW = isLowCabin ? 0.78 : 0.82;

  const chassis = new MeshBuilder();

  // 3D Sculpted Hood & Front Fenders visible through the windshield
  chassis.addPrism(
    0, hoodY - 0.22, hoodY,
    -0.68, 0.84, 0.68, 2.12,
    -0.58, 0.84, 0.58, 2.08,
    primary, primary
  );
  // Subtle hood slope drop toward front bumper
  chassis.addPrism(
    0, hoodY - 0.28, hoodY - 0.08,
    -0.64, 1.55, 0.64, 2.18,
    -0.54, 1.55, 0.54, 2.14,
    primary, primary
  );
  // Sculpted left & right front fender crowns
  for (const s of [-1, 1]) {
    chassis.addPrism(
      s * 0.72, hoodY - 0.16, hoodY + 0.035,
      -0.14, 0.84, 0.14, 2.06,
      -0.09, 0.86, 0.09, 1.98,
      primary, primary
    );
  }
  // Racing stripes on hood for Viper / GT40 / Le Mans stripe cars
  if (carDef.id === "viper_gts" || carDef.id === "ford_gt40") {
    chassis.addBox(-0.14, hoodY + 0.006, 1.46, 0.12, 0.008, 1.18, accent);
    chassis.addBox(0.14, hoodY + 0.006, 1.46, 0.12, 0.008, 1.18, accent);
  }

  // Full-width 3D Dashboard Deck & Lower Fascia
  chassis.addBox(0, dashY - 0.035, 0.70, cabinHalfW * 2.0, 0.07, 0.42, alcantara, [2, 2], darkTrim);
  chassis.addBox(0, dashY - 0.18, 0.66, cabinHalfW * 1.96, 0.22, 0.30, [0.06, 0.07, 0.09]);
  // Subtle trim accent strip across dashboard
  chassis.addBox(0, dashY - 0.072, 0.505, cabinHalfW * 1.88, 0.014, 0.018, accent);

  // Raised 3D Gauge Binnacle Hood in front of the driver
  chassis.addPrism(
    seatX, dashY - 0.01, dashY + 0.075,
    -0.21, 0.52, 0.21, 0.78,
    -0.16, 0.54, 0.16, 0.74,
    darkTrim, darkTrim
  );
  // Recessed dark instrument cluster panel + twin circular gauge bezels
  chassis.addBox(seatX, dashY + 0.025, 0.535, 0.30, 0.085, 0.016, dialFace);
  for (const gx of [-0.065, 0.065]) {
    chassis.addBox(seatX + gx, dashY + 0.025, 0.526, 0.068, 0.068, 0.008, [0.22, 0.27, 0.36]);
    chassis.addBox(seatX + gx, dashY + 0.025, 0.523, 0.056, 0.056, 0.006, dialFace);
    // Subtle red gauge needle accent
    chassis.addBox(seatX + gx + 0.010, dashY + 0.030, 0.519, 0.024, 0.005, 0.004, [0.95, 0.22, 0.22]);
  }

  // Center Console Stack (air vents & retro display buttons)
  chassis.addBox(0, dashY - 0.13, 0.54, 0.26, 0.20, 0.14, darkTrim);
  chassis.addBox(0, dashY - 0.06, 0.468, 0.18, 0.042, 0.010, [0.04, 0.05, 0.07]);
  chassis.addBox(0, dashY - 0.125, 0.468, 0.16, 0.036, 0.010, [0.08, 0.24, 0.32]);

  // Inner Door Cards / Window Sills
  for (const s of [-1, 1]) {
    chassis.addBox(s * (cabinHalfW + 0.02), dashY - 0.14, 0.35, 0.08, 0.32, 1.04, alcantara, [2, 2], darkTrim);
    // Exterior Door Mirrors visible outside the A-pillars
    addCockpitStrut(chassis, [s * cabinHalfW, dashY + 0.02, 0.72], [s * (cabinHalfW + 0.14), dashY + 0.08, 0.70], 0.024, 0.022, carbon);
    chassis.addBox(s * (cabinHalfW + 0.16), dashY + 0.09, 0.71, 0.14, 0.075, 0.075, primary, [2, 2], primary);
    chassis.addBox(s * (cabinHalfW + 0.16), dashY + 0.09, 0.67, 0.12, 0.058, 0.008, mirrorGlass);
  }

  // 3D Angled A-Pillars & Windshield Roof Header (sloped forward so both A-pillars & header frame the windshield!)
  for (const s of [-1, 1]) {
    addCockpitStrut(
      chassis,
      [s * (cabinHalfW - 0.02), dashY - 0.02, 0.88],
      [s * (cabinHalfW - 0.14), roofY, 0.44],
      0.058,
      0.068,
      alcantara,
      darkTrim
    );
  }
  // Windshield top frame / roof headliner
  chassis.addBox(0, roofY + 0.032, 0.44, (cabinHalfW - 0.10) * 2.0, 0.072, 0.18, alcantara);

  // 3D Sculpted Interior Rearview Mirror with reflective metallic-sky glass (NOT a flat black box)
  addCockpitStrut(chassis, [0, roofY + 0.01, 0.48], [0, roofY - 0.055, 0.54], 0.016, 0.016, darkTrim);
  chassis.addBox(0, roofY - 0.062, 0.55, 0.21, 0.048, 0.028, darkTrim, [2, 2], carbon);
  chassis.addBox(0, roofY - 0.062, 0.534, 0.192, 0.034, 0.008, mirrorGlass);

  // Steering Column Stalk connecting steering wheel to dashboard
  chassis.addBox(seatX, dashY - 0.03, 0.56, 0.052, 0.052, 0.24, carbon);

  // 3D Circular 3-Spoke Sport Steering Wheel (centered at local origin, faces -Z toward driver)
  const wheel = new MeshBuilder();
  const wheelR = 0.168;
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const p0 = [Math.cos(a0) * wheelR, Math.sin(a0) * wheelR, 0];
    const p1 = [Math.cos(a1) * wheelR, Math.sin(a1) * wheelR, 0];
    // Top-dead-center racing stripe at angle ~PI/2
    const midA = (a0 + a1) * 0.5;
    const isTopMarker = Math.abs(midA - Math.PI * 0.5) < 0.22;
    addCockpitStrut(wheel, p0, p1, 0.025, 0.025, isTopMarker ? accent : alcantara);
  }
  // 3 brushed-aluminum spokes (9 o'clock, 3 o'clock, 6 o'clock)
  addCockpitStrut(wheel, [-wheelR + 0.01, -0.006, 0.006], [wheelR - 0.01, -0.006, 0.006], 0.024, 0.014, metal);
  addCockpitStrut(wheel, [0, -0.01, 0.006], [0, -wheelR + 0.01, 0.006], 0.026, 0.014, metal);
  // 3D Horn Boss + Metallic Ring
  wheel.addBox(0, -0.004, -0.004, 0.072, 0.072, 0.028, carbon, [2, 2], darkTrim);
  wheel.addBox(0, -0.004, -0.019, 0.036, 0.036, 0.006, accent);
  wheel.addBox(0, -0.004, 0.028, 0.048, 0.048, 0.044, darkTrim);

  return {
    isF1: false,
    hasHalo: false,
    eyePos: [seatX, eyeY, -0.05],
    wheelPos: [seatX, dashY - 0.025, 0.44],
    wheelTilt: 0.26,
    fov: 70,
    steerGain: 2.55,
    shiftLedPos: [seatX, dashY + 0.064, 0.522],
    chassis: chassis.build(gl),
    wheel: wheel.build(gl),
    haloRing: null,
    haloPillar: null,
  };
}

/**
 * Shared tiny 3D unlit meshes for F1 steering wheel LEDs, ERS bar & 3D 7-segment Gear/Speed digits.
 */
export function buildCockpitDisplayAssets(gl) {
  const makeBox = (sx, sy, sz, color) => {
    const mb = new MeshBuilder();
    mb.addBox(0, 0, 0, sx, sy, sz, color);
    return mb.build(gl);
  };

  // 7-segment layout in wheel-local space (facing -Z, so +X is left, -X is right!)
  // Segment indices: 0=top, 1=top-left, 2=top-right, 3=mid, 4=bot-left, 5=bot-right, 6=bot
  const segMaps = {
    "0": [1, 1, 1, 0, 1, 1, 1],
    "1": [0, 0, 1, 0, 0, 1, 0],
    "2": [1, 0, 1, 1, 1, 0, 1],
    "3": [1, 0, 1, 1, 0, 1, 1],
    "4": [0, 1, 1, 1, 0, 1, 0],
    "5": [1, 1, 0, 1, 0, 1, 1],
    "6": [1, 1, 0, 1, 1, 1, 1],
    "7": [1, 0, 1, 0, 0, 1, 0],
    "8": [1, 1, 1, 1, 1, 1, 1],
    "9": [1, 1, 1, 1, 0, 1, 1],
    "R": [1, 1, 0, 1, 1, 0, 0],
    "N": [0, 1, 1, 1, 1, 1, 0],
  };

  const buildDigitSet = (color) => {
    const out = {};
    const hw = 0.0055;
    const hh = 0.0105;
    const t = 0.0022;
    const d = 0.002;
    for (const [ch, mask] of Object.entries(segMaps)) {
      const mb = new MeshBuilder();
      if (mask[0]) mb.addBox(0, hh, 0, hw * 2, t, d, color); // top
      if (mask[1]) mb.addBox(hw, hh * 0.5, 0, t, hh, d, color); // top-left (+X)
      if (mask[2]) mb.addBox(-hw, hh * 0.5, 0, t, hh, d, color); // top-right (-X)
      if (mask[3]) mb.addBox(0, 0, 0, hw * 2, t, d, color); // mid
      if (mask[4]) mb.addBox(hw, -hh * 0.5, 0, t, hh, d, color); // bot-left (+X)
      if (mask[5]) mb.addBox(-hw, -hh * 0.5, 0, t, hh, d, color); // bot-right (-X)
      if (mask[6]) mb.addBox(0, -hh, 0, hw * 2, t, d, color); // bot
      out[ch] = mb.build(gl);
    }
    return out;
  };

  return {
    ledOff: makeBox(0.0062, 0.0062, 0.005, [0.12, 0.15, 0.22]),
    ledGreen: makeBox(0.0062, 0.0062, 0.005, [0.14, 0.96, 0.42]),
    ledRed: makeBox(0.0062, 0.0062, 0.005, [1.0, 0.20, 0.20]),
    ledCyan: makeBox(0.0062, 0.0062, 0.005, [0.12, 0.90, 1.0]),
    ledWhite: makeBox(0.0062, 0.0062, 0.005, [1.0, 1.0, 1.0]),
    ledYellow: makeBox(0.0085, 0.0085, 0.006, [1.0, 0.82, 0.14]),
    barBg: makeBox(0.088, 0.0065, 0.0025, [0.10, 0.14, 0.22]),
    barCyan: makeBox(0.088, 0.0065, 0.0032, [0.12, 0.88, 1.0]),
    barOrange: makeBox(0.088, 0.0065, 0.0032, [1.0, 0.58, 0.10]),
    digitsCyan: buildDigitSet([0.14, 0.92, 1.0]),
    digitsRed: buildDigitSet([1.0, 0.28, 0.28]),
    digitsWhite: buildDigitSet([0.94, 0.97, 1.0]),
  };
}
