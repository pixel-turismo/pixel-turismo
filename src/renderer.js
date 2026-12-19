import { Mat4, Vec3 } from "./math.js";

export class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.uvs = [];
  }

  // Tile coordinates in 4x8 (256x512) power-of-two texture atlas
  static tileUV(tx, ty, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const sx = 0.25;
    const sy = 0.125;
    const padX = 0.006;
    const padY = 0.003;
    return [
      tx * sx + padX + u0 * (sx - 2 * padX),
      ty * sy + padY + v0 * (sy - 2 * padY),
      tx * sx + padX + u1 * (sx - 2 * padX),
      ty * sy + padY + v1 * (sy - 2 * padY),
    ];
  }

  addTri(p0, p1, p2, n, c0, c1, c2, uv0, uv1, uv2) {
    this.positions.push(...p0, ...p1, ...p2);
    this.normals.push(...n, ...n, ...n);
    this.colors.push(...c0, ...c1, ...c2);
    this.uvs.push(...uv0, ...uv1, ...uv2);
  }

  addQuad(p0, p1, p2, p3, color = [1, 1, 1], tile = [2, 2], uvRect = [0, 0, 1, 1], customNormal = null) {
    const n =
      customNormal ||
      Vec3.norm(Vec3.cross(Vec3.sub(p1, p0), Vec3.sub(p2, p0)));
    const [u0, v0, u1, v1] = MeshBuilder.tileUV(
      tile[0],
      tile[1],
      uvRect[0],
      uvRect[1],
      uvRect[2],
      uvRect[3]
    );
    this.addTri(p0, p1, p2, n, color, color, color, [u0, v0], [u1, v0], [u1, v1]);
    this.addTri(p0, p2, p3, n, color, color, color, [u0, v0], [u1, v1], [u0, v1]);
  }

  // Axis-aligned or shifted box [cx, cy, cz], [sx, sy, sz]
  addBox(cx, cy, cz, sx, sy, sz, color = [1, 1, 1], tile = [2, 2], topColor = null) {
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const x0 = cx - hx, x1 = cx + hx;
    const y0 = cy - hy, y1 = cy + hy;
    const z0 = cz - hz, z1 = cz + hz;
    const tc = topColor || color;
    const sideDark = [color[0] * 0.85, color[1] * 0.85, color[2] * 0.85];
    const botDark = [color[0] * 0.65, color[1] * 0.65, color[2] * 0.65];

    // +Y top
    this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tc, tile, [0, 0, 1, 1], [0, 1, 0]);
    // -Y bottom
    this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], botDark, tile, [0, 0, 1, 1], [0, -1, 0]);
    // +Z front
    this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, tile, [0, 0, 1, 1], [0, 0, 1]);
    // -Z back
    this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, tile, [0, 0, 1, 1], [0, 0, -1]);
    // +X right
    this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], sideDark, tile, [0, 0, 1, 1], [1, 0, 0]);
    // -X left
    this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], sideDark, tile, [0, 0, 1, 1], [-1, 0, 0]);
  }

  // Track-aligned oriented box given basis vectors right (X), up (Y), forward (Z)
  addOrientedBox(center, right, up, forward, sx, sy, sz, color = [1, 1, 1], tile = [2, 2], topColor = null) {
    const rx = Vec3.scale(right, sx * 0.5);
    const ry = Vec3.scale(up, sy * 0.5);
    const rz = Vec3.scale(forward, sz * 0.5);
    const pt = (sxSign, sySign, szSign) => [
      center[0] + rx[0] * sxSign + ry[0] * sySign + rz[0] * szSign,
      center[1] + rx[1] * sxSign + ry[1] * sySign + rz[1] * szSign,
      center[2] + rx[2] * sxSign + ry[2] * sySign + rz[2] * szSign,
    ];
    const tc = topColor || color;
    const sideDark = [color[0] * 0.85, color[1] * 0.85, color[2] * 0.85];
    const botDark = [color[0] * 0.65, color[1] * 0.65, color[2] * 0.65];

    const p000 = pt(-1, -1, -1), p100 = pt(1, -1, -1), p110 = pt(1, 1, -1), p010 = pt(-1, 1, -1);
    const p001 = pt(-1, -1, 1),  p101 = pt(1, -1, 1),  p111 = pt(1, 1, 1),  p011 = pt(-1, 1, 1);

    this.addQuad(p011, p111, p110, p010, tc, tile, [0, 0, 1, 1], up);
    this.addQuad(p000, p100, p101, p001, botDark, tile, [0, 0, 1, 1], Vec3.scale(up, -1));
    this.addQuad(p001, p101, p111, p011, color, tile, [0, 0, 1, 1], forward);
    this.addQuad(p100, p000, p010, p110, color, tile, [0, 0, 1, 1], Vec3.scale(forward, -1));
    this.addQuad(p101, p100, p110, p111, sideDark, tile, [0, 0, 1, 1], right);
    this.addQuad(p000, p001, p011, p010, sideDark, tile, [0, 0, 1, 1], Vec3.scale(right, -1));
  }

  // Tapered prism/wedge between bottom rect and top rect (great for GT cars & noses!)
  addPrism(
    cx, y0, y1,
    bx0, bz0, bx1, bz1,
    tx0, tz0, tx1, tz1,
    color = [1, 1, 1],
    topColor = null,
    tile = [2, 2]
  ) {
    const b0 = [cx + bx0, y0, bz0];
    const b1 = [cx + bx1, y0, bz0];
    const b2 = [cx + bx1, y0, bz1];
    const b3 = [cx + bx0, y0, bz1];

    const t0 = [cx + tx0, y1, tz0];
    const t1 = [cx + tx1, y1, tz0];
    const t2 = [cx + tx1, y1, tz1];
    const t3 = [cx + tx0, y1, tz1];

    const tc = topColor || color;
    const sc = [color[0] * 0.88, color[1] * 0.88, color[2] * 0.88];

    // Top
    this.addQuad(t3, t2, t1, t0, tc, tile);
    // Bottom
    this.addQuad(b0, b1, b2, b3, [color[0] * 0.6, color[1] * 0.6, color[2] * 0.6], tile);
    // Back (z0)
    this.addQuad(b1, b0, t0, t1, color, tile);
    // Front (z1)
    this.addQuad(b3, b2, t2, t3, color, tile);
    // Left (x0)
    this.addQuad(b0, b3, t3, t0, sc, tile);
    // Right (x1)
    this.addQuad(b2, b1, t1, t2, sc, tile);
  }

  // Low-poly cylinder along X axis (for wheels)
  addWheel(cx, cy, cz, radius, width, segs = 10, tireColor = [0.12, 0.12, 0.14], rimColor = [0.78, 0.8, 0.84], deepDish = false) {
    const x0 = cx - width * 0.5;
    const x1 = cx + width * 0.5;
    const rimR = radius * (deepDish ? 0.61 : 0.58);
    const dishX1 = deepDish ? x1 - width * 0.14 : x1;
    const dishX0 = deepDish ? x0 + width * 0.14 : x0;
    const [u0, v0, u1, v1] = MeshBuilder.tileUV(2, 2);

    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      const y00 = cy + c0 * radius, z00 = cz + s0 * radius;
      const y01 = cy + c1 * radius, z01 = cz + s1 * radius;
      const n = Vec3.norm([0, (c0 + c1) * 0.5, (s0 + s1) * 0.5]);

      // Tread
      this.addQuad(
        [x0, y00, z00],
        [x1, y00, z00],
        [x1, y01, z01],
        [x0, y01, z01],
        tireColor,
        [3, 2],
        [0, 0, 1, 1],
        n
      );

      // Sidewalls + Rims
      const ry0 = cy + c0 * rimR, rz0 = cz + s0 * rimR;
      const ry1 = cy + c1 * rimR, rz1 = cz + s1 * rimR;

      // Outer sidewall (+X and -X)
      this.addQuad([x1, ry0, rz0], [x1, y00, z00], [x1, y01, z01], [x1, ry1, rz1], tireColor, [2, 2], [0, 0, 1, 1], [1, 0, 0]);
      this.addQuad([x0, y00, z00], [x0, ry0, rz0], [x0, ry1, rz1], [x0, y01, z01], tireColor, [2, 2], [0, 0, 1, 1], [-1, 0, 0]);

      if (deepDish) {
        // Polished outer deep-dish lip barrel
        const lipShade = [0.68, 0.70, 0.75];
        this.addQuad([dishX1, ry0, rz0], [x1, ry0, rz0], [x1, ry1, rz1], [dishX1, ry1, rz1], lipShade, [2, 2]);
        this.addQuad([x0, ry0, rz0], [dishX0, ry0, rz0], [dishX0, ry1, rz1], [x0, ry1, rz1], lipShade, [2, 2]);
      }

      // Rim cap (alternating dark gaps form crisp 8 spokes when segs = 16)
      const spokeDark = deepDish ? 0.36 : 0.72;
      const spokeShade = i % 2 === 0 ? rimColor : [rimColor[0] * spokeDark, rimColor[1] * spokeDark, rimColor[2] * spokeDark];
      this.addTri([dishX1, cy, cz], [dishX1, ry0, rz0], [dishX1, ry1, rz1], [1, 0, 0], spokeShade, spokeShade, spokeShade, [u0, v0], [u1, v0], [u1, v1]);
      this.addTri([dishX0, cy, cz], [dishX0, ry1, rz1], [dishX0, ry0, rz0], [-1, 0, 0], spokeShade, spokeShade, spokeShade, [u0, v0], [u1, v0], [u1, v1]);
    }
  }

  build(gl) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const makeVBO = (data, loc, size) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    };

    const buffers = [
      makeVBO(this.positions, 0, 3),
      makeVBO(this.normals, 1, 3),
      makeVBO(this.colors, 2, 3),
      makeVBO(this.uvs, 3, 2),
    ];

    gl.bindVertexArray(null);
    return {
      vao,
      buffers,
      vertexCount: this.positions.length / 3,
      destroy() {
        buffers.forEach((b) => gl.deleteBuffer(b));
        gl.deleteVertexArray(vao);
      },
    };
  }
}

