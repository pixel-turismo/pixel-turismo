import { Vec3 } from "./math.js";
import { MeshBuilder } from "./renderer.js";
import { MEDAL_RANK } from "./licenses.js";

export const MISSION_TYPE_META = {
  brake_stop: { label: "加速煞停", en: "BRAKE TEST", color: "#ff7b54" },
  overtake: { label: "限時爬頭", en: "OVERTAKE", color: "#38b6ff" },
  drift_score: { label: "甩尾計分", en: "DRIFT TRIAL", color: "#c97bff" },
  sector_time: { label: "區間計時", en: "SECTOR ATTACK", color: "#ffd15c" },
  clean_race: { label: "零碰撞挑戰", en: "CLEAN DRIVE", color: "#4de89a" },
  defend: { label: "領先防守", en: "DEFEND LEAD", color: "#ff5c72" },
};

export const MISSION_CHAPTERS = [
  {
    id: "ch1",
    num: 1,
    title: "街頭起跑",
    enTitle: "STREET START",
    badgeColor: "#4de89a",
    description: "由 AE86、RX-7、22B、Evo VI 到 GT-R，從直線煞停、尾流超車到潔淨駕駛與統規賽，建立紮實賽車基礎。",
    rewards: { bronze: 5000, silver: 9000, gold: 15000 },
  },
  {
    id: "ch2",
    num: 2,
    title: "甩尾藝術",
    enTitle: "ART OF DRIFT",
    badgeColor: "#c97bff",
    description: "挑戰鈴鹿 S 彎、銀石、斯帕、蒙札與摩納哥！善用 SPACE 手煞車與油門控車，累積高分甩尾連鎖。",
    rewards: { bronze: 7000, silver: 12000, gold: 20000 },
  },
  {
    id: "ch3",
    num: 3,
    title: "傳奇對決",
    enTitle: "LEGENDARY DUELS",
    badgeColor: "#38b6ff",
    description: "日系名機與歐美超跑 1v1 宿命對決、尾流反超、最後防守與一圈逆轉奇蹟！",
    rewards: { bronze: 9000, silver: 16000, gold: 26000 },
  },
  {
    id: "ch4",
    num: 4,
    title: "速度殿堂",
    enTitle: "TEMPLE OF SPEED",
    badgeColor: "#ffd15c",
    description: "駕馭 GT40、麥拿倫 F1 LM、911 GT3 RS 與 GT-One 衝擊極速區間與高速無傷穿梭戰。",
    rewards: { bronze: 12000, silver: 22000, gold: 35000 },
  },
  {
    id: "ch5",
    num: 5,
    title: "街道地獄",
    enTitle: "STREET INFERNO",
    badgeColor: "#ff6b6b",
    description: "摩納哥零擦撞計時、斯帕紅水彎全油門、GT Legend 短賽與大突圍——撞牆或出界即嚴格判敗！",
    rewards: { bronze: 16000, silver: 28000, gold: 45000 },
  },
  {
    id: "ch6",
    num: 6,
    title: "終極 F1 試煉",
    enTitle: "ULTIMATE F1 TRIAL",
    badgeColor: "#1ae0f0",
    description: "駕駛 1020 PS 2026 F1 原型車 (Apex-26) 完成尾流四連超、高速防守與鈴鹿 10 車終極逆轉！",
    rewards: { bronze: 22000, silver: 38000, gold: 60000 },
  },
  {
    id: "ch7",
    num: 7,
    title: "全球新勢力",
    enTitle: "NEW FRONTIERS",
    badgeColor: "#ff9b42",
    description: "挑戰紅牛賽道、聖保羅英特拉格斯、拉斯維加斯夜戰與阿布扎比亞斯碼頭四大新賽道 8 場專屬任務！",
    rewards: { bronze: 20000, silver: 35000, gold: 55000 },
  },
];

