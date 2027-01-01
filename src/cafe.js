// PT CAFÉ // 收藏手冊 (GT7-inspired Menu Books + Master Ken Pixel-Art SVG Host + 10 Theme Championships)
import { CAR_DEFS, calcCarPP, isF1Car } from "./cars.js?v=32";

export const MASTER_KEN_SVG = `
<svg viewBox="0 0 32 32" width="84" height="84" style="width:100%;height:100%;max-width:84px;max-height:84px;display:block;" shape-rendering="crispEdges" aria-label="Master Ken Pixel Portrait">
  <!-- Background gradient frame -->
  <rect width="32" height="32" fill="#0d172b"/>
  <rect x="0" y="0" width="32" height="2" fill="#23375e"/>
  <rect x="0" y="24" width="32" height="8" fill="#132240"/>
  <!-- Coffee steam -->
  <rect x="25" y="13" width="1" height="2" fill="#9bc2eb" opacity="0.65"/>
  <rect x="27" y="11" width="1" height="2" fill="#9bc2eb" opacity="0.5"/>
  <rect x="26" y="15" width="1" height="2" fill="#cce4ff" opacity="0.55"/>
  <!-- Coffee cup -->
  <rect x="24" y="19" width="5" height="5" fill="#e6edf7"/>
  <rect x="25" y="20" width="3" height="2" fill="#6b3e22"/>
  <rect x="29" y="20" width="1" height="3" fill="#c7d5e8"/>
  <rect x="23" y="24" width="7" height="1" fill="#9db2d1"/>
  <!-- Shoulders / Café Jacket -->
  <rect x="5" y="24" width="17" height="8" fill="#1d2f52"/>
  <rect x="6" y="25" width="15" height="7" fill="#263e69"/>
  <!-- Racing scarf / apron strap -->
  <rect x="11" y="24" width="5" height="8" fill="#e8eef7"/>
  <rect x="12" y="24" width="3" height="3" fill="#d6424a"/>
  <rect x="13" y="27" width="1" height="5" fill="#d6424a"/>
  <!-- Neck -->
  <rect x="11" y="20" width="5" height="4" fill="#e0b289"/>
  <rect x="11" y="20" width="5" height="1" fill="#c79268"/>
  <!-- Silver Hair & Back -->
  <rect x="7" y="6" width="13" height="6" fill="#cbd5e3"/>
  <rect x="6" y="8" width="15" height="5" fill="#9aa8bd"/>
  <rect x="8" y="5" width="11" height="2" fill="#e3ebf5"/>
  <rect x="6" y="10" width="2" height="5" fill="#9aa8bd"/>
  <rect x="19" y="10" width="2" height="5" fill="#9aa8bd"/>
  <!-- Face -->
  <rect x="8" y="10" width="11" height="11" fill="#f0c39a"/>
  <rect x="7" y="13" width="1" height="4" fill="#e0b289"/>
  <rect x="19" y="13" width="1" height="4" fill="#e0b289"/>
  <!-- Side hair / beard trim -->
  <rect x="8" y="10" width="1" height="3" fill="#9aa8bd"/>
  <rect x="18" y="10" width="1" height="3" fill="#9aa8bd"/>
  <!-- Classic Glasses -->
  <rect x="8" y="12" width="11" height="1" fill="#1a2438"/>
  <rect x="8" y="13" width="4" height="3" fill="#1a2438"/>
  <rect x="15" y="13" width="4" height="3" fill="#1a2438"/>
  <rect x="9" y="13" width="2" height="2" fill="#84c8f7"/>
  <rect x="16" y="13" width="2" height="2" fill="#84c8f7"/>
  <rect x="10" y="13" width="1" height="1" fill="#e8f7ff"/>
  <rect x="17" y="13" width="1" height="1" fill="#e8f7ff"/>
  <rect x="12" y="13" width="3" height="1" fill="#1a2438"/>
  <!-- Warm smile & mustache -->
  <rect x="11" y="17" width="5" height="1" fill="#9aa8bd"/>
  <rect x="12" y="18" width="3" height="1" fill="#c96f63"/>
  <rect x="11" y="19" width="5" height="1" fill="#d9a176"/>
  <!-- Golden badge pin -->
  <rect x="8" y="26" width="2" height="2" fill="#ffd15c"/>
</svg>
`;

