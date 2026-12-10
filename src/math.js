// 3D Vector, Matrix4, and Arc-Length Parameterized Closed Catmull-Rom Spline Utilities

export const Vec3 = {
  create(x = 0, y = 0, z = 0) {
    return [x, y, z];
  },
  add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  },
  sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  },
  scale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
  },
  dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  },
  cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  },
  len(a) {
    return Math.hypot(a[0], a[1], a[2]);
  },
  norm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  },
};

export const Mat4 = {
  identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  },
  multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  },
  perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  },
  lookAt(eye, target, up = [0, 1, 0]) {
    const z = Vec3.norm(Vec3.sub(eye, target));
    const x = Vec3.norm(Vec3.cross(up, z));
    const y = Vec3.cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -Vec3.dot(x, eye), -Vec3.dot(y, eye), -Vec3.dot(z, eye), 1,
    ]);
  },
  fromBasisPos(right, up, forward, pos, scale = [1, 1, 1]) {
    return new Float32Array([
      right[0] * scale[0], right[1] * scale[0], right[2] * scale[0], 0,
      up[0] * scale[1], up[1] * scale[1], up[2] * scale[1], 0,
      forward[0] * scale[2], forward[1] * scale[2], forward[2] * scale[2], 0,
      pos[0], pos[1], pos[2], 1,
    ]);
  },
  translation(x, y, z) {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      x, y, z, 1,
    ]);
  },
  rotateY(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return new Float32Array([
      c, 0, -s, 0,
      0, 1, 0, 0,
      s, 0, c, 0,
      0, 0, 0, 1,
    ]);
  },
  rotateX(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return new Float32Array([
      1, 0, 0, 0,
      0, c, s, 0,
      0, -s, c, 0,
      0, 0, 0, 1,
    ]);
  },
  rotateZ(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return new Float32Array([
      c, s, 0, 0,
      -s, c, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  },
  scale(sx, sy, sz) {
    return new Float32Array([
      sx, 0, 0, 0,
      0, sy, 0, 0,
      0, 0, sz, 0,
      0, 0, 0, 1,
    ]);
  },
};

function catmullRom(p0, p1, p2, p3, t, tension = 0.5) {
  const t2 = t * t;
  const t3 = t2 * t;
  const m1 = (p2 - p0) * tension;
  const m2 = (p3 - p1) * tension;
  const a = 2 * p1 - 2 * p2 + m1 + m2;
  const b = -3 * p1 + 3 * p2 - 2 * m1 - m2;
  const c = m1;
  const d = p1;
  return a * t3 + b * t2 + c * t + d;
}

export class ClosedSplineTrack {
  constructor(controlPoints, sampleCount = 960) {
    this.controlPoints = controlPoints;
    this.sampleCount = sampleCount;
    this.samples = [];
    this.totalLength = 0;
    this.bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    this._build();
  }

  _evalRaw(u) {
    const pts = this.controlPoints;
    const n = pts.length;
    const scaled = (((u % 1) + 1) % 1) * n;
    const idx = Math.floor(scaled);
    const t = scaled - idx;

    const p0 = pts[(idx - 1 + n) % n];
    const p1 = pts[idx % n];
    const p2 = pts[(idx + 1) % n];
    const p3 = pts[(idx + 2) % n];

    return {
      x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
      y: catmullRom(p0.y || 0, p1.y || 0, p2.y || 0, p3.y || 0, t),
      z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      w: catmullRom(p0.w || 14, p1.w || 14, p2.w || 14, p3.w || 14, t),
      bank: catmullRom(p0.bank || 0, p1.bank || 0, p2.bank || 0, p3.bank || 0, t),
      tunnel: t < 0.5 ? !!p1.tunnel : !!p2.tunnel,
      bridge: t < 0.5 ? !!p1.bridge : !!p2.bridge,
    };
  }

  _build() {
    const rawCount = this.sampleCount * 4;
    const raw = [];
    const cumLen = [0];
    let total = 0;

    for (let i = 0; i < rawCount; i++) {
      const pt = this._evalRaw(i / rawCount);
      raw.push(pt);
      if (i > 0) {
        const prev = raw[i - 1];
        total += Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z);
        cumLen.push(total);
      }
    }
    const first = raw[0];
    const last = raw[rawCount - 1];
    total += Math.hypot(first.x - last.x, first.y - last.y, first.z - last.z);
    cumLen.push(total);
    this.totalLength = total;

    // Resample uniformly by arc length
    const uniform = [];
    let j = 0;
    for (let i = 0; i < this.sampleCount; i++) {
      const targetS = (i / this.sampleCount) * total;
      while (j < rawCount - 1 && cumLen[j + 1] < targetS) j++;
      const segLen = cumLen[j + 1] - cumLen[j] || 1;
      const frac = Math.max(0, Math.min(1, (targetS - cumLen[j]) / segLen));
      const a = raw[j];
      const b = raw[(j + 1) % rawCount];
      const pos = [
        a.x + (b.x - a.x) * frac,
        a.y + (b.y - a.y) * frac,
        a.z + (b.z - a.z) * frac,
      ];
      uniform.push({
        s: targetS,
        pos,
        w: a.w + (b.w - a.w) * frac,
        bank: a.bank + (b.bank - a.bank) * frac,
        tunnel: frac < 0.5 ? a.tunnel : b.tunnel,
        bridge: frac < 0.5 ? a.bridge : b.bridge,
      });

      if (pos[0] < this.bounds.minX) this.bounds.minX = pos[0];
      if (pos[0] > this.bounds.maxX) this.bounds.maxX = pos[0];
      if (pos[2] < this.bounds.minZ) this.bounds.minZ = pos[2];
      if (pos[2] > this.bounds.maxZ) this.bounds.maxZ = pos[2];
    }

    // Compute tangents, right/up frames, and curvature
    const ds = total / this.sampleCount;
    for (let i = 0; i < this.sampleCount; i++) {
      const prev = uniform[(i - 1 + this.sampleCount) % this.sampleCount];
      const curr = uniform[i];
      const next = uniform[(i + 1) % this.sampleCount];

      const tangent = Vec3.norm(Vec3.sub(next.pos, prev.pos));
      const flatRight = Vec3.norm(Vec3.cross(tangent, [0, 1, 0]));
      const flatUp = Vec3.norm(Vec3.cross(flatRight, tangent));

      // Apply road banking around tangent
      const bankRad = (curr.bank * Math.PI) / 180;
      const cb = Math.cos(bankRad);
      const sb = Math.sin(bankRad);
      const right = Vec3.add(Vec3.scale(flatRight, cb), Vec3.scale(flatUp, sb));
      const up = Vec3.norm(Vec3.cross(right, tangent));

      const tPrev = Vec3.norm(Vec3.sub(curr.pos, prev.pos));
      const tNext = Vec3.norm(Vec3.sub(next.pos, curr.pos));
      const crossY = tPrev[2] * tNext[0] - tPrev[0] * tNext[2];
      const curvature = crossY / ds;

      curr.tangent = tangent;
      curr.right = right;
      curr.up = up;
      curr.curvature = curvature;
    }

    this.samples = uniform;
  }

  sampleAtS(s) {
    const n = this.sampleCount;
    const normS = ((s % this.totalLength) + this.totalLength) % this.totalLength;
    const fIdx = (normS / this.totalLength) * n;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const t = fIdx - Math.floor(fIdx);
    const a = this.samples[i0];
    const b = this.samples[i1];
    return {
      s: normS,
      pos: Vec3.lerp(a.pos, b.pos, t),
      tangent: Vec3.norm(Vec3.lerp(a.tangent, b.tangent, t)),
      right: Vec3.norm(Vec3.lerp(a.right, b.right, t)),
      up: Vec3.norm(Vec3.lerp(a.up, b.up, t)),
      w: a.w + (b.w - a.w) * t,
      curvature: a.curvature + (b.curvature - a.curvature) * t,
      tunnel: t < 0.5 ? a.tunnel : b.tunnel,
      bridge: t < 0.5 ? a.bridge : b.bridge,
    };
  }

  // Local search near expected S (prevents Suzuka bridge/underpass crossover ambiguity!)
  findClosestNearS(pos, hintS, searchWindowSamples = 42) {
    const n = this.sampleCount;
    const normHint = ((hintS % this.totalLength) + this.totalLength) % this.totalLength;
    const centerIdx = Math.floor((normHint / this.totalLength) * n);

    let bestIdx = centerIdx;
    let bestDistSq = Infinity;
    for (let offset = -searchWindowSamples; offset <= searchWindowSamples; offset++) {
      const idx = (centerIdx + offset + n) % n;
      const sp = this.samples[idx].pos;
      const dx = pos[0] - sp[0];
      const dy = pos[1] - sp[1];
      const dz = pos[2] - sp[2];
      // Weight vertical distance strongly when bridges cross over
      const dSq = dx * dx + dy * dy * 2.5 + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }

    // Refine between bestIdx-1 and bestIdx+1
    const curr = this.samples[bestIdx];
    const rel = Vec3.sub(pos, curr.pos);
    const along = Vec3.dot(rel, curr.tangent);
    const refinedS = ((curr.s + along) % this.totalLength + this.totalLength) % this.totalLength;
    const sample = this.sampleAtS(refinedS);
    const relRef = Vec3.sub(pos, sample.pos);
    const lateral = Vec3.dot(relRef, sample.right);
    const vertical = Vec3.dot(relRef, sample.up);

    return {
      s: refinedS,
      sample,
      lateral,
      vertical,
    };
  }
}

export function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "--:--.---";
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const ms = Math.floor((rem - whole) * 1000);
  return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}