export const MISSIONS = [
  // =========================================================================
  // CHAPTER 1: 街頭起跑 (M-01 ~ M-06)
  // =========================================================================
  {
    id: "M01",
    code: "M-01",
    chapter: "ch1",
    title: "熊貓 AE86 煞停基本功",
    type: "brake_stop",
    metric: "time",
    trackId: "monza",
    carId: "ae86_trueno",
    colorIdx: 0,
    startFrac: 0.960,
    endFrac: 0.042,
    stopZoneLen: 72,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 11.4,
    silver: 12.6,
    bronze: 14.5,
    description: "駕駛 AE86 從起跑點全力加速，於蒙札大直線終點黃黑煞停區內完全停定，切勿衝過紅線。",
  },
  {
    id: "M02",
    code: "M-02",
    chapter: "ch1",
    title: "轉子尾流三連超",
    type: "overtake",
    metric: "position",
    trackId: "monza",
    carId: "rx7_fd",
    colorIdx: 0,
    startFrac: 0.920,
    endFrac: 0.250,
    startSpeedMs: 42,
    aiTier: "AMATEUR",
    rivals: [
      { carId: "ae86_trueno", aheadDist: 38, speedMs: 37, lane: -2.0 },
      { carId: "supra_a80", aheadDist: 82, speedMs: 40, lane: 2.0 },
      { carId: "subaru_22b", aheadDist: 130, speedMs: 41, lane: -1.8 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "駕駛萬事得 RX-7 於蒙札起跑直道至 Curva Grande 善用尾流連超三台前車奪得第一！",
  },
  {
    id: "M03",
    code: "M-03",
    chapter: "ch1",
    title: "22B 潔淨零碰穿梭",
    type: "clean_race",
    metric: "time",
    trackId: "silverstone",
    carId: "subaru_22b",
    colorIdx: 0,
    startFrac: 0.540,
    endFrac: 0.720,
    startSpeedMs: 44,
    strictNoWall: true,
    strictNoOffTrack: true,
    strictNoCarHit: true,
    gold: 20.5,
    silver: 22.8,
    bronze: 26.0,
    description: "駕駛富士 Impreza 22B 零碰撞、不出界高速穿越銀石 Maggotts–Becketts–Hangar 區段。",
  },
  {
    id: "M04",
    code: "M-04",
    chapter: "ch1",
    title: "Evo VI 髮夾衝刺計時",
    type: "sector_time",
    metric: "time",
    trackId: "suzuka",
    carId: "evo6_tme",
    colorIdx: 0,
    startFrac: 0.400,
    endFrac: 0.520,
    startSpeedMs: 46,
    strictNoWall: true,
    gold: 14.5,
    silver: 16.0,
    bronze: 18.2,
    description: "運用三菱 Evo VI 的四驅抓地力，精準重煞攻克鈴鹿髮夾彎並全油門衝向終點拱門。",
  },
  {
    id: "M05",
    code: "M-05",
    chapter: "ch1",
    title: "東瀛戰神 R34 領先守衛",
    type: "defend",
    metric: "gap",
    trackId: "monza",
    carId: "r34_gtr",
    colorIdx: 0,
    startFrac: 0.580,
    endFrac: 0.940,
    startSpeedMs: 48,
    aiTier: "AMATEUR",
    rivals: [
      { carId: "supra_a80", aheadDist: -12, speedMs: 49, lane: -1.8 },
      { carId: "nsx_r", aheadDist: -24, speedMs: 49, lane: 1.8 },
    ],
    gold: 1.4,
    silver: 0.5,
    bronze: 0.0,
    description: "於蒙札 Ascari 至 Parabolica 終段死守 P1！頂住後方 Supra 與 NSX-R 追擊並保持領先秒差。",
  },
  {
    id: "M06",
    code: "M-06",
    chapter: "ch1",
    title: "AE86 山道統規大亂鬥",
    type: "overtake",
    metric: "position",
    trackId: "monza",
    carId: "ae86_trueno",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    aiTier: "AMATEUR",
    rivals: [
      { carId: "ae86_trueno", colorIdx: 1, aheadDist: 22, lane: -2.5 },
      { carId: "ae86_trueno", colorIdx: 2, aheadDist: 44, lane: 2.5 },
      { carId: "ae86_trueno", colorIdx: 1, aheadDist: 68, lane: -2.5 },
      { carId: "ae86_trueno", colorIdx: 2, aheadDist: 92, lane: 2.5 },
      { carId: "ae86_trueno", colorIdx: 0, aheadDist: 118, lane: 0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "6 台全原廠 AE86 一圈統規決戰！從第 6 位起步，靠煞車點與出彎速度殺上頒獎台頂端。",
  },

  // =========================================================================
  // CHAPTER 2: 甩尾藝術 (M-07 ~ M-12)
  // =========================================================================
  {
    id: "M07",
    code: "M-07",
    chapter: "ch2",
    title: "鈴鹿 S 彎熊貓漂移",
    type: "drift_score",
    metric: "score",
    trackId: "suzuka",
    carId: "ae86_trueno",
    colorIdx: 0,
    startFrac: 0.080,
    endFrac: 0.280,
    startSpeedMs: 36,
    gold: 4200,
    silver: 2800,
    bronze: 1600,
    description: "駕駛 AE86 駛入鈴鹿經典連續 S 彎，按住 SPACE 甩尾並維持順滑反打累積漂移分數！",
  },
  {
    id: "M08",
    code: "M-08",
    chapter: "ch2",
    title: "RX-7 銀石高速側滑",
    type: "drift_score",
    metric: "score",
    trackId: "silverstone",
    carId: "rx7_fd",
    colorIdx: 0,
    startFrac: 0.540,
    endFrac: 0.720,
    startSpeedMs: 42,
    gold: 4800,
    silver: 3200,
    bronze: 1800,
    description: "發揮 FD3S 完美 50:50 配重，在銀石高速連續彎帶出長距離白煙橫滑，撞牆會扣除當前連鎖分！",
  },
  {
    id: "M09",
    code: "M-09",
    chapter: "ch2",
    title: "Supra 2JZ 斯帕長彎甩尾",
    type: "drift_score",
    metric: "score",
    trackId: "spa",
    carId: "supra_a80",
    colorIdx: 0,
    startFrac: 0.360,
    endFrac: 0.580,
    startSpeedMs: 42,
    gold: 5500,
    silver: 3800,
    bronze: 2200,
    description: "用大渦輪 2JZ 後驅扭力征服斯帕 Rivage 與 Pouhon 雙頂點高速左彎，拉出極致大角度漂移！",
  },
  {
    id: "M10",
    code: "M-10",
    chapter: "ch2",
    title: "摩納哥髮夾極限橫移",
    type: "drift_score",
    metric: "score",
    trackId: "monaco",
    carId: "ae86_trueno",
    colorIdx: 1,
    startFrac: 0.260,
    endFrac: 0.520,
    startSpeedMs: 32,
    gold: 3800,
    silver: 2500,
    bronze: 1400,
    description: "在狹窄的蒙特卡洛賭場廣場至 Fairmont 髮夾彎貼牆滑行，避免擦牆中斷漂移分數。",
  },
  {
    id: "M11",
    code: "M-11",
    chapter: "ch2",
    title: "美式毒蛇 Viper 煙幕祭典",
    type: "drift_score",
    metric: "score",
    trackId: "monza",
    carId: "viper_gts",
    colorIdx: 0,
    startFrac: 0.720,
    endFrac: 0.960,
    startSpeedMs: 44,
    gold: 5000,
    silver: 3400,
    bronze: 1900,
    description: "馴服 8.0L V10 後驅巨獸！在蒙札 Parabolica 大拋物線彎拉出一條貫穿整個彎道的華麗漂移。",
  },
  {
    id: "M12",
    code: "M-12",
    chapter: "ch2",
    title: "F40 鈴鹿湯匙彎控車大師",
    type: "drift_score",
    metric: "score",
    trackId: "suzuka",
    carId: "ferrari_f40",
    colorIdx: 0,
    startFrac: 0.420,
    endFrac: 0.740,
    startSpeedMs: 40,
    strictNoWall: true,
    gold: 6200,
    silver: 4400,
    bronze: 2600,
    description: "駕駛雙渦輪 MR 狂獸法拉利 F40 零碰牆征服鈴鹿髮夾彎至湯匙彎，考驗精準油門與反打技術！",
  },

  // =========================================================================
  // CHAPTER 3: 傳奇對決 (M-13 ~ M-18)
  // =========================================================================
  {
    id: "M13",
    code: "M-13",
    chapter: "ch3",
    title: "JDM 宿命戰：R34 vs Supra",
    type: "overtake",
    metric: "time",
    trackId: "suzuka",
    carId: "r34_gtr",
    colorIdx: 0,
    startFrac: 0.640,
    endFrac: 0.980,
    startSpeedMs: 48,
    aiTier: "PRO",
    rivals: [
      { carId: "supra_a80", aheadDist: 38, speedMs: 47, lane: 0 },
    ],
    gold: 30.5,
    silver: 33.0,
    bronze: 36.5,
    description: "1v1 宿命追擊！駕駛 BNR34 從湯匙彎後方追擊領跑的 Supra RZ，必須超越對手並於限時內衝線。",
  },
  {
    id: "M14",
    code: "M-14",
    chapter: "ch3",
    title: "中置對決：NSX-R vs F40",
    type: "overtake",
    metric: "time",
    trackId: "silverstone",
    carId: "nsx_r",
    colorIdx: 0,
    startFrac: 0.480,
    endFrac: 0.880,
    startSpeedMs: 48,
    aiTier: "PRO",
    rivals: [
      { carId: "ferrari_f40", aheadDist: 34, speedMs: 46, lane: -1.5 },
    ],
    gold: 39.5,
    silver: 42.5,
    bronze: 46.5,
    description: "憑藉 NSX-R 的精準彎速在銀石 Maggotts–Becketts 貼近 F40，於 Hangar 直道與 Stowe 彎完成反超！",
  },
  {
    id: "M15",
    code: "M-15",
    chapter: "ch3",
    title: "WRC 宿敵：22B 死守 Evo VI",
    type: "defend",
    metric: "gap",
    trackId: "spa",
    carId: "subaru_22b",
    colorIdx: 0,
    startFrac: 0.650,
    endFrac: 0.970,
    startSpeedMs: 48,
    aiTier: "PRO",
    rivals: [
      { carId: "evo6_tme", aheadDist: -10, speedMs: 49, lane: 1.6 },
    ],
    gold: 1.5,
    silver: 0.6,
    bronze: 0.0,
    description: "斯帕後段極速攻防！駕駛 22B STI 擋住緊貼尾流的 Evo VI T.M.E.，以 P1 衝過 Bus Stop 減速彎。",
  },
  {
    id: "M16",
    code: "M-16",
    chapter: "ch3",
    title: "美歐巨獸：Viper 逆襲 Countach",
    type: "overtake",
    metric: "time",
    trackId: "monza",
    carId: "viper_gts",
    colorIdx: 0,
    startFrac: 0.450,
    endFrac: 0.960,
    startSpeedMs: 52,
    aiTier: "PRO",
    rivals: [
      { carId: "countach_qv", aheadDist: 45, speedMs: 50, lane: 0 },
    ],
    gold: 39.0,
    silver: 42.0,
    bronze: 46.0,
    description: "8.0L V10 決戰 5.2L V12！在蒙札後半段全速追擊林寶堅尼 Countach QV 並於 Parabolica 前反超。",
  },
  {
    id: "M17",
    code: "M-17",
    chapter: "ch3",
    title: "戰神進化：R35 尾流四連超",
    type: "overtake",
    metric: "position",
    trackId: "spa",
    carId: "r35_nismo",
    colorIdx: 0,
    startFrac: 0.050,
    endFrac: 0.420,
    startSpeedMs: 46,
    aiTier: "PRO",
    rivals: [
      { carId: "r34_gtr", aheadDist: 36, speedMs: 44, lane: -2.0 },
      { carId: "rx7_fd", aheadDist: 78, speedMs: 43, lane: 2.0 },
      { carId: "nsx_r", aheadDist: 122, speedMs: 45, lane: -1.6 },
      { carId: "viper_gts", aheadDist: 168, speedMs: 46, lane: 1.8 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "從紅水彎衝上 Kemmel 長直道！駕駛 600 PS R35 NISMO 連過四台傳奇跑車率先抵達 Les Combes。",
  },
  {
    id: "M18",
    code: "M-18",
    chapter: "ch3",
    title: "銀石一圈逆轉奇蹟",
    type: "overtake",
    metric: "position",
    trackId: "silverstone",
    carId: "porsche_gt3rs",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    aiTier: "PRO",
    rivals: [
      { carId: "rx7_fd", aheadDist: 28, lane: -2.4 },
      { carId: "supra_a80", aheadDist: 58, lane: 2.4 },
      { carId: "r34_gtr", aheadDist: 92, lane: -2.4 },
      { carId: "viper_gts", aheadDist: 128, lane: 2.4 },
      { carId: "ferrari_f40", aheadDist: 165, lane: 0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "單圈大逆轉！駕駛 911 GT3 RS 從隊尾起跑，在一圈之內超越全部 5 位 PRO 級名車對手！",
  },

  // =========================================================================
  // CHAPTER 4: 速度殿堂 (M-19 ~ M-24)
  // =========================================================================
  {
    id: "M19",
    code: "M-19",
    chapter: "ch4",
    title: "GT40 勒芒直道極速煞停",
    type: "brake_stop",
    metric: "time",
    trackId: "monza",
    carId: "ford_gt40",
    colorIdx: 0,
    startFrac: 0.920,
    endFrac: 0.068,
    stopZoneLen: 82,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 13.6,
    silver: 14.8,
    bronze: 16.5,
    description: "駕馭 1966 勒芒冠軍 Ford GT40 全油門衝刺近 300 km/h，考驗重煞控制並在終點區內精準停定！",
  },
  {
    id: "M20",
    code: "M-20",
    chapter: "ch4",
    title: "麥拿倫 F1 LM 蒙札極速區間",
    type: "sector_time",
    metric: "time",
    trackId: "monza",
    carId: "mclaren_f1_lm",
    colorIdx: 0,
    startFrac: 0.560,
    endFrac: 0.940,
    startSpeedMs: 60,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 25.5,
    silver: 27.8,
    bronze: 30.8,
    description: "以 680 PS 自然進氣 V12 劃破 Ascari 與 Parabolica，嚴禁出界或擦牆，全力刷新極速區間！",
  },
  {
    id: "M21",
    code: "M-21",
    chapter: "ch4",
    title: "GT3 RS 鈴鹿高速 S 至 130R",
    type: "sector_time",
    metric: "time",
    trackId: "suzuka",
    carId: "porsche_gt3rs",
    colorIdx: 1,
    startFrac: 0.680,
    endFrac: 0.940,
    startSpeedMs: 56,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 22.0,
    silver: 24.0,
    bronze: 26.8,
    description: "充分釋放天鵝頸尾翼下壓力！從湯匙彎一路全油門跨過立體交叉橋高速劈入 130R。",
  },
  {
    id: "M22",
    code: "M-22",
    chapter: "ch4",
    title: "GT-One 銀石無傷車陣穿梭",
    type: "clean_race",
    metric: "position",
    trackId: "silverstone",
    carId: "toyota_gt_one",
    colorIdx: 0,
    startFrac: 0.120,
    endFrac: 0.620,
    startSpeedMs: 54,
    strictNoWall: true,
    strictNoCarHit: true,
    aiTier: "PRO",
    rivals: [
      { carId: "r34_gtr", aheadDist: 55, speedMs: 46, lane: -2.2 },
      { carId: "nsx_r", aheadDist: 120, speedMs: 47, lane: 2.2 },
      { carId: "viper_gts", aheadDist: 190, speedMs: 48, lane: -2.0 },
      { carId: "r35_nismo", aheadDist: 265, speedMs: 51, lane: 2.0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "駕駛 900 kg 碳纖神車 Toyota GT-One 高速穿梭銀石慢車陣！任何車身碰撞或撞牆立即判敗。",
  },
  {
    id: "M23",
    code: "M-23",
    chapter: "ch4",
    title: "勒芒王者守衛：GT-One vs F1 LM",
    type: "defend",
    metric: "gap",
    trackId: "spa",
    carId: "toyota_gt_one",
    colorIdx: 0,
    startFrac: 0.040,
    endFrac: 0.450,
    startSpeedMs: 56,
    aiTier: "PRO",
    rivals: [
      { carId: "mclaren_f1_lm", aheadDist: -14, speedMs: 58, lane: 1.6 },
      { carId: "porsche_gt3rs", aheadDist: -28, speedMs: 56, lane: -1.8 },
    ],
    gold: 1.6,
    silver: 0.6,
    bronze: 0.0,
    description: "斯帕 Kemmel 長直道極速防守！頂住後方 362 km/h 麥拿倫 F1 LM 尾流奇襲，率先殺過 Les Combes。",
  },
  {
    id: "M24",
    code: "M-24",
    chapter: "ch4",
    title: "勒芒雙雄：蒙札 1 圈極速大戰",
    type: "overtake",
    metric: "position",
    trackId: "monza",
    carId: "mclaren_f1_lm",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    aiTier: "PRO",
    rivals: [
      { carId: "countach_qv", aheadDist: 30, lane: -2.4 },
      { carId: "ferrari_f40", aheadDist: 65, lane: 2.4 },
      { carId: "ford_gt40", aheadDist: 100, lane: -2.4 },
      { carId: "porsche_gt3rs", aheadDist: 140, lane: 2.4 },
      { carId: "toyota_gt_one", aheadDist: 180, lane: 0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "速度聖殿超跑混戰！在蒙札單圈逆轉 GT40、F40、GT3 RS 與領跑的 GT-One，奪取速度之王寶座。",
  },

  // =========================================================================
  // CHAPTER 5: 街道地獄 (M-25 ~ M-30)
  // =========================================================================
  {
    id: "M25",
    code: "M-25",
    chapter: "ch5",
    title: "摩納哥零擦撞完美單圈",
    type: "clean_race",
    metric: "time",
    trackId: "monaco",
    carId: "porsche_gt3rs",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 85.0,
    silver: 92.0,
    bronze: 100.0,
    description: "摩納哥街道魔鬼單圈！駕駛 911 GT3 RS 零擦碰金屬護欄跑完完整一圈，任何碰牆立即出局。",
  },
  {
    id: "M26",
    code: "M-26",
    chapter: "ch5",
    title: "斯帕紅水彎全油門考驗",
    type: "sector_time",
    metric: "time",
    trackId: "spa",
    carId: "toyota_gt_one",
    colorIdx: 0,
    startFrac: 0.065,
    endFrac: 0.250,
    startSpeedMs: 58,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 13.0,
    silver: 14.3,
    bronze: 16.0,
    description: "考驗勇氣與路線！駕駛 GT-One 全油門直劈 Eau Rouge 與 Raidillon 陡坡，出界或碰牆即判失敗。",
  },
  {
    id: "M27",
    code: "M-27",
    chapter: "ch5",
    title: "海濱隧道無傷四連超",
    type: "clean_race",
    metric: "position",
    trackId: "monaco",
    carId: "nsx_r",
    colorIdx: 0,
    startFrac: 0.480,
    endFrac: 0.960,
    startSpeedMs: 38,
    strictNoWall: true,
    strictNoCarHit: true,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "ae86_trueno", aheadDist: 28, speedMs: 32, lane: -1.6 },
      { carId: "rx7_fd", aheadDist: 62, speedMs: 34, lane: 1.6 },
      { carId: "r34_gtr", aheadDist: 98, speedMs: 36, lane: -1.6 },
      { carId: "ferrari_f40", aheadDist: 135, speedMs: 37, lane: 1.6 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "從摩納哥海濱隧道衝出，於 Nouvelle Chicane 與泳池彎零碰撞連超四車，擦牆或碰車即刻出局！",
  },
  {
    id: "M28",
    code: "M-28",
    chapter: "ch5",
    title: "GT Legend 摩納哥貼身防守",
    type: "defend",
    metric: "gap",
    trackId: "monaco",
    carId: "mclaren_f1_lm",
    colorIdx: 0,
    startFrac: 0.020,
    endFrac: 0.560,
    startSpeedMs: 40,
    strictNoWall: true,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "porsche_gt3rs", aheadDist: -11, speedMs: 41, lane: 1.4 },
      { carId: "toyota_gt_one", aheadDist: -22, speedMs: 41, lane: -1.4 },
    ],
    gold: 1.5,
    silver: 0.5,
    bronze: 0.0,
    description: "在沒有退路的街道上抵擋 GT Legend 雙雄貼身進攻！零碰牆死守 Sainte-Dévote 至海濱隧道出口。",
  },
  {
    id: "M29",
    code: "M-29",
    chapter: "ch5",
    title: "鈴鹿 Legend 零出界計時",
    type: "sector_time",
    metric: "time",
    trackId: "suzuka",
    carId: "mclaren_f1_lm",
    colorIdx: 0,
    startFrac: 0.040,
    endFrac: 0.420,
    startSpeedMs: 56,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 30.5,
    silver: 33.2,
    bronze: 36.8,
    description: "高難度技術段！駕駛 680 PS F1 LM 零出界連續攻克第一彎、S 彎、Dunlop 與雙 Degner 彎。",
  },
  {
    id: "M30",
    code: "M-30",
    chapter: "ch5",
    title: "街道地獄：摩納哥大突圍",
    type: "overtake",
    metric: "position",
    trackId: "monaco",
    carId: "toyota_gt_one",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    strictNoWall: true,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "r35_nismo", aheadDist: 20, lane: -2.0 },
      { carId: "ferrari_f40", aheadDist: 42, lane: 2.0 },
      { carId: "porsche_gt3rs", aheadDist: 65, lane: -2.0 },
      { carId: "mclaren_f1_lm", aheadDist: 90, lane: 2.0 },
      { carId: "toyota_gt_one", colorIdx: 1, aheadDist: 118, lane: 0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "第五章終極考驗！在狹窄摩納哥賽道零碰牆迎戰 5 位 GT Legend 對手，單圈殺上頒獎台！",
  },

  // =========================================================================
  // CHAPTER 6: 終極 F1 試煉 (M-31 ~ M-36)
  // =========================================================================
  {
    id: "M31",
    code: "M-31",
    chapter: "ch6",
    title: "Apex-26 極限碳陶煞停",
    type: "brake_stop",
    metric: "time",
    trackId: "monza",
    carId: "f1_2026_proto",
    colorIdx: 0,
    startFrac: 0.900,
    endFrac: 0.080,
    stopZoneLen: 75,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 10.6,
    silver: 11.6,
    bronze: 13.0,
    description: "啟動 SPACE 350kW MOM 電能加速衝破 350 km/h，體驗 2026 F1 碳陶煞車於極限距離內瞬間停定！",
  },
  {
    id: "M32",
    code: "M-32",
    chapter: "ch6",
    title: "MOM 尾流四連超 (蒙札)",
    type: "overtake",
    metric: "position",
    trackId: "monza",
    carId: "f1_2026_proto",
    colorIdx: 0,
    startFrac: 0.880,
    endFrac: 0.360,
    startSpeedMs: 65,
    strictNoOffTrack: true,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 42, speedMs: 62, lane: -2.2 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 90, speedMs: 63, lane: 2.2 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 142, speedMs: 63, lane: -2.0 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 196, speedMs: 64, lane: 2.0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "駕駛 Apex-26 配合 X-Mode 低風阻與 MOM 電能超車鍵，在蒙札直道至 Roggia 連超四台 F1 對手！",
  },
  {
    id: "M33",
    code: "M-33",
    chapter: "ch6",
    title: "斯帕高速極限區間 (F1)",
    type: "sector_time",
    metric: "time",
    trackId: "spa",
    carId: "f1_2026_proto",
    colorIdx: 1,
    startFrac: 0.420,
    endFrac: 0.860,
    startSpeedMs: 66,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 29.5,
    silver: 32.0,
    bronze: 35.5,
    description: "發揮 2026 F1 地面效應！高速掠過 Pouhon、Campus、Stavelot 與 Blanchimont，全程零出界。",
  },
  {
    id: "M34",
    code: "M-34",
    chapter: "ch6",
    title: "銀石零碰完美 F1 單圈",
    type: "clean_race",
    metric: "time",
    trackId: "silverstone",
    carId: "f1_2026_proto",
    colorIdx: 2,
    laps: 1,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 64.0,
    silver: 69.5,
    bronze: 76.0,
    description: "以 2026 F1 原型車零碰撞、零出界跑完銀石全場一圈，追求極致排位賽單圈速度！",
  },
  {
    id: "M35",
    code: "M-35",
    chapter: "ch6",
    title: "銀石 F1 終極領先防守",
    type: "defend",
    metric: "gap",
    trackId: "silverstone",
    carId: "f1_2026_proto",
    colorIdx: 0,
    startFrac: 0.500,
    endFrac: 0.980,
    startSpeedMs: 65,
    strictNoWall: true,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: -14, speedMs: 67, lane: -1.8 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: -28, speedMs: 66, lane: 1.8 },
    ],
    gold: 1.5,
    silver: 0.5,
    bronze: 0.0,
    description: "合理分配 ERS 電量！在銀石後半段面對兩位 GT Legend F1 車手雙重夾擊，守住冠軍直到方格旗！",
  },
  {
    id: "M36",
    code: "M-36",
    chapter: "ch6",
    title: "最終決戰：鈴鹿 10 車終極逆轉",
    type: "overtake",
    metric: "position",
    trackId: "suzuka",
    carId: "f1_2026_proto",
    colorIdx: 0,
    laps: 2,
    startSpeedMs: 0,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 20, lane: -2.4 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 40, lane: 2.4 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 62, lane: -2.4 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 84, lane: 2.4 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 108, lane: -2.4 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 132, lane: 2.4 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 158, lane: -2.4 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 184, lane: 2.4 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 212, lane: -2.4 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 242, lane: 2.4 },
    ],
    gold: 1,
    silver: 3,
    bronze: 5,
    description: "Pixel Turismo 終極試煉！於日本鈴鹿 2 圈大獎賽從第 11 位發車，逆轉 10 位 GT Legend 級 2026 F1 車手稱王！",
  },

  // =========================================================================
  // CHAPTER 7: 全球新勢力 (M-37 ~ M-44) — 4 NEW CIRCUITS EXPANSION
  // =========================================================================
  {
    id: "M37",
    code: "M-37",
    chapter: "ch7",
    title: "紅牛賽道上坡重煞超車",
    type: "overtake",
    metric: "position",
    trackId: "red_bull_ring",
    carId: "redbull_rb9",
    colorIdx: 0,
    startFrac: 0.030,
    endFrac: 0.400,
    startSpeedMs: 56,
    aiTier: "PRO",
    rivals: [
      { carId: "ferrari_f2007", colorIdx: 0, aheadDist: 32, speedMs: 52, lane: -2.0 },
      { carId: "williams_fw14b", colorIdx: 0, aheadDist: 72, speedMs: 53, lane: 2.0 },
      { carId: "mclaren_mp4_4", colorIdx: 0, aheadDist: 118, speedMs: 54, lane: -1.8 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "駕駛 RB9 由紅牛主場 T1 衝上 Remus (T3) 大上坡，善用晚煞與尾流連超三台經典 F1 奪冠！",
  },
  {
    id: "M38",
    code: "M-38",
    chapter: "ch7",
    title: "阿爾卑斯全速下坡區間計時",
    type: "sector_time",
    metric: "time",
    trackId: "red_bull_ring",
    carId: "mercedes_w11",
    colorIdx: 0,
    startFrac: 0.340,
    endFrac: 0.960,
    startSpeedMs: 52,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 31.5,
    silver: 34.5,
    bronze: 38.0,
    description: "發揮 W11 史上最強抓地力！由 T3 出彎下坡狂飆穿越 T4–T10 連續高速彎，全程零出界衝線。",
  },
  {
    id: "M39",
    code: "M-39",
    chapter: "ch7",
    title: "英特拉格斯洗拿 S 彎連貫挑戰",
    type: "clean_race",
    metric: "time",
    trackId: "interlagos",
    carId: "mclaren_mp4_4",
    colorIdx: 0,
    startFrac: 0.005,
    endFrac: 0.380,
    startSpeedMs: 56,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 21.0,
    silver: 23.5,
    bronze: 26.5,
    description: "致敬車神主場！駕駛 MP4/4 零碰撞、零出界征服下坡洗拿 S 彎、Reta Oposta 直路與 Ferradura。",
  },
  {
    id: "M40",
    code: "M-40",
    chapter: "ch7",
    title: "巴西主場兩圈逆轉奪冠戰",
    type: "overtake",
    metric: "position",
    trackId: "interlagos",
    carId: "f1_2026_proto",
    colorIdx: 0,
    laps: 2,
    startSpeedMs: 0,
    aiTier: "PRO",
    rivals: [
      { carId: "mercedes_w11", colorIdx: 0, aheadDist: 20, lane: -2.2 },
      { carId: "redbull_rb9", colorIdx: 0, aheadDist: 42, lane: 2.2 },
      { carId: "ferrari_f2007", colorIdx: 0, aheadDist: 64, lane: -2.2 },
      { carId: "williams_fw14b", colorIdx: 0, aheadDist: 86, lane: 2.2 },
      { carId: "mclaren_mp4_4", colorIdx: 0, aheadDist: 108, lane: -2.2 },
      { carId: "f1_2026_proto", colorIdx: 1, aheadDist: 132, lane: 2.2 },
    ],
    gold: 1,
    silver: 2,
    bronze: 4,
    description: "在聖保羅起伏的逆時針賽道進行 2 圈主場逆轉！由第 7 位出發，憑藉最後長上坡尾流反超群雄！",
  },
  {
    id: "M41",
    code: "M-41",
    chapter: "ch7",
    title: "拉斯維加斯大道尾流極速超車",
    type: "overtake",
    metric: "position",
    trackId: "las_vegas",
    carId: "f1_2026_proto",
    colorIdx: 1,
    startFrac: 0.540,
    endFrac: 0.920,
    startSpeedMs: 66,
    aiTier: "PRO",
    rivals: [
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 38, speedMs: 63, lane: -2.2 },
      { carId: "mercedes_w11", colorIdx: 0, aheadDist: 85, speedMs: 64, lane: 2.2 },
      { carId: "redbull_rb9", colorIdx: 0, aheadDist: 135, speedMs: 65, lane: -2.0 },
    ],
    gold: 1,
    silver: 2,
    bronze: 3,
    description: "開啟 X-Mode 低風阻模式沿著賭城霓虹長街全速狂飆，在 T14 減速彎完成極限晚煞三連超！",
  },
  {
    id: "M42",
    code: "M-42",
    chapter: "ch7",
    title: "霓虹夜戰潔淨完美單圈",
    type: "clean_race",
    metric: "time",
    trackId: "las_vegas",
    carId: "ferrari_f2007",
    colorIdx: 0,
    laps: 1,
    startSpeedMs: 0,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 84.0,
    silver: 90.0,
    bronze: 98.0,
    description: "駕駛 19,000 RPM 法拉利 F2007 挑戰拉斯維加斯霓虹夜街，全程零擦牆、零出界跑完完美單圈！",
  },
  {
    id: "M43",
    code: "M-43",
    chapter: "ch7",
    title: "黃昏酒店穹頂高速計時",
    type: "sector_time",
    metric: "time",
    trackId: "yas_marina",
    carId: "mercedes_w11",
    colorIdx: 0,
    startFrac: 0.610,
    endFrac: 0.975,
    startSpeedMs: 56,
    strictNoWall: true,
    strictNoOffTrack: true,
    gold: 25.0,
    silver: 27.5,
    bronze: 30.5,
    description: "在亞斯碼頭黃昏入夜光影下穿梭遊艇港與 W 酒店發光穹頂，零失誤攻克最終技術彎群！",
  },
  {
    id: "M44",
    code: "M-44",
    chapter: "ch7",
    title: "阿布扎比壓軸決戰超車",
    type: "overtake",
    metric: "position",
    trackId: "yas_marina",
    carId: "f1_2026_proto",
    colorIdx: 0,
    laps: 2,
    startSpeedMs: 0,
    aiTier: "GT_LEGEND",
    rivals: [
      { carId: "mercedes_w11", colorIdx: 0, aheadDist: 22, lane: -2.2 },
      { carId: "redbull_rb9", colorIdx: 0, aheadDist: 44, lane: 2.2 },
      { carId: "ferrari_f2007", colorIdx: 0, aheadDist: 68, lane: -2.2 },
      { carId: "williams_fw14b", colorIdx: 0, aheadDist: 92, lane: 2.2 },
      { carId: "mclaren_mp4_4", colorIdx: 0, aheadDist: 118, lane: -2.2 },
      { carId: "f1_2026_proto", colorIdx: 2, aheadDist: 144, lane: 2.2 },
    ],
    gold: 1,
    silver: 2,
    bronze: 4,
    description: "季末收官壓軸戰！於阿布扎比 2 圈夜戰中挑戰 6 位 GT Legend 傳奇車手，奪得最終榮耀！",
  },
];

export function getMissionChapter(chapterId) {
  return MISSION_CHAPTERS.find((c) => c.id === chapterId) || MISSION_CHAPTERS[0];
}

export function getMissionRewards(mission) {
  const ch = getMissionChapter(mission.chapter);
  return ch.rewards;
}

export function getChapterStats(missionRecords, chapterId) {
  const list = MISSIONS.filter((m) => m.chapter === chapterId);
  let cleared = 0;
  let golds = 0;
  for (const m of list) {
    const rec = missionRecords && missionRecords[m.id];
    const rank = MEDAL_RANK[rec?.medal] || 0;
    if (rank >= 1) cleared++;
    if (rank >= 3) golds++;
  }
  return { total: list.length, cleared, golds };
}

export function getTotalMissionStats(missionRecords) {
  let cleared = 0;
  let golds = 0;
  for (const m of MISSIONS) {
    const rec = missionRecords && missionRecords[m.id];
    const rank = MEDAL_RANK[rec?.medal] || 0;
    if (rank >= 1) cleared++;
    if (rank >= 3) golds++;
  }
  return { total: MISSIONS.length, cleared, golds };
}

export function formatMissionMetric(mission, value, formatTimeFn) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "--";
  if (mission.metric === "time") return formatTimeFn(value);
  if (mission.metric === "score") return `${Math.round(value).toLocaleString()} pts`;
  if (mission.metric === "position") return `P${Math.round(value)}`;
  if (mission.metric === "gap") return value <= 0 ? "P1 守住" : `P1 (+${value.toFixed(2)}s)`;
  return String(value);
}

export function evaluateMissionMedal(mission, value, finishedP1 = true) {
  if (!Number.isFinite(value)) return "none";
  if (mission.metric === "time") {
    if (mission.type === "overtake" && !finishedP1) return "none";
    if (value <= mission.gold) return "gold";
    if (value <= mission.silver) return "silver";
    if (value <= mission.bronze) return "bronze";
    return "none";
  }
  if (mission.metric === "score") {
    if (value >= mission.gold) return "gold";
    if (value >= mission.silver) return "silver";
    if (value >= mission.bronze) return "bronze";
    return "none";
  }
  if (mission.metric === "position") {
    if (value <= mission.gold) return "gold";
    if (value <= mission.silver) return "silver";
    if (value <= mission.bronze) return "bronze";
    return "none";
  }
  if (mission.metric === "gap") {
    if (!finishedP1 || value < mission.bronze) return "none";
    if (value >= mission.gold) return "gold";
    if (value >= mission.silver) return "silver";
    return "bronze";
  }
  return "none";
}

export function isBetterMissionValue(mission, newVal, prevVal) {
  if (prevVal === null || prevVal === undefined || !Number.isFinite(prevVal)) return true;
  if (mission.metric === "time" || mission.metric === "position") return newVal < prevVal;
  return newVal > prevVal;
}

export function resolveMissionGeometry(spline, mission) {
  if (mission.laps && mission.laps >= 1) {
    const startS = (spline.totalLength - 18 + spline.totalLength) % spline.totalLength;
    return {
      isLapBased: true,
      laps: mission.laps,
      startS,
      targetDist: spline.totalLength * mission.laps + 18,
      stopMinDist: 0,
      stopMaxDist: 0,
      gateS: 0,
      endGateS: 0,
    };
  }

  const startS = (((mission.startFrac ?? 0) % 1) + 1) % 1 * spline.totalLength;
  const endS = (((mission.endFrac ?? 0.2) % 1) + 1) % 1 * spline.totalLength;
  const dist = (endS - startS + spline.totalLength) % spline.totalLength;

  if (mission.type === "brake_stop") {
    const zoneLen = mission.stopZoneLen || 72;
    return {
      isLapBased: false,
      laps: 0,
      startS,
      targetDist: dist,
      stopMinDist: dist,
      stopMaxDist: dist + zoneLen,
      gateS: endS,
      endGateS: (endS + zoneLen) % spline.totalLength,
    };
  }

  return {
    isLapBased: false,
    laps: 0,
    startS,
    targetDist: dist,
    stopMinDist: dist,
    stopMaxDist: dist,
    gateS: endS,
    endGateS: endS,
  };
}

export function buildMissionGateMesh(gl, spline, mission, geom) {
  const mb = new MeshBuilder();

  if (mission.type === "brake_stop") {
    const zoneLen = mission.stopZoneLen || 72;
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const s0 = (geom.gateS + (i / steps) * zoneLen) % spline.totalLength;
      const s1 = (geom.gateS + ((i + 1) / steps) * zoneLen) % spline.totalLength;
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
  } else if (!geom.isLapBased) {
    const sp = spline.sampleAtS(geom.gateS);
    const hw = sp.w * 0.5 + 0.6;
    const pl = Vec3.sub(sp.pos, Vec3.scale(sp.right, hw));
    const pr = Vec3.add(sp.pos, Vec3.scale(sp.right, hw));
    const accentCol = mission.type === "drift_score" ? [0.78, 0.48, 1.0] : [0.22, 0.72, 1.0];
    mb.addOrientedBox(Vec3.add(pl, [0, 2.8, 0]), sp.right, sp.up, sp.tangent, 0.9, 5.6, 0.9, accentCol);
    mb.addOrientedBox(Vec3.add(pr, [0, 2.8, 0]), sp.right, sp.up, sp.tangent, 0.9, 5.6, 0.9, accentCol);
    mb.addOrientedBox(Vec3.add(sp.pos, [0, 5.4, 0]), sp.right, sp.up, sp.tangent, sp.w + 2.2, 1.1, 1.0, [0.15, 0.2, 0.3], [0, 1]);
  }

  return mb.build(gl);
}