export const CAFE_MENUS = [
  {
    id: "menu_01",
    num: 1,
    title: "東瀛 90 年代 JDM 傳奇",
    enTitle: "GOLDEN ERA JDM LEGENDS",
    accent: "#ff6b6b",
    reward: 65000,
    cars: ["ae86_trueno", "rx7_fd", "supra_a80", "nsx_r"],
    championship: {
      title: "JDM 90s Showdown // 東瀛黃金年代",
      maxPP: 580,
      familyLabel: "日本車系",
      allowedOrigins: ["JAPAN"],
      tracks: ["suzuka", "macau", "red_bull_ring"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 28000,
      champPrize: 120000,
    },
    intro:
      "歡迎光臨 PT Café！飲啖手沖黑咖啡先啦。講到東瀛跑車嘅黃金年代，點可以唔提呢四位傳奇？由山路輕量 FR 始祖 AE86、雙轉子靈魂 RX-7，到直線怪獸 Supra 同鋁合金中置 NSX-R，全部都係一個時代嘅浪漫。",
    outro:
      "太好啦！四部 90 年代東瀛圖騰終於喺你車庫聚首。嗰種機械純粹感同高轉聲浪，就算過咗幾十年依然令人心跳加速。呢筆獎金你收好，繼續去搵下一段故事啦！",
  },
  {
    id: "menu_02",
    num: 2,
    title: "戰神與四驅拉力血統",
    enTitle: "AWD ICONS & GODZILLA",
    accent: "#4da3ff",
    reward: 85000,
    cars: ["r34_gtr", "r35_nismo", "subaru_22b", "evo6_tme", "evo9_gsr"],
    championship: {
      title: "Godzilla & AWD Rally // 戰神四驅杯",
      maxPP: 660,
      familyLabel: "4WD / 日系性能",
      allowedDrivetrains: ["4WD"],
      allowedOrigins: ["JAPAN"],
      tracks: ["suzuka", "spa", "interlagos"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 34000,
      champPrize: 160000,
    },
    intro:
      "想喺濕滑彎道同拉力泥路上所向披靡？呢本手冊收錄咗日本最硬派嘅四驅血統——從東瀛戰神 BNR34 到現代怪獸 R35 NISMO，仲有當年喺 WRC 互不相讓嘅 22B、Evo VI 同 Evo IX。",
    outro:
      "精彩絕倫！由 RB26 直六雙渦輪到 4G63 與水平對臥嘅宿命對決，佢哋證明咗精密四驅系統點樣改寫出彎極限。唔止跑得快，更有一份唔服輸嘅賽道靈魂。",
  },
  {
    id: "menu_03",
    num: 3,
    title: "歐洲拉力 Group B 與鋼炮",
    enTitle: "GROUP B & HOT HATCH SPIRIT",
    accent: "#5ce09e",
    reward: 75000,
    cars: ["lancia_delta_hf", "audi_sport_quattro", "honda_civic_ek9", "bmw_m3_e30"],
    championship: {
      title: "Euro & Group B // 歐洲拉力與鋼炮杯",
      maxPP: 560,
      familyLabel: "歐洲經典 / 鋼炮",
      allowedOrigins: ["ITALY", "GERMANY", "UK", "EUROPE"],
      extraAllowedCars: ["honda_civic_ek9"],
      tracks: ["monza", "red_bull_ring", "spa"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 30000,
      champPrize: 140000,
    },
    intro:
      "80 至 90 年代嘅賽車界係狂野又純粹嘅。短軸距四驅猛獸 Sport quattro、六連霸霸主 Lancia Delta、房車神話 M3 E30，再加埋 VTEC 天籟鋼炮 EK9——細細部但氣勢完全唔輸超跑！",
    outro:
      "集齊晒呢四部鋼炮與拉力傳奇啦！以前嘅工程師唔靠複雜電腦，靠嘅係寬體沙板、機械差速同高轉引擎。每次踩落去嗰下直接回饋，先係最令人著迷嘅地方。",
  },
  {
    id: "menu_04",
    num: 4,
    title: "輕量化駕馭樂趣",
    enTitle: "PURE LIGHTWEIGHT JOY",
    accent: "#ffd15c",
    reward: 55000,
    cars: ["mazda_mx5_na", "honda_s2000_ap1", "nissan_silvia_s15", "fairlady_240z"],
    championship: {
      title: "Lightweight Spirit // 輕量化駕馭杯",
      maxPP: 490,
      familyLabel: "輕量 FR / FF",
      allowedDrivetrains: ["FR", "FF"],
      tracks: ["suzuka", "monaco", "macau"],
      laps: 3,
      aiTier: "AMATEUR",
      roundPrizeP1: 24000,
      champPrize: 100000,
    },
    intro:
      "真正懂車嘅人會話你知：馬力唔一定要過千，輕身同平衡先係快樂嘅泉源。經典跳燈 MX-5、9,000 轉 S2000、飄移神車 Silvia S15 同惡魔之 Z 240Z，每一部都令你唔想落車。",
    outro:
      "人車合一嘅感覺，就寫喺呢四部車嘅轉向入面。無論係開篷吹風定係山路微調油門，呢份最單純嘅駕駛樂趣，正正係我開呢間 PT Café 想分享畀你嘅初心。",
  },
  {
    id: "menu_05",
    num: 5,
    title: "意大利烈馬與超跑藝術",
    enTitle: "ITALIAN EXOTIC ARTISTRY",
    accent: "#ff5c72",
    reward: 110000,
    cars: ["ferrari_f40", "ferrari_enzo", "ferrari_f8", "pagani_zonda_c12"],
    championship: {
      title: "Italian Exotics // 意大利超跑杯",
      maxPP: 740,
      familyLabel: "意大利超跑",
      allowedOrigins: ["ITALY"],
      tracks: ["monza", "monaco", "yas_marina"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 42000,
      champPrize: 200000,
    },
    intro:
      "如果話德國人造嘅係精密機器，咁意大利人造嘅一定係會咆哮嘅藝術品。從 40 週年神車 F40、紀念創辦人嘅 V12 Enzo、現代雙渦輪 F8，到手工極致嘅 Zonda C12，每吋線條都散發熱情。",
    outro:
      "嘩，成個車庫都著晒火咁熱情！聽一聽嗰啲 V8 同自然吸氣 V12 嘅和聲，你就會明白點解全球車迷都對意大利紅色徽章咁著迷。飲勝，敬呢份永恆嘅工藝！",
  },
  {
    id: "menu_06",
    num: 6,
    title: "德國與英國極致工藝",
    enTitle: "PRECISION OF GERMANY & BRITAIN",
    accent: "#72d8ff",
    reward: 120000,
    cars: ["porsche_gt3rs", "porsche_carrera_gt", "jaguar_xj220", "mclaren_p1"],
    championship: {
      title: "Precision Club // 德英工藝大師杯",
      maxPP: 800,
      familyLabel: "德 / 英超跑",
      allowedOrigins: ["GERMANY", "UK"],
      tracks: ["silverstone", "spa", "red_bull_ring"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 48000,
      champPrize: 240000,
    },
    intro:
      "斯圖加特嘅嚴謹遇上英倫賽車工程嘅瘋狂想像！有紐柏林王者 GT3 RS、V10 傳奇 Carrera GT、90 年代極速紀錄 Jaguar XJ220，仲有劃時代油電超跑 McLaren P1。",
    outro:
      "完美收官！呢四部歐洲傑作代表咗空氣力學、碳纖維單體殼同極限工程嘅頂峰。無論時代點變，追求精準同速度嘅信念從未改變過。",
  },
  {
    id: "menu_07",
    num: 7,
    title: "美式暴力與復古經典",
    enTitle: "TIMELESS MUSCLE & ICONS",
    accent: "#ff9f43",
    reward: 115000,
    cars: ["viper_gts", "ford_gt40", "lexus_lfa", "countach_qv"],
    championship: {
      title: "Muscle & Classics // 復古暴力傳奇杯",
      maxPP: 680,
      familyLabel: "Viper / GT40 / LFA / Countach",
      strictCarList: true,
      extraAllowedCars: ["viper_gts", "ford_gt40", "lexus_lfa", "countach_qv"],
      tracks: ["las_vegas", "monza", "interlagos"],
      laps: 3,
      aiTier: "PRO",
      roundPrizeP1: 44000,
      champPrize: 210000,
    },
    intro:
      "有啲車款一出現就會令成條街靜晒！V10 巨獸 Viper GTS、利曼復仇之王 Ford GT40、擁有交響樂排氣聲嘅 LFA，加上楔形超跑始祖 Countach QV，全部都係性格鮮明嘅傳奇。",
    outro:
      "好勁啊！由大排量 V10 嘅原始震撼到 9,000 RPM 雅馬哈調音嘅天籟，佢哋唔會討好所有人，正正係嗰份毫不妥協嘅個性，令佢哋流芳百世。",
  },
  {
    id: "menu_08",
    num: 8,
    title: "利曼 24 小時耐力傳奇",
    enTitle: "LE MANS 24H IMMORTALS",
    accent: "#4de89a",
    reward: 150000,
    cars: ["mazda_787b", "toyota_gt_one", "mercedes_clk_gtr", "mclaren_f1_lm"],
    championship: {
      title: "GT1 & Group C // 利曼耐力傳奇杯",
      maxPP: 860,
      familyLabel: "787B / GT-One / CLK GTR / F1 LM / P1",
      strictCarList: true,
      extraAllowedCars: ["mazda_787b", "toyota_gt_one", "mercedes_clk_gtr", "mclaren_f1_lm", "mclaren_p1"],
      tracks: ["spa", "monza", "interlagos"],
      laps: 3,
      aiTier: "GT_LEGEND",
      roundPrizeP1: 60000,
      champPrize: 320000,
    },
    intro:
      "想喺法國薩爾特賽道捱過日夜交替 24 小時，需要嘅係極限速度同鋼鐵意志。四轉子奇蹟 787B、紅白戰神 GT-One、銀箭 CLK GTR 同三座位神話 F1 LM，每一部都係耐力賽殿堂嘅名字。",
    outro:
      "睇住呢四部耐力神獸排開，真係雞皮都起晒！尤其係 787B 嗰把高轉轉子尖叫聲，仲有 1995 年 F1 LM 雨戰傳奇……呢份榮耀屬於真正熱愛賽車嘅你！",
  },
  {
    id: "menu_09",
    num: 9,
    title: "F1 黃金年代（V10 / V12 / V8）",
    enTitle: "GOLDEN ERA OF FORMULA 1",
    accent: "#ffe066",
    reward: 220000,
    cars: ["mclaren_mp4_4", "williams_fw14b", "brawn_bgp001", "ferrari_f2007", "redbull_rb9"],
    championship: {
      title: "Golden Era F1 // 經典方程式公開賽",
      minPP: 900,
      familyLabel: "F1 方程式賽車",
      requireF1: true,
      tracks: ["silverstone", "monaco", "suzuka"],
      laps: 3,
      aiTier: "GT_LEGEND",
      roundPrizeP1: 75000,
      champPrize: 420000,
    },
    intro:
      "飲呢杯特濃咖啡，準備好見證一級方程式史上最輝煌嘅年代！從 16 戰 15 勝嘅 MP4/4、主動懸掛神車 FW14B、灰姑娘奇蹟 BGP 001、19,000 轉 V8 F2007，到吹氣擴散器巔峰 RB9。",
    outro:
      "真係令人動容……呢五部冠軍戰車承載住無數車迷嘅青春回憶。每一站排位賽嘅極限、每一次破紀錄嘅高轉尖叫，都喺你車庫入面完整重現。",
  },
  {
    id: "menu_10",
    num: 10,
    title: "混合動力終極巔峰",
    enTitle: "HYBRID PINNACLE: W11 & APEX-26",
    accent: "#1ae0f0",
    reward: 250000,
    cars: ["mercedes_w11", "f1_2026_proto"],
    championship: {
      title: "Hybrid Pinnacle // 終極混能巔峰賽",
      minPP: 1000,
      familyLabel: "W11 / Apex-26",
      strictCarList: true,
      requireF1: true,
      extraAllowedCars: ["mercedes_w11", "f1_2026_proto"],
      tracks: ["red_bull_ring", "yas_marina", "las_vegas"],
      laps: 3,
      aiTier: "GT_LEGEND",
      roundPrizeP1: 95000,
      champPrize: 550000,
    },
    intro:
      "最後一本手冊，代表住賽車科技嘅最高峰同未來。一邊係 F1 史上最強抓地力與圈速機器 Mercedes-AMG W11；另一邊係搭載 X/Z 主動空力同 MOM 350kW 電能加速嘅 2026 原型車 Apex-26！",
    outro:
      "恭喜你，成為 PT Café 嘅傳奇鑑賞家！從 1971 年嘅 240Z 一路收藏到 2026 未來原型車，你已經完整走過半個世紀嘅賽車文化旅程。隨時返嚟飲杯咖啡啦！",
  },
];

export function getCafeMenu(menuId) {
  return CAFE_MENUS.find((m) => m.id === menuId) || CAFE_MENUS[0];
}

export function normalizeCafeClaimed(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!CAFE_MENUS.some((m) => m.id === k)) continue;
    if (v && typeof v === "object" && typeof v.claimedAt === "string") {
      out[k] = { claimedAt: v.claimedAt };
    } else if (v === true) {
      out[k] = { claimedAt: new Date().toISOString() };
    }
  }
  return out;
}

export function getMenuBookStatus(menu, unlockedCars, cafeClaimed) {
  const ownedSet = new Set(Array.isArray(unlockedCars) ? unlockedCars : []);
  const owned = menu.cars.filter((id) => ownedSet.has(id)).length;
  const total = menu.cars.length;
  const isClaimed = Boolean(cafeClaimed && cafeClaimed[menu.id]);
  const isComplete = owned >= total;
  const status = isClaimed ? "claimed" : isComplete ? "ready" : "collecting";
  return { owned, total, isComplete, isClaimed, status };
}

export function normalizeCafeChampWon(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!CAFE_MENUS.some((m) => m.id === k)) continue;
    if (v && typeof v === "object" && (v.wonAt || v.championshipWon)) {
      out[k] = {
        wonAt: typeof v.wonAt === "string" ? v.wonAt : new Date().toISOString(),
        carId: typeof v.carId === "string" ? v.carId : "",
        pp: typeof v.pp === "number" && Number.isFinite(v.pp) ? Math.round(v.pp * 100) / 100 : 0,
      };
    } else if (v === true) {
      out[k] = { wonAt: new Date().toISOString(), carId: "", pp: 0 };
    }
  }
  return out;
}

export function getCafeChampRuleLabel(champ) {
  if (!champ) return "無限制";
  if (typeof champ.maxPP === "number" && typeof champ.minPP === "number") {
    return `PP ${champ.minPP}–${champ.maxPP}`;
  }
  if (typeof champ.maxPP === "number") return `PP ≤ ${champ.maxPP}`;
  if (typeof champ.minPP === "number") return `PP ≥ ${champ.minPP}`;
  return "不限 PP";
}

export function checkCafeChampEligibility(menu, carDef, carUpgrades = null) {
  const champ = menu?.championship;
  if (!champ || !carDef) {
    return { eligible: false, pp: 0, reasons: ["無法讀取車輛或賽事資訊"], ruleLabel: "", familyLabel: "" };
  }
  const pp = calcCarPP(carDef, carUpgrades);
  const reasons = [];
  const ruleLabel = getCafeChampRuleLabel(champ);
  const isF1 = isF1Car(carDef);
  const origin = String(carDef.origin || carDef.region || "").toUpperCase();
  const inExtra = Array.isArray(champ.extraAllowedCars) && champ.extraAllowedCars.includes(carDef.id);

  // 1. PP check
  if (typeof champ.maxPP === "number" && pp > champ.maxPP + 0.001) {
    reasons.push(`目前 PP ${pp.toFixed(1)} > 上限 ${champ.maxPP}（請換車或前往車庫卸下改裝零件）`);
  }
  if (typeof champ.minPP === "number" && pp < champ.minPP - 0.001) {
    reasons.push(`目前 PP ${pp.toFixed(1)} < 下限 ${champ.minPP}（請換上更高階賽車或升級改裝）`);
  }

  // 2. Family / region / drivetrain check
  let familyOk = false;
  if (champ.strictCarList) {
    familyOk = inExtra || (Array.isArray(menu.cars) && menu.cars.includes(carDef.id));
  } else if (champ.requireF1) {
    familyOk = isF1;
  } else {
    if (isF1 && !champ.allowF1) {
      familyOk = false;
    } else if (inExtra || (Array.isArray(menu.cars) && menu.cars.includes(carDef.id))) {
      familyOk = true;
    } else {
      const originMatch =
        Array.isArray(champ.allowedOrigins) && champ.allowedOrigins.length > 0
          ? champ.allowedOrigins.includes(origin)
          : true;
      const dtMatch =
        Array.isArray(champ.allowedDrivetrains) && champ.allowedDrivetrains.length > 0
          ? champ.allowedDrivetrains.includes(carDef.drivetrain)
          : true;
      familyOk = originMatch && dtMatch;
    }
  }
  if (!familyOk) {
    reasons.push(`車系不符（限：${champ.familyLabel}）`);
  }

  return {
    eligible: reasons.length === 0,
    pp,
    reasons,
    ruleLabel,
    familyLabel: champ.familyLabel,
  };
}

export function pickCafeChampOpponents(menu, aiCount = 7) {
  const champ = menu?.championship;
  const bookCarDefs = (menu?.cars || [])
    .map((id) => CAR_DEFS.find((c) => c.id === id))
    .filter(Boolean);

  // Add other eligible stock cars from the entire 40-car roster for variety
  const extraDefs = CAR_DEFS.filter(
    (c) =>
      !bookCarDefs.some((b) => b.id === c.id) &&
      checkCafeChampEligibility(menu, c, null).eligible
  );
  const fullPool = [...bookCarDefs, ...extraDefs];
  const fallbackPool = fullPool.length > 0 ? fullPool : bookCarDefs;

  const picked = [];
  for (let i = 0; i < aiCount; i++) {
    const def = fallbackPool[i % fallbackPool.length];
    const colorIdx = i % Math.max(1, (def.colors || []).length);
    picked.push({
      carId: def.id,
      colorIdx,
    });
  }
  return picked;
}

export function getCafeSummary(save) {
  const unlockedCars = Array.isArray(save?.unlockedCars) ? save.unlockedCars : [];
  const claimed = normalizeCafeClaimed(save?.cafeClaimed);
  const champWon = normalizeCafeChampWon(save?.cafeChampWon);
  let completedCount = 0;
  let readyCount = 0;
  let champsWonCount = 0;
  for (const menu of CAFE_MENUS) {
    const st = getMenuBookStatus(menu, unlockedCars, claimed);
    if (st.status === "claimed") completedCount++;
    else if (st.status === "ready") readyCount++;
    if (champWon[menu.id]) champsWonCount++;
  }
  return {
    completedCount,
    readyCount,
    champsWonCount,
    totalBooks: CAFE_MENUS.length,
    totalCarsOwned: unlockedCars.length,
    totalCars: CAR_DEFS.length,
    claimed,
    champWon,
  };
}
