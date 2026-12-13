import { ClosedSplineTrack, Mat4, Vec3 } from "./math.js";
import { MeshBuilder } from "./renderer.js";

export const TRACK_DEFS = [
  {
    id: "monza",
    unlockLicense: null,
    unlockLabel: "預設開放",
    name: "AUTODROMO DI MONZA",
    zhName: "義大利 蒙札賽道",
    country: "ITALY",
    realLength: "5.793 km",
    corners: 11,
    difficulty: "★★☆☆☆",
    description: "速度聖殿！極速大直線、第一減速彎、庫爾瓦大彎、阿斯卡里減速彎與經典拋物線彎。",
    kerbTile: [1, 0],
    barrierOffset: 5.5,
    theme: {
      skyTop: [0.16, 0.42, 0.84],
      skyHorizon: [0.85, 0.88, 0.82],
      groundColor: [0.18, 0.36, 0.14],
      fogColor: [0.85, 0.88, 0.82],
      fogStart: 200,
      fogEnd: 560,
      sunDir: [0.7, 0.78, 0.25],
      grassTint: [0.78, 0.9, 0.68],
      treeStyle: "pine",
    },
    points: [
      { x: 0, y: 0, z: 0, w: 16 },
      { x: 185, y: 0, z: 0, w: 16 },
      { x: 230, y: 0, z: 0, w: 15 },
      { x: 252, y: 0, z: -14, w: 14 },
      { x: 274, y: 0, z: -6, w: 14.5 },
      { x: 320, y: 0, z: -50, w: 15 },
      { x: 325, y: 0.5, z: -135, w: 15 },
      { x: 270, y: 1, z: -205, w: 14 },
      { x: 255, y: 1, z: -224, w: 14 },
      { x: 195, y: 1.5, z: -255, w: 14 },
      { x: 165, y: 1.5, z: -295, w: 14 },
      { x: 110, y: 1, z: -300, w: 14 },
      { x: 80, y: 0.5, z: -245, w: 14.5 },
      { x: 15, y: 0.5, z: -180, w: 14.5 },
      { x: -35, y: 0.5, z: -165, w: 14 },
      { x: -65, y: 0.5, z: -185, w: 14 },
      { x: -105, y: 0.5, z: -165, w: 14.5 },
      { x: -235, y: 0, z: -145, w: 15 },
      { x: -295, y: 0, z: -95, w: 15.5 },
      { x: -285, y: 0, z: -25, w: 16 },
      { x: -205, y: 0, z: 0, w: 16 },
    ],
  },
  {
    id: "silverstone",
    unlockLicense: "B",
    unlockLabel: "需國內 B 級執照",
    name: "SILVERSTONE CIRCUIT",
    zhName: "英國 銀石賽道",
    country: "UK",
    realLength: "5.891 km",
    corners: 18,
    difficulty: "★★★☆☆",
    description: "F1 發源地！極速流暢的科普斯彎、馬格茨—貝克茨—查佩爾連續高速 S 彎與機庫大直線。",
    kerbTile: [1, 0],
    barrierOffset: 5.5,
    theme: {
      skyTop: [0.28, 0.42, 0.62],
      skyHorizon: [0.8, 0.84, 0.88],
      groundColor: [0.2, 0.36, 0.18],
      fogColor: [0.8, 0.84, 0.88],
      fogStart: 190,
      fogEnd: 540,
      sunDir: [0.5, 0.72, 0.45],
      grassTint: [0.76, 0.9, 0.72],
      treeStyle: "pine",
    },
    points: [
      { x: 0, y: 0, z: 0, w: 15.5 },
      { x: 135, y: 0, z: 0, w: 15.5 },
      { x: 185, y: 0.5, z: -32, w: 14.5 },
      { x: 195, y: 0.5, z: -78, w: 14 },
      { x: 165, y: 0.5, z: -115, w: 14 },
      { x: 195, y: 0.5, z: -162, w: 13.5 },
      { x: 254, y: 0.5, z: -124, w: 14 },
      { x: 255, y: 1, z: -235, w: 15 },
      { x: 235, y: 1, z: -285, w: 14 },
      { x: 185, y: 1, z: -290, w: 14 },
      { x: 170, y: 1, z: -245, w: 14.5 },
      { x: 105, y: 1, z: -225, w: 15 },
      { x: 45, y: 1, z: -255, w: 15 },
      { x: -5, y: 0.5, z: -215, w: 14.5 },
      { x: -48, y: 0.5, z: -262, w: 14.5 },
      { x: -98, y: 0.5, z: -212, w: 14.5 },
      { x: -142, y: 0.5, z: -256, w: 14.5 },
      { x: -235, y: 0, z: -185, w: 15 },
      { x: -270, y: 0, z: -125, w: 14.5 },
      { x: -225, y: 0, z: -65, w: 14 },
      { x: -195, y: 0, z: -15, w: 14.5 },
      { x: -125, y: 0, z: 0, w: 15.5 },
    ],
  },
  {
    id: "spa",
    unlockLicense: "A",
    unlockLabel: "需國內 A 級執照",
    name: "SPA-FRANCORCHAMPS",
    zhName: "比利時 斯帕賽道",
    country: "BELGIUM",
    realLength: "7.004 km",
    corners: 19,
    difficulty: "★★★★☆",
    description: "阿登森林雲霄飛車！包含源頭髮夾彎、極具高低落差的紅水彎/拉迪永坡道與凱梅爾大直線。",
    kerbTile: [1, 0],
    barrierOffset: 5.2,
    theme: {
      skyTop: [0.22, 0.36, 0.58],
      skyHorizon: [0.76, 0.8, 0.86],
      groundColor: [0.14, 0.28, 0.16],
      fogColor: [0.76, 0.8, 0.86],
      fogStart: 180,
      fogEnd: 520,
      sunDir: [0.45, 0.78, 0.4],
      grassTint: [0.68, 0.84, 0.64],
      treeStyle: "pine",
    },
    points: [
      { x: 35, y: 4.2, z: 0, w: 15 },
      { x: 115, y: 4.2, z: 0, w: 15 },
      { x: 145, y: 4.2, z: -22, w: 14 },
      { x: 115, y: 3.2, z: -46, w: 14 },
      { x: 35, y: 1.2, z: -95, w: 14 },
      { x: -10, y: 2.2, z: -135, w: 14 },
      { x: -25, y: 11.2, z: -175, w: 14.5 },
      { x: -45, y: 18.2, z: -225, w: 15 },
      { x: -95, y: 19.2, z: -345, w: 15 },
      { x: -135, y: 18.2, z: -375, w: 13.5 },
      { x: -165, y: 17.2, z: -355, w: 13.5 },
      { x: -205, y: 14.2, z: -365, w: 14 },
      { x: -250, y: 9.2, z: -315, w: 14 },
      { x: -215, y: 7.2, z: -280, w: 14 },
      { x: -280, y: 6.2, z: -225, w: 14.5 },
      { x: -275, y: 6.2, z: -175, w: 14.5 },
      { x: -215, y: 7.2, z: -155, w: 14 },
      { x: -235, y: 6.2, z: -105, w: 14 },
      { x: -180, y: 5.2, z: -55, w: 15 },
      { x: -135, y: 4.7, z: -25, w: 15 },
      { x: -100, y: 4.2, z: -8, w: 13.5 },
      { x: -75, y: 4.2, z: 8, w: 14 },
      { x: -55, y: 4.2, z: 0, w: 15 },
    ],
  },
  {
    id: "suzuka",
    unlockLicense: "S",
    unlockLabel: "需國際超級執照",
    name: "SUZUKA CIRCUIT",
    zhName: "日本 鈴鹿賽道",
    country: "JAPAN",
    realLength: "5.807 km",
    corners: 18,
    difficulty: "★★★★☆",
    description: "傳奇 8 字形立體交叉賽道，擁有經典 S 彎、湯匙彎、130R 高速彎與減速彎。",
    kerbTile: [2, 0],
    barrierOffset: 4.8,
    theme: {
      skyTop: [0.18, 0.44, 0.82],
      skyHorizon: [0.72, 0.83, 0.94],
      groundColor: [0.16, 0.38, 0.17],
      fogColor: [0.72, 0.83, 0.94],
      fogStart: 190,
      fogEnd: 540,
      sunDir: [0.55, 0.85, 0.25],
      grassTint: [0.85, 0.95, 0.82],
      treeStyle: "sakura",
    },
    points: [
      { x: 0, y: 0, z: 0, w: 15 },
      { x: 120, y: 0, z: 0, w: 15 },
      { x: 185, y: 0, z: 32, w: 14 },
      { x: 195, y: 0, z: 92, w: 13.5 },
      { x: 150, y: 0, z: 128, w: 13.5 },
      { x: 140, y: 0, z: 178, w: 13.5 },
      { x: 96, y: 0, z: 205, w: 13.5 },
      { x: 46, y: 0, z: 186, w: 13.5 },
      { x: 0, y: 0, z: 145, w: 13.5 },
      { x: -46, y: 0, z: 105, w: 13.5 },
      { x: -98, y: 0, z: 95, w: 13.5 },
      { x: -152, y: 0.5, z: 128, w: 13.5 },
      { x: -198, y: 1.0, z: 158, w: 14 },
      { x: -222, y: 1.0, z: 126, w: 14 },
      { x: -182, y: 1.0, z: 82, w: 14 },
      { x: -260, y: 1.5, z: 76, w: 14 },
      { x: -335, y: 2.0, z: 145, w: 14 },
      { x: -356, y: 2.0, z: 222, w: 14 },
      { x: -296, y: 2.0, z: 266, w: 14.5 },
      { x: -165, y: 4.5, z: 222, w: 14.5, bridge: true },
      { x: -45, y: 9.8, z: 166, w: 14.5, bridge: true },
      { x: 0, y: 9.8, z: 145, w: 14.5, bridge: true },
      { x: 52, y: 5.5, z: 106, w: 14.5, bridge: true },
      { x: 92, y: 1.0, z: 62, w: 15 },
      { x: 35, y: 0, z: 48, w: 14 },
      { x: -15, y: 0, z: 62, w: 13.5 },
      { x: -58, y: 0, z: 45, w: 13.5 },
      { x: -135, y: 0, z: 48, w: 14 },
      { x: -168, y: 0, z: 22, w: 14.5 },
      { x: -125, y: 0, z: 0, w: 15 },
    ],
  },
  {
    id: "monaco",
    unlockLicense: "S",
    unlockLabel: "需國際超級執照",
    name: "CIRCUIT DE MONACO",
    zhName: "摩納哥 蒙特卡洛賽道",
    country: "MONACO",
    realLength: "3.337 km",
    corners: 19,
    difficulty: "★★★★★",
    description: "傳奇狹窄街道賽道，包含聖德沃特彎、費爾蒙特髮夾彎、著名海濱隧道與游泳池減速彎。",
    kerbTile: [1, 0],
    barrierOffset: 1.25,
    hasHarbor: true,
    theme: {
      skyTop: [0.12, 0.45, 0.85],
      skyHorizon: [0.68, 0.86, 0.96],
      groundColor: [0.12, 0.35, 0.58],
      fogColor: [0.68, 0.86, 0.96],
      fogStart: 170,
      fogEnd: 480,
      sunDir: [0.6, 0.8, 0.35],
      grassTint: [0.58, 0.61, 0.65],
      treeStyle: "city",
    },
    points: [
      { x: 25, y: 0.2, z: 0, w: 12 },
      { x: 105, y: 0.4, z: 0, w: 12 },
      { x: 142, y: 2.2, z: -42, w: 11.5 },
      { x: 165, y: 8.2, z: -130, w: 11.5 },
      { x: 198, y: 13.2, z: -198, w: 11.5 },
      { x: 248, y: 14.0, z: -202, w: 11.5 },
      { x: 272, y: 11.0, z: -155, w: 11 },
      { x: 245, y: 7.2, z: -130, w: 11 },
      { x: 278, y: 5.0, z: -115, w: 11 },
      { x: 248, y: 3.0, z: -85, w: 11 },
      { x: 284, y: 2.0, z: -50, w: 11.5 },
      { x: 245, y: 1.5, z: 8, w: 12, tunnel: true },
      { x: 160, y: 1.0, z: 44, w: 12, tunnel: true },
      { x: 92, y: 0.6, z: 54, w: 11.5 },
      { x: 58, y: 0.3, z: 42, w: 11.5 },
      { x: 12, y: 0.2, z: 56, w: 11.5 },
      { x: -35, y: 0.2, z: 68, w: 11.5 },
      { x: -78, y: 0.2, z: 48, w: 11.5 },
      { x: -98, y: 0.2, z: 24, w: 11.5 },
      { x: -128, y: 0.2, z: 26, w: 11.5 },
      { x: -132, y: 0.2, z: -2, w: 11.5 },
      { x: -100, y: 0.2, z: -12, w: 11.5 },
      { x: -65, y: 0.2, z: 0, w: 12 },
    ],
  },
];

