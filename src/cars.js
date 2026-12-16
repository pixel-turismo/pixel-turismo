import { MeshBuilder } from "./renderer.js";

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const UPGRADE_BASE_COSTS = [0, 5000, 10000, 18000, 30000]; // index 1 = Lv.1->Lv.2, ..., 4 = Lv.4->Lv.5

export const UPGRADE_PARTS = [
  { key: "engine", label: "引擎 ENGINE", hint: "極速" },
  { key: "drivetrain", label: "傳動/渦輪 DRIVETRAIN", hint: "加速" },
  { key: "brakes", label: "煞車 BRAKES", hint: "制動" },
  { key: "tires", label: "輪胎懸掛 TIRES & GRIP", hint: "抓地" },
];

export function defaultUpgrades() {
  return { engine: 1, drivetrain: 1, brakes: 1, tires: 1 };
}

export function getUpgradeCost(carDef, currentLevel) {
  if (currentLevel >= 5) return 0;
  const base = UPGRADE_BASE_COSTS[currentLevel] || 30000;
  return Math.round(base * (carDef.tuneMult || 1));
}

export function getTunedCarStats(carDef, upgrades = null) {
  const u = { ...defaultUpgrades(), ...(upgrades || {}) };
  const engLv = Math.max(1, Math.min(5, u.engine)) - 1;
  const drvLv = Math.max(1, Math.min(5, u.drivetrain)) - 1;
  const brkLv = Math.max(1, Math.min(5, u.brakes)) - 1;
  const tirLv = Math.max(1, Math.min(5, u.tires)) - 1;

  const topMult = 1 + engLv * 0.04;      // up to +16%
  const accelMult = 1 + drvLv * 0.07;    // up to +28%
  const brakeMult = 1 + brkLv * 0.08;    // up to +32%
  const gripMult = 1 + tirLv * 0.055;    // up to +22%
  const steerMult = 1 + tirLv * 0.05;    // up to +20%

  return {
    actualPS: Math.round(carDef.actualHP * (1 + engLv * 0.05 + drvLv * 0.03)),
    topSpeedKmh: Math.round(carDef.topSpeedKmh * topMult),
    physics: {
      ...carDef.physics,
      topSpeedMs: carDef.physics.topSpeedMs * topMult,
      accel: carDef.physics.accel * accelMult,
      brakePower: carDef.physics.brakePower * brakeMult,
      grip: carDef.physics.grip * gripMult,
      steerResponse: steerMult,
    },
  };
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
    colors: [
      { name: "Bayside Blue", hex: "#1b56c6", rim: "#d2d6de" },
      { name: "Midnight Purple II", hex: "#4a236b", rim: "#e2c87a" },
      { name: "White Pearl", hex: "#e8ebf0", rim: "#b8bec8" },
    ],
    physics: {
      accel: 19.5,
      topSpeedMs: 79,
      grip: 1.16,
      downforce: 0.25,
      driftFactor: 0.92,
      brakePower: 34,
      gears: 6,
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
    accentHex: "#d91e2a",
    colors: [
      { name: "Brilliant White", hex: "#eef1f5", rim: "#262a32" },
      { name: "NISMO Stealth Grey", hex: "#5b6472", rim: "#262a32" },
      { name: "Jet Black", hex: "#1e2026", rim: "#d4222c" },
    ],
    physics: {
      accel: 24.5,
      topSpeedMs: 88,
      grip: 1.24,
      downforce: 0.42,
      driftFactor: 0.94,
      brakePower: 38,
      gears: 6,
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
      driftFactor: 0.84,
      brakePower: 33,
      gears: 6,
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
    colors: [
      { name: "Championship White", hex: "#f2efe6", rim: "#f2efe6" },
      { name: "Formula Red", hex: "#d42027", rim: "#cfd5de" },
      { name: "Imola Orange", hex: "#eb5e1a", rim: "#cfd5de" },
    ],
    physics: {
      accel: 20.0,
      topSpeedMs: 77,
      grip: 1.2,
      downforce: 0.34,
      driftFactor: 0.9,
      brakePower: 36,
      gears: 6,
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
      driftFactor: 0.82,
      brakePower: 35,
      gears: 5,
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
    colors: [
      { name: "Sonic Blue Mica", hex: "#1b4ec4", rim: "#e0b83a" },
      { name: "Feather White", hex: "#edeff2", rim: "#e0b83a" },
    ],
    physics: {
      accel: 21.0,
      topSpeedMs: 74,
      grip: 1.22,
      downforce: 0.28,
      driftFactor: 0.91,
      brakePower: 35,
      gears: 5,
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
    colors: [
      { name: "Passion Red", hex: "#cf2228", rim: "#f2f4f8" },
      { name: "Scotia White", hex: "#eef0f4", rim: "#d2d6de" },
      { name: "Canal Blue", hex: "#2156b5", rim: "#f2f4f8" },
    ],
    physics: {
      accel: 21.2,
      topSpeedMs: 74.5,
      grip: 1.23,
      downforce: 0.3,
      driftFactor: 0.9,
      brakePower: 35,
      gears: 5,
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
    colors: [
      { name: "Ice Grey / Pyro Red", hex: "#cfd6e0", rim: "#cf262b" },
      { name: "Shark Blue", hex: "#1b78d4", rim: "#262a32" },
      { name: "Python Green", hex: "#2ea845", rim: "#262a32" },
    ],
    physics: {
      accel: 23.8,
      topSpeedMs: 83,
      grip: 1.34,
      downforce: 0.68,
      driftFactor: 0.95,
      brakePower: 42,
      gears: 7,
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
    colors: [
      { name: "Rosso Corsa", hex: "#d91b22", rim: "#d2d6de" },
      { name: "Giallo Modena", hex: "#edc41c", rim: "#d2d6de" },
    ],
    physics: {
      accel: 23.2,
      topSpeedMs: 90,
      grip: 1.15,
      downforce: 0.36,
      driftFactor: 0.86,
      brakePower: 37,
      gears: 5,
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
      driftFactor: 0.85,
      brakePower: 34,
      gears: 5,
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
    colors: [
      { name: "Papaya Orange", hex: "#f06816", rim: "#262a32" },
      { name: "Historic Silver", hex: "#b8c0cc", rim: "#262a32" },
    ],
    physics: {
      accel: 26.8,
      topSpeedMs: 100.5,
      grip: 1.24,
      downforce: 0.48,
      driftFactor: 0.9,
      brakePower: 40,
      gears: 6,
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
    colors: [
      { name: "GTS Blue / White Stripes", hex: "#1b44b8", rim: "#d2d6de" },
      { name: "Viper Red / White Stripes", hex: "#c81e24", rim: "#d2d6de" },
    ],
    physics: {
      accel: 22.0,
      topSpeedMs: 82.8,
      grip: 1.06,
      downforce: 0.22,
      driftFactor: 0.81,
      brakePower: 34,
      gears: 6,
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
    colors: [
      { name: "Gulf Sky Blue / Orange", hex: "#5cb2e0", rim: "#2a2e38" },
      { name: "Black / Silver Stripes", hex: "#20242c", rim: "#cfd5de" },
    ],
    physics: {
      accel: 22.6,
      topSpeedMs: 93,
      grip: 1.12,
      downforce: 0.3,
      driftFactor: 0.86,
      brakePower: 34,
      gears: 4,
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
    colors: [
      { name: "Team TTE Red & White", hex: "#d61e26", rim: "#cfd5de" },
      { name: "Test Carbon Black", hex: "#22252c", rim: "#d9b95b" },
    ],
    physics: {
      accel: 28.0,
      topSpeedMs: 99.5,
      grip: 1.46,
      downforce: 0.85,
      driftFactor: 0.96,
      brakePower: 46,
      gears: 6,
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
    isF12026: true,
    colors: [
      { name: "Carbon Papaya / Cyan", hex: "#1b1f29", accent: "#ff6a18", accent2: "#1ae0f0", rim: "#1ae0f0" },
      { name: "Silver Arrows 26", hex: "#c8d0dc", accent: "#00d4be", accent2: "#181c22", rim: "#00d4be" },
      { name: "Scuderia Rosso 26", hex: "#d81b22", accent: "#f2c628", accent2: "#181a20", rim: "#f2c628" },
    ],
    physics: {
      accel: 34.5,
      topSpeedMs: 103.5,
      grip: 1.72,
      downforce: 1.35,
      driftFactor: 0.98,
      brakePower: 58,
      gears: 8,
    },
    description: "符合 2026 年 F1 新世代規則的原型賽車！更輕巧靈活底盤、50/50 油電混合動力，搭載主動式 X/Z 雙模式空力尾翼與 MOM (Manual Override Mode) 350kW 電能超車加速鍵！",
  },
];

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

  if (carDef.bodyStyle === "f1_2026") {
    // === 2026 F1 PROTOTYPE (Open-Wheel, Halo, Active Aero, Narrower 2026 chassis!) ===
    // Survival cell / tub & tapered nose (+Z front)
    body.addPrism(0, 0.22, 0.56, -0.34, -0.8, 0.34, 0.85, -0.26, -0.7, 0.26, 0.72, primary, accent);
    // Narrow 2026 nose cone sloping down to front wing
    body.addPrism(0, 0.16, 0.44, -0.24, 0.85, 0.24, 2.05, -0.1, 0.85, 0.1, 2.05, primary, accent);
    // Floor / Venturi plank
    body.addBox(0, 0.12, -0.05, 1.38, 0.06, 2.55, carbon);
    // Sculpted sidepods
    body.addPrism(-0.48, 0.16, 0.52, -0.22, -0.85, 0.22, 0.42, -0.15, -0.78, 0.15, 0.35, primary, accent2);
    body.addPrism(0.48, 0.16, 0.52, -0.22, -0.85, 0.22, 0.42, -0.15, -0.78, 0.15, 0.35, primary, accent2);
    // Engine cover & shark fin
    body.addPrism(0, 0.48, 0.88, -0.24, -1.45, 0.24, -0.15, -0.1, -1.4, 0.1, -0.15, primary, accent);
    body.addBox(0, 0.74, -0.9, 0.05, 0.34, 1.05, accent);
    // Airbox intake above driver + FIA T-Cam pod
    body.addBox(0, 0.78, -0.18, 0.24, 0.22, 0.32, carbon);
    body.addBox(0, 0.94, -0.16, 0.34, 0.04, 0.08, accent);
    body.addBox(0, 0.91, -0.16, 0.06, 0.08, 0.14, carbon);
    // Sidepod radiator intakes & floor edge fences
    body.addBox(-0.48, 0.34, 0.4, 0.3, 0.2, 0.06, [0.05, 0.05, 0.06]);
    body.addBox(0.48, 0.34, 0.4, 0.3, 0.2, 0.06, [0.05, 0.05, 0.06]);
    body.addBox(-0.69, 0.17, 0.05, 0.04, 0.12, 1.5, accent);
    body.addBox(0.69, 0.17, 0.05, 0.04, 0.12, 1.5, accent);
    // Driver Helmet (visor + shell)
    body.addBox(0, 0.62, 0.18, 0.24, 0.22, 0.26, accent2);
    body.addBox(0, 0.64, 0.28, 0.2, 0.08, 0.08, [0.05, 0.07, 0.1]);
    // Titanium HALO protection!
    body.addBox(0, 0.76, 0.38, 0.05, 0.05, 0.48, carbon);
    body.addBox(-0.22, 0.68, 0.22, 0.05, 0.05, 0.54, carbon);
    body.addBox(0.22, 0.68, 0.22, 0.05, 0.05, 0.54, carbon);
    body.addBox(0, 0.75, 0.14, 0.48, 0.05, 0.06, carbon);
    // Multi-element Front Wing (2026 narrower 1.8m spec)
    body.addBox(0, 0.14, 2.02, 1.78, 0.06, 0.42, carbon);
    body.addBox(0, 0.2, 1.94, 1.72, 0.05, 0.22, accent);
    body.addBox(-0.88, 0.24, 1.98, 0.05, 0.24, 0.46, accent);
    body.addBox(0.88, 0.24, 1.98, 0.05, 0.24, 0.46, accent);
    // Suspension wishbones + brake ducts
    body.addBox(0, 0.28, 1.42, 1.56, 0.04, 0.12, carbon);
    body.addBox(0, 0.28, -1.32, 1.56, 0.04, 0.14, carbon);
    body.addBox(-0.66, 0.32, 1.42, 0.06, 0.22, 0.22, carbon);
    body.addBox(0.66, 0.32, 1.42, 0.06, 0.22, 0.22, carbon);
    // Rear Wing endplates, lower beam & DRS actuator pod
    body.addBox(-0.52, 0.72, -1.9, 0.05, 0.68, 0.46, carbon);
    body.addBox(0.52, 0.72, -1.9, 0.05, 0.68, 0.46, carbon);
    body.addBox(0, 0.48, -1.92, 1.0, 0.06, 0.22, carbon);
    body.addBox(0, 0.86, -1.86, 0.08, 0.14, 0.24, carbon);
    // Rear Diffuser
    body.addBox(0, 0.16, -1.78, 0.96, 0.12, 0.38, carbon);
    // Active Aero upper rear wing element (pivots around y=0.96, z=-1.92!)
    activeWing.addBox(0, 0, 0, 1.04, 0.06, 0.32, accent);
    // Rear rain / ERS harvest LED light
    brakeLights.addBox(0, 0.3, -1.98, 0.14, 0.14, 0.08, [1.0, 0.15, 0.15]);

    // Exposed F1 Wheels (18-inch style with colored aero wheel cover ring)
    const wheelMesh = buildWheelMesh(gl, 0.34, 0.34, carbon, rim);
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

  if (carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "lemans_classic") {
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
  } else if (carDef.bodyStyle === "ae86_hatch") {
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

  // Lower chassis skirt + splitter (continuous solid floor)
  body.addBox(0, 0.22, 0, bodyWidth * 0.96, 0.14, bodyLen * 0.98, carbon);

  // Full continuous main body shell (slightly tapered front hood)
  body.addPrism(
    0,
    0.26,
    0.26 + bodyHeight,
    -hw,
    -hz,
    hw,
    0.55,
    -hw * 0.94,
    -hz + 0.08,
    hw * 0.94,
    0.55,
    primary
  );
  // Sloped front hood
  body.addPrism(
    0,
    0.26,
    0.26 + noseHeight,
    -hw * 0.96,
    0.55,
    hw * 0.96,
    hz,
    -hw * 0.88,
    0.55,
    hw * 0.88,
    hz - 0.12,
    primary
  );

  // Subtle thin fender arch lips right above the 4 wheels for crisp flush detail
  const frontX = hw * frontTrackMult;
  const rearX = hw * rearTrackMult;
  const lipY = wheelRadius * 2 + 0.015;
  const lipColor = carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "hyper_lm" ? carbon : primary;
  if (carDef.bodyStyle !== "lemans_gt1") {
    body.addBox(-(frontX + wheelWidth * 0.2), lipY, zF, 0.07, 0.045, 0.60, lipColor);
    body.addBox(frontX + wheelWidth * 0.2, lipY, zF, 0.07, 0.045, 0.60, lipColor);
  }
  body.addBox(-(rearX + wheelWidth * 0.2), lipY, zR, 0.07, 0.045, 0.62, lipColor);
  body.addBox(rearX + wheelWidth * 0.2, lipY, zR, 0.07, 0.045, 0.62, lipColor);

  // Cabin / Greenhouse (AE86 uses crisp fastback Liftback hatch tapering cleanly toward tail)
  const roofY0 = 0.26 + bodyHeight - 0.04;
  const roofY1 = roofY0 + cabinHeight;
  const roofCol = carDef.blackRoof ? carbon : primary;
  const isAE86 = carDef.bodyStyle === "ae86_hatch";
  body.addPrism(
    0,
    roofY0,
    roofY1,
    -hw * (isAE86 ? 0.85 : 0.82),
    cabinZ0,
    hw * (isAE86 ? 0.85 : 0.82),
    cabinZ1,
    -hw * (isAE86 ? 0.72 : 0.66),
    isAE86 ? -0.92 : cabinZ0 + 0.35,
    hw * (isAE86 ? 0.72 : 0.66),
    cabinZ1 - (isAE86 ? 0.32 : 0.42),
    darkGlass,
    roofCol
  );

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
    // Classic Raised Pop-Up Headlights (跳燈)
    body.addBox(-hw * 0.64, 0.26 + noseHeight + 0.05, hz - 0.34, 0.30, 0.12, 0.24, primary);
    body.addBox(hw * 0.64, 0.26 + noseHeight + 0.05, hz - 0.34, 0.30, 0.12, 0.24, primary);
    body.addBox(-hw * 0.64, 0.26 + noseHeight + 0.05, hz - 0.21, 0.24, 0.09, 0.04, headlight);
    body.addBox(hw * 0.64, 0.26 + noseHeight + 0.05, hz - 0.21, 0.24, 0.09, 0.04, headlight);
    // Black Rear Ducktail Lip Spoiler + Hatch Louver Strip
    body.addBox(0, 0.26 + bodyHeight + 0.06, -hz + 0.16, bodyWidth * 0.90, 0.09, 0.22, accent);
    body.addBox(0, 0.26 + bodyHeight - 0.02, -hz + 0.01, bodyWidth * 0.88, 0.18, 0.04, carbon);
  }

  // Porsche 911 sloped fastback rear + iconic raised round headlight pods + roof strakes
  if (carDef.bodyStyle === "porsche_911") {
    body.addPrism(0, 0.55, roofY1 - 0.08, -hw * 0.72, -hz + 0.15, hw * 0.72, cabinZ0 + 0.1, -hw * 0.58, -hz + 0.4, hw * 0.58, cabinZ0 + 0.1, primary);
    body.addBox(-hw * 0.68, 0.28 + noseHeight, hz - 0.45, 0.34, 0.14, 0.52, primary);
    body.addBox(hw * 0.68, 0.28 + noseHeight, hz - 0.45, 0.34, 0.14, 0.52, primary);
    body.addBox(-0.36, roofY1 + 0.04, -0.25, 0.04, 0.08, 0.9, carbon);
    body.addBox(0.36, roofY1 + 0.04, -0.25, 0.04, 0.08, 0.9, carbon);
  }

  // Side mirrors
  body.addBox(-hw - 0.08, roofY0 + 0.08, 0.45, 0.16, 0.1, 0.16, primary);
  body.addBox(hw + 0.08, roofY0 + 0.08, 0.45, 0.16, 0.1, 0.16, primary);

  // Front intercooler / air intake grille + Rear carbon diffuser + Twin exhausts
  body.addBox(0, 0.32, hz - 0.01, bodyWidth * 0.56, 0.18, 0.06, [0.06, 0.07, 0.09]);
  body.addBox(0, 0.24, -hz - 0.01, bodyWidth * 0.64, 0.14, 0.08, carbon);
  const metal = [0.76, 0.78, 0.82];
  body.addBox(-0.48, 0.24, -hz - 0.04, 0.12, 0.1, 0.12, metal);
  body.addBox(0.48, 0.24, -hz - 0.04, 0.12, 0.1, 0.12, metal);

  // Mid-engine rear deck cooling louvers (F40 / Countach / F1 LM / NSX-R)
  if (carDef.drivetrain === "MR") {
    for (let l = 0; l < 3; l++) {
      body.addBox(0, 0.28 + bodyHeight, -hz + 0.65 + l * 0.28, bodyWidth * 0.52, 0.03, 0.12, carbon);
    }
  }

  // Le Mans GT1 wheel arches & roof scoop
  if (carDef.bodyStyle === "lemans_gt1" || carDef.bodyStyle === "hyper_lm" || carDef.roofScoop) {
    body.addBox(0, roofY1 + 0.08, cabinZ0 + 0.45, 0.28, 0.16, 0.55, accent);
  }
  if (carDef.bodyStyle === "lemans_gt1") {
    // Sculpted front & rear fender blisters + shark fin (positioned cleanly above wheel arch crown)
    body.addBox(-hw * 0.68, 0.68, zF, 0.46, 0.16, 1.0, primary);
    body.addBox(hw * 0.68, 0.68, zF, 0.46, 0.16, 1.0, primary);
    body.addBox(0, roofY1 + 0.02, -1.35, 0.06, 0.36, 0.95, accent);
  }

  // Racing Stripes (Viper GTS / Ford GT40)
  if (carDef.racingStripes) {
    const sc = hexToRgb(carDef.racingStripes);
    if (carDef.id === "viper_gts") {
      body.addBox(-0.2, 0.28 + bodyHeight, 0.4, 0.18, 0.04, bodyLen * 0.88, sc);
      body.addBox(0.2, 0.28 + bodyHeight, 0.4, 0.18, 0.04, bodyLen * 0.88, sc);
      body.addBox(-0.2, roofY1 + 0.01, -0.68, 0.18, 0.03, 0.85, sc);
      body.addBox(0.2, roofY1 + 0.01, -0.68, 0.18, 0.03, 0.85, sc);
    } else {
      body.addBox(0, 0.28 + bodyHeight, 0, 0.42, 0.04, bodyLen * 0.94, sc);
    }
  }

  // Rally Hood Scoop & Livery Stripe (22B / Evo VI)
  if (carDef.hoodScoop) {
    body.addBox(0, 0.28 + noseHeight, 1.2, 0.46, 0.12, 0.42, primary);
  }
  if (carDef.stripeHex) {
    const sc = hexToRgb(carDef.stripeHex);
    body.addBox(-hw - 0.01, 0.52, -0.02, 0.04, 0.18, 1.82, sc);
    body.addBox(hw + 0.01, 0.52, -0.02, 0.04, 0.18, 1.82, sc);
  }

  // Rear Wings / Spoilers
  const rearZ = -hz + 0.25;
  const deckY = 0.26 + bodyHeight;
  if (carDef.wingStyle === "gt" || carDef.wingStyle === "swan_gt3") {
    const wy = carDef.wingStyle === "swan_gt3" ? deckY + 0.42 : deckY + 0.3;
    body.addBox(-0.46, deckY + 0.16, rearZ, 0.06, wy - deckY, 0.22, carbon);
    body.addBox(0.46, deckY + 0.16, rearZ, 0.06, wy - deckY, 0.22, carbon);
    body.addBox(0, wy, rearZ - 0.04, bodyWidth * 0.92, 0.06, 0.3, carbon);
    body.addBox(-hw * 0.92, wy, rearZ - 0.04, 0.05, 0.22, 0.34, primary);
    body.addBox(hw * 0.92, wy, rearZ - 0.04, 0.05, 0.22, 0.34, primary);
  } else if (carDef.wingStyle === "hoop" || carDef.wingStyle === "f40" || carDef.wingStyle === "rally") {
    const wy = deckY + 0.34;
    body.addBox(-hw * 0.8, deckY + 0.17, rearZ, 0.12, 0.34, 0.26, primary);
    body.addBox(hw * 0.8, deckY + 0.17, rearZ, 0.12, 0.34, 0.26, primary);
    body.addBox(0, wy, rearZ, bodyWidth * 0.9, 0.07, 0.28, primary);
  } else if (carDef.wingStyle === "gt1") {
    body.addBox(-0.6, deckY + 0.22, rearZ - 0.05, 0.08, 0.44, 0.35, accent);
    body.addBox(0.6, deckY + 0.22, rearZ - 0.05, 0.08, 0.44, 0.35, accent);
    body.addBox(0, deckY + 0.44, rearZ - 0.1, bodyWidth * 0.96, 0.07, 0.36, primary);
  }

  // Headlights (skip flush bumper headlights on pop-up AE86, instead use front amber turn indicators)
  if (carDef.bodyStyle === "ae86_hatch") {
    body.addBox(-hw * 0.68, 0.36, hz + 0.12, 0.24, 0.06, 0.03, [0.95, 0.58, 0.12]);
    body.addBox(hw * 0.68, 0.36, hz + 0.12, 0.24, 0.06, 0.03, [0.95, 0.58, 0.12]);
  } else {
    body.addBox(-hw * 0.64, 0.26 + noseHeight * 0.62, hz - 0.02, 0.32, 0.13, 0.06, headlight);
    body.addBox(hw * 0.64, 0.26 + noseHeight * 0.62, hz - 0.02, 0.32, 0.13, 0.06, headlight);
  }

  // Taillights (Iconic GT-R quad round with dark bezel or wide GT strip)
  const tailY = 0.26 + bodyHeight * 0.65;
  if (carDef.dualRoundTail) {
    body.addBox(-0.54, tailY, -hz - 0.005, 0.42, 0.18, 0.03, carbon);
    body.addBox(0.54, tailY, -hz - 0.005, 0.42, 0.18, 0.03, carbon);
    [-0.64, -0.44, 0.44, 0.64].forEach((tx) => {
      brakeLights.addBox(tx, tailY, -hz - 0.015, 0.13, 0.13, 0.05, [1.0, 0.14, 0.14]);
    });
  } else {
    brakeLights.addBox(-hw * 0.62, tailY, -hz - 0.01, 0.34, 0.12, 0.05, [1.0, 0.14, 0.14]);
    brakeLights.addBox(hw * 0.62, tailY, -hz - 0.01, 0.34, 0.12, 0.05, [1.0, 0.14, 0.14]);
  }

  const wheelSegs = carDef.wheelSpokes === 8 ? 16 : 12;
  const wheelMesh = buildWheelMesh(gl, wheelRadius, wheelWidth, [0.11, 0.11, 0.13], rim, wheelSegs, carDef.wheelSpokes === 8);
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

function buildWheelMesh(gl, radius, width, tireCol, rimCol, segs = 12, deepDish = false) {
  const mb = new MeshBuilder();
  mb.addWheel(0, 0, 0, radius, width, segs, tireCol, rimCol, deepDish);
  return mb.build(gl);
}
