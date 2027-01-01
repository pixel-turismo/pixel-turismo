import { Mat4, Vec3 } from "./math.js?v=2";

export class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.uvs = [];
  }

  // Tile coordinates in 8x8 (2048x2048) power-of-two texture atlas
  static tileUV(tx, ty, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const sx = 0.125;
    const sy = 0.125;
    const padX = 0.003;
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

  // Sculpted low-poly performance wheel along X axis: beveled tire shoulders, recessed alloy barrel,
  // distinct 3D spokes, and visible inner brake rotor + colored brake caliper!
  addWheel(
    cx,
    cy,
    cz,
    radius,
    width,
    segs = 12,
    tireColor = [0.11, 0.11, 0.13],
    rimColor = [0.78, 0.80, 0.84],
    deepDish = false,
    caliperColor = [0.90, 0.16, 0.18],
    spokeCount = 5
  ) {
    const x0 = cx - width * 0.5;
    const x1 = cx + width * 0.5;
    const treadX0 = cx - width * 0.42;
    const treadX1 = cx + width * 0.42;
    const shoulderR = radius * 0.93;
    const rimR = radius * (deepDish ? 0.64 : 0.62);
    const innerLipR = rimR * 0.87;
    const discR = rimR * 0.72;
    const hubR = rimR * 0.25;
    const dishX1 = x1 - width * (deepDish ? 0.22 : 0.14);
    const dishX0 = x0 + width * (deepDish ? 0.22 : 0.14);
    const discX1 = dishX1 - width * 0.06;
    const discX0 = dishX0 + width * 0.06;
    const [u0, v0, u1, v1] = MeshBuilder.tileUV(2, 2);

    const sidewallCol = [tireColor[0] * 1.15, tireColor[1] * 1.15, tireColor[2] * 1.18];
    const barrelDark = [0.06, 0.07, 0.09];
    const lipCol = [
      Math.min(1, rimColor[0] * 1.08),
      Math.min(1, rimColor[1] * 1.08),
      Math.min(1, rimColor[2] * 1.08),
    ];
    const discCol = [0.58, 0.61, 0.67];
    const hubCol = [rimColor[0] * 0.82, rimColor[1] * 0.82, rimColor[2] * 0.85];

    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      const y00 = cy + c0 * radius, z00 = cz + s0 * radius;
      const y01 = cy + c1 * radius, z01 = cz + s1 * radius;
      const sy0 = cy + c0 * shoulderR, sz0 = cz + s0 * shoulderR;
      const sy1 = cy + c1 * shoulderR, sz1 = cz + s1 * shoulderR;
      const n = Vec3.norm([0, (c0 + c1) * 0.5, (s0 + s1) * 0.5]);

      // Center tread + beveled tire shoulders (strictly outward CCW winding: t × +X = +r!)
      this.addQuad([treadX0, y00, z00], [treadX0, y01, z01], [treadX1, y01, z01], [treadX1, y00, z00], tireColor, [3, 2], [0, 0, 1, 1], n);
      this.addQuad([treadX1, y00, z00], [treadX1, y01, z01], [x1, sy1, sz1], [x1, sy0, sz0], sidewallCol, [2, 2]);
      this.addQuad([x0, sy0, sz0], [x0, sy1, sz1], [treadX0, y01, z01], [treadX0, y00, z00], sidewallCol, [2, 2]);

      const ry0 = cy + c0 * rimR, rz0 = cz + s0 * rimR;
      const ry1 = cy + c1 * rimR, rz1 = cz + s1 * rimR;
      const ly0 = cy + c0 * innerLipR, lz0 = cz + s0 * innerLipR;
      const ly1 = cy + c1 * innerLipR, lz1 = cz + s1 * innerLipR;

      // Sidewalls (+X and -X)
      this.addQuad([x1, ry0, rz0], [x1, sy0, sz0], [x1, sy1, sz1], [x1, ry1, rz1], sidewallCol, [2, 2], [0, 0, 1, 1], [1, 0, 0]);
      this.addQuad([x0, sy0, sz0], [x0, ry0, rz0], [x0, ry1, rz1], [x0, sy1, sz1], sidewallCol, [2, 2], [0, 0, 1, 1], [-1, 0, 0]);

      // Outer metallic rim lip ring
      this.addQuad([x1, ly0, lz0], [x1, ry0, rz0], [x1, ry1, rz1], [x1, ly1, lz1], lipCol, [2, 2], [0, 0, 1, 1], [1, 0, 0]);
      this.addQuad([x0, ry0, rz0], [x0, ly0, lz0], [x0, ly1, lz1], [x0, ry1, rz1], lipCol, [2, 2], [0, 0, 1, 1], [-1, 0, 0]);

      // Recessed rim barrel wall (faces inward -r so visible looking into the wheel dish!)
      this.addQuad([dishX1, ly0, lz0], [x1, ly0, lz0], [x1, ly1, lz1], [dishX1, ly1, lz1], deepDish ? lipCol : barrelDark, [2, 2]);
      this.addQuad([x0, ly0, lz0], [dishX0, ly0, lz0], [dishX0, ly1, lz1], [x0, ly1, lz1], deepDish ? lipCol : barrelDark, [2, 2]);

      // Recessed dark wheel backing + metallic brake rotor + solid closed inner drum (zero see-through!)
      const dy0 = cy + c0 * discR, dz0 = cz + s0 * discR;
      const dy1 = cy + c1 * discR, dz1 = cz + s1 * discR;
      this.addQuad([discX1, dy0, dz0], [discX1, ly0, lz0], [discX1, ly1, lz1], [discX1, dy1, dz1], barrelDark, [2, 2], [0, 0, 1, 1], [1, 0, 0]);
      this.addQuad([discX0, ly0, lz0], [discX0, dy0, dz0], [discX0, dy1, dz1], [discX0, ly1, lz1], barrelDark, [2, 2], [0, 0, 1, 1], [-1, 0, 0]);
      this.addQuad([discX0, dy0, dz0], [discX0, dy1, dz1], [discX1, dy1, dz1], [discX1, dy0, dz0], barrelDark, [2, 2], [0, 0, 1, 1], n);
      this.addTri([discX1, cy, cz], [discX1, dy0, dz0], [discX1, dy1, dz1], [1, 0, 0], discCol, discCol, discCol, [u0, v0], [u1, v0], [u1, v1]);
      this.addTri([discX0, cy, cz], [discX0, dy1, dz1], [discX0, dy0, dz0], [-1, 0, 0], discCol, discCol, discCol, [u0, v0], [u1, v0], [u1, v1]);

      // Center hub cap
      const hy0 = cy + c0 * hubR, hz0 = cz + s0 * hubR;
      const hy1 = cy + c1 * hubR, hz1 = cz + s1 * hubR;
      this.addTri([dishX1 + 0.008, cy, cz], [dishX1 + 0.008, hy0, hz0], [dishX1 + 0.008, hy1, hz1], [1, 0, 0], hubCol, hubCol, hubCol, [u0, v0], [u1, v0], [u1, v1]);
      this.addTri([dishX0 - 0.008, cy, cz], [dishX0 - 0.008, hy1, hz1], [dishX0 - 0.008, hy0, hz0], [-1, 0, 0], hubCol, hubCol, hubCol, [u0, v0], [u1, v0], [u1, v1]);
    }

    // Distinct 3D Alloy Spokes proud of the brake disc
    const nSpokes = Math.max(4, Math.min(10, spokeCount || 5));
    const spokeThick = radius * (nSpokes >= 8 ? 0.075 : 0.105);
    const spokeDepth = width * 0.055;
    for (let k = 0; k < nSpokes; k++) {
      const a = (k / nSpokes) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const midR = (hubR + innerLipR) * 0.5;
      const spLen = innerLipR - hubR + 0.01;
      const upDir = [0, ca, sa];
      const tangDir = [0, -sa, ca];
      this.addOrientedBox([dishX1 + 0.004, cy + ca * midR, cz + sa * midR], [1, 0, 0], upDir, tangDir, spokeDepth, spLen, spokeThick, rimColor);
      this.addOrientedBox([dishX0 - 0.004, cy + ca * midR, cz + sa * midR], [1, 0, 0], upDir, tangDir, spokeDepth, spLen, spokeThick, rimColor);
    }

    // Visible 3D Brake Caliper tucked behind the spokes (adds instant mechanical realism!)
    if (caliperColor) {
      const calR = discR * 0.86;
      const calA = 0.72; // ~2 o'clock position
      const cyCal = cy + Math.cos(calA) * calR;
      const czCal = cz + Math.sin(calA) * calR;
      this.addBox(discX1 + 0.006, cyCal, czCal, width * 0.06, radius * 0.24, radius * 0.13, caliperColor);
      this.addBox(discX0 - 0.006, cyCal, czCal, width * 0.06, radius * 0.24, radius * 0.13, caliperColor);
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
  const width = 2048;
  const height = 2048;
  const tile = 256;
  const cvs = document.createElement("canvas");
  cvs.width = width;
  cvs.height = height;
  const ctx = cvs.getContext("2d");

  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const clampB = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);

  // Fast ImageData pixel filler (256x256 per tile in ~1ms)
  const putTileRGB = (tx, ty, fn) => {
    const img = ctx.createImageData(tile, tile);
    const data = img.data;
    let idx = 0;
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const rgb = fn(x, y, tile);
        data[idx++] = clampB(rgb[0]);
        data[idx++] = clampB(rgb[1]);
        data[idx++] = clampB(rgb[2]);
        data[idx++] = 255;
      }
    }
    ctx.putImageData(img, tx * tile, ty * tile);
  };

  // Alpha-aware RGBA tile filler (for FIA Catch Fencing translucent wire mesh!)
  const putTileRGBA = (tx, ty, fn) => {
    const img = ctx.createImageData(tile, tile);
    const data = img.data;
    let idx = 0;
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const rgba = fn(x, y, tile);
        data[idx++] = clampB(rgba[0]);
        data[idx++] = clampB(rgba[1]);
        data[idx++] = clampB(rgba[2]);
        data[idx++] = clampB(rgba[3]);
      }
    }
    ctx.putImageData(img, tx * tile, ty * tile);
  };

  // (0,0) High-Res Asphalt: fine aggregate grain, dual dark rubber racing lines, subtle micro-cracks & crisp edge lines
  putTileRGB(0, 0, (x, y) => {
    const n1 = hash(x, y);
    const n2 = hash(x >> 2, y >> 2);
    const n3 = hash(x >> 4, y >> 4);
    let v = 52 + n1 * 16 + n2 * 10 + n3 * 6;
    // Dual dark rubberized tire tracks (left & right wheel paths)
    const dL = Math.abs(x - 84);
    const dR = Math.abs(x - 172);
    const rubber = Math.exp(-(dL * dL) / 360) + Math.exp(-(dR * dR) / 360);
    v -= rubber * 17;
    // Subtle tar micro-crack vein
    const crackX = 128 + Math.sin(y * 0.09) * 28 + Math.cos(y * 0.23) * 8;
    if (Math.abs(x - crackX) < 1.2 && n2 > 0.35) v -= 18;
    // Crisp white painted track-edge boundary lines
    if (x < 10 || x > 245) {
      const wear = n1 * 18;
      return [226 - wear, 228 - wear, 232 - wear];
    }
    if (x >= 125 && x <= 130 && (y % 48) < 22) v += 12;
    return [v, v + 1, v + 4];
  });

  // Helper for realistic beveled F1 Kerbs with rubber scuff marks & weathering
  const makeKerb = (tx, ty, bandFn) => {
    putTileRGB(tx, ty, (x, y) => {
      const n = hash(x, y) * 12 + hash(x >> 2, y >> 2) * 8;
      const bevel = x < 14 || x > 241 ? -26 : x < 24 || x > 231 ? 10 : 0;
      const joint = y % 64 < 3 ? -32 : 0;
      const scuff = hash((x + y) >> 3, (y - x) >> 4) > 0.78 && x > 40 && x < 210 ? -24 : 0;
      const base = bandFn(x, y);
      return [base[0] - n + bevel + joint + scuff, base[1] - n + bevel + joint + scuff, base[2] - n + bevel + joint + scuff];
    });
  };

  // (1,0) Red & White F1 Kerb
  makeKerb(1, 0, (_x, y) => (Math.floor(y / 64) % 2 === 0 ? [222, 36, 38] : [242, 244, 246]));
  // (2,0) Blue & White Kerb
  makeKerb(2, 0, (_x, y) => (Math.floor(y / 64) % 2 === 0 ? [38, 98, 224] : [242, 244, 246]));

  // (3,0) High-Res Mowed Grass & Turf: realistic mowing stripes, organic blades & clover variation
  putTileRGB(3, 0, (x, y) => {
    const n1 = hash(x, y);
    const n2 = hash(x >> 2, y >> 2);
    const n3 = hash(x >> 4, y >> 4);
    const stripe = Math.floor(y / 64) % 2 === 0 ? 10 : -8;
    const patch = (n3 - 0.5) * 18;
    const g = Math.max(46, Math.min(188, 108 + stripe + patch + n1 * 18 + n2 * 14));
    return [g * 0.44 + n2 * 6, g, g * 0.34 + n1 * 5];
  });

  // (0,1) Start/Finish Checkered Line
  putTileRGB(0, 1, (x, y) => {
    const n = hash(x, y) * 14;
    if (y >= 80 && y <= 176) {
      const chk = (Math.floor(x / 32) + Math.floor(y / 32)) % 2 === 0;
      const v = chk ? 242 - n : 24 + n;
      return [v, v, v + 3];
    }
    const v = 54 + n + hash(x >> 2, y >> 2) * 8;
    return [v, v, v + 4];
  });

  // (1,1) Corrugated Armco / Barrier Stripes
  putTileRGB(1, 1, (x, y) => {
    const wave = Math.sin((y / 256) * Math.PI * 10) * 18;
    const n = hash(x, y) * 10;
    if (x % 128 < 6) return [72, 78, 86];
    if (y > 88 && y < 168) {
      const red = Math.floor(x / 64) % 2 === 0;
      return red ? [218 + wave - n, 44, 46] : [236 + wave - n, 238 + wave - n, 240 + wave - n];
    }
    const v = 148 + wave - n;
    return [v, v + 5, v + 12];
  });

  // (2,1) High-Density Grandstand Crowd & Stepped Seating (vivid F1/GT spectators + rails + shaded aisles)
  putTileRGB(2, 1, (x, y) => {
    const rowY = y % 28;
    if (rowY < 4) return [42, 48, 58]; // concrete step shadow riser
    if (rowY < 6) return [198, 204, 214]; // aluminum safety rail
    if (x % 128 < 7) return [64, 70, 82]; // concrete stairway aisle
    const sx = Math.floor(x / 7);
    const sy = Math.floor(y / 28);
    const h = hash(sx, sy);
    const h2 = hash(sx + 19, sy + 7);
    const n = hash(x, y) * 12;
    const isHead = rowY >= 8 && rowY <= 14 && (x % 7) >= 2 && (x % 7) <= 5;
    if (isHead) {
      if (h2 < 0.25) return [236 - n, 206 - n, 174 - n]; // sunlit skin / cap
      if (h2 < 0.45) return [196 - n, 148 - n, 112 - n];
      if (h2 < 0.65) return [224 - n, 52, 56]; // team cap
      if (h2 < 0.82) return [242 - n, 212 - n, 64];
      return [48, 52, 62];
    }
    if (rowY < 10) return [36, 42, 52]; // shaded seat gap
    if (h < 0.19) return [226 - n, 52, 58]; // Ferrari/racing red
    if (h < 0.36) return [240 - n, 198 - n, 52]; // Brazil/Renault yellow
    if (h < 0.52) return [54, 134 - n, 224]; // racing blue
    if (h < 0.66) return [234 - n, 238 - n, 244 - n]; // white shirt
    if (h < 0.78) return [42, 166 - n, 88]; // emerald green
    if (h < 0.89) return [238 - n, 128 - n, 46]; // papaya orange
    return [56, 62, 74];
  });

  // (3,1) Concrete Pit Wall / Architectural Panels with Lit Trim
  putTileRGB(3, 1, (x, y) => {
    if (y >= 28 && y <= 52 && (x % 128) >= 24 && (x % 128) <= 104) return [255, 232, 168];
    const seam = x % 64 < 3 || y % 64 < 3 ? -16 : 0;
    const n = hash(x, y) * 12 + hash(x >> 2, y >> 2) * 8;
    const v = 68 + n + seam;
    return [v, v + 4, v + 10];
  });

  // (0,2) Deep Mediterranean / Reservoir Water with Ripples
  putTileRGB(0, 2, (x, y) => {
    const wave = Math.sin(x * 0.08 + y * 0.05) * 14 + Math.cos(x * 0.16 - y * 0.12) * 8;
    const n = hash(x >> 1, y >> 1) * 10;
    return [18 + n, 90 + wave + n, 162 + wave + n];
  });

  // (1,2) Rich Multi-Tone Foliage Canopy
  putTileRGB(1, 2, (x, y) => {
    const n1 = hash(x, y);
    const n2 = hash(x >> 3, y >> 3);
    const leaf = (x ^ y) % 9 < 3 ? 14 : -8;
    return [30 + n1 * 24 + n2 * 16, 86 + n1 * 42 + n2 * 24 + leaf, 34 + n1 * 20];
  });

  // (2,2) Pure White (tinted by vertex color)
  putTileRGB(2, 2, () => [255, 255, 255]);

  // (3,2) Tire Tread / Carbon Weave
  putTileRGB(3, 2, (x, y) => {
    const chk = (Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0;
    const n = hash(x, y) * 10;
    const v = (chk ? 216 : 162) - n;
    return [v, v, v + 8];
  });

  // (0,3) High-Res Raked Gravel Trap (parallel raked furrows + multi-tone stone pebbles)
  putTileRGB(0, 3, (x, y) => {
    const n1 = hash(x, y);
    const n2 = hash(x >> 1, y >> 1);
    const rake = Math.sin(x * 0.35) * 14;
    const v = 166 + n1 * 34 + n2 * 18 + rake;
    return [v, v * 0.86, v * 0.63];
  });

  // (1,3) Sponsor Billboard A ("PIXEL TURISMO")
  putTileRGB(1, 3, (x, y) => {
    if (y < 20 || y > 235) return [226, 38, 48];
    if (y < 34 || y > 220) return [242, 246, 252];
    return x % 128 < 64 ? [18, 34, 68] : [24, 46, 92];
  });
  ctx.fillStyle = "#ffd15c";
  ctx.font = "900 52px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("PIXEL", 1 * tile + 128, 3 * tile + 108);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px monospace";
  ctx.fillText("TURISMO", 1 * tile + 128, 3 * tile + 178);

  // (2,3) Sponsor Billboard B ("APEX-98 // GT TURBO")
  putTileRGB(2, 3, (x, y) => {
    if (y < 22 || y > 232) return [255, 209, 92];
    return (x + y) % 64 < 32 ? [20, 25, 36] : [30, 38, 54];
  });
  ctx.fillStyle = "#38e4ff";
  ctx.font = "900 50px monospace";
  ctx.textAlign = "center";
  ctx.fillText("APEX-98", 2 * tile + 128, 3 * tile + 112);
  ctx.fillStyle = "#ff4752";
  ctx.font = "900 42px monospace";
  ctx.fillText("GT TURBO", 2 * tile + 128, 3 * tile + 180);

  // (3,3) Braking Distance Boards: 300 / 200 / 100
  putTileRGB(3, 3, () => [14, 18, 28]);
  const drawDistBand = (label, by, bh) => {
    const ox = 3 * tile;
    const oy = 3 * tile + by;
    ctx.fillStyle = "#d92b2b";
    ctx.fillRect(ox + 8, oy, tile - 16, bh);
    ctx.fillStyle = "#f4f7fb";
    ctx.fillRect(ox + 20, oy + 8, tile - 40, bh - 16);
    ctx.fillStyle = "#0e1526";
    ctx.font = "900 58px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, ox + 128, oy + bh * 0.5 + 3);
  };
  drawDistBand("300", 8, 72);
  drawDistBand("200", 92, 72);
  drawDistBand("100", 176, 72);

  // (0,4) Monza Italian Tricolore Kerb
  makeKerb(0, 4, (_x, y) => {
    const band = Math.floor((y * 3) / 256) % 3;
    return band === 0 ? [220, 38, 44] : band === 1 ? [242, 244, 246] : [30, 156, 74];
  });
  // (1,4) Silverstone British Kerb
  makeKerb(1, 4, (_x, y) => {
    const band = Math.floor((y * 3) / 256) % 3;
    return band === 0 ? [218, 40, 54] : band === 1 ? [242, 244, 248] : [30, 82, 182];
  });
  // (2,4) Spa-Francorchamps Belgian Kerb (Red / Gold / Black with crisp bevel & tire scuffs)
  makeKerb(2, 4, (_x, y) => {
    const band = Math.floor((y * 3) / 256) % 3;
    return band === 0 ? [226, 40, 40] : band === 1 ? [246, 200, 28] : [36, 38, 44];
  });

  // (3,4) Monaco Corrugated Galvanized Silver Armco Guardrail
  putTileRGB(3, 4, (x, y) => {
    if (x % 128 < 10) return [84, 91, 102];
    const wave = Math.sin((y / 256) * Math.PI * 10) * 26;
    const v = 176 + wave + hash(x, y) * 8;
    if (y > 104 && y < 152 && Math.floor(x / 64) % 2 === 0) {
      return [v + 25, v - 110, v - 125];
    }
    return [v, v + 3, v + 8];
  });

  // (0,5) High-Res Belle-Epoque Chalet / Casino & Hotel Facade (crisp windows, stone moldings & roof cornice)
  putTileRGB(0, 5, (x, y) => {
    if (y < 28) return [46, 118, 102]; // copper patina mansard roof cornice
    if (y < 42 || (y > 128 && y < 142)) return [214, 194, 148]; // carved stone molding
    const col = x % 64;
    const row = y < 128 ? y - 42 : y - 142;
    if (col >= 14 && col <= 48 && row >= 14 && row <= 64) {
      if (col <= 18 || col >= 44 || row <= 18 || row >= 60 || Math.abs(col - 31) < 2) return [238, 232, 218]; // white window frame
      const lit = hash(x >> 6, y >> 7) > 0.55;
      return lit ? [255, 224, 140] : [48, 44, 38];
    }
    const n = hash(x, y) * 8 + hash(x >> 2, y >> 2) * 6;
    return [234 - n, 218 - n, 184 - n];
  });

  // (1,5) High-Res Modern Glass-Steel Pit Building / Wing Facade
  putTileRGB(1, 5, (x, y) => {
    if (y < 26 || y % 64 < 6 || x % 64 < 6) return [220, 228, 238];
    const sheen = ((x + y) % 96) * 0.45;
    const n = hash(x >> 1, y >> 1) * 8;
    return [34 + sheen + n, 60 + sheen + n, 94 + sheen + n];
  });

  // (2,5) Monaco Rainier III Turquoise Swimming Pool
  putTileRGB(2, 5, (x, y) => {
    if (x < 12 || x > 243 || y < 12 || y > 243) return [238, 244, 250];
    if (x % 48 >= 22 && x % 48 <= 26 && y > 24 && y < 232) return [24, 88, 136];
    const rip = Math.sin(x * 0.12 + y * 0.10) * 14;
    return [28 + Math.max(0, rip), 190 + rip, 228 + Math.min(24, rip)];
  });

  // (3,5) Monza 1955 Ribbed Concrete Banking
  putTileRGB(3, 5, (x, y) => {
    if (x % 64 < 4 || y % 84 < 4) return [100, 104, 110];
    const n = hash(x, y) * 16 + hash(x >> 2, y >> 2) * 10;
    const moss = y > 200 ? 14 : 0;
    return [154 + n - moss, 156 + n, 150 + n - moss];
  });

  // (0,6) Macau Yellow & Black Striped Armco Guardrail
  putTileRGB(0, 6, (x, y) => {
    if (x % 128 < 8) return [34, 38, 46];
    const stripe = Math.floor((x + Math.floor(y * 0.35)) / 56) % 2 === 0;
    const wave = Math.sin((y / 256) * Math.PI * 10) * 16;
    const n = hash(x, y) * 8;
    if (stripe) return [240 + wave - n, 192 + wave - n, 24];
    const k = 28 + wave * 0.5 + n;
    return [k, k + 2, k + 5];
  });

  // (1,6) Macau Green & White Street Kerb
  makeKerb(1, 6, (_x, y) => (Math.floor(y / 64) % 2 === 0 ? [26, 154, 80] : [242, 244, 246]));

  // (2,6) Macau Golden Casino & Harbour High-Rise Glass Facade
  putTileRGB(2, 6, (x, y) => {
    if (y < 22 || x % 64 < 6 || y % 48 < 6) return [202, 152, 42];
    const glow = hash(x >> 6, y >> 5) > 0.72 ? 36 : 0;
    const sheen = ((x + y) % 80) * 0.45;
    return [158 + sheen + glow, 118 + sheen + glow * 0.7, 34 + sheen * 0.5];
  });

  // (3,6) Macau Portuguese Colonial Yellow/White Arcaded Facade
  putTileRGB(3, 6, (x, y) => {
    if (y < 26) return [184, 68, 52];
    if (y < 40 || (y > 128 && y < 142)) return [244, 240, 228];
    const cx = x % 64;
    const ry = y < 128 ? y - 40 : y - 142;
    if (cx >= 16 && cx <= 48 && ry >= 14 && ry <= 64) {
      if (cx <= 20 || cx >= 44) return [244, 240, 228];
      return ry % 8 < 2 ? [30, 68, 50] : [42, 92, 68]; // detailed green louvered shutters
    }
    const n = hash(x, y) * 8;
    return [238 - n, 208 - n, 118 - n];
  });

  // (0,7) Concrete Runway / Paddock Access Road
  putTileRGB(0, 7, (x, y) => {
    const n = hash(x, y) * 14 + hash(x >> 2, y >> 2) * 8;
    if (x >= 120 && x <= 136 && (y % 80) < 40) return [224, 230, 236];
    if (x % 128 < 4 || y % 128 < 4) return [96 + n, 100 + n, 104 + n];
    const v = 124 + n;
    return [v, v + 2, v + 5];
  });

  // (1,7) Monaco Pastel Riviera Terracotta Apartment Facade
  putTileRGB(1, 7, (x, y) => {
    if (y < 22) return [168, 76, 56];
    if (y % 64 < 8) return [242, 235, 224]; // white stone balcony rail
    const cx = x % 64;
    const ry = y % 64;
    if (cx >= 16 && cx <= 48 && ry >= 18 && ry <= 52) {
      return hash(x >> 6, y >> 6) > 0.65 ? [255, 230, 166] : [56, 68, 84];
    }
    const n = hash(x, y) * 10;
    return [226 - n, 154 - n, 126 - n];
  });

  // (2,7) Classic F1 Timing Tower Dark LED Scoreboard
  putTileRGB(2, 7, (x, y) => {
    if (x < 14 || x > 241 || y < 12 || y > 243) return [34, 41, 54];
    const row = Math.floor((y - 16) / 32);
    const ry = (y - 16) % 32;
    if (ry < 6 || ry > 24) return [13, 18, 28];
    if (x >= 28 && x <= 56) return row === 0 ? [255, 209, 92] : [255, 255, 255];
    if (x >= 72 && x <= 176) return row === 0 ? [255, 76, 84] : row % 2 === 0 ? [56, 228, 255] : [216, 230, 248];
    if (x >= 188 && x <= 228) return row < 2 ? [66, 245, 144] : [255, 209, 92];
    return [16, 24, 40];
  });

  // (3,7) White Arched Hangar / Pit Garage Corrugated Metal Siding
  putTileRGB(3, 7, (x, y) => {
    const rib = Math.sin((x / 256) * Math.PI * 32) * 14;
    const seam = y % 80 < 4 ? -20 : 0;
    const n = hash(x, y) * 6;
    const v = 224 + rib + seam - n;
    return [v, v + 2, v + 5];
  });

  // (4,0) Interlagos Brazilian Tricolore Kerb (Green / Yellow / White with bevels & rubber scuffs!)
  makeKerb(4, 0, (_x, y) => {
    const band = Math.floor((y * 3) / 256) % 3;
    return band === 0 ? [28, 156, 68] : band === 1 ? [246, 206, 36] : [244, 246, 248];
  });

  // (4,1) FIA Translucent Steel Catch Fencing (Crisp chain-link wire mesh + horizontal cables + steel posts)
  putTileRGBA(4, 1, (x, y) => {
    // Top overhanging steel tension rail & bottom attachment rail
    if (y < 10 || y > 246) return [132, 140, 152, 230];
    // Horizontal high-tensile steel catch cables
    if (y % 52 < 4) return [92, 98, 110, 195];
    // Vertical galvanized fence posts at tile edges & center
    if (x < 7 || x > 248 || (x >= 124 && x <= 131)) return [142, 150, 162, 240];
    // Fine diagonal chain-link steel wire diamond mesh (clean transparent openings!)
    const d1 = (x + y) % 16;
    const d2 = (x - y + 512) % 16;
    if (d1 < 2 || d2 < 2) {
      const glint = ((x * 3 + y) % 19) < 4 ? 26 : 0;
      return [116 + glint, 124 + glint, 136 + glint, 142];
    }
    return [90, 98, 110, 14];
  });

  // (4,2) Galvanized Steel Double-Beam Armco Guardrail (Clean silver metallic rail matching reference image!)
  putTileRGB(4, 2, (x, y) => {
    if (x % 128 < 8) return [74, 80, 90];
    const wave = Math.sin((y / 256) * Math.PI * 10) * 28;
    const n = hash(x, y) * 8;
    const v = 162 + wave - n;
    if (y < 24 || y > 232) return [102, 108, 118];
    return [v, v + 4, v + 10];
  });

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 6);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso =
    gl.getExtension("EXT_texture_filter_anisotropic") ||
    gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  if (aniso) {
    const maxAniso = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 8;
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, maxAniso));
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
out vec3 vWorldPos;
out float vViewDist;
out vec3 vLocalPos;
out vec4 vLightPos0;
out vec4 vLightPos1;