function addSolidBarrierSegment(mb, p0, p1, right0, right1, up0, up1, outwardSign, height, thickness, col, tile) {
  const off0 = Vec3.scale(right0, outwardSign * thickness);
  const off1 = Vec3.scale(right1, outwardSign * thickness);
  const h0 = Vec3.scale(up0, height);
  const h1 = Vec3.scale(up1, height);

  const in0B = p0, in1B = p1;
  const in0T = Vec3.add(p0, h0), in1T = Vec3.add(p1, h1);
  const out0B = Vec3.add(p0, off0), out1B = Vec3.add(p1, off1);
  const out0T = Vec3.add(in0T, off0), out1T = Vec3.add(in1T, off1);

  if (outwardSign < 0) {
    // Left barrier: inner face faces +right, outer face faces -right
    mb.addQuad(in0B, in1B, in1T, in0T, col, tile);
    mb.addQuad(out1B, out0B, out0T, out1T, [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85], tile);
    mb.addQuad(out0T, in0T, in1T, out1T, [0.85, 0.86, 0.9], [2, 2], [0, 0, 1, 1], up0);
  } else {
    // Right barrier: inner face faces -right, outer face faces +right
    mb.addQuad(in1B, in0B, in0T, in1T, col, tile);
    mb.addQuad(out0B, out1B, out1T, out0T, [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85], tile);
    mb.addQuad(in0T, out0T, out1T, in1T, [0.85, 0.86, 0.9], [2, 2], [0, 0, 1, 1], up0);
  }
}