function createAtlasTexture(gl) {
  const width = 256;
  const height = 512;
  const tile = 64;
  const cvs = document.createElement("canvas");
  cvs.width = width;
  cvs.height = height;
  const ctx = cvs.getContext("2d");

  const putTile = (tx, ty, fn) => {
    const ox = tx * tile;
    const oy = ty * tile;
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        ctx.fillStyle = fn(x, y, tile);
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  };

  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  // (0,0) Asphalt
  putTile(0, 0, (x, y) => {
    const n = hash(x, y);
    let v = 54 + Math.floor(n * 18);
    if (x < 3 || x > 60) v += 60; // track edge white line
    if (x >= 30 && x <= 33 && y % 16 < 8) v += 14; // subtle center groove
    return `rgb(${v},${v},${v + 3})`;
  });

  // (1,0) Red & White F1 Kerb
  putTile(1, 0, (x, y) => {
    const band = Math.floor(y / 16) % 2 === 0;
    const n = Math.floor(hash(x, y) * 10);
    if (band) return `rgb(${215 - n},${32 + n},${32 + n})`;
    return `rgb(${235 - n},${235 - n},${235 - n})`;
  });

  // (2,0) Blue & White / Yellow Kerb (Suzuka / Monza)
  putTile(2, 0, (x, y) => {
    const band = Math.floor(y / 16) % 2 === 0;
    const n = Math.floor(hash(x, y) * 10);
    if (band) return `rgb(${35 + n},${95 + n},${220 - n})`;
    return `rgb(${235 - n},${235 - n},${235 - n})`;
  });

  // (3,0) Grass / Run-off
  putTile(3, 0, (x, y) => {
    const n = hash(x, y);
    const stripe = Math.floor(y / 16) % 2 === 0 ? 6 : -6;
    const g = Math.max(40, Math.min(180, 108 + stripe + Math.floor(n * 24)));
    return `rgb(${Math.floor(g * 0.42)},${g},${Math.floor(g * 0.35)})`;
  });

  // (0,1) Start/Finish Checkered Line
  putTile(0, 1, (x, y) => {
    const cx = Math.floor(x / 8);
    const cy = Math.floor(y / 8);
    if (y >= 20 && y <= 44) {
      return (cx + cy) % 2 === 0 ? "#f2f2f2" : "#18181c";
    }
    const n = Math.floor(hash(x, y) * 14);
    return `rgb(${55 + n},${55 + n},${58 + n})`;
  });

  // (1,1) Armco / Barrier stripes
  putTile(1, 1, (x, y) => {
    if (y > 22 && y < 42) {
      return Math.floor(x / 16) % 2 === 0 ? "#d92b2b" : "#eaeaea";
    }
    return y % 8 === 0 ? "#7a828e" : "#9aa3b0";
  });

  // (2,1) Grandstand crowd
  putTile(2, 1, (x, y) => {
    if (y % 8 < 2) return "#39404d";
    const h = hash(Math.floor(x / 3), Math.floor(y / 4));
    if (h < 0.25) return "#e24a4a";
    if (h < 0.5) return "#e8c84a";
    if (h < 0.75) return "#4a90e2";
    return "#dfe6ee";
  });

  // (3,1) Tunnel / Concrete wall with lights
  putTile(3, 1, (x, y) => {
    if (y >= 8 && y <= 14 && x % 32 >= 6 && x % 32 <= 24) return "#ffe7a3";
    const n = Math.floor(hash(x, y) * 14);
    return `rgb(${62 + n},${66 + n},${72 + n})`;
  });

  // (0,2) Harbor Water / Gravel
  putTile(0, 2, (x, y) => {
    const wave = Math.sin(x * 0.3 + y * 0.15) * 12;
    const n = hash(x, y) * 12;
    return `rgb(${Math.floor(18 + n)},${Math.floor(88 + wave + n)},${Math.floor(158 + wave + n)})`;
  });

  // (1,2) Trees / Foliage
  putTile(1, 2, (x, y) => {
    const n = hash(x, y);
    return `rgb(${Math.floor(32 + n * 28)},${Math.floor(86 + n * 48)},${Math.floor(38 + n * 24)})`;
  });

  // (2,2) Pure white (tinted by vertex color)
  putTile(2, 2, () => "#ffffff");

  // (3,2) Tire tread / Carbon fiber
  putTile(3, 2, (x, y) => {
    const checker = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
    return checker ? "#dcdcdc" : "#a8a8b0";
  });

  // (0,3) Gravel Trap (warm sandy pebbles)
  putTile(0, 3, (x, y) => {
    const n = hash(x, y);
    const v = 165 + Math.floor(n * 42);
    return `rgb(${v},${Math.floor(v * 0.86)},${Math.floor(v * 0.62)})`;
  });

  // (1,3) Sponsor Billboard A ("PIXEL TURISMO")
  putTile(1, 3, (x, y) => {
    if (y < 5 || y > 58) return "#e22630";
    if (y < 9 || y > 54) return "#f0f4fa";
    return x % 32 < 16 ? "#122140" : "#182d57";
  });
  ctx.fillStyle = "#ffd15c";
  ctx.font = "900 13px monospace";
  ctx.textAlign = "center";
  ctx.fillText("PIXEL", 1 * tile + 32, 3 * tile + 27);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 11px monospace";
  ctx.fillText("TURISMO", 1 * tile + 32, 3 * tile + 44);

  // (2,3) Sponsor Billboard B ("APEX // GT-98")
  putTile(2, 3, (x, y) => {
    if (y < 6 || y > 57) return "#ffd15c";
    return (x + y) % 16 < 8 ? "#141923" : "#1e2636";
  });
  ctx.fillStyle = "#38e4ff";
  ctx.font = "900 13px monospace";
  ctx.textAlign = "center";
  ctx.fillText("APEX-98", 2 * tile + 32, 3 * tile + 28);
  ctx.fillStyle = "#ff4752";
  ctx.font = "900 11px monospace";
  ctx.fillText("GT TURBO", 2 * tile + 32, 3 * tile + 45);

  // (3,3) Braking Distance Boards: top=300, mid=200, bot=100
  putTile(3, 3, () => "#0d121d");
  const drawDistBand = (label, by, bh) => {
    const ox = 3 * tile;
    const oy = 3 * tile + by;
    ctx.fillStyle = "#d92b2b";
    ctx.fillRect(ox + 2, oy, tile - 4, bh);
    ctx.fillStyle = "#f4f7fb";
    ctx.fillRect(ox + 5, oy + 2, tile - 10, bh - 4);
    ctx.fillStyle = "#0e1526";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, ox + 32, oy + bh * 0.5 + 1);
  };
  drawDistBand("300", 2, 18);
  drawDistBand("200", 23, 18);
  drawDistBand("100", 44, 18);

  // (0,4) Monza Italian Tricolore Kerb (Red / White / Green)
  putTile(0, 4, (x, y) => {
    const band = Math.floor((y * 3) / 64) % 3;
    const n = Math.floor(hash(x, y) * 10);
    const bevel = x < 4 || x > 59 ? -18 : 0;
    if (band === 0) return `rgb(${216 - n + bevel},${36 + n},${42 + n})`;
    if (band === 1) return `rgb(${240 - n + bevel},${242 - n + bevel},${244 - n + bevel})`;
    return `rgb(${28 + n},${152 - n + bevel},${72 + n})`;
  });

  // (1,4) Silverstone British Kerb (Red / White / Royal Blue)
  putTile(1, 4, (x, y) => {
    const band = Math.floor((y * 3) / 64) % 3;
    const n = Math.floor(hash(x, y) * 10);
    if (band === 0) return `rgb(${214 - n},${38 + n},${52 + n})`;
    if (band === 1) return `rgb(${240 - n},${242 - n},${246 - n})`;
    return `rgb(${28 + n},${78 + n},${176 - n})`;
  });

  // (2,4) Spa-Francorchamps Belgian Kerb (Red / Gold-Yellow / Black)
  putTile(2, 4, (x, y) => {
    const band = Math.floor((y * 3) / 64) % 3;
    const n = Math.floor(hash(x, y) * 9);
    if (band === 0) return `rgb(${224 - n},${38 + n},${38 + n})`;
    if (band === 1) return `rgb(${246 - n},${198 - n},${26 + n})`;
    return `rgb(${34 + n},${36 + n},${42 + n})`;
  });

  // (3,4) Monaco Corrugated Galvanized Silver Armco Guardrail
  putTile(3, 4, (x, y) => {
    if (x % 32 < 3) return "#545b66"; // vertical steel I-post
    const wave = Math.round(Math.sin((y / 64) * Math.PI * 6) * 26);
    const base = 176 + wave + Math.floor(hash(x, y) * 8);
    const v = Math.max(95, Math.min(235, base));
    if (y > 26 && y < 38 && Math.floor(x / 16) % 2 === 0) {
      return `rgb(${Math.min(245, v + 25)},${Math.max(40, v - 110)},${Math.max(35, v - 125)})`;
    }
    return `rgb(${v},${v + 3},${v + 8})`;
  });

  // (0,5) Monte-Carlo Belle-Epoque Casino & Hotel Facade
  putTile(0, 5, (x, y) => {
    if (y < 8) return "#2d7a68"; // copper patina mansard cornice
    if (y < 12 || (y > 32 && y < 36)) return "#d8c394"; // gilt stone molding
    const col = x % 16;
    const row = y < 32 ? y - 12 : y - 36;
    if (col >= 4 && col <= 11 && row >= 4 && row <= 15) {
      return (x + y) % 5 === 0 ? "#ffe08c" : "#302820"; // warm lit arched windows
    }
    const n = Math.floor(hash(x, y) * 8);
    return `rgb(${232 - n},${216 - n},${182 - n})`;
  });

  // (1,5) Silverstone "The Wing" / Hangar Modern Glass-Steel Facade
  putTile(1, 5, (x, y) => {
    if (y < 7 || x % 16 < 2) return "#dce3ee";
    const sheen = Math.floor(((x + y) % 24) * 1.4);
    return `rgb(${32 + sheen},${56 + sheen},${86 + sheen})`;
  });

  // (2,5) Monaco Rainier III Swimming Pool (Turquoise Lane Water)
  putTile(2, 5, (x, y) => {
    if (x < 3 || x > 60 || y < 3 || y > 60) return "#eef4fa";
    if (x % 12 === 6 && y > 6 && y < 58) return "#185888"; // lane marker line
    const rip = Math.floor(Math.sin(x * 0.4 + y * 0.35) * 14);
    return `rgb(${28 + Math.max(0, rip)},${188 + rip},${226 + Math.min(25, rip)})`;
  });

  // (3,5) Monza 1955 Historic Ribbed Concrete Banking (Sopraelevata)
  putTile(3, 5, (x, y) => {
    if (x % 16 === 0 || y % 21 === 0) return "#666a6e"; // expansion joints
    const n = Math.floor(hash(x, y) * 18);
    const moss = y > 50 ? 12 : 0;
    return `rgb(${152 + n - moss},${154 + n},${148 + n - moss})`;
  });

  // (0,6) Macau Guia Signature Yellow & Black Striped Street Armco Guardrail
  putTile(0, 6, (x, y) => {
    if (x % 32 < 2) return "#22262e"; // steel post seam
    const stripe = Math.floor((x + Math.floor(y * 0.35)) / 14) % 2 === 0;
    const wave = Math.round(Math.sin((y / 64) * Math.PI * 5) * 16);
    const n = Math.floor(hash(x, y) * 8);
    if (stripe) {
      const r = Math.max(170, Math.min(252, 238 + wave - n));
      const g = Math.max(130, Math.min(215, 190 + wave - n));
      return `rgb(${r},${g},24)`;
    }
    const k = Math.max(16, Math.min(58, 28 + Math.floor(wave * 0.5) + n));
    return `rgb(${k},${k + 2},${k + 5})`;
  });

  // (1,6) Macau Guia Green & White Street Kerb
  putTile(1, 6, (x, y) => {
    const band = Math.floor(y / 16) % 2 === 0;
    const n = Math.floor(hash(x, y) * 9);
    const bevel = x < 4 || x > 59 ? -16 : 0;
    if (band) return `rgb(${24 + n},${152 - n + bevel},${78 + n})`;
    return `rgb(${238 - n + bevel},${242 - n + bevel},${244 - n + bevel})`;
  });

  // (2,6) Macau Golden Casino & Harbour High-Rise Glass Facade
  putTile(2, 6, (x, y) => {
    if (y < 6 || x % 16 < 2 || y % 12 < 2) return "#c89628";
    const glow = (x + y) % 7 === 0 ? 38 : 0;
    const sheen = Math.floor(((x + y) % 20) * 1.6);
    return `rgb(${156 + sheen + glow},${116 + sheen + Math.floor(glow * 0.7)},${32 + Math.floor(sheen * 0.5)})`;
  });

  // (3,6) Macau Portuguese Colonial Yellow/White Arcaded Facade
  putTile(3, 6, (x, y) => {
    if (y < 7) return "#b84434"; // terracotta roof cornice
    if (y < 11 || (y > 32 && y < 36)) return "#f4f0e4"; // white stucco trim
    const cx = x % 16;
    const ry = y < 32 ? y - 11 : y - 36;
    if (cx >= 4 && cx <= 11 && ry >= 4 && ry <= 16) {
      return cx === 7 || cx === 8 ? "#285840" : "#1f4734"; // dark green louvered shutters
    }
    const n = Math.floor(hash(x, y) * 8);
    return `rgb(${238 - n},${208 - n},${118 - n})`;
  });

  // (0,7) Silverstone Former RAF Concrete Runway / Infield Access Road
  putTile(0, 7, (x, y) => {
    const n = Math.floor(hash(x, y) * 14);
    if (x >= 29 && x <= 34 && y % 20 < 10) return "#dce2e8"; // faded runway centerline
    if (x % 32 === 0 || y % 32 === 0) return `rgb(${98 + n},${102 + n},${106 + n})`; // expansion slab seam
    const v = 126 + n;
    return `rgb(${v},${v + 2},${v + 4})`;
  });

  // (1,7) Monaco Pastel Riviera Terracotta Apartment Facade
  putTile(1, 7, (x, y) => {
    if (y < 6) return "#a84c38"; // Mediterranean roof tile edge
    if (y % 16 < 2) return "#f2ebe0"; // balcony slab rail
    const cx = x % 16;
    const ry = y % 16;
    if (cx >= 4 && cx <= 11 && ry >= 5 && ry <= 13) {
      return (x + y) % 6 === 0 ? "#ffe6a6" : "#3a4554";
    }
    const n = Math.floor(hash(x, y) * 10);
    return `rgb(${224 - n},${152 - n},${124 - n})`;
  });

  // (2,7) Classic F1 Timing Tower Dark LED Scoreboard
  putTile(2, 7, (x, y) => {
    if (x < 4 || x > 59 || y < 3 || y > 60) return "#222936";
    const row = Math.floor((y - 4) / 8);
    const ry = (y - 4) % 8;
    if (ry < 2 || ry > 6) return "#0d121c";
    if (x >= 8 && x <= 14) return row === 0 ? "#ffd15c" : "#ffffff"; // pos numeral
    if (x >= 18 && x <= 44) return row === 0 ? "#ff4c54" : row % 2 === 0 ? "#38e4ff" : "#d8e6f8"; // driver bar
    if (x >= 47 && x <= 56) return row < 2 ? "#42f590" : "#ffd15c"; // gap time glow
    return "#101828";
  });

  // (3,7) Silverstone White Arched Hangar Corrugated Siding
  putTile(3, 7, (x, y) => {
    const rib = Math.floor(Math.sin((x / 64) * Math.PI * 16) * 14);
    const seam = y % 20 === 0 ? -18 : 0;
    const n = Math.floor(hash(x, y) * 6);
    const v = Math.max(165, Math.min(248, 224 + rib + seam - n));
    return `rgb(${v},${v + 2},${Math.min(255, v + 5)})`;
  });

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso =
    gl.getExtension("EXT_texture_filter_anisotropic") ||
    gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  if (aniso) {
    const maxAniso = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
  }
  return tex;
}