uniform mat4 uLightVP0;
uniform mat4 uLightVP1;
uniform float uFxShadows;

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
  vWorldPos = worldPos.xyz;
  vViewDist = viewDist;
  vLocalPos = aPos;
  if (uFxShadows > 0.5) {
    vLightPos0 = uLightVP0 * worldPos;
    vLightPos1 = uLightVP1 * worldPos;
  } else {
    vLightPos0 = vec4(0.0);
    vLightPos1 = vec4(0.0);
  }
}
`;

const SHADOW_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
uniform mat4 uLightVP;
uniform mat4 uModel;
void main() {
  gl_Position = uLightVP * uModel * vec4(aPos, 1.0);
}
`;

const SHADOW_FS = `#version 300 es
precision highp float;
void main() {
}
`;

const SCENE_FS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in vec2 vUV;
in vec3 vWorldPos;
in float vViewDist;
in vec3 vLocalPos;
in vec4 vLightPos0;
in vec4 vLightPos1;

uniform sampler2D uAtlas;
uniform sampler2D uShadowMap0;
uniform sampler2D uShadowMap1;
uniform vec3 uSunDir;
uniform vec3 uCamPos;
uniform float uTime;
uniform vec3 uFogColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uGroundColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uDither;
uniform float uUnlit;
uniform float uIsCar;
uniform float uIsPlayerCar;
uniform float uFxClearcoat;
uniform float uFxEnvRefl;
uniform float uFxWaterRefl;
uniform float uFxShadows;
uniform float uMeshAlpha;
uniform float uGhostTint;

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

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 sampleProceduralEnv(vec3 R, vec3 sunDir) {
  float ry = clamp(R.y, -1.0, 1.0);
  vec3 skyEnv = ry >= 0.0
    ? mix(uSkyHorizon, uSkyTop, pow(ry, 0.58))
    : mix(uSkyHorizon * 0.68, uGroundColor * 0.85, pow(-ry, 0.45));
  float horizonBand = exp(-abs(ry) * 9.0) * 0.24;
  float sunGlint = pow(max(dot(R, sunDir), 0.0), 48.0) * 1.15;
  vec3 sunTint = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.72, 0.45), clamp(1.0 - sunDir.y * 1.8, 0.0, 1.0));
  return skyEnv + uSkyHorizon * horizonBand + sunTint * sunGlint;
}

