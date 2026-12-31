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
  ortho(left, right, bottom, top, near, far) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);
    return new Float32Array([
      -2 * lr, 0, 0, 0,
      0, -2 * bt, 0, 0,
      0, 0, 2 * nf, 0,
      (left + right) * lr, (top + bottom) * bt, (far + near) * nf, 1,
    ]);
  },
  projectToUV(worldPos, proj, view) {
    const x = worldPos[0], y = worldPos[1], z = worldPos[2];
    const vx = view[0] * x + view[4] * y + view[8] * z + view[12];
    const vy = view[1] * x + view[5] * y + view[9] * z + view[13];
    const vz = view[2] * x + view[6] * y + view[10] * z + view[14];
    const vw = view[3] * x + view[7] * y + view[11] * z + view[15];

    const cx = proj[0] * vx + proj[4] * vy + proj[8] * vz + proj[12] * vw;
    const cy = proj[1] * vx + proj[5] * vy + proj[9] * vz + proj[13] * vw;
    const cz = proj[2] * vx + proj[6] * vy + proj[10] * vz + proj[14] * vw;
    const cw = proj[3] * vx + proj[7] * vy + proj[11] * vz + proj[15] * vw;

    if (cw <= 0.05) {
      return { u: 0.5, v: 0.5, ndcZ: 2.0, clipW: cw, inFront: false };
    }
    const invW = 1.0 / cw;
    return {
      u: cx * invW * 0.5 + 0.5,
      v: cy * invW * 0.5 + 0.5,
      ndcZ: cz * invW,
      clipW: cw,
      inFront: true,
    };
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
    this._computeOptimalRacingLine();
  }

  /**
   * Curvature-minimizing Out-In-Out racing line solver (multi-scale biharmonic + elastic band relaxation).
   * Minimizes integral of squared curvature within safe track boundaries:
   * - Swings naturally to the outside before turn-in
   * - Clips the inside apex cleanly with wall clearance
   * - Sweeps out to the outside on corner exit
   * - Straightens high-speed kinks, sweepers & S-bends (Curva Grande, Eau Rouge, Maggotts-Becketts, Esses, 130R, Mandarin)
   */
  _computeOptimalRacingLine() {
    const samples = this.samples;
    const n = this.sampleCount;
    if (n < 16) return;

    const segLen = this.totalLength / n;
    const cx = new Float64Array(n);
    const cz = new Float64Array(n);
    const rx = new Float64Array(n);
    const rz = new Float64Array(n);
    const maxLat = new Float64Array(n);
    const alpha = new Float64Array(n);
    const nextAlpha = new Float64Array(n);
    const px = new Float64Array(n);
    const pz = new Float64Array(n);

    const maxLatL = new Float64Array(n); // max negative lateral (left)
    const maxLatR = new Float64Array(n); // max positive lateral (right)

    for (let i = 0; i < n; i++) {
      const s = samples[i];
      cx[i] = s.pos[0];
      cz[i] = s.pos[2];
      // Horizontal unit right vector for pure 2D lateral optimization
      const rLen = Math.hypot(s.right[0], s.right[2]) || 1;
      rx[i] = s.right[0] / rLen;
      rz[i] = s.right[2] / rLen;
      const hw = (s.w || 14) * 0.5;
      // Leave generous 1.15m..1.65m safety clearance from track edge / barriers
      const margin = Math.min(1.65, Math.max(1.15, hw * 0.19));
      const baseLim = Math.max(1.4, hw - margin);
      maxLat[i] = baseLim;

      // Geometric anti-pinch guard on tight hairpins (prevents inner radius R - alpha from collapsing to a V-kink!)
      let peakSigned = 0;
      for (let d = -3; d <= 3; d++) {
        const c = samples[(i + d + n) % n].curvature || 0;
        if (Math.abs(c) > Math.abs(peakSigned)) peakSigned = c;
      }
      const absC = Math.abs(peakSigned);
      let limL = baseLim;
      let limR = baseLim;
      if (absC > 0.040) {
        // Inside of turn is -sign(curvature) along right vector
        const insideCap = Math.max(1.3, Math.min(baseLim, (1.0 / absC) * 0.36));
        if (peakSigned > 0) limL = insideCap; // left turn -> left is inside
        else limR = insideCap; // right turn -> right is inside
      }
      maxLatL[i] = limL;
      maxLatR[i] = limR;
      alpha[i] = 0;
    }

    // Stage 1: Multi-scale Elastic Band initialization (straightens fast sweepers & S-bends cleanly)
    const stepK = (meters) => Math.max(1, Math.round(meters / Math.max(1, segLen)));
    const elasticStages = [
      { k: stepK(14), iters: 25, relax: 0.35 },
      { k: stepK(6), iters: 30, relax: 0.35 },
      { k: 1, iters: 25, relax: 0.40 },
    ];
    for (const st of elasticStages) {
      const k = st.k;
      for (let iter = 0; iter < st.iters; iter++) {
        for (let i = 0; i < n; i++) {
          px[i] = cx[i] + rx[i] * alpha[i];
          pz[i] = cz[i] + rz[i] * alpha[i];
        }
        for (let i = 0; i < n; i++) {
          const im = (i - k + n) % n;
          const ip = (i + k) % n;
          const mx = 0.5 * (px[im] + px[ip]);
          const mz = 0.5 * (pz[im] + pz[ip]);
          const targetA = (mx - cx[i]) * rx[i] + (mz - cz[i]) * rz[i];
          const u = alpha[i] + (targetA - alpha[i]) * st.relax;
          nextAlpha[i] = u > maxLatR[i] ? maxLatR[i] : u < -maxLatL[i] ? -maxLatL[i] : u;
        }
        alpha.set(nextAlpha);
      }
    }

    // Stage 2: Direct Minimum-Curvature Out-In-Out relaxation (minimizes sum of squared 2nd derivatives -> true Out-In-Out!)
    // At every sample i, computes the exact local 2nd-difference vector D_i = P_{i-k} - 2*P_i + P_{i+k}
    // and updates alpha along the negative gradient of sum(||D_j||^2), which strictly decreases squared curvature!
    const dxArr = new Float64Array(n);
    const dzArr = new Float64Array(n);
    const curvStages = [
      { k: stepK(16), iters: 45, step: 0.085 },
      { k: stepK(8), iters: 55, step: 0.095 },
      { k: stepK(4), iters: 45, step: 0.10 },
    ];
    for (const st of curvStages) {
      const k = st.k;
      const step = st.step;
      for (let iter = 0; iter < st.iters; iter++) {
        for (let i = 0; i < n; i++) {
          px[i] = cx[i] + rx[i] * alpha[i];
          pz[i] = cz[i] + rz[i] * alpha[i];
        }
        for (let i = 0; i < n; i++) {
          const im = (i - k + n) % n;
          const ip = (i + k) % n;
          dxArr[i] = px[im] - 2.0 * px[i] + px[ip];
          dzArr[i] = pz[im] - 2.0 * pz[i] + pz[ip];
        }
        for (let i = 0; i < n; i++) {
          const im = (i - k + n) % n;
          const ip = (i + k) % n;
          // Negative gradient of 0.5 * sum(||D_j||^2) w.r.t. P_i is: 2*D_i - D_{i-k} - D_{i+k}
          const gx = 2.0 * dxArr[i] - dxArr[im] - dxArr[ip];
          const gz = 2.0 * dzArr[i] - dzArr[im] - dzArr[ip];
          const deltaA = (gx * rx[i] + gz * rz[i]) * step;
          const u = alpha[i] + deltaA;
          nextAlpha[i] = u > maxLatR[i] ? maxLatR[i] : u < -maxLatL[i] ? -maxLatL[i] : u;
        }
        alpha.set(nextAlpha);
      }
    }

    // Final light smoothing passes so steering & visual ribbon are silky smooth with zero wiggle
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < n; i++) {
        const a = alpha[(i - 1 + n) % n] * 0.25 + alpha[i] * 0.5 + alpha[(i + 1) % n] * 0.25;
        nextAlpha[i] = a > maxLatR[i] ? maxLatR[i] : a < -maxLatL[i] ? -maxLatL[i] : a;
      }
      alpha.set(nextAlpha);
    }

    // Recompute actual 2D positions and true signed Menger curvature along the straightened optimal line
    for (let i = 0; i < n; i++) {
      px[i] = cx[i] + rx[i] * alpha[i];
      pz[i] = cz[i] + rz[i] * alpha[i];
    }
    const ck = Math.max(1, Math.round(6.0 / Math.max(1, segLen)));
    const rawOptCurv = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const im = (i - ck + n) % n;
      const ip = (i + ck) % n;
      const ax = px[i] - px[im];
      const az = pz[i] - pz[im];
      const bx = px[ip] - px[i];
      const bz = pz[ip] - pz[i];
      const cx2 = px[ip] - px[im];
      const cz2 = pz[ip] - pz[im];
      const la = Math.hypot(ax, az);
      const lb = Math.hypot(bx, bz);
      const lc = Math.hypot(cx2, cz2);
      const denom = la * lb * lc;
      // Match sign convention of ClosedSplineTrack curvature: crossY = tPrev.z * tNext.x - tPrev.x * tNext.z
      const cross2 = az * bx - ax * bz;
      rawOptCurv[i] = denom > 1e-6 ? (2.0 * cross2) / denom : 0;
    }

    // Store optLat & lightly smoothed optCurv directly on each track sample
    for (let i = 0; i < n; i++) {
      const cSmooth =
        rawOptCurv[(i - 1 + n) % n] * 0.22 +
        rawOptCurv[i] * 0.56 +
        rawOptCurv[(i + 1) % n] * 0.22;
      samples[i].optLat = alpha[i];
      samples[i].optCurv = cSmooth;
    }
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
      optLat: (a.optLat || 0) + ((b.optLat || 0) - (a.optLat || 0)) * t,
      optCurv: (a.optCurv || 0) + ((b.optCurv || 0) - (a.optCurv || 0)) * t,
      kerbL: t < 0.5 ? !!a.kerbL : !!b.kerbL,
      kerbR: t < 0.5 ? !!a.kerbR : !!b.kerbR,
      kerbRaiseL: (a.kerbRaiseL || 0) + ((b.kerbRaiseL || 0) - (a.kerbRaiseL || 0)) * t,
      kerbRaiseR: (a.kerbRaiseR || 0) + ((b.kerbRaiseR || 0) - (a.kerbRaiseR || 0)) * t,
      gravelL: t < 0.5 ? !!a.gravelL : !!b.gravelL,
      gravelR: t < 0.5 ? !!a.gravelR : !!b.gravelR,
      barrierL: (a.barrierL ?? 4.5) + ((b.barrierL ?? 4.5) - (a.barrierL ?? 4.5)) * t,
      barrierR: (a.barrierR ?? 4.5) + ((b.barrierR ?? 4.5) - (a.barrierR ?? 4.5)) * t,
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