const SCENE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aUV;

uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform vec2 uSnapRes; // e.g. (384.0, 240.0) or (0,0) to disable PS1 jitter

out vec3 vNormal;
out vec3 vColor;
out vec2 vUV;
out float vViewDist;

void main() {
  vec4 worldPos = uModel * vec4(aPos, 1.0);
  vec4 viewPos = uView * worldPos;
  vec4 clipPos = uProj * viewPos;

  // Classic PS1 Vertex Snapping, attenuated near camera & at far distance to avoid clip-plane spikes
  float viewDist = length(viewPos.xyz);
  if (uSnapRes.x > 0.0 && clipPos.w > 0.35) {
    vec4 snapped = clipPos;
    snapped.xyz = clipPos.xyz / clipPos.w;
    snapped.x = floor(uSnapRes.x * 0.5 * snapped.x + 0.5) / (uSnapRes.x * 0.5);
    snapped.y = floor(uSnapRes.y * 0.5 * snapped.y + 0.5) / (uSnapRes.y * 0.5);
    snapped.xyz *= clipPos.w;
    float snapBlend = (1.0 - smoothstep(90.0, 260.0, viewDist)) * smoothstep(0.35, 1.8, clipPos.w);
    clipPos = mix(clipPos, snapped, snapBlend);
  }

  gl_Position = clipPos;
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vUV = aUV;
  vViewDist = viewDist;
}
`;

const SCENE_FS = `#version 300 es
precision mediump float;
in vec3 vNormal;
in vec3 vColor;
in vec2 vUV;
in float vViewDist;