float sampleShadowCascade(sampler2D shadowMap, vec4 lp, float bias) {
  vec3 proj = lp.xyz / max(0.0001, lp.w);
  proj = proj * 0.5 + 0.5;
  if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.999 || proj.z < 0.0) {
    return -1.0;
  }
  float texel = 1.0 / 512.0;
  float sum = 0.0;
  float d0 = texture(shadowMap, proj.xy + vec2(-texel, -texel) * 0.75).r;
  float d1 = texture(shadowMap, proj.xy + vec2( texel, -texel) * 0.75).r;
  float d2 = texture(shadowMap, proj.xy + vec2(-texel,  texel) * 0.75).r;
  float d3 = texture(shadowMap, proj.xy + vec2( texel,  texel) * 0.75).r;
  sum += (proj.z - bias <= d0) ? 1.0 : 0.0;
  sum += (proj.z - bias <= d1) ? 1.0 : 0.0;
  sum += (proj.z - bias <= d2) ? 1.0 : 0.0;
  sum += (proj.z - bias <= d3) ? 1.0 : 0.0;
  return sum * 0.25;
}

void main() {
  vec4 tex = texture(uAtlas, vUV);
  vec3 base = tex.rgb * vColor;

  // PBR-inspired surface shading: micro-bump relief + animated water wave ripples + GGX-style specular + Fresnel sky rim
  vec3 N = normalize(vNormal);
  float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 bumpGrad = vec3(dFdx(luma), 0.0, dFdy(luma)) * 0.42;

  // Detect azure harbor/reservoir water surface ONLY at true water elevation (y <= -0.45)
  // AND genuine blue water hue so neutral asphalt/gravel NEVER triggers water wave reflections!
  float blueExcess = base.b - max(base.r, base.g * 0.96);
  float isWater = clamp(blueExcess * 6.0, 0.0, 1.0) * step(0.08, blueExcess) * step(0.85, N.y) * step(vWorldPos.y, -0.45);
  if (isWater > 0.15) {
    float w1 = sin(vWorldPos.x * 0.28 + uTime * 1.9 + vWorldPos.z * 0.17);
    float w2 = cos(vWorldPos.z * 0.34 - uTime * 1.45 + vWorldPos.x * 0.13);
    bumpGrad += vec3(w1 * 0.11, 0.0, w2 * 0.11) * isWater;
    if (uFxWaterRefl > 0.5) {
      float w3 = sin((vWorldPos.x - vWorldPos.z) * 0.72 + uTime * 3.1);
      float w4 = cos((vWorldPos.x * 0.61 + vWorldPos.z * 0.83) - uTime * 2.4);
      bumpGrad += vec3((w1 * 0.08 + w3 * 0.065), 0.0, (w2 * 0.08 + w4 * 0.065)) * isWater;
    }
  }
  vec3 Nb = normalize(N - bumpGrad);

  vec3 L = normalize(uSunDir);
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 H = normalize(L + V);

  float ndotl = max(dot(Nb, L), 0.0);
  float ndotv = max(dot(Nb, V), 0.0);
  float ndoth = max(dot(Nb, H), 0.0);
  float hemi = 0.5 + 0.5 * Nb.y;

  // 2-Cascade Shadow Map (CSM) lookup when enabled
  float shadowVis = 1.0;
  if (uFxShadows > 0.5 && uUnlit < 0.5) {
    float bias0 = max(0.0032, 0.0090 * (1.0 - ndotl));
    float bias1 = max(0.0052, 0.0145 * (1.0 - ndotl));
    float s0 = sampleShadowCascade(uShadowMap0, vLightPos0, bias0);
    if (s0 >= 0.0) {
      shadowVis = s0;
    } else {
      float s1 = sampleShadowCascade(uShadowMap1, vLightPos1, bias1);
      if (s1 >= 0.0) shadowVis = s1;
    }
    // Fade shadow gracefully into distant fog; keep shadow floor readable on twilight asphalt
    float shadowFade = 1.0 - smoothstep(95.0, 145.0, vViewDist);
    shadowVis = mix(1.0, mix(0.64, 1.0, shadowVis), shadowFade);
  }

  // Roughness estimate: green foliage/grass stays matte, while water, asphalt, glass & car paint catch crisp sunlit sheen
  float isGreen = clamp((base.g - max(base.r, base.b)) * 3.2, 0.0, 1.0);
  float gloss = mix((1.0 - isGreen * 0.85) * (0.28 + 0.48 * luma), 0.92, isWater);
  float specPow = mix(10.0, 72.0, gloss);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.0);
  float spec = pow(ndoth, specPow) * (0.14 + 0.36 * gloss) * (0.4 + 0.6 * fresnel) * step(0.02, ndotl);

  vec3 skyAmb = max(uFogColor * 0.82, vec3(0.32, 0.33, 0.38));
  vec3 ambient = mix(vec3(0.31, 0.33, 0.36), skyAmb, hemi);
  vec3 direct = vec3(1.05, 1.01, 0.95) * (ndotl * 0.72 * shadowVis);
  vec3 rimSky = uFogColor * (fresnel * 0.11 * hemi);
  vec3 shaded = base * (ambient * 0.82 + direct) + vec3(1.0, 0.98, 0.92) * (spec * shadowVis) + rimSky;

  // Advanced FX: Clearcoat + Metallic Flake & Simplified Environment Reflections on Car Bodies / Glass
  if (uIsCar > 0.5 && uUnlit < 0.5) {
    float baseLuma = dot(base, vec3(0.299, 0.587, 0.114));
    float maxC = max(base.r, max(base.g, base.b));
    float minC = min(base.r, min(base.g, base.b));
    float sat = maxC - minC;
    float isGlass = step(0.032, base.b - base.r) * (1.0 - smoothstep(0.16, 0.25, baseLuma));
    float isPaint = (1.0 - isGlass) * smoothstep(0.11, 0.22, baseLuma + sat * 0.55);

    if (uFxClearcoat > 0.5) {
      // Dual-lobe clearcoat lacquer + subtle fine metallic micro-flake (attenuated in close-up showroom so paint stays spotless)
      float coatSpec = pow(ndoth, 136.0) * (0.52 + 0.50 * fresnel) * step(0.02, ndotl) * shadowVis;
      float broadMetallic = pow(ndoth, 24.0) * 0.16 * (0.5 + 0.5 * sat) * step(0.02, ndotl) * shadowVis;
      float showroomFade = smoothstep(5.5, 13.0, vViewDist);
      vec3 flakeCell = floor(vLocalPos * 72.0);
      float fh = hash31(flakeCell);
      float flakeMask = smoothstep(0.92, 0.996, fh) * isPaint * showroomFade;
      float flakeSparkle = flakeMask * pow(ndoth, 48.0) * (0.45 + 0.55 * ndotv) * shadowVis;
      vec3 coatTint = mix(vec3(1.0, 0.99, 0.96), base * 1.25 + vec3(0.15), 0.25);
      shaded += vec3(1.0, 0.99, 0.97) * coatSpec * (0.60 * isPaint + 0.92 * isGlass);
      shaded += coatTint * (broadMetallic * isPaint + flakeSparkle * 0.12);
    }

    if (uFxEnvRefl > 0.5) {
      vec3 R = reflect(-V, Nb);
      vec3 env = sampleProceduralEnv(R, L);
      float reflWeight = isGlass > 0.5
        ? (0.22 + 0.58 * fresnel)
        : (isPaint * (0.06 + 0.34 * fresnel));
      shaded = mix(shaded, env * mix(vec3(1.0), base * 0.6 + vec3(0.55), isPaint * 0.35), clamp(reflWeight, 0.0, 0.82));
    }
  }

  // Advanced FX: Water Reflections & Harbor Shimmer (Macau Reservoir, Abu Dhabi Yas Marina, Monaco Port Hercule)
  if (uFxWaterRefl > 0.5 && isWater > 0.15 && uUnlit < 0.5) {
    vec3 Rw = reflect(-V, Nb);
    vec3 waterEnv = sampleProceduralEnv(Rw, L);
    // Twilight/night marina architectural glow reflection on water
    float twilightFactor = clamp((0.36 - uSkyTop.b) * 3.0, 0.0, 1.0);
    float marinaPattern = 0.5 + 0.5 * sin(vWorldPos.x * 0.14 + vWorldPos.z * 0.11);
    vec3 marinaGlow = mix(vec3(0.20, 0.72, 1.0), vec3(1.0, 0.62, 0.26), marinaPattern) * (0.28 * twilightFactor * (1.0 - abs(Rw.y)));
    float waterFresnel = clamp(0.14 + 0.72 * fresnel, 0.0, 0.86);
    float sunSparkle = pow(max(dot(Rw, L), 0.0), 96.0) * 1.1 * shadowVis;
    vec3 deepWater = base * 0.62;
    vec3 waterCol = mix(deepWater, waterEnv + marinaGlow, waterFresnel) + vec3(1.0, 0.94, 0.82) * sunSparkle;
    shaded = mix(shaded, waterCol, isWater);
  }

  vec3 lit = mix(shaded, base, uUnlit);

  float fogD = max(0.0, vViewDist - uFogStart * 0.42);
  float fogDensity = 1.62 / max(60.0, uFogEnd - uFogStart * 0.42);
  float fog = 1.0 - exp(-(fogD * fogDensity) * (fogD * fogDensity));
  vec3 col = mix(lit, uFogColor, clamp(fog, 0.0, 1.0));

  if (uDither > 0.5) {
    float d = (bayer4(gl_FragCoord.xy) - 0.5) / 28.0;
    col = clamp(floor((col + d) * 31.0 + 0.5) / 31.0, 0.0, 1.0);
  }

  if (uGhostTint > 0.5) {
    float gRim = pow(1.0 - max(dot(Nb, V), 0.0), 1.65);
    vec3 ghostGlow = mix(vec3(0.08, 0.72, 1.0), vec3(0.62, 0.98, 1.0), gRim * 0.85 + 0.15);
    col = mix(col, ghostGlow, 0.78) + vec3(0.02, 0.22, 0.34) * gRim;
  }

  float outAlpha = uMeshAlpha < 0.999 ? (uMeshAlpha * tex.a) : (uIsPlayerCar > 0.5 ? 1.0 : 0.0);
  if (uMeshAlpha < 0.999 && outAlpha < 0.03) discard;
  outColor = vec4(col, outAlpha);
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
uniform float uTime;
uniform float uFxMotionBlur;
uniform float uSpeedBlur;
uniform float uHorizonY;
uniform float uFxGodRays;
uniform vec2 uSunScreenPos;
uniform float uSunVisible;
uniform vec3 uSunColor;
out vec4 outColor;