export function buildTrackInstance(gl, trackDef) {
  const spline = new ClosedSplineTrack(trackDef.points, 960);
  const mb = new MeshBuilder();
  const samples = spline.samples;
  const n = samples.length;

  const grassColor = trackDef.theme.grassTint || [0.85, 0.95, 0.85];
  const kerbTile = trackDef.kerbTile || [1, 0];
  const barrierOffset = trackDef.barrierOffset ?? 4.8;

  // 1. Continuous Ground Terrain Grid under the entire circuit (zero void gaps!)
  const b = spline.bounds;
  const pad = 210;
  const gx0 = b.minX - pad, gx1 = b.maxX + pad;
  const gz0 = b.minZ - pad, gz1 = b.maxZ + pad;
  const groundY = trackDef.hasHarbor ? -1.45 : -0.45;
  const groundTile = trackDef.hasHarbor ? [0, 2] : [3, 0];
  const groundTint = trackDef.hasHarbor ? [0.95, 0.98, 1.0] : [grassColor[0] * 0.86, grassColor[1] * 0.88, grassColor[2] * 0.84];
  const gridDiv = 10;
  for (let gx = 0; gx < gridDiv; gx++) {
    for (let gz = 0; gz < gridDiv; gz++) {
      const xA = gx0 + ((gx1 - gx0) * gx) / gridDiv;
      const xB = gx0 + ((gx1 - gx0) * (gx + 1)) / gridDiv;
      const zA = gz0 + ((gz1 - gz0) * gz) / gridDiv;
      const zB = gz0 + ((gz1 - gz0) * (gz + 1)) / gridDiv;
      mb.addQuad([xA, groundY, zA], [xB, groundY, zA], [xB, groundY, zB], [xA, groundY, zB], groundTint, groundTile, [0, 0, 1, 1], [0, 1, 0]);
    }
  }

  // Distant Perimeter Horizon Hills / Multi-layer Skyline
  const cx = (b.minX + b.maxX) * 0.5;
  const cz = (b.minZ + b.maxZ) * 0.5;
  const radX = (b.maxX - b.minX) * 0.5 + 150;
  const radZ = (b.maxZ - b.minZ) * 0.5 + 150;
  const hillCount = 32;
  for (let h = 0; h < hillCount; h++) {
    const a = (h / hillCount) * Math.PI * 2;
    const distScale = h % 2 === 0 ? 1.0 : 1.18;
    const hx = cx + Math.cos(a) * radX * distScale;
    const hz = cz + Math.sin(a) * radZ * distScale;
    const hh = trackDef.hasHarbor ? 20 + (h % 5) * 10 : 18 + (h % 4) * 11;
    const hw = trackDef.hasHarbor ? 28 + (h % 3) * 10 : 48 + (h % 3) * 16;
    const col = trackDef.hasHarbor
      ? [0.74 - (h % 3) * 0.05, 0.72 - (h % 3) * 0.04, 0.74]
      : h % 2 === 0
      ? [grassColor[0] * 0.44, grassColor[1] * 0.54, grassColor[2] * 0.48]
      : [grassColor[0] * 0.34, grassColor[1] * 0.44, grassColor[2] * 0.44];
    mb.addBox(hx, groundY + hh * 0.5, hz, hw, hh, hw, col);
  }

  // Helper: textured upright sign facing oncoming drivers (-forward)
  const addSignBoard = (center, right, up, forward, w, h, tile, uvRect = [0, 1, 1, 0], postH = 1.6) => {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const frontOffset = Vec3.scale(forward, -0.14);
    const fc = Vec3.add(center, frontOffset);
    const bl = Vec3.add(fc, Vec3.add(Vec3.scale(right, -hw), Vec3.scale(up, -hh)));
    const br = Vec3.add(fc, Vec3.add(Vec3.scale(right, hw), Vec3.scale(up, -hh)));
    const tr = Vec3.add(fc, Vec3.add(Vec3.scale(right, hw), Vec3.scale(up, hh)));
    const tl = Vec3.add(fc, Vec3.add(Vec3.scale(right, -hw), Vec3.scale(up, hh)));
    mb.addQuad(bl, br, tr, tl, [0.98, 0.98, 0.98], tile, uvRect, Vec3.scale(forward, -1));
    mb.addOrientedBox(center, right, up, forward, w, h, 0.22, [0.16, 0.2, 0.28], [2, 2]);
    // Support posts
    const postOffset = hw * 0.65;
    [-postOffset, postOffset].forEach((px) => {
      const pCenter = Vec3.add(center, Vec3.add(Vec3.scale(right, px), Vec3.scale(up, -(hh + postH * 0.5))));
      mb.addOrientedBox(pCenter, right, up, forward, 0.2, postH, 0.2, [0.7, 0.74, 0.8]);
    });
  };

  // Helper: multi-tier stepped 3D grandstand with pillars, canopy & pixel crowd
  const addGrandstand = (basePos, right, up, forward, depth = 9.5, length = 13.5, faceSign = 1) => {
    // faceSign = +1 means stand is on -right side facing +right; -1 means on +right side facing -right
    const toFront = Vec3.scale(right, faceSign);
    const tiers = 4;
    const tierD = depth / tiers;
    const tierH = 1.25;
    for (let t = 0; t < tiers; t++) {
      const backStep = (t - (tiers - 1) * 0.5) * -tierD;
      const h = (t + 1) * tierH;
      const c = Vec3.add(basePos, Vec3.add(Vec3.scale(toFront, backStep), Vec3.scale(up, h * 0.5)));
      mb.addOrientedBox(c, right, up, forward, tierD + 0.1, h, length, [0.92, 0.92, 0.95], [2, 1], [0.85, 0.87, 0.9]);
    }
    // Concrete side walls & canopy roof
    const totalH = tiers * tierH + 2.4;
    const roofCenter = Vec3.add(basePos, Vec3.scale(up, totalH));
    mb.addOrientedBox(roofCenter, right, up, forward, depth + 2.0, 0.55, length + 0.8, [0.88, 0.9, 0.94], [2, 2], [0.96, 0.96, 0.98]);
    // Front canopy fascia sponsor trim
    const fascia = Vec3.add(roofCenter, Vec3.add(Vec3.scale(toFront, depth * 0.5 + 0.8), Vec3.scale(up, -0.35)));
    mb.addOrientedBox(fascia, right, up, forward, 0.35, 0.9, length + 0.6, [0.95, 0.22, 0.28], [1, 3]);
    // Rear & corner support pillars
    [-length * 0.45, length * 0.45].forEach((lz) => {
      const pilCenter = Vec3.add(
        basePos,
        Vec3.add(Vec3.scale(toFront, -depth * 0.42), Vec3.add(Vec3.scale(forward, lz), Vec3.scale(up, totalH * 0.5)))
      );
      mb.addOrientedBox(pilCenter, right, up, forward, 0.65, totalH, 0.65, [0.58, 0.62, 0.68]);
    });
  };

  // Helper to keep trackside props from ever spawning on a neighboring track loop
  const isClearOfTrack = (pt, minDist = 16.5) => {
    const m2 = minDist * minDist;
    for (let k = 0; k < n; k += 4) {
      const sp = samples[k].pos;
      const dx = pt[0] - sp[0];
      const dz = pt[2] - sp[2];
      if (dx * dx + dz * dz < m2) return false;
    }
    return true;
  };

  // 2. Track Surface, Kerbs, Gravel Traps, Solid 3D Barriers & Tunnels
  for (let i = 0; i < n; i++) {
    const s0 = samples[i];
    const s1 = samples[(i + 1) % n];

    const hw0 = s0.w * 0.5;
    const hw1 = s1.w * 0.5;
    const kw = 1.25;

    const p0L = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0));
    const p0R = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0));
    const p1L = Vec3.sub(s1.pos, Vec3.scale(s1.right, hw1));
    const p1R = Vec3.add(s1.pos, Vec3.scale(s1.right, hw1));

    // Road surface
    const isStartLine = i === 0 || i === n - 1;
    const roadTile = isStartLine ? [0, 1] : [0, 0];
    const roadShade = s0.tunnel ? [0.65, 0.68, 0.72] : [0.95, 0.95, 0.95];
    mb.addQuad(p0L, p0R, p1R, p1L, roadShade, roadTile, [0, 0, 1, 1], s0.up);

    // 3D Raised Kerbs (left & right)
    const sharp = Math.abs(s0.curvature) > 0.011;
    const kerbRaise = sharp ? 0.07 : 0.0;
    const k0L = Vec3.add(Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + kw)), Vec3.scale(s0.up, kerbRaise));
    const k0R = Vec3.add(Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + kw)), Vec3.scale(s0.up, kerbRaise));
    const k1L = Vec3.add(Vec3.sub(s1.pos, Vec3.scale(s1.right, hw1 + kw)), Vec3.scale(s1.up, kerbRaise));
    const k1R = Vec3.add(Vec3.add(s1.pos, Vec3.scale(s1.right, hw1 + kw)), Vec3.scale(s1.up, kerbRaise));

    const kTile = sharp ? kerbTile : [3, 0];
    const kCol = sharp ? [1, 1, 1] : grassColor;
    mb.addQuad(k0L, p0L, p1L, k1L, kCol, kTile, [0, 0, 1, 1], s0.up);
    mb.addQuad(p0R, k0R, k1R, p1R, kCol, kTile, [0, 0, 1, 1], s0.up);
    if (sharp) {
      // Solid 3D outer edge step down to run-off
      const k0LBase = Vec3.sub(k0L, Vec3.scale(s0.up, kerbRaise));
      const k1LBase = Vec3.sub(k1L, Vec3.scale(s1.up, kerbRaise));
      const k0RBase = Vec3.sub(k0R, Vec3.scale(s0.up, kerbRaise));
      const k1RBase = Vec3.sub(k1R, Vec3.scale(s1.up, kerbRaise));
      mb.addQuad(k0LBase, k0L, k1L, k1LBase, [0.85, 0.85, 0.88], kTile);
      mb.addQuad(k0R, k0RBase, k1RBase, k1R, [0.85, 0.85, 0.88], kTile);
    }

    // Run-off shoulder stops cleanly at the barrier (no giant 16m skirt overlapping adjacent corners!)
    const skirtExt = s0.bridge ? 0.6 : Math.max(0.4, barrierOffset - kw + 0.3);
    const g0L = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + kw + skirtExt));
    const g0R = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + kw + skirtExt));
    const g1L = Vec3.sub(s1.pos, Vec3.scale(s1.right, hw1 + kw + skirtExt));
    const g1R = Vec3.add(s1.pos, Vec3.scale(s1.right, hw1 + kw + skirtExt));

    if (!s0.bridge) {
      g0L[1] -= 0.04;
      g0R[1] -= 0.04;
      g1L[1] -= 0.04;
      g1R[1] -= 0.04;
    }

    const useGravelL = !trackDef.hasHarbor && !s0.bridge && !s0.tunnel && s0.curvature > 0.013;
    const useGravelR = !trackDef.hasHarbor && !s0.bridge && !s0.tunnel && s0.curvature < -0.013;
    const tileL = useGravelL ? [0, 3] : [3, 0];
    const colL = useGravelL ? [0.95, 0.9, 0.82] : grassColor;
    const tileR = useGravelR ? [0, 3] : [3, 0];
    const colR = useGravelR ? [0.95, 0.9, 0.82] : grassColor;

    mb.addQuad(g0L, k0L, k1L, g1L, colL, tileL, [0, 0, 1, 1], s0.up);
    mb.addQuad(k0R, g0R, g1R, k1R, colR, tileR, [0, 0, 1, 1], s0.up);

    // Side embankment down to groundY on elevated non-bridge hills (Spa / Monaco / Suzuka West)
    if (!s0.bridge && s0.pos[1] > groundY + 0.25) {
      const e0L = [g0L[0] - s0.right[0] * 1.2, groundY - 0.1, g0L[2] - s0.right[2] * 1.2];
      const e1L = [g1L[0] - s1.right[0] * 1.2, groundY - 0.1, g1L[2] - s1.right[2] * 1.2];
      const e0R = [g0R[0] + s0.right[0] * 1.2, groundY - 0.1, g0R[2] + s0.right[2] * 1.2];
      const e1R = [g1R[0] + s1.right[0] * 1.2, groundY - 0.1, g1R[2] + s1.right[2] * 1.2];
      const embCol = trackDef.hasHarbor ? [0.46, 0.48, 0.54] : [grassColor[0] * 0.62, grassColor[1] * 0.68, grassColor[2] * 0.58];
      mb.addQuad(e0L, g0L, g1L, e1L, embCol, [3, 0]);
      mb.addQuad(g0R, e0R, e1R, g1R, embCol, [3, 0]);
    }

    // Bridge deck underside + support pillars (Suzuka overpass)
    if (s0.bridge) {
      const b0L = Vec3.add(k0L, [0, -1.25, 0]);
      const b0R = Vec3.add(k0R, [0, -1.25, 0]);
      const b1L = Vec3.add(k1L, [0, -1.25, 0]);
      const b1R = Vec3.add(k1R, [0, -1.25, 0]);
      mb.addQuad(b0R, b0L, b1L, b1R, [0.42, 0.45, 0.5], [3, 1], [0, 0, 1, 1], [0, -1, 0]);
      mb.addQuad(b0L, k0L, k1L, b1L, [0.58, 0.6, 0.64], [3, 1]);
      mb.addQuad(k0R, b0R, b1R, k1R, [0.58, 0.6, 0.64], [3, 1]);

      if (i % 14 === 0) {
        const pilH = s0.pos[1] - groundY;
        const pilL = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + 1.5));
        const pilR = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + 1.5));
        mb.addBox(pilL[0], groundY + pilH * 0.5, pilL[2], 1.6, pilH, 1.6, [0.65, 0.68, 0.72]);
        mb.addBox(pilR[0], groundY + pilH * 0.5, pilR[2], 1.6, pilH, 1.6, [0.65, 0.68, 0.72]);
      }
    }

    // Solid double-sided 3D Barriers
    if (i % 2 === 0) {
      const s2 = samples[(i + 2) % n];
      const bo = s0.bridge ? 0.55 : barrierOffset;
      const bh = s0.tunnel ? 4.4 : 1.15;
      const thick = s0.tunnel ? 0.7 : 0.4;
      const bTile = s0.tunnel ? [3, 1] : [1, 1];
      const bCol = s0.tunnel ? [0.95, 0.95, 0.95] : [0.92, 0.92, 0.94];

      const bl0 = Vec3.sub(s0.pos, Vec3.scale(s0.right, s0.w * 0.5 + bo));
      const bl1 = Vec3.sub(s2.pos, Vec3.scale(s2.right, s2.w * 0.5 + bo));
      addSolidBarrierSegment(mb, bl0, bl1, s0.right, s2.right, s0.up, s2.up, -1, bh, thick, bCol, bTile);

      const br0 = Vec3.add(s0.pos, Vec3.scale(s0.right, s0.w * 0.5 + bo));
      const br1 = Vec3.add(s2.pos, Vec3.scale(s2.right, s2.w * 0.5 + bo));
      addSolidBarrierSegment(mb, br0, br1, s0.right, s2.right, s0.up, s2.up, 1, bh, thick, bCol, bTile);

      // Tunnel ceiling (inner + outer roof)
      if (s0.tunnel) {
        const bl0T = Vec3.add(bl0, Vec3.scale(s0.up, bh));
        const bl1T = Vec3.add(bl1, Vec3.scale(s2.up, bh));
        const br0T = Vec3.add(br0, Vec3.scale(s0.up, bh));
        const br1T = Vec3.add(br1, Vec3.scale(s2.up, bh));
        mb.addQuad(bl0T, bl1T, br1T, br0T, [0.75, 0.78, 0.84], [3, 1], [0, 0, 1, 1], [0, -1, 0]);
        mb.addQuad(br0T, br1T, bl1T, bl0T, [0.5, 0.54, 0.6], [3, 1], [0, 0, 1, 1], [0, 1, 0]);
      }
    }

    // Stacked Tire Wall Barriers on sharp outer corners
    if (i % 5 === 0 && Math.abs(s0.curvature) > 0.016 && !s0.tunnel && !s0.bridge) {
      const outSign = s0.curvature > 0 ? -1 : 1;
      const tp = Vec3.add(s0.pos, Vec3.scale(s0.right, outSign * (hw0 + barrierOffset - 0.55)));
      const bandCol = (i / 5) % 2 === 0 ? [0.92, 0.18, 0.22] : [0.95, 0.95, 0.97];
      mb.addOrientedBox(Vec3.add(tp, [0, 0.45, 0]), s0.right, s0.up, s0.tangent, 0.95, 0.9, 2.2, [0.16, 0.16, 0.18], [3, 2]);
      mb.addOrientedBox(Vec3.add(tp, [0, 1.15, 0]), s0.right, s0.up, s0.tangent, 0.85, 0.55, 2.1, bandCol, [2, 2]);
    }

    // Trackside Sponsor Billboards along straights
    if (i % 28 === 10 && i > 18 && i < n - 18 && Math.abs(s0.curvature) < 0.009 && !s0.tunnel && !s0.bridge) {
      const side = (Math.floor(i / 28) % 2 === 0) ? 1 : -1;
      const spPos = Vec3.add(s0.pos, Vec3.scale(s0.right, side * (hw0 + barrierOffset + 1.4)));
      if (isClearOfTrack(spPos, hw0 + barrierOffset + 0.5)) {
        const bannerTile = Math.floor(i / 28) % 2 === 0 ? [1, 3] : [2, 3];
        addSignBoard(Vec3.add(spPos, [0, 2.4, 0]), s0.right, s0.up, s0.tangent, 4.4, 1.8, bannerTile, [0, 1, 1, 0], 1.5);
      }
    }

    // Track-oriented Large Start/Finish Gantry at i === 0
    if (i === 0) {
      const glPos = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + 2.0));
      const grPos = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + 2.0));
      mb.addOrientedBox(Vec3.add(glPos, [0, 3.8, 0]), s0.right, s0.up, s0.tangent, 1.25, 7.6, 1.4, [0.85, 0.88, 0.93]);
      mb.addOrientedBox(Vec3.add(grPos, [0, 3.8, 0]), s0.right, s0.up, s0.tangent, 1.25, 7.6, 1.4, [0.85, 0.88, 0.93]);
      // Main overhead header beam + sponsor faces
      const beamCenter = Vec3.add(s0.pos, [0, 6.9, 0]);
      mb.addOrientedBox(beamCenter, s0.right, s0.up, s0.tangent, s0.w + 5.2, 1.7, 1.4, [0.14, 0.18, 0.26], [1, 3]);
      // Upright sponsor face facing drivers on grid (-tangent)
      const frontC = Vec3.add(beamCenter, Vec3.scale(s0.tangent, -0.74));
      const hwB = (s0.w + 4.4) * 0.5;
      mb.addQuad(
        Vec3.add(frontC, Vec3.add(Vec3.scale(s0.right, -hwB), Vec3.scale(s0.up, -0.75))),
        Vec3.add(frontC, Vec3.add(Vec3.scale(s0.right, hwB), Vec3.scale(s0.up, -0.75))),
        Vec3.add(frontC, Vec3.add(Vec3.scale(s0.right, hwB), Vec3.scale(s0.up, 0.75))),
        Vec3.add(frontC, Vec3.add(Vec3.scale(s0.right, -hwB), Vec3.scale(s0.up, 0.75))),
        [1, 1, 1],
        [1, 3],
        [0, 1, 1, 0],
        Vec3.scale(s0.tangent, -1)
      );
      // Black light-pod backing bar suspended under gantry
      mb.addOrientedBox(Vec3.add(s0.pos, [0, 5.45, 0]), s0.right, s0.up, s0.tangent, 8.2, 0.95, 0.65, [0.08, 0.09, 0.12]);
    }

    // Mid-circuit Sponsor Overpass Bridge (~42% of lap)
    if (i === Math.floor(n * 0.42) && !s0.tunnel && !s0.bridge) {
      const sl = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + 2.2));
      const sr = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + 2.2));
      mb.addOrientedBox(Vec3.add(sl, [0, 3.2, 0]), s0.right, s0.up, s0.tangent, 1.0, 6.4, 1.2, [0.9, 0.9, 0.92]);
      mb.addOrientedBox(Vec3.add(sr, [0, 3.2, 0]), s0.right, s0.up, s0.tangent, 1.0, 6.4, 1.2, [0.9, 0.9, 0.92]);
      const bridgeCenter = Vec3.add(s0.pos, [0, 6.1, 0]);
      mb.addOrientedBox(bridgeCenter, s0.right, s0.up, s0.tangent, s0.w + 5.2, 1.6, 2.0, [0.95, 0.85, 0.25], [2, 3]);
      const bf = Vec3.add(bridgeCenter, Vec3.scale(s0.tangent, -1.04));
      const hwO = (s0.w + 4.4) * 0.5;
      mb.addQuad(
        Vec3.add(bf, Vec3.add(Vec3.scale(s0.right, -hwO), Vec3.scale(s0.up, -0.7))),
        Vec3.add(bf, Vec3.add(Vec3.scale(s0.right, hwO), Vec3.scale(s0.up, -0.7))),
        Vec3.add(bf, Vec3.add(Vec3.scale(s0.right, hwO), Vec3.scale(s0.up, 0.7))),
        Vec3.add(bf, Vec3.add(Vec3.scale(s0.right, -hwO), Vec3.scale(s0.up, 0.7))),
        [1, 1, 1],
        [2, 3],
        [0, 1, 1, 0],
        Vec3.scale(s0.tangent, -1)
      );
    }

    // Multi-tier Stepped Grandstands & Pit Garages along Pit Straight
    if ((i < 44 || i > n - 36) && i % 14 === 0) {
      const gsPos = Vec3.sub(s0.pos, Vec3.scale(s0.right, hw0 + barrierOffset + 9.2));
      if (isClearOfTrack(gsPos, hw0 + barrierOffset + 4.5)) {
        addGrandstand(gsPos, s0.right, s0.up, s0.tangent, 9.5, 13.5, 1);
      }

      const pitPos = Vec3.add(s0.pos, Vec3.scale(s0.right, hw0 + barrierOffset + 6.0));
      if (isClearOfTrack(pitPos, hw0 + barrierOffset + 3.0)) {
        mb.addOrientedBox(Vec3.add(pitPos, [0, 2.3, 0]), s0.right, s0.up, s0.tangent, 5.5, 4.6, 12.0, [0.84, 0.86, 0.9], [3, 1], [0.7, 0.74, 0.8]);
      }
    }

    // Trackside trees / city buildings
    if (i % 14 === 0 && i >= 44 && i <= n - 36 && !s0.tunnel && !s0.bridge) {
      const side = (i / 14) % 2 === 0 ? 1 : -1;
      const dist = hw0 + barrierOffset + 7.5 + ((i * 7) % 8);
      const propPos = Vec3.add(s0.pos, Vec3.scale(s0.right, side * dist));
      if (!isClearOfTrack(propPos, hw0 + barrierOffset + 4.0)) continue;

      if (trackDef.theme.treeStyle === "city") {
        const h = 11 + ((i * 13) % 16);
        const palette = [
          [0.88, 0.78, 0.65],
          [0.85, 0.86, 0.88],
          [0.82, 0.68, 0.58],
        ];
        const col = palette[(i / 14) % palette.length];
        mb.addOrientedBox(Vec3.add(propPos, [0, h * 0.5, 0]), s0.right, s0.up, s0.tangent, 8.5, h, 9.0, col);
      } else {
        const h = 4.8 + ((i * 3) % 4);
        mb.addBox(propPos[0], propPos[1] + 1.2, propPos[2], 0.8, 2.4, 0.8, [0.42, 0.28, 0.16]);
        const foliageCol =
          trackDef.theme.treeStyle === "sakura" && (i / 14) % 3 === 0
            ? [0.98, 0.68, 0.78]
            : [0.22, 0.52, 0.24];
        mb.addBox(propPos[0], propPos[1] + 2.4 + h * 0.4, propPos[2], 3.8, h * 0.8, 3.8, foliageCol, [1, 2]);
      }
    }
  }

  // 3. Sequential 300m / 200m / 100m Braking Distance Boards ahead of heavy corners
  const boardUVs = [
    [0.03, 0.30, 0.97, 0.03], // 300
    [0.03, 0.64, 0.97, 0.36], // 200
    [0.03, 0.96, 0.97, 0.69], // 100
  ];
  let lastZoneIdx = -50;
  for (let idx = 30; idx < n - 15; idx++) {
    const sc = samples[idx];
    const spPrev = samples[(idx - 22 + n) % n];
    if (
      idx - lastZoneIdx > 55 &&
      Math.abs(sc.curvature) > 0.017 &&
      Math.abs(spPrev.curvature) < 0.010 &&
      !sc.tunnel &&
      !sc.bridge
    ) {
      lastZoneIdx = idx;
      const boardSide = sc.curvature > 0 ? 1 : -1; // outer braking side
      const offsets = [34, 22, 11];
      offsets.forEach((back, bIdx) => {
        const bs = samples[(idx - back + n) % n];
        if (bs.tunnel || bs.bridge) return;
        const bp = Vec3.add(bs.pos, Vec3.scale(bs.right, boardSide * (bs.w * 0.5 + barrierOffset + 0.75)));
        if (!isClearOfTrack(bp, bs.w * 0.5 + barrierOffset + 0.1)) return;
        addSignBoard(Vec3.add(bp, [0, 2.0, 0]), bs.right, bs.up, bs.tangent, 1.9, 1.05, [3, 3], boardUVs[bIdx], 1.45);
      });
    }
  }

  // Build 3D Gantry Signal Light Pod meshes (Off / Red / Green) synced with start countdown
  const makePodMesh = (col) => {
    const pmb = new MeshBuilder();
    pmb.addBox(0, 0, 0, 0.62, 0.62, 0.45, col);
    return pmb.build(gl);
  };
  const s0 = samples[0];
  const podOffMesh = makePodMesh([0.18, 0.1, 0.12]);
  const podRedMesh = makePodMesh([1.0, 0.14, 0.18]);
  const podGreenMesh = makePodMesh([0.16, 1.0, 0.42]);
  const podMatrices = [-2.6, -1.3, 0, 1.3, 2.6].map((rx) => {
    const podPos = Vec3.add(
      s0.pos,
      Vec3.add(Vec3.scale(s0.right, rx), Vec3.add([0, 5.45, 0], Vec3.scale(s0.tangent, -0.35)))
    );
    return Mat4.fromBasisPos(s0.right, s0.up, s0.tangent, podPos);
  });

  // Suzuka Iconic Ferris Wheel landmark
  if (trackDef.id === "suzuka") {
    const fx = -120, fy = 26, fz = 185, r = 18;
    mb.addBox(fx, fy * 0.5, fz - 2, 1.5, fy, 1.5, [0.8, 0.82, 0.86]);
    mb.addBox(fx, fy * 0.5, fz + 2, 1.5, fy, 1.5, [0.8, 0.82, 0.86]);
    const spokes = 12;
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * Math.PI * 2;
      const gx = fx + Math.cos(a) * r;
      const gy = fy + Math.sin(a) * r;
      const col = k % 2 === 0 ? [0.95, 0.28, 0.35] : [0.25, 0.72, 0.98];
      mb.addBox(gx, gy, fz, 2.6, 2.6, 2.6, col);
    }
  }

  // Monaco Mediterranean Harbor Yachts
  if (trackDef.hasHarbor) {
    [
      [-10, -0.8, 92],
      [42, -0.8, 88],
      [-55, -0.8, 96],
    ].forEach(([yx, yy, yz]) => {
      mb.addBox(yx, yy + 0.8, yz, 11, 1.6, 4.2, [0.96, 0.96, 0.98]);
      mb.addBox(yx - 1, yy + 2.1, yz, 6, 1.3, 3.0, [0.85, 0.9, 0.96]);
    });
  }

  const mesh = mb.build(gl);
  return {
    def: trackDef,
    spline,
    mesh,
    gantryLights: {
      podMatrices,
      podOffMesh,
      podRedMesh,
      podGreenMesh,
    },
    destroy() {
      mesh.destroy();
      podOffMesh.destroy();
      podRedMesh.destroy();
      podGreenMesh.destroy();
    },
  };
}