uniform sampler2D uAtlas;
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uDither;
uniform float uUnlit;

out vec4 outColor;

// 4x4 Bayer Matrix for PS1 Ordered Dithering
float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  vec4 tex = texture(uAtlas, vUV);
  vec3 base = tex.rgb * vColor;

  float ndotl = max(dot(normalize(vNormal), normalize(uSunDir)), 0.0);
  float hemi = 0.5 + 0.5 * normalize(vNormal).y;
  vec3 lit = base * mix(0.42 + 0.25 * hemi + 0.58 * ndotl, 1.0, uUnlit);

  float fogD = max(0.0, vViewDist - uFogStart * 0.42);
  float fogDensity = 1.62 / max(60.0, uFogEnd - uFogStart * 0.42);
  float fog = 1.0 - exp(-(fogD * fogDensity) * (fogD * fogDensity));
  vec3 col = mix(lit, uFogColor, clamp(fog, 0.0, 1.0));

  if (uDither > 0.5) {
    float d = (bayer4(gl_FragCoord.xy) - 0.5) / 28.0;
    col = clamp(floor((col + d) * 31.0 + 0.5) / 31.0, 0.0, 1.0);
  }

  outColor = vec4(col, 1.0);
}
`;

const BLIT_VS = `#version 300 es
precision mediump float;
out vec2 vUV;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUV = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const BLIT_FS = `#version 300 es
precision mediump float;
in vec2 vUV;
uniform sampler2D uFrame;
uniform vec2 uRes;
uniform float uScanlines;
out vec4 outColor;
void main() {
  vec3 col = texture(uFrame, vUV).rgb;
  if (uScanlines > 0.5) {
    float line = sin(vUV.y * uRes.y * 3.14159265 * 2.0);
    col *= 1.0 - 0.13 * (0.5 + 0.5 * line);
  }
  outColor = vec4(col, 1.0);
}
`;