void main() {
  vec2 uv = vUV;
  vec2 uvMargin = 1.5 / max(uRes, vec2(1.0));
  vec2 edgeDist = min(uv, 1.0 - uv);
  float edgeFade = smoothstep(0.0, 0.045, min(edgeDist.x, edgeDist.y));
  vec4 center = texture(uFrame, uv);

  vec3 col = center.rgb;

  // 1. Per-Object Speed Motion Blur (player car stays 100% razor-sharp via alpha == 1.0 mask!)
  if (uFxMotionBlur > 0.5 && uSpeedBlur > 0.01 && center.a < 0.5) {
    vec2 vanish = vec2(0.5, clamp(uHorizonY, 0.25, 0.72));
    vec2 radial = uv - vanish;
    float dist = length(radial);
    vec2 dir = radial * (uSpeedBlur * 0.018 * smoothstep(0.08, 0.65, dist) * edgeFade);
    vec3 acc = col;
    float weightSum = 1.0;
    for (int i = 1; i <= 5; i++) {
      float fi = float(i) / 5.0;
      vec2 suv = clamp(uv - dir * fi, uvMargin, 1.0 - uvMargin);
      vec4 tap = texture(uFrame, suv);
      // Reject player car pixels so the sharp car silhouette never bleeds a halo into the track
      float w = (1.0 - fi * 0.55) * (1.0 - tap.a);
      acc += tap.rgb * w;
      weightSum += w;
    }
    col = acc / max(0.001, weightSum);
  }

  // 3. Lightweight Screen-Space God Rays (twilight & low-angle sunlight shafts)
  if (uFxGodRays > 0.5 && uSunVisible > 0.01) {
    vec2 delta = (uv - uSunScreenPos) * (0.45 / 8.0);
    vec2 suv = uv;
    float illumDecay = 1.0;
    float rays = 0.0;
    for (int i = 0; i < 8; i++) {
      suv -= delta;
      vec2 csuv = clamp(suv, uvMargin, 1.0 - uvMargin);
      vec4 tap = texture(uFrame, csuv);
      float lum = dot(tap.rgb, vec3(0.299, 0.587, 0.114));
      // Only bright sky/horizon pixels emit sun shafts; solid objects & player car occlude them
      float skyMask = smoothstep(0.46, 0.92, lum) * (1.0 - tap.a);
      rays += skyMask * illumDecay;
      illumDecay *= 0.84;
    }
    float sunDist = length((uv - uSunScreenPos) * vec2(1.2, 1.0));
    float radialAtten = exp(-sunDist * 1.45);
    col += uSunColor * (rays * 0.056 * uSunVisible * (0.35 + 0.65 * radialAtten));
  }

  if (uScanlines > 0.5) {
    float line = sin(vUV.y * uRes.y * 3.14159265 * 2.0);
    col *= 1.0 - 0.13 * (0.5 + 0.5 * line);
  }
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const PARTICLE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in vec2 aQuadUV;
layout(location = 3) in float aAlpha;

uniform mat4 uProj;
uniform mat4 uView;

out vec3 vColor;
out vec2 vQuadUV;
out float vAlpha;

void main() {
  gl_Position = uProj * uView * vec4(aPos, 1.0);
  vColor = aColor;
  vQuadUV = aQuadUV;
  vAlpha = aAlpha;
}
`;

const PARTICLE_FS = `#version 300 es
precision mediump float;
in vec3 vColor;
in vec2 vQuadUV;
in float vAlpha;
out vec4 outColor;

void main() {
  vec2 d = vQuadUV * 2.0 - 1.0;
  float r = length(d);
  if (r >= 1.0) discard;
  float soft = smoothstep(1.0, 0.18, r);
  float a = soft * soft * vAlpha;
  if (a <= 0.01) discard;
  outColor = vec4(vColor, a);
}
`;

const SKY_FS = `#version 300 es
precision mediump float;
in vec2 vUV;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uGroundColor;
uniform vec3 uCamFwd;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uTime;
out vec4 outColor;

float skyHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float skyHash3(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
}

float skyNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), u.x),
    mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float skyFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * skyNoise(p);
    p = p * 2.08 + vec2(11.3, 5.7);
    a *= 0.48;
  }
  return v;
}