const SKY_FS = `#version 300 es
precision mediump float;
in vec2 vUV;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uGroundColor;
uniform float uHorizonY;
out vec4 outColor;
void main() {
  float y = vUV.y;
  vec3 col;
  if (y >= uHorizonY) {
    float t = clamp((y - uHorizonY) / max(0.01, 1.0 - uHorizonY), 0.0, 1.0);
    col = mix(uSkyHorizon, uSkyTop, pow(t, 0.72));
  } else {
    float t = clamp((uHorizonY - y) / max(0.01, uHorizonY), 0.0, 1.0);
    col = mix(uSkyHorizon * 0.85, uGroundColor, pow(t, 0.4));
  }
  outColor = vec4(col, 1.0);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh));
  }
  return sh;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  return prog;
}

export class RetroRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL2 is required");
    this.gl = gl;

    this.baseW = 640;
    this.baseH = 400;
    this.internalW = 640;
    this.internalH = 400;
    this.ps1Snap = true;
    this.dither = true;
    this.scanlines = true;

    this.sceneProg = linkProgram(gl, SCENE_VS, SCENE_FS);
    this.blitProg = linkProgram(gl, BLIT_VS, BLIT_FS);
    this.skyProg = linkProgram(gl, BLIT_VS, SKY_FS);

    this.atlas = createAtlasTexture(gl);
    this.emptyVAO = gl.createVertexArray();

    // Dynamic particle mesh buffer (updated per frame)
    this.particleVAO = gl.createVertexArray();
    gl.bindVertexArray(this.particleVAO);
    this.particleBufs = [0, 1, 2, 3].map(() => gl.createBuffer());
    const sizes = [3, 3, 3, 2];
    this.particleBufs.forEach((b, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, sizes[i], gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);

    this._initFBO();
  }

  setResolution(w, h) {
    this.baseW = w;
    this.baseH = h;
    this.internalW = w;
    this.internalH = h;
    this._initFBO();
    this.resizeCanvas();
  }

  _initFBO() {
    const gl = this.gl;
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo);
      gl.deleteTexture(this.fboTex);
      gl.deleteRenderbuffer(this.fboDepth);
    }

    this.fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.internalW, this.internalH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.fboDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.fboDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, this.internalW, this.internalH);

    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.fboDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  resizeCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    const cw = Math.max(1, this.canvas.clientWidth || rect.width || 640);
    const ch = Math.max(1, this.canvas.clientHeight || rect.height || 400);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(cw * dpr));
    const h = Math.max(200, Math.round(ch * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    // Match internal retro FBO aspect ratio to actual viewport so pixels stay square without stretching
    const aspect = Math.max(0.4, Math.min(2.2, cw / ch));
    const budget = (this.baseW || 640) * (this.baseH || 400);
    const targetW = Math.min(w, Math.max(220, Math.round(Math.sqrt(budget * aspect))));
    const targetH = Math.min(h, Math.max(200, Math.round(Math.sqrt(budget / aspect))));
    if (Math.abs(targetW - this.internalW) >= 2 || Math.abs(targetH - this.internalH) >= 2) {
      this.internalW = targetW;
      this.internalH = targetH;
      this._initFBO();
    }
  }

  beginFrame(theme, cameraEye, cameraTarget, fovDeg = 62) {
    const gl = this.gl;
    this.resizeCanvas();

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.internalW, this.internalH);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    // Draw sky backdrop
    const dir = Vec3.norm(Vec3.sub(cameraTarget, cameraEye));
    const horizonY = Math.max(0.15, Math.min(0.85, 0.52 - dir[1] * 0.65));

    gl.useProgram(this.skyProg);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uSkyTop"), theme.skyTop);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uSkyHorizon"), theme.skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uGroundColor"), theme.groundColor);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, "uHorizonY"), horizonY);
    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    const aspect = (this.canvas.width / Math.max(1, this.canvas.height)) || (this.internalW / this.internalH);
    const effectiveFov = aspect < 1.0 ? Math.min(82, fovDeg + (1.0 - aspect) * 26) : fovDeg;
    this.proj = Mat4.perspective((effectiveFov * Math.PI) / 180, aspect, 0.28, 1600.0);
    this.view = Mat4.lookAt(cameraEye, cameraTarget, [0, 1, 0]);

    gl.useProgram(this.sceneProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uProj"), false, this.proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uView"), false, this.view);
    gl.uniform2f(
      gl.getUniformLocation(this.sceneProg, "uSnapRes"),
      this.ps1Snap ? this.internalW * 1.45 : 0,
      this.ps1Snap ? this.internalH * 1.45 : 0
    );
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uSunDir"), theme.sunDir || [0.5, 0.85, 0.3]);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uFogColor"), theme.fogColor || theme.skyHorizon);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFogStart"), theme.fogStart ?? 160);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFogEnd"), theme.fogEnd ?? 460);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uDither"), this.dither ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uUnlit"), 0.0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform1i(gl.getUniformLocation(this.sceneProg, "uAtlas"), 0);
  }

  drawMesh(mesh, modelMatrix = null, unlit = false) {
    if (!mesh || mesh.vertexCount === 0) return;
    const gl = this.gl;
    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.sceneProg, "uModel"),
      false,
      modelMatrix || Mat4.identity()
    );
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uUnlit"), unlit ? 1.0 : 0.0);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.vertexCount);
  }

  drawParticles(particles) {
    if (!particles || particles.length === 0) return;
    const gl = this.gl;
    const mb = new MeshBuilder();
    const [u0, v0, u1, v1] = MeshBuilder.tileUV(2, 2);

    for (const p of particles) {
      const s = p.size * 0.5;
      const x = p.pos[0], y = p.pos[1], z = p.pos[2];
      const c = p.color;
      // Simple 3D diamond/octahedron billboard-ish puff
      mb.addTri([x - s, y, z], [x + s, y, z], [x, y + s * 1.4, z], [0, 1, 0], c, c, c, [u0, v0], [u1, v0], [u1, v1]);
      mb.addTri([x, y, z - s], [x, y, z + s], [x, y + s * 1.4, z], [0, 1, 0], c, c, c, [u0, v0], [u1, v0], [u1, v1]);
    }

    gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uModel"), false, Mat4.identity());
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uUnlit"), 1.0);
    gl.bindVertexArray(this.particleVAO);

    const arrays = [mb.positions, mb.normals, mb.colors, mb.uvs];
    arrays.forEach((arr, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBufs[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
    });

    gl.drawArrays(gl.TRIANGLES, 0, mb.positions.length / 3);
    gl.enable(gl.CULL_FACE);
  }

  endFrame() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    gl.useProgram(this.blitProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.uniform1i(gl.getUniformLocation(this.blitProg, "uFrame"), 0);
    gl.uniform2f(gl.getUniformLocation(this.blitProg, "uRes"), this.internalW, this.internalH);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uScanlines"), this.scanlines ? 1.0 : 0.0);

    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