void main() {
  // Exact 3D world-space view ray for this pixel (zero camera-lock, zero +-PI seam!)
  vec2 ndc = vUV * 2.0 - 1.0;
  vec3 ray = normalize(
    uCamFwd +
    uCamRight * (ndc.x * uTanHalfFov * uAspect) +
    uCamUp * (ndc.y * uTanHalfFov)
  );
  float elev = ray.y;
  vec3 col;
  if (elev >= 0.0) {
    float t = clamp(elev, 0.0, 1.0);
    col = mix(uSkyHorizon, uSkyTop, pow(t, 0.62));
    // Soft atmospheric horizon scattering band
    col += uSkyHorizon * (exp(-t * 10.5) * 0.14);

    // Detect daytime vs twilight/night automatically from sky palette
    float dayness = smoothstep(0.24, 0.48, uSkyTop.b + uSkyHorizon.g * 0.35);
    if (dayness > 0.02) {
      // True world-space flat cloud layer above the circuit (exact 3D angular lock with trees/buildings!)
      vec2 cloudUV = (ray.xz / (elev + 0.16)) * 1.15;
      cloudUV += vec2(uTime * 0.004, uTime * 0.0018);
      float c1 = skyFbm(cloudUV * vec2(0.85, 0.72));
      float c2 = skyFbm(cloudUV * vec2(1.95, 1.65) + vec2(3.7, -1.9));
      float cloud = smoothstep(0.49, 0.79, c1 * 0.72 + c2 * 0.28);
      float bandFade = smoothstep(0.025, 0.16, elev) * (1.0 - smoothstep(0.72, 0.99, elev));
      vec3 cloudCol = mix(uSkyHorizon * 0.96 + vec3(0.12), vec3(0.96, 0.98, 1.0), smoothstep(0.04, 0.40, elev));
      col = mix(col, cloudCol, cloud * bandFade * 0.60 * dayness);
    }
    if (dayness < 0.85) {
      // World-locked 3D stars for twilight / Vegas night sky
      vec3 starCell = floor(ray * 165.0);
      float st = skyHash3(starCell);
      float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + st * 40.0);
      float starMask = step(0.993, st) * smoothstep(0.08, 0.35, elev) * (1.0 - dayness);
      col += vec3(0.88, 0.92, 1.0) * starMask * twinkle * 0.78;
    }
  } else {
    float t = clamp(-elev, 0.0, 1.0);
    col = mix(uSkyHorizon * 0.85, uGroundColor, pow(t, 0.45));
  }
  outColor = vec4(col, 0.0);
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
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("WebGL2 is required");
    this.gl = gl;

    this.baseW = 640;
    this.baseH = 400;
    this.internalW = 640;
    this.internalH = 400;
    this.ps1Snap = true;
    this.dither = true;
    this.scanlines = true;

    // Advanced Visual FX flags (all OFF by default to preserve 100% classic PS1 look & 120 FPS performance)
    this.fxClearcoat = false;
    this.fxEnvRefl = false;
    this.fxMotionBlur = false;
    this.fxWaterRefl = false;
    this.fxGodRays = false;
    this.fxShadows = false;

    this.shadowMapSize = 512;
    this.lightVP = [Mat4.identity(), Mat4.identity()];
    this._shadowReady = false;
    this.lastHorizonY = 0.5;
    this.lastTimeSec = 0;

    this.sceneProg = linkProgram(gl, SCENE_VS, SCENE_FS);
    this.shadowProg = linkProgram(gl, SHADOW_VS, SHADOW_FS);
    this.particleProg = linkProgram(gl, PARTICLE_VS, PARTICLE_FS);
    this.blitProg = linkProgram(gl, BLIT_VS, BLIT_FS);
    this.skyProg = linkProgram(gl, BLIT_VS, SKY_FS);

    this.atlas = createAtlasTexture(gl);
    this.emptyVAO = gl.createVertexArray();

    // Dynamic soft-billboard particle mesh buffer (pos3, color3, quadUV2, alpha1)
    this.particleVAO = gl.createVertexArray();
    gl.bindVertexArray(this.particleVAO);
    this.particleBufs = [0, 1, 2, 3].map(() => gl.createBuffer());
    const sizes = [3, 3, 2, 1];
    this.particleBufs.forEach((b, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, sizes[i], gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);

    this._initFBO();
    this._initShadowFBOs();
  }

  _initShadowFBOs() {
    const gl = this.gl;
    const sz = this.shadowMapSize;
    this.shadowFBOs = [];
    this.shadowTexs = [];
    for (let i = 0; i < 2; i++) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, sz, sz, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers?.([gl.NONE]);
      gl.readBuffer?.(gl.NONE);
      this.shadowFBOs.push(fbo);
      this.shadowTexs.push(tex);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  computeCascadeLightVP(sunDir, center, halfExtent, depthRange = 220) {
    const L = Vec3.norm(sunDir || [0.5, 0.85, 0.3]);
    const up = Math.abs(L[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
    const lightEye = Vec3.add(center, Vec3.scale(L, depthRange * 0.5));
    const view = Mat4.lookAt(lightEye, center, up);

    // Snap light-space center to shadow texel grid to eliminate shadow edge shimmering
    const texelWorld = (halfExtent * 2) / this.shadowMapSize;
    const lx = view[0] * center[0] + view[4] * center[1] + view[8] * center[2] + view[12];
    const ly = view[1] * center[0] + view[5] * center[1] + view[9] * center[2] + view[13];
    const snapX = Math.floor(lx / texelWorld) * texelWorld - lx;
    const snapY = Math.floor(ly / texelWorld) * texelWorld - ly;

    const proj = Mat4.ortho(
      -halfExtent + snapX,
      halfExtent + snapX,
      -halfExtent + snapY,
      halfExtent + snapY,
      1.0,
      depthRange
    );
    return Mat4.multiply(proj, view);
  }

  beginShadowPass(cascadeIdx, lightVP) {
    const gl = this.gl;
    this.lightVP[cascadeIdx] = lightVP;
    this._shadowReady = true;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFBOs[cascadeIdx]);
    gl.viewport(0, 0, this.shadowMapSize, this.shadowMapSize);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.shadowProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.shadowProg, "uLightVP"), false, lightVP);
  }

  drawShadowMesh(mesh, modelMatrix = null) {
    if (!mesh || mesh.vertexCount === 0) return;
    const gl = this.gl;
    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.shadowProg, "uModel"),
      false,
      modelMatrix || Mat4.identity()
    );
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.vertexCount);
  }

  endShadowPass() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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

    const isHD = (this.baseW || 640) >= 1280;
    const filterMode = isHD ? gl.LINEAR : gl.NEAREST;

    this.fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.internalW, this.internalH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filterMode);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filterMode);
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

    // In 1080p HD mode, match the FBO 1:1 to canvas pixels (capped at 2560px) to avoid fractional nearest-neighbor pixel shimmer.
    // In retro modes (320x200..640x400), preserve square retro pixel density matched to viewport aspect.
    let targetW, targetH;
    if ((this.baseW || 640) >= 1280) {
      const maxDim = Math.max(w, h);
      const scale = maxDim > 2560 ? 2560 / maxDim : 1;
      targetW = Math.max(320, Math.round(w * scale));
      targetH = Math.max(200, Math.round(h * scale));
    } else {
      const aspect = Math.max(0.4, Math.min(2.2, cw / ch));
      const budget = (this.baseW || 640) * (this.baseH || 400);
      targetW = Math.min(w, Math.max(220, Math.round(Math.sqrt(budget * aspect))));
      targetH = Math.min(h, Math.max(200, Math.round(Math.sqrt(budget / aspect))));
    }
    if (Math.abs(targetW - this.internalW) >= 2 || Math.abs(targetH - this.internalH) >= 2) {
      this.internalW = targetW;
      this.internalH = targetH;
      this._initFBO();
    }
  }

  beginFrame(theme, cameraEye, cameraTarget, fovDeg = 62, timeSec = 0, nearPlane = 0.28) {
    const gl = this.gl;
    this.resizeCanvas();

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.internalW, this.internalH);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    // Draw sky backdrop using exact 3D camera basis vectors (100% world-space locked clouds & stars!)
    const aspect = (this.canvas.width / Math.max(1, this.canvas.height)) || (this.internalW / this.internalH);
    const effectiveFov = aspect < 1.0 ? Math.min(82, fovDeg + (1.0 - aspect) * 26) : fovDeg;
    const tanHalfFov = Math.tan(((effectiveFov * Math.PI) / 180) * 0.5);

    const dir = Vec3.norm(Vec3.sub(cameraTarget, cameraEye));
    const camRight = Vec3.norm(Vec3.cross(dir, [0, 1, 0]));
    const camUp = Vec3.norm(Vec3.cross(camRight, dir));
    const horizonY = Math.max(0.15, Math.min(0.85, 0.5 - (dir[1] / Math.max(0.1, tanHalfFov)) * 0.5));
    this.lastHorizonY = horizonY;
    this.lastTimeSec = timeSec || 0;

    gl.useProgram(this.skyProg);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uSkyTop"), theme.skyTop);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uSkyHorizon"), theme.skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uGroundColor"), theme.groundColor);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uCamFwd"), dir);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uCamRight"), camRight);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, "uCamUp"), camUp);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, "uTanHalfFov"), tanHalfFov);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, "uAspect"), aspect);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, "uTime"), this.lastTimeSec);
    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    const zNear = Math.max(0.06, Math.min(0.5, Number.isFinite(nearPlane) ? nearPlane : 0.28));
    this.proj = Mat4.perspective((effectiveFov * Math.PI) / 180, aspect, zNear, 1600.0);
    this.view = Mat4.lookAt(cameraEye, cameraTarget, [0, 1, 0]);

    const shadowsActive = this.fxShadows && this._shadowReady;
    gl.useProgram(this.sceneProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uProj"), false, this.proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uView"), false, this.view);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uLightVP0"), false, this.lightVP[0]);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.sceneProg, "uLightVP1"), false, this.lightVP[1]);
    gl.uniform2f(
      gl.getUniformLocation(this.sceneProg, "uSnapRes"),
      this.ps1Snap ? this.internalW * 1.45 : 0,
      this.ps1Snap ? this.internalH * 1.45 : 0
    );
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uSunDir"), theme.sunDir || [0.5, 0.85, 0.3]);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uCamPos"), cameraEye);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uTime"), timeSec || 0);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uFogColor"), theme.fogColor || theme.skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uSkyTop"), theme.skyTop || [0.16, 0.38, 0.78]);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uSkyHorizon"), theme.skyHorizon || [0.68, 0.78, 0.90]);
    gl.uniform3fv(gl.getUniformLocation(this.sceneProg, "uGroundColor"), theme.groundColor || [0.18, 0.24, 0.16]);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFogStart"), theme.fogStart ?? 160);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFogEnd"), theme.fogEnd ?? 460);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uDither"), this.dither ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uUnlit"), 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uIsCar"), 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uIsPlayerCar"), 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFxClearcoat"), this.fxClearcoat ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFxEnvRefl"), this.fxEnvRefl ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFxWaterRefl"), this.fxWaterRefl ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uFxShadows"), shadowsActive ? 1.0 : 0.0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform1i(gl.getUniformLocation(this.sceneProg, "uAtlas"), 0);

    if (this.shadowTexs && this.shadowTexs.length === 2) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTexs[0]);
      gl.uniform1i(gl.getUniformLocation(this.sceneProg, "uShadowMap0"), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTexs[1]);
      gl.uniform1i(gl.getUniformLocation(this.sceneProg, "uShadowMap1"), 2);
      gl.activeTexture(gl.TEXTURE0);
    }
    this._shadowReady = false;
  }

  drawMesh(mesh, modelMatrix = null, unlit = false, opts = null) {
    if (!mesh || mesh.vertexCount === 0) return;
    const gl = this.gl;
    const meshAlpha = opts && typeof opts.alpha === "number" ? opts.alpha : 1.0;
    const translucent = meshAlpha < 0.999;
    const doubleSided = !!(opts && opts.doubleSided);
    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.sceneProg, "uModel"),
      false,
      modelMatrix || Mat4.identity()
    );
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uUnlit"), unlit ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uIsCar"), opts && opts.isCar ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uIsPlayerCar"), opts && opts.isPlayerCar ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uMeshAlpha"), meshAlpha);
    gl.uniform1f(gl.getUniformLocation(this.sceneProg, "uGhostTint"), opts && opts.ghost ? 1.0 : 0.0);
    if (doubleSided) gl.disable(gl.CULL_FACE);
    if (translucent) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.depthMask(false);
    }
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.vertexCount);
    if (translucent) {
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if (doubleSided) gl.enable(gl.CULL_FACE);
  }

  drawParticles(particles) {
    if (!particles || particles.length === 0 || !this.view || !this.proj) return;
    const gl = this.gl;

    // Camera-aligned right & up axes extracted directly from view matrix rows
    const rx = this.view[0], ry = this.view[4], rz = this.view[8];
    const ux = this.view[1], uy = this.view[5], uz = this.view[9];

    const posArr = [];
    const colArr = [];
    const uvArr = [];
    const alphaArr = [];

    for (const p of particles) {
      const s = Math.min(0.56, Math.max(0.08, (p.size || 0.25) * 0.5));
      const x = p.pos[0], y = p.pos[1] + s * 0.45, z = p.pos[2];
      const c = p.color || [0.85, 0.86, 0.88];
      const maxLife = p.maxLife || 0.42;
      const lifeFrac = Math.max(0, Math.min(1, (p.life || 0) / maxLife));
      const baseAlpha = p.alpha !== undefined ? p.alpha : 0.36;
      const a = baseAlpha * lifeFrac;
      if (a <= 0.01) continue;

      const x0 = x - (rx + ux) * s, y0 = y - (ry + uy) * s, z0 = z - (rz + uz) * s;
      const x1 = x + (rx - ux) * s, y1 = y + (ry - uy) * s, z1 = z + (rz - uz) * s;
      const x2 = x + (rx + ux) * s, y2 = y + (ry + uy) * s, z2 = z + (rz + uz) * s;
      const x3 = x + (-rx + ux) * s, y3 = y + (-ry + uy) * s, z3 = z + (-rz + uz) * s;

      // Two triangles forming a soft circular billboard sprite
      posArr.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x0, y0, z0, x2, y2, z2, x3, y3, z3);
      for (let k = 0; k < 6; k++) {
        colArr.push(c[0], c[1], c[2]);
        alphaArr.push(a);
      }
      uvArr.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }

    if (posArr.length === 0) return;

    gl.useProgram(this.particleProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.particleProg, "uProj"), false, this.proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.particleProg, "uView"), false, this.view);

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    // Blend RGB softly while preserving FBO alpha (player-car motion-blur silhouette mask) untouched!
    if (gl.blendFuncSeparate) {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.depthMask(false);

    gl.bindVertexArray(this.particleVAO);
    const arrays = [posArr, colArr, uvArr, alphaArr];
    arrays.forEach((arr, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBufs[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
    });

    gl.drawArrays(gl.TRIANGLES, 0, posArr.length / 3);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(this.sceneProg);
  }

  drawContactShadows(shadowItems) {
    if (!shadowItems || shadowItems.length === 0 || !this.view || !this.proj) return;
    const gl = this.gl;

    const posArr = [];
    const colArr = [];
    const uvArr = [];
    const alphaArr = [];

    for (const item of shadowItems) {
      const m = item.baseMat;
      const hw = item.halfW || 1.05;
      const hl = item.halfL || 2.35;
      const y = 0.025;
      const a = item.alpha ?? 0.56;

      // Transform 4 local corners (-hw, y, -hl) .. (+hw, y, +hl) by car's road-aligned baseMat
      const xform = (lx, ly, lz) => [
        m[0] * lx + m[4] * ly + m[8] * lz + m[12],
        m[1] * lx + m[5] * ly + m[9] * lz + m[13],
        m[2] * lx + m[6] * ly + m[10] * lz + m[14],
      ];
      const p0 = xform(-hw, y, -hl);
      const p1 = xform(hw, y, -hl);
      const p2 = xform(hw, y, hl);
      const p3 = xform(-hw, y, hl);

      posArr.push(
        p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
        p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]
      );
      for (let k = 0; k < 6; k++) {
        colArr.push(0.02, 0.02, 0.03);
        alphaArr.push(a);
      }
      uvArr.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }

    if (posArr.length === 0) return;

    gl.useProgram(this.particleProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.particleProg, "uProj"), false, this.proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.particleProg, "uView"), false, this.view);

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    if (gl.blendFuncSeparate) {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.depthMask(false);

    gl.bindVertexArray(this.particleVAO);
    const arrays = [posArr, colArr, uvArr, alphaArr];
    arrays.forEach((arr, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBufs[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
    });

    gl.drawArrays(gl.TRIANGLES, 0, posArr.length / 3);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(this.sceneProg);
  }

  endFrame(postFx = null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    const fx = postFx || {};
    const sunScreenPos = fx.sunScreenPos || [0.5, 0.72];
    const sunColor = fx.sunColor || [1.0, 0.86, 0.62];

    gl.useProgram(this.blitProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.uniform1i(gl.getUniformLocation(this.blitProg, "uFrame"), 0);
    gl.uniform2f(gl.getUniformLocation(this.blitProg, "uRes"), this.internalW, this.internalH);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uScanlines"), this.scanlines ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uTime"), fx.timeSec ?? this.lastTimeSec ?? 0);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uFxMotionBlur"), this.fxMotionBlur ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uSpeedBlur"), fx.speedBlur || 0);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uHorizonY"), fx.horizonY ?? this.lastHorizonY ?? 0.5);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uFxGodRays"), this.fxGodRays ? 1.0 : 0.0);
    gl.uniform2f(gl.getUniformLocation(this.blitProg, "uSunScreenPos"), sunScreenPos[0], sunScreenPos[1]);
    gl.uniform1f(gl.getUniformLocation(this.blitProg, "uSunVisible"), fx.sunVisible || 0);
    gl.uniform3f(gl.getUniformLocation(this.blitProg, "uSunColor"), sunColor[0], sunColor[1], sunColor[2]);

    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
