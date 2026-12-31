import { Vec3 } from "./math.js";
import { getCarExhaustOffsets } from "./cars.js";

export function evalTorqueCurve(profile, rpmFrac) {
  const r = Math.max(0.1, Math.min(1.04, rpmFrac));
  switch (profile) {
    case "na_highrev":
      // Builds steadily and screams at high RPM (AE86, NSX-R, 911 GT3 RS)
      return 0.66 + 0.50 * Math.pow(Math.min(1, r / 0.92), 1.35) - (r > 0.96 ? (r - 0.96) * 1.4 : 0);
    case "turbo_lag":
      // Softer below 38% RPM, strong mid-to-high boost wave (R34, Supra, F40, 22B, Evo VI)
      if (r < 0.38) return 0.60 + (r / 0.38) * 0.22;
      return 0.82 + 0.34 * Math.sin(Math.min(1, (r - 0.34) / 0.64) * Math.PI * 0.78);
    case "turbo_modern":
      // Fast-spool broad plateau (R35 NISMO, Toyota GT-One)
      return 0.78 + 0.35 * Math.sin(Math.min(1, (r - 0.08) / 0.92) * Math.PI * 0.74);
    case "rotary":
      // Smooth linear climb with electric high-RPM pull (RX-7 FD)
      return 0.62 + 0.53 * Math.pow(Math.min(1, r / 0.95), 1.2);
    case "muscle_v10":
      // Massive low-to-mid torque, tapers gently near redline (Viper GTS)
      return 0.92 + 0.23 * Math.sin(Math.min(1, r / 0.95) * Math.PI * 0.85) - (r > 0.84 ? (r - 0.84) * 0.85 : 0);
    case "v8_classic":
      // Broad muscular classic V8 curve (Ford GT40)
      return 0.84 + 0.30 * Math.sin(Math.min(1, r / 0.95) * Math.PI * 0.82);
    case "v12_na":
      // Rich mid-range with ferocious V12 top end (Countach QV, McLaren F1 LM)
      return 0.75 + 0.41 * Math.pow(Math.min(1, r / 0.94), 1.15);
    case "f1_hybrid":
      // Instant electric MGU-K bottom end + 13,500 RPM ICE scream (2026 F1)
      return 0.90 + 0.25 * Math.pow(Math.min(1, r / 0.94), 0.9);
    default:
      return 0.78 + 0.32 * Math.sin(Math.min(1, r) * Math.PI * 0.78);
  }
}

export function computeGearRpm(speed, gear, phys, redlineRPM) {
  const ratios = phys.gearRatios || [3.2, 2.1, 1.5, 1.15, 0.92, 0.78];
  const idleRPM = phys.idleRPM || 1050;
  const gIdx = Math.max(0, Math.min(ratios.length - 1, (gear || 1) - 1));
  const topRatio = ratios[ratios.length - 1];
  const rpmPerMsTop = (redlineRPM * 0.96) / Math.max(20, phys.topSpeedMs || 78);
  const driven = Math.abs(speed) * (ratios[gIdx] / topRatio) * rpmPerMsTop;
  return Math.max(idleRPM, driven);
}

function emitExhaustBackfire(car, newFwd, newRight, particles, isDownshift = false) {
  if (!particles) return;
  const offsets = getCarExhaustOffsets(car.def);
  for (let i = 0; i < offsets.length; i++) {
    const [ex, ey, ez] = offsets[i];
    const px = car.pos[0] + newRight[0] * ex + newFwd[0] * ez;
    const py = car.pos[1] + ey;
    const pz = car.pos[2] + newRight[2] * ex + newFwd[2] * ez;
    particles.push({
      pos: [px, py, pz],
      vel: [-newFwd[0] * (3.2 + Math.random() * 1.6), 0.25 + Math.random() * 0.35, -newFwd[2] * (3.2 + Math.random() * 1.6)],
      color: isDownshift ? [1.0, 0.72, 0.22] : [1.0, 0.48, 0.12],
      size: isDownshift ? 0.22 : 0.28,
      life: isDownshift ? 0.10 : 0.13,
      maxLife: isDownshift ? 0.10 : 0.13,
      alpha: 0.78,
    });
  }
}

export function getRoadSurfaceY(sample, lateral = 0, trackDef = null) {
  const hw = (sample.w || 14) * 0.5;
  const absLat = Math.abs(lateral);
  let y = sample.pos[1] + (sample.right[1] || 0) * lateral;
  const hasKerb = lateral < 0 ? !!sample.kerbL : !!sample.kerbR;
  const kerbRaise = lateral < 0 ? (sample.kerbRaiseL || 0.065) : (sample.kerbRaiseR || 0.065);
  if (hasKerb && absLat > hw && absLat <= hw + 1.25) {
    const kerbFrac = (absLat - hw) / 1.25;
    y += kerbRaise * (sample.up[1] || 1) * kerbFrac;
  } else if (!sample.bridge && absLat > hw + 1.25) {
    y -= 0.04;
  }
  return y;
}

export class CarEntity {
  constructor(carDef, colorIdx, isPlayer = false, startSlot = 0) {
    this.def = carDef;
    this.colorIdx = colorIdx;
    this.isPlayer = isPlayer;
    this.startSlot = startSlot;
    this.pos = [0, 0, 0];
    this.vel = [0, 0, 0];
    this.heading = 0;
    this.angularVel = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.speed = 0;
    this.lateralSpeed = 0;
    this.slipRatio = 0;
    this.rpm = carDef.physics?.idleRPM || (carDef.isF12026 ? 4200 : 1050);
    this.gear = 1;
    this.shiftFlash = 0;
    this.shiftTimer = 0;
    this.shiftDuration = 0;
    this.shiftCooldown = 0;
    this.shiftDirection = 0;
    this.turboSpool = 0;
    this.wheelspin = 0;
    this.revLimiterTimer = 0;
    this.revMatchTimer = 0;
    this.braking = false;
    this.brakeLevel = 0;
    this.throttleInput = 0;
    this.brakeInput = 0;
    this.prevThrottle = 0;
    this.boostPressure = 0;
    this.turboSpool = 0;
    this.wheelspin = 0;
    this.gear = 1;
    this.rpm = this.def.physics?.idleRPM || (this.def.isF12026 ? 4200 : 1050);
    this.shiftFlash = 0;
    this.shiftTimer = 0;
    this.shiftDuration = 0;
    this.shiftCooldown = 0;
    this.shiftDirection = 0;
    this.revLimiterTimer = 0;
    this.revMatchTimer = 0;
    this.pendingShift = 0;
    this.pendingBOV = 0;
    this.pendingCollision = 0;
    this.stopHoldTimer = 0;
    this.curSectorIdx = 0;
    this.sectorTimes = [0, 0, 0, 0];
    this.bestSectorTimes = [null, null, null, null];
    this.lastSplitDelta = null;
    this.lastSplitTimer = 0;
    this.onKerb = false;
    this.offRoad = false;
    this.onGravel = false;
    this.scrubLoad = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.aeroMode = "Z";
    this.activeWingOpen = 0;
    this.ersBattery = 1.0;
    this.momActive = false;
    this.trackS = 0;
    this.prevTrackS = 0;
    this.lap = 1;
    this.totalDistance = 0;
    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.bestLapTime = Infinity;
    this.lapTimes = [];
    this.finished = false;
    this.finishTime = 0;
    this.collisionCount = 0;
    this.lastHitTime = -10;
    this.tunedPhysics = null;
    this.aiTargetOffset = 0;
    this.aiTier = null; // "AMATEUR" | "PRO" | "GT_LEGEND"
    this.aiSkill = 0.92 + Math.random() * 0.1;
    this.aiLaneTimer = Math.random() * 3;
    this.aiDefendLockTimer = 0;
    this.aiDefendOffset = 0;
    this.aiOvertakeTimer = 0;
    this.aiOvertakeOffset = 0;
    this.aiSmoothLane = 0;
    this.aiLinePref = (Math.random() - 0.5) * 0.54;
    this.aiLinePrefTimer = 6 + Math.random() * 6;
    this.aiApexLate = Math.random();
    this.aiCatchupBoost = 0;
    this.slipstreamActive = 0;
    this.wallScrapeTimer = 0;
    this.launchReactionTimer = 0;
    this.gridSide = 0;
  }

  placeOnGrid(spline, slotIndex, totalGrid = 6, trackDef = null) {
    const row = Math.floor(slotIndex / 2);
    const isRight = slotIndex % 2 === 1;
    const side = isRight ? 1 : -1;
    const isStreet = !!(
      trackDef?.hasHarbor ||
      trackDef?.id === "macau" ||
      trackDef?.id === "monaco"
    );

    const leadDist = 12.0;
    const totalRows = Math.max(1, Math.floor((Math.max(1, totalGrid) - 1) / 2));
    let rowSpacing;
    let stagger;

    if (isStreet) {
      // Narrow street circuits (Monaco / Macau): keep authentic compact grid spacing
      rowSpacing = totalGrid > 12 ? 10.5 : 13.0;
      stagger = rowSpacing * 0.44;
    } else {
      // Measure usable straight behind start/finish line so even 20 AI stay clear of the final corner
      const L = spline.totalLength;
      let safeBackDist = 140;
      for (let d = 20; d <= 320; d += 5) {
        const sCheck = spline.sampleAtS((L - d + L) % L);
        if (Math.abs(sCheck.curvature) > 0.0165) {
          safeBackDist = d;
          break;
        }
        safeBackDist = d;
      }
      const maxGridDist = Math.max(92, safeBackDist - 16);
      // Spacious 1.4x-1.7x grid spacing on wide permanent circuits when straight permits
      const idealRowSpacing = totalGrid <= 6 ? 21.5 : totalGrid <= 11 ? 20.0 : 18.0;
      const maxFitRowSpacing = (maxGridDist - leadDist) / (totalRows + 0.48);
      rowSpacing = Math.max(11.8, Math.min(idealRowSpacing, maxFitRowSpacing));
      stagger = rowSpacing * 0.46;
    }

    const distBehind = leadDist + row * rowSpacing + (isRight ? stagger : 0);
    const s = (spline.totalLength - distBehind + spline.totalLength) % spline.totalLength;
    const sample = spline.sampleAtS(s);
    const roadW = sample.w || 14;
    // Slightly wider staggered lateral offset on wide permanent tracks for cleaner T1 launches
    const latSep = isStreet
      ? Math.min(3.2, Math.max(2.35, roadW * 0.24))
      : Math.min(4.25, Math.max(3.0, roadW * 0.28));
    const lat = side * latSep;
    this.pos = Vec3.add(sample.pos, Vec3.scale(sample.right, lat));
    this.pos[1] = getRoadSurfaceY(sample, lat, trackDef) + 0.015;
    this.vel = [0, 0, 0];
    this.heading = Math.atan2(sample.tangent[0], sample.tangent[2]);
    this.angularVel = 0;
    this.speed = 0;
    this.trackS = s;
    this.prevTrackS = s;
    this.lap = 1;
    this.crossedStart = false;
    this.totalDistance = -distBehind;
    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.bestLapTime = Infinity;
    this.lapTimes = [];
    this.finished = false;
    this.finishTime = 0;
    this.collisionCount = 0;
    this.lastHitTime = -10;
    this.ersBattery = 1.0;
    this.throttleInput = 0;
    this.brakeInput = 0;
    this.prevThrottle = 0;
    this.boostPressure = 0;
    this.turboSpool = 0;
    this.wheelspin = 0;
    this.gear = 1;
    this.rpm = this.def.physics?.idleRPM || (this.def.isF12026 ? 4200 : 1050);
    this.shiftFlash = 0;
    this.shiftTimer = 0;
    this.shiftDuration = 0;
    this.shiftCooldown = 0;
    this.shiftDirection = 0;
    this.revLimiterTimer = 0;
    this.revMatchTimer = 0;
    this.pendingShift = 0;
    this.pendingBOV = 0;
    this.pendingCollision = 0;
    this.curSectorIdx = 0;
    this.sectorTimes = [0, 0, 0, 0];
    this.bestSectorTimes = [null, null, null, null];
    this.lastSplitDelta = null;
    this.lastSplitTimer = 0;
    this.aiTargetOffset = side * latSep * 0.85;
    this.aiSmoothLane = this.aiTargetOffset;
    this.gridSide = side;
    const tier = this.aiTier || (this.aiSkill >= 1.07 ? "GT_LEGEND" : this.aiSkill >= 0.99 ? "PRO" : "AMATEUR");
    if (!this.isPlayer) {
      if (tier === "SENNA") this.launchReactionTimer = 0.01 + Math.random() * 0.025;
      else if (tier === "GT_LEGEND") this.launchReactionTimer = 0.02 + Math.random() * 0.07;
      else if (tier === "PRO") this.launchReactionTimer = 0.08 + Math.random() * 0.11;
      else this.launchReactionTimer = 0.16 + Math.random() * 0.14;
    } else {
      this.launchReactionTimer = 0;
    }
    this.aiDefendLockTimer = 0;
    this.aiDefendOffset = 0;
    this.aiOvertakeTimer = 0;
    this.aiOvertakeOffset = 0;
    this.aiAltLineTimer = 0;
    this.aiAltLaneOffset = 0;
    this.aiIdealClearTimer = 0;
    this.aiLinePref = (Math.random() - 0.5) * 0.54;
    this.aiLinePrefTimer = 6 + Math.random() * 6;
    this.aiCatchupBoost = 0;
    this.wallScrapeTimer = 0;
  }
}

export function stepCarPhysics(car, input, track, dt, raceTime, particles, allCars = null) {
  const spline = track.spline;
  const phys = car.tunedPhysics || car.def.physics;
  const barrierOffset = track.def.barrierOffset ?? 4.5;

  // Keep the final collision safety pass synced with the exact track and offsets.
  car._trackSpline = spline;
  car._trackBarrierOffset = barrierOffset;
  car._trackDef = track.def;

  const throttle = Math.max(0, Math.min(1, input.throttle || 0));
  const brake = Math.max(0, Math.min(1, input.brake || 0));
  const steerIn = Math.max(-1, Math.min(1, input.steer || 0));
  const handbrake = !!input.handbrake;
  const momInput = !!input.boost;

  car.throttleInput = throttle;
  car.brakeInput = brake;
  const redlineRPM = car.def.redlineRPM || 8000;
  const idleRPM = phys.idleRPM || (car.def.isF12026 ? 4200 : 1050);
  const gearRatios = phys.gearRatios || [3.2, 2.1, 1.5, 1.15, 0.92, 0.78];
  const totalGears = gearRatios.length;
  const topRatio = gearRatios[totalGears - 1];
  const isTurboCar = car.def.engineType.includes("turbo") || car.def.engineType === "rotary";
  const turboLag = phys.turboLag ?? (isTurboCar ? 0.5 : 0);

  // Tick gearbox & rev-limiter timers
  if (car.shiftTimer > 0) car.shiftTimer = Math.max(0, car.shiftTimer - dt);
  if (car.shiftCooldown > 0) car.shiftCooldown = Math.max(0, car.shiftCooldown - dt);
  if (car.revMatchTimer > 0) car.revMatchTimer = Math.max(0, car.revMatchTimer - dt);
  if (car.revLimiterTimer > 0) car.revLimiterTimer = Math.max(0, car.revLimiterTimer - dt);

  const curRpmFrac = Math.max(0.1, Math.min(1.04, car.rpm / redlineRPM));
  if (isTurboCar) {
    // Realistic turbo spool build (slower on classic big-turbo cars like F40/Supra, snappy on R35/GT-One)
    const spoolGate = Math.min(1, Math.max(0.12, (curRpmFrac - 0.16) / 0.44));
    const targetSpool = throttle > 0.12 && car.shiftTimer <= 0 ? Math.min(1.0, throttle * (0.28 + 0.72 * spoolGate)) : 0;
    const spoolUpRate = 1.0 / Math.max(0.14, turboLag * 0.62);
    const spoolDownRate = 7.8;
    if (car.isPlayer && car.prevThrottle > 0.45 && throttle < 0.14 && car.turboSpool > 0.36) {
      car.pendingBOV = Math.max(car.pendingBOV, car.turboSpool);
    }
    car.turboSpool += (targetSpool - car.turboSpool) * Math.min(1, dt * (targetSpool > car.turboSpool ? spoolUpRate : spoolDownRate));
    car.boostPressure = car.turboSpool;
  } else if (car.def.isF12026) {
    car.turboSpool = car.momActive ? 1.0 : car.ersBattery * 0.45;
    car.boostPressure = car.turboSpool;
  } else {
    car.turboSpool = 0;
    car.boostPressure = 0;
  }
  car.prevThrottle = throttle;

  const forward = [Math.sin(car.heading), 0, Math.cos(car.heading)];
  const right = [Math.cos(car.heading), 0, -Math.sin(car.heading)];
  let vFwd = Vec3.dot(car.vel, forward);
  let vLat = Vec3.dot(car.vel, right);

  car.momActive = false;
  car.slipstreamActive = 0;
  let boostMult = 1.0;
  let dragMult = 1.0;
  let extraDownforce = 0;

  if (allCars && vFwd > 20) {
    for (let i = 0; i < allCars.length; i++) {
      const other = allCars[i];
      if (other === car || Math.abs(other.pos[1] - car.pos[1]) > 2.5) continue;
      const dx = other.pos[0] - car.pos[0];
      const dz = other.pos[2] - car.pos[2];
      const fwdDot = dx * forward[0] + dz * forward[2];
      if (fwdDot > 3.5 && fwdDot < 42.0) {
        const latDiff = Math.abs(dx * right[0] + dz * right[2]);
        if (latDiff < 2.8) {
          const strength = (1.0 - (fwdDot - 3.5) / 38.5) * (1.0 - latDiff / 2.8);
          if (strength > car.slipstreamActive) car.slipstreamActive = strength;
        }
      }
    }
    if (car.slipstreamActive > 0) {
      dragMult *= 1.0 - car.slipstreamActive * 0.34;
    }
  }

  if (car.def.isF12026) {
    const absSteer = Math.abs(steerIn);
    const straightish = absSteer < 0.22 && Math.abs(vLat) < 3.5 && brake < 0.1;
    if (straightish && vFwd > 42) {
      car.aeroMode = "X";
      car.activeWingOpen = Math.min(1, car.activeWingOpen + dt * 5.5);
      dragMult = 0.76;
    } else {
      car.aeroMode = "Z";
      car.activeWingOpen = Math.max(0, car.activeWingOpen - dt * 7.5);
      extraDownforce = 0.25;
    }
    if (momInput && car.ersBattery > 0.03 && throttle > 0.2) {
      car.momActive = true;
      car.ersBattery = Math.max(0, car.ersBattery - dt * 0.24);
      boostMult = 1.28;
    } else {
      car.ersBattery = Math.min(1.0, car.ersBattery + dt * (brake > 0.1 ? 0.18 : 0.05));
    }
  }

  const speedNorm = Math.min(1, Math.abs(vFwd) / 75);
  // Extra slow-speed hairpin steering lock below 18 m/s so F1 cars rotate cleanly around 180-deg Melco Hairpin
  const slowHairpinLock = Math.abs(vFwd) < 18 ? (1.0 - Math.abs(vFwd) / 18) * 0.11 : 0;
  const maxSteer = 0.62 - speedNorm * 0.34 + slowHairpinLock;
  car.steerAngle += ((steerIn * maxSteer) - car.steerAngle) * Math.min(1, dt * (car.isPlayer ? 6.5 : 8.8) * (phys.steerResponse || 1));

  const isSennaAI = !car.isPlayer && car.aiTier === "SENNA";
  const isLegendAI = !car.isPlayer && (car.aiTier === "GT_LEGEND" || isSennaAI);
  const isProAI = !car.isPlayer && car.aiTier === "PRO";
  const catchup = !car.isPlayer && car.aiCatchupBoost > 0 ? car.aiCatchupBoost : 0;
  const topSpeed =
    phys.topSpeedMs *
    (car.aeroMode === "X" ? 1.07 : 1.0) *
    (car.momActive ? 1.06 : 1.0) *
    (1 + car.slipstreamActive * (isSennaAI ? 0.095 : isLegendAI ? 0.08 : 0.062) + catchup * 0.58);
  const baseAeroDrag = phys.aeroDragCoeff || 0.00016;
  const aeroDrag = baseAeroDrag * dragMult * (1 + phys.downforce * 0.08);
  const gravelRes = Math.abs(vFwd) > 15 ? 4.8 : 1.05 + (Math.abs(vFwd) / 15) * 3.75;
  const rollingRes = car.onGravel ? gravelRes : car.offRoad ? 4.4 : 0.012;

  const activeGear = Math.max(1, Math.min(totalGears, car.gear || 1));
  const curGearRatio = gearRatios[activeGear - 1];
  const gearRel = curGearRatio / topRatio;
  const isShifting = car.shiftTimer > 0;
  const isUpshiftCut = isShifting && car.shiftDirection > 0;

  // Low-gear launch wheelspin (pronounced on high-power FR/MR cars, minimal on 4WD)
  const wheelspinSens = phys.wheelspinFactor ?? (car.def.drivetrain === "4WD" ? 0.16 : 0.55);
  const launchZone = activeGear <= 2 && vFwd >= -0.5 && vFwd < 26 && !isShifting;
  const rawWheelspin =
    launchZone && throttle > 0.55
      ? Math.max(0, (throttle - 0.45) * wheelspinSens * (1.0 - vFwd / 28) * (activeGear === 1 ? 1.0 : 0.55) * (car.offRoad ? 1.45 : 1.0))
      : 0;
  car.wheelspin += (Math.min(1, rawWheelspin) - car.wheelspin) * Math.min(1, dt * 10);

  // Rev-limiter bounce when pinned at redline
  let revLimiterCut = 1.0;
  if (car.rpm >= redlineRPM * 0.992 && throttle > 0.4 && activeGear === totalGears) {
    if (car.revLimiterTimer <= 0) car.revLimiterTimer = 0.09;
    revLimiterCut = car.revLimiterTimer > 0.045 ? 0.15 : 1.0;
  }

  if (car.wallScrapeTimer > 0) {
    car.wallScrapeTimer = Math.max(0, car.wallScrapeTimer - dt);
  }

  const lightChassisBonus =
    car.def.weightKg && car.def.weightKg < 720
      ? Math.min(0.09, (720 - car.def.weightKg) * 0.00046)
      : 0;
  // GT LEGEND, SENNA & PRO AI run tuned qualifying setups matching computeAIInput 1-to-1 (SENNA > GT_LEGEND > PRO)
  const legendDriveMult = isSennaAI ? 1.25 : isLegendAI ? 1.195 : isProAI ? 1.07 : 1.0;
  const legendGripMult = isSennaAI ? 1.31 : isLegendAI ? 1.245 : isProAI ? 1.09 : 1.0;
  const legendBrakeMult = isSennaAI ? 1.225 : isLegendAI ? 1.175 : isProAI ? 1.07 : 1.0;

  let accelForce = 0;
  if (throttle > 0 && !isShifting) {
    const speedRatio = Math.max(0, vFwd / topSpeed);
    const torqueCurveMult = evalTorqueCurve(phys.torqueProfile, curRpmFrac);
    const turboMult = isTurboCar ? (1.0 - turboLag * 0.16) + car.turboSpool * (turboLag * 0.24) : 1.0;
    // Gear leverage gives punchier low-gear torque while smoothly tapering near top speed
    const gearPunch = Math.min(1.36, 0.78 + gearRel * 0.16);
    const speedTaper = Math.max(0, 1.18 - 0.98 * Math.pow(speedRatio, 1.65));
    const tractionLoss = 1.0 - car.wheelspin * 0.20;
    const offTrackPowerCut = car.onGravel && vFwd > 14 ? 0.50 : car.offRoad && vFwd > 24 ? 0.62 : 1.0;
    const scrapePowerCut = car.wallScrapeTimer > 0 ? 0.70 : 1.0;
    const slipstreamPull = 1.0 + car.slipstreamActive * (isLegendAI ? 0.075 : 0.055) + catchup;
    accelForce +=
      throttle *
      phys.accel *
      0.385 *
      (1 + lightChassisBonus * 1.15) *
      legendDriveMult *
      slipstreamPull *
      torqueCurveMult *
      turboMult *
      gearPunch *
      speedTaper *
      tractionLoss *
      boostMult *
      offTrackPowerCut *
      scrapePowerCut *
      revLimiterCut;
  } else if (throttle < 0.08 && vFwd > 2.2 && !isShifting) {
    // Engine braking proportional to RPM, gear ratio & per-car compression
    const engBrakeCoeff = phys.engineBrake || 1.0;
    accelForce -= engBrakeCoeff * (0.45 + curRpmFrac * 1.45) * Math.min(2.2, gearRel * 0.85);
  }

  // Sustained sidewall friction drag right after scraping a barrier (prevents wall-riding advantage)
  if (car.wallScrapeTimer > 0 && vFwd > 4) {
    accelForce -= Math.min(11.0, vFwd * 0.30);
  }

  car.braking = false;
  if (brake > 0) {
    // Smoothly track continuous analog brake target (0..1) so L2 trail braking
    // holds exact partial pressure while digital keyboard braking ramps naturally.
    if (brake > car.brakeLevel) {
      car.brakeLevel = Math.min(brake, car.brakeLevel + dt * 3.8);
    } else {
      car.brakeLevel = Math.max(brake, car.brakeLevel - dt * 8.5);
    }
    if (vFwd > 0.8) {
      accelForce -= car.brakeLevel * phys.brakePower * 0.56 * (1 + lightChassisBonus) * legendBrakeMult;
      car.braking = true;
      car.stopHoldTimer = 0;
    } else {
      car.stopHoldTimer += dt;
      if (car.stopHoldTimer > 0.35) accelForce -= brake * 11.5;
      else vFwd = Math.max(0, vFwd - 12 * dt);
    }
  } else {
    car.brakeLevel = Math.max(0, car.brakeLevel - dt * 8.5);
    car.stopHoldTimer = 0;
  }

  const prevVFwd = vFwd;
  const slopeY = spline.sampleAtS(car.trackS).tangent[1] || 0;
  if (Math.abs(vFwd) > 1.5 || throttle > 0.1) {
    accelForce -= slopeY * 6.0;
  }
  accelForce -= vFwd * Math.abs(vFwd) * aeroDrag + vFwd * rollingRes;
  vFwd += accelForce * dt;
  if (car.braking && prevVFwd > 0 && vFwd < 0) vFwd = 0;
  if (vFwd < -18) vFwd = -18;

  const gripBase =
    phys.grip *
    (1 + lightChassisBonus) *
    legendGripMult *
    (car.onGravel ? 0.54 : car.offRoad ? 0.68 : car.onKerb ? 0.94 : 1.0);
  const downforceGrip = (phys.downforce + extraDownforce) * Math.min(1.45, (vFwd * vFwd) / 4400);
  const totalGrip = gripBase + downforceGrip;

  // Per-drivetrain & per-car handling character (FF / FR / 4WD / MR / RR / F1)
  const df = phys.driftFactor ?? 0.90;
  const turnInBias = phys.turnInBias ?? 1.05;
  const oversteerBias = phys.oversteerBias ?? 0.08;
  const isOpenWheel = !!(car.def.isOpenWheel || car.def.isF12026);
  let trailBite = turnInBias;
  if (car.braking) {
    // Trail-braking loads front tires: MR/RR/FF rotate eagerly, 4WD stays composed
    trailBite *= car.brakeLevel < 0.72 ? (1.10 + (1 - df) * 0.14) : 0.88;
  } else if (car.def.drivetrain === "FF") {
    // Authentic FF dynamics: lift-off tuck-in oversteer on coasting, mild power-on understeer at full throttle
    if (throttle < 0.15 && Math.abs(steerIn) > 0.22 && vFwd > 14) {
      trailBite *= 1.11;
    } else if (throttle > 0.72 && Math.abs(steerIn) > 0.2) {
      trailBite *= 0.88;
    }
  } else if (throttle > 0.72 && Math.abs(steerIn) > 0.18) {
    if (car.def.drivetrain === "4WD") {
      // 4WD pulls cleanly out of corners with mild on-power understeer stability
      trailBite *= 0.94;
    } else if (car.def.drivetrain === "FR" || car.def.drivetrain === "MR" || car.def.drivetrain === "RR") {
      // RWD throttle-on rotation scaled by car's oversteerBias
      trailBite *= 1.0 + Math.max(0, oversteerBias) * 0.24 * throttle;
    }
  }

  const dirSign = vFwd >= -0.2 ? 1 : -1;
  const turnAuthority = Math.min(1, Math.abs(vFwd) / 5.5);
  const canDrift = handbrake && !isOpenWheel && Math.abs(vFwd) > 7;
  const powerOversteer =
    !canDrift &&
    !isOpenWheel &&
    car.def.drivetrain !== "4WD" &&
    car.def.drivetrain !== "FF" &&
    throttle > 0.82 &&
    Math.abs(steerIn) > 0.48 &&
    oversteerBias > 0.15 &&
    Math.abs(vFwd) > 12 &&
    Math.abs(vFwd) < 46;
  const heavyTrailDrift = !canDrift && car.braking && car.brakeLevel > 0.55 && Math.abs(steerIn) > 0.35 && df < 0.82 && Math.abs(vFwd) > 14;
  const handbrakeTurnBoost = canDrift ? (1.58 + (1 - df) * 0.68) : 1.0;
  const requestedYaw = (car.steerAngle * 3.05 * turnAuthority * handbrakeTurnBoost * trailBite * dirSign) / (1 + Math.abs(vFwd) * 0.0042);
  const reqLatAccel = Math.abs(vFwd * requestedYaw);
  const maxLatAccel = totalGrip * (canDrift ? 12.2 : 16.5);
  let yawRate = requestedYaw;
  car.scrubLoad = 0;

  if (reqLatAccel > maxLatAccel && Math.abs(vFwd) > 6) {
    const overload = reqLatAccel / maxLatAccel;
    const satFactor = (1 + 0.28 * Math.tanh(overload - 1)) / overload;
    yawRate = requestedYaw * satFactor;
    car.scrubLoad = Math.min(1, (overload - 0.7) * 1.25);
  } else if (Math.abs(car.steerAngle) > 0.04 && Math.abs(vFwd) > 8) {
    car.scrubLoad = Math.min(0.65, (reqLatAccel / Math.max(1, maxLatAccel)) * 0.65);
  }

  car.heading += yawRate * dt;
  const newFwd = [Math.sin(car.heading), 0, Math.cos(car.heading)];
  const newRight = [Math.cos(car.heading), 0, -Math.sin(car.heading)];
  const latSlipDamp = canDrift
    ? 1.18 * (0.65 + df * 0.42)
    : heavyTrailDrift
      ? 4.5 * totalGrip * (0.76 + df * 0.28)
      : powerOversteer
        ? 5.1 * totalGrip * (0.85 + df * 0.15)
        : 6.0 * totalGrip;
  const worldVel = Vec3.add(Vec3.scale(forward, vFwd), Vec3.scale(right, vLat));
  let nextFwd = Vec3.dot(worldVel, newFwd);
  let nextLat = Vec3.dot(worldVel, newRight);

  if (canDrift && Math.abs(steerIn) > 0.15) {
    const kickScale = 0.22 + (1 - df) * 0.16;
    nextLat -= Math.sign(steerIn) * Math.min(16, Math.abs(nextFwd) * kickScale) * Math.abs(steerIn) * dt * 5.8;
  } else if (powerOversteer) {
    nextLat -= Math.sign(steerIn) * Math.min(6, Math.abs(nextFwd) * 0.08 * oversteerBias) * dt * 4.0;
  }

  nextLat *= Math.exp(-latSlipDamp * dt);

  const slip = Math.abs(nextLat) / (Math.abs(nextFwd) + 4);
  car.slipRatio = Math.min(1, Math.max(slip * 1.65, car.wheelspin * 0.75, canDrift ? 0.55 : car.scrubLoad * 0.72));

  if (Math.abs(nextFwd) > 2.5) {
    const cornerLoad = Math.min(2.6, reqLatAccel / 12);
    const scrubScale = isSennaAI ? 0.74 : isLegendAI ? 0.72 : isProAI ? 0.86 : 1.0;
    const steerScrub = Math.sin(Math.abs(car.steerAngle)) * cornerLoad * (canDrift ? 4.2 : 7.5 + totalGrip * 3.2) * scrubScale;
    const inducedAeroDrag = (phys.downforce + extraDownforce) * Math.abs(car.steerAngle) * Math.abs(nextFwd) * 0.14;
    const slipDragMult = canDrift ? 0.52 : scrubScale;
    const slipDrag = (Math.max(0, slip - 0.04) * (10.5 + totalGrip * 6.5) + Math.abs(nextLat * yawRate) * 0.35) * slipDragMult;
    nextFwd -= Math.sign(nextFwd) * Math.min(Math.abs(nextFwd) * 0.45, (steerScrub + inducedAeroDrag + slipDrag) * dt);
  }

  car.vel = Vec3.add(Vec3.scale(newFwd, nextFwd), Vec3.scale(newRight, nextLat));
  car.pos = Vec3.add(car.pos, Vec3.scale(car.vel, dt));
  car.speed = nextFwd;
  car.lateralSpeed = nextLat;
  car.wheelSpin += ((car.speed + car.wheelspin * 11) / 0.33) * dt;

  // Suspension-stiffness-scaled body roll, brake dive, accel squat, and upshift torque-cut nod
  const suspStiff = phys.suspStiff || 1.2;
  const suspFlex = 1.0 / Math.sqrt(Math.max(0.5, suspStiff));
  const maxRoll = 0.085 * suspFlex;
  const maxPitch = 0.055 * suspFlex;
  const shiftPitchJolt = isUpshiftCut ? 0.014 * suspFlex : 0;
  const targetRoll = Math.max(-maxRoll, Math.min(maxRoll, (nextLat * 0.0085 - steerIn * 0.036) * suspFlex));
  const targetPitch = Math.max(-maxPitch, Math.min(maxPitch, -accelForce * 0.0019 * suspFlex + shiftPitchJolt));
  const suspDamp = Math.min(1, dt * (8.5 + suspStiff * 2.2));
  car.bodyRoll += (targetRoll - car.bodyRoll) * suspDamp;
  car.bodyPitch += (targetPitch - car.bodyPitch) * suspDamp;

  const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
  car.prevTrackS = car.trackS;
  car.trackS = proj.s;
  const sSample = proj.sample;
  const hw = sSample.w * 0.5;
  const absLat = Math.abs(proj.lateral);

  const hasSideKerb = proj.lateral < 0 ? !!sSample.kerbL : !!sSample.kerbR;
  const hasSideGravel = proj.lateral < 0 ? !!sSample.gravelL : !!sSample.gravelR;
  car.onKerb = hasSideKerb && absLat >= hw - 0.3 && absLat <= hw + 1.25;
  car.offRoad = absLat > hw + 1.25;
  car.onGravel = car.offRoad && hasSideGravel;

  // Dynamic barrier collision matching expanded gravel traps (bridge uses tighter 0.55m deck guardrail!)
  const sideBarrier = proj.lateral < 0 ? (sSample.barrierL ?? barrierOffset) : (sSample.barrierR ?? barrierOffset);
  const effectiveBarrier = sSample.bridge ? 0.55 : sideBarrier;
  const maxLat = Math.max(hw * 0.5, hw + effectiveBarrier - 1.25);
  if (absLat > maxLat) {
    const sign = Math.sign(proj.lateral);
    const clampedPos = Vec3.add(sSample.pos, Vec3.scale(sSample.right, sign * maxLat));
    car.pos[0] = clampedPos[0];
    car.pos[2] = clampedPos[2];
    if (car.isPlayer && Math.abs(car.speed) > 6 && raceTime - car.lastHitTime > 0.6) {
      car.collisionCount += 1;
      car.lastHitTime = raceTime;
      car.pendingCollision = Math.max(car.pendingCollision, Math.min(1, Math.abs(car.speed) / 42));
    }

    // Realistic wall-scrape & impact penalty: even shallow barrier grazing scrubs real speed
    // + adds brief sidewall friction drag so clean braking is strictly faster than wall-riding
    const normalImpact = Math.max(0, sign * Vec3.dot(car.vel, sSample.right));
    const wallRetain = normalImpact <= 1.5
      ? 0.84
      : Math.max(0.38, 0.84 - (normalImpact - 1.2) * 0.036);
    const tangentSpeed = Vec3.dot(car.vel, sSample.tangent);
    const inwardBounce = Math.min(2.3, 0.85 + normalImpact * 0.18);
    const inwardVel = Vec3.scale(sSample.right, -sign * inwardBounce);
    car.vel = Vec3.add(Vec3.scale(sSample.tangent, tangentSpeed * wallRetain), inwardVel);
    car.speed = tangentSpeed * wallRetain;
    if (Math.abs(tangentSpeed) > 6) {
      car.wallScrapeTimer = Math.max(car.wallScrapeTimer, Math.min(0.42, 0.22 + normalImpact * 0.025));
    }

    const trackHeading = Math.atan2(sSample.tangent[0], sSample.tangent[2]);
    let diff = trackHeading - car.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    car.heading += diff * Math.min(1, dt * 7);

    if (particles && Math.abs(car.speed) > 10 && Math.random() < 0.7) {
      particles.push({ pos: [car.pos[0], sSample.pos[1] + 0.5, car.pos[2]], vel: [(Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6], color: [1, 0.82, 0.25], size: 0.20, life: 0.22, maxLife: 0.22, alpha: 0.85 });
    }
  }

  const kerbBump = car.onKerb && Math.abs(car.speed) > 8 ? Math.abs(Math.sin(raceTime * 55)) * 0.008 : 0;
  const gravelBump = car.onGravel && Math.abs(car.speed) > 5 ? Math.abs(Math.sin(raceTime * 42)) * 0.012 : 0;
  car.pos[1] = getRoadSurfaceY(sSample, proj.lateral, track.def) + kerbBump + gravelBump + 0.002;

  if (particles) {
    if ((car.slipRatio > 0.28 || (handbrake && Math.abs(car.speed) > 8)) && Math.random() < 0.45) {
      const isDesertRunoff = track.def?.id === "yas_marina";
      const smokeCol = car.onGravel
        ? [0.76, 0.66, 0.48]
        : car.offRoad
          ? (isDesertRunoff ? [0.74, 0.68, 0.56] : [0.52, 0.58, 0.44])
          : [0.84, 0.86, 0.89];
      particles.push({
        pos: [car.pos[0] - newFwd[0] * 1.45 + (Math.random() - 0.5) * 1.0, car.pos[1] + 0.18, car.pos[2] - newFwd[2] * 1.45 + (Math.random() - 0.5) * 1.0],
        vel: [(Math.random() - 0.5) * 1.2, 0.75 + Math.random() * 0.65, (Math.random() - 0.5) * 1.2],
        color: smokeCol,
        size: 0.24 + Math.random() * 0.16,
        life: 0.36,
        maxLife: 0.36,
        alpha: 0.36,
      });
    }
    if (car.momActive && Math.random() < 0.7) {
      particles.push({ pos: [car.pos[0] - newFwd[0] * 2.1, car.pos[1] + 0.32, car.pos[2] - newFwd[2] * 2.1], vel: [-newFwd[0] * 4, 0.4, -newFwd[2] * 4], color: [0.2, 0.85, 1], size: 0.24, life: 0.16, maxLife: 0.16, alpha: 0.72 });
    }
  }

  // Realistic Gearbox Simulation with Gear Ratios, Hysteresis, Shift Cut, Rev-Matching & Over-Rev Protection
  if (car.speed < -0.5) {
    car.gear = 0;
    car.shiftTimer = 0;
    car.rpm = idleRPM + Math.min(redlineRPM * 0.55, Math.abs(car.speed) * 240);
  } else {
    if (car.gear < 1) car.gear = 1;
    if (car.gear > totalGears) car.gear = totalGears;

    const upshiftFrac = phys.upshiftFrac || 0.955;
    const downshiftFrac = phys.downshiftFrac || 0.50;
    const drivenRPM = computeGearRpm(Math.max(0, car.speed), car.gear, phys, redlineRPM);

    // Auto-shift with hysteresis & cooldown (zero gear hunting at boundary speeds)
    if (car.shiftTimer <= 0 && car.shiftCooldown <= 0) {
      if (car.gear < totalGears && throttle > 0.14 && drivenRPM >= redlineRPM * upshiftFrac) {
        car.gear += 1;
        car.shiftDuration = phys.shiftTime || 0.16;
        car.shiftTimer = car.shiftDuration;
        car.shiftCooldown = Math.max(0.28, car.shiftDuration + 0.16);
        car.shiftDirection = 1;
        car.shiftFlash = 0.16;
        if (car.isPlayer && car.speed > 6) car.pendingShift = 1;
        if (car.speed > 14) emitExhaustBackfire(car, newFwd, newRight, particles, false);
      } else if (car.gear > 1) {
        const lowerRPM = computeGearRpm(Math.max(0, car.speed), car.gear - 1, phys, redlineRPM);
        const wantDownshift =
          drivenRPM <= redlineRPM * downshiftFrac ||
          (car.braking && drivenRPM <= redlineRPM * Math.min(0.74, downshiftFrac + 0.18));
        // Over-rev guard: never allow high-speed downshift that would spike past 92% redline
        if (wantDownshift && lowerRPM < redlineRPM * 0.92) {
          car.gear -= 1;
          car.shiftDuration = (phys.shiftTime || 0.16) * (car.braking ? 0.45 : 0.65);
          car.shiftTimer = car.shiftDuration;
          car.shiftCooldown = car.braking ? 0.10 : 0.22;
          car.shiftDirection = -1;
          car.revMatchTimer = 0.16;
          if (car.isPlayer && car.speed > 10) car.pendingShift = -1;
          if (car.speed > 20 && (car.braking || throttle < 0.15)) {
            emitExhaustBackfire(car, newFwd, newRight, particles, true);
          }
        }
      }
    }

    // Exact target RPM from active gear ratio + launch wheelspin flare + rev-match blip
    const gearRPM = computeGearRpm(Math.max(0, car.speed), car.gear, phys, redlineRPM);
    const wheelspinFlare = car.wheelspin * redlineRPM * 0.16;
    const revMatchBlip = car.revMatchTimer > 0 ? Math.sin((car.revMatchTimer / 0.18) * Math.PI) * redlineRPM * 0.06 : 0;
    const revBounce = car.revLimiterTimer > 0.045 ? -redlineRPM * 0.025 : 0;
    const clutchFreeRev = car.speed < 1.2 && throttle > 0.1 ? throttle * redlineRPM * 0.34 : 0;
    const targetRPM = Math.max(
      idleRPM,
      Math.min(redlineRPM * 1.015, gearRPM + wheelspinFlare + revMatchBlip + clutchFreeRev + revBounce)
    );
    const rpmLerp = car.shiftTimer > 0 ? Math.min(1, dt * 16) : Math.min(1, dt * 22);
    car.rpm += (targetRPM - car.rpm) * rpmLerp;
  }
  car.shiftFlash = Math.max(0, car.shiftFlash - dt);

  let ds = car.trackS - car.prevTrackS;
  const halfLen = spline.totalLength * 0.5;
  if (ds < -halfLen) {
    ds += spline.totalLength;
    if (!car.crossedStart) {
      car.crossedStart = true;
      car.lapStartTime = raceTime;
      car.curSectorIdx = 0;
    } else if (!car.finished) {
      const lapTime = raceTime - car.lapStartTime;
      if (lapTime > 15 && car.totalDistance >= spline.totalLength * (car.lap - 0.25)) {
        car.sectorTimes[3] = lapTime;
        if (car.bestSectorTimes[3] !== null) {
          car.lastSplitDelta = lapTime - car.bestSectorTimes[3];
          car.lastSplitTimer = 3.5;
        }
        const isNewBest = lapTime <= car.bestLapTime;
        car.lapTimes.push(lapTime);
        if (lapTime < car.bestLapTime) car.bestLapTime = lapTime;
        if (isNewBest) {
          car.bestSectorTimes = [...car.sectorTimes];
        }
        car.lapStartTime = raceTime;
        car.lap += 1;
        car.curSectorIdx = 0;
      }
    }
  } else if (ds > halfLen) ds -= spline.totalLength;

  car.totalDistance += ds;
  if (car.crossedStart && !car.finished) {
    car.currentLapTime = raceTime - car.lapStartTime;
    const lapFrac = car.trackS / spline.totalLength;
    if (car.curSectorIdx < 3 && lapFrac >= (car.curSectorIdx + 1) * 0.25 && lapFrac < 0.96) {
      car.sectorTimes[car.curSectorIdx] = car.currentLapTime;
      if (car.bestSectorTimes[car.curSectorIdx] !== null) {
        car.lastSplitDelta = car.currentLapTime - car.bestSectorTimes[car.curSectorIdx];
        car.lastSplitTimer = 3.2;
      }
      car.curSectorIdx += 1;
    }
  }
  if (car.lastSplitTimer > 0) car.lastSplitTimer = Math.max(0, car.lastSplitTimer - dt);
  return sSample;
}

export function computeAIInput(car, track, allCars, dt, raceTime = 10) {
  if (!car.isPlayer && car.launchReactionTimer > 0) {
    car.launchReactionTimer = Math.max(0, car.launchReactionTimer - dt);
    return { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false };
  }

  const spline = track.spline;
  const phys = car.tunedPhysics || car.def.physics;
  car.aiLaneTimer -= dt;
  if (car.aiLaneTimer <= 0) {
    car.aiLaneTimer = 2.4 + Math.random() * 2.6;
    car.aiTargetOffset = (Math.random() - 0.5) * 2.6;
  }
  car.aiLinePrefTimer = (car.aiLinePrefTimer || 0) - dt;
  if (car.aiLinePrefTimer <= 0) {
    car.aiLinePrefTimer = 7.0 + Math.random() * 6.0;
    car.aiLinePref = (Math.random() - 0.5) * 0.56;
  }

  const tier =
    car.aiTier ||
    (car.aiSkill >= 1.07 ? "GT_LEGEND" : car.aiSkill >= 0.99 ? "PRO" : "AMATEUR");
  const isSennaTier = tier === "SENNA";
  const isEliteTier = tier === "GT_LEGEND" || isSennaTier;
  // Tight slot-by-slot micro-variation keeps P2-P10 pack competitive without backmarkers falling 10s/lap behind
  const slotSpread = isSennaTier
    ? 0
    : Math.max(-0.007, Math.min(0.007, (car.aiSkill - (tier === "GT_LEGEND" ? 1.10 : tier === "PRO" ? 1.03 : 0.96)) * 0.14));

  // Physics-grounded grip utilization (strictly below 100% of true tire limit)
  let throttleCap = 0.935;
  let brakeMult = 0.82;
  let cornerMult = 0.880;
  let apexWeight = 0.40;
  let huntSlipstream = false;
  let steerMult = 1.00;
  let avoidDist = 13.0;
  let rampBase = 4.6;
  let rampVel = 0.095;

  if (isSennaTier) {
    throttleCap = 1.0;
    brakeMult = 0.972;
    cornerMult = 0.985;
    apexWeight = 0.98;
    huntSlipstream = true;
    steerMult = 1.22;
    avoidDist = 9.0;
    rampBase = 1.70;
    rampVel = 0.036;
  } else if (tier === "PRO") {
    throttleCap = 0.992;
    brakeMult = 0.922 + slotSpread * 0.35;
    cornerMult = 0.948 + slotSpread * 0.35;
    apexWeight = 0.78;
    huntSlipstream = true;
    steerMult = 1.10;
    avoidDist = 11.0;
    rampBase = 2.8;
    rampVel = 0.058;
  } else if (tier === "GT_LEGEND") {
    throttleCap = 1.0;
    brakeMult = 0.942 + slotSpread * 0.30;
    cornerMult = 0.962 + slotSpread * 0.25;
    apexWeight = 0.94;
    huntSlipstream = true;
    steerMult = 1.18;
    avoidDist = 10.0;
    rampBase = 2.65;
    rampVel = 0.052;
  } else {
    throttleCap = Math.max(0.92, Math.min(0.95, 0.935 + slotSpread * 0.30));
    brakeMult = 0.82 + slotSpread * 0.35;
    cornerMult = 0.880 + slotSpread * 0.35;
  }

  // Subtle positive-only catch-up when trailing behind the player; ZERO negative rubber-banding when leading!
  const playerCar = allCars ? allCars.find((c) => c.isPlayer) : null;
  if (!car.isPlayer && playerCar && raceTime > 3.0) {
    const distBehindPlayer = playerCar.totalDistance - car.totalDistance;
    if (distBehindPlayer > 0) {
      const refSpeed = Math.max(24, Math.abs(playerCar.speed) || 45);
      const gapSec = distBehindPlayer / refSpeed;
      const startGap = isSennaTier ? 0.90 : 1.35;
      if (gapSec > startGap) {
        const ramp = Math.min(1, (gapSec - startGap) / (isSennaTier ? 2.4 : 3.2));
        const maxBonus = isSennaTier ? 0.095 : tier === "GT_LEGEND" ? 0.075 : tier === "PRO" ? 0.050 : 0.030;
        const targetCatchup = ramp * maxBonus;
        car.aiCatchupBoost += (targetCatchup - (car.aiCatchupBoost || 0)) * Math.min(1, dt * 3.5);
      } else {
        car.aiCatchupBoost = Math.max(0, (car.aiCatchupBoost || 0) - dt * 0.07);
      }
    } else {
      car.aiCatchupBoost = 0;
    }
  } else {
    car.aiCatchupBoost = 0;
  }

  const sampleNow = spline.sampleAtS(car.trackS);
  const hwNow = (sampleNow.w || 14) * 0.5;
  const latSelf = Vec3.dot(Vec3.sub(car.pos, sampleNow.pos), sampleNow.right);
  const edgeRatio = Math.abs(latSelf) / Math.max(3.5, hwNow);
  const barRoom = Math.max(0.28, Math.min(1.0, ((track.def.barrierOffset ?? 4.5) - 0.75) / 2.0));
  const effApexW = isEliteTier ? apexWeight * Math.max(isSennaTier ? 0.52 : 0.42, barRoom) : apexWeight * barRoom;

  // Detect corner exit (past apex, curvature ahead opening up) so AI gets back to full power cleanly
  const cvNowAbs = Math.abs(sampleNow.curvature);
  const cvExitAbs = Math.abs(spline.sampleAtS(car.trackS + 16).curvature);
  const isOpeningExit = cvNowAbs > 0.008 && cvExitAbs < cvNowAbs * (isSennaTier ? 0.84 : isEliteTier ? 0.80 : 0.74) && edgeRatio < 0.76;

  // Match lightweight-chassis & GT LEGEND / SENNA setup bonuses from stepCarPhysics
  const lightChassisBonus =
    car.def.weightKg && car.def.weightKg < 720
      ? Math.min(0.09, (720 - car.def.weightKg) * 0.00046)
      : 0;
  const tierGripSetup = isSennaTier ? 1.31 : tier === "GT_LEGEND" ? 1.245 : tier === "PRO" ? 1.09 : 1.0;
  const tierBrakeSetup = isSennaTier ? 1.225 : tier === "GT_LEGEND" ? 1.175 : tier === "PRO" ? 1.07 : 1.0;
  const effGripBase = phys.grip * (1 + lightChassisBonus) * tierGripSetup;
  const curSpd = Math.max(0, car.speed);
  const rampBuffer = rampBase + curSpd * rampVel;
  let safeSpeed = phys.topSpeedMs * (isSennaTier ? 1.08 : tier === "GT_LEGEND" ? 1.085 : tier === "PRO" ? 1.03 : 0.95);
  let immediateCurv = 0;
  let nearCurv = 0;
  let nearSignedCurv = 0;
  let leadSignedCurv = 0;
  let controllingCornerCv = 0;

  // Extended 300m dense look-ahead so high-speed F1 cars never miss tight chicanes or S-bends
  const baseDownforce = (phys.downforce || 0.2) + (car.def.isF12026 ? 0.24 : 0);
  const lookDists = [
    0, 5, 10, 15, 20, 26, 32, 38, 45, 52, 60, 68, 76, 86, 96, 108, 120, 134, 148, 164, 182, 202, 224, 248, 274, 300,
  ];
  for (const d of lookDists) {
    const sMid = spline.sampleAtS(car.trackS + d);
    const sPre = spline.sampleAtS(car.trackS + d - 4.0);
    const sPost = spline.sampleAtS(car.trackS + d + 4.0);
    const sPre2 = spline.sampleAtS(car.trackS + d - 10.0);
    const sPost2 = spline.sampleAtS(car.trackS + d + 10.0);
    const rawCv = sMid.curvature;
    const smoothSignedCv = sPre.curvature * 0.20 + rawCv * 0.60 + sPost.curvature * 0.20;
    const wideAvgAbs =
      (Math.abs(sPre2.curvature) +
        Math.abs(sPre.curvature) +
        Math.abs(rawCv) +
        Math.abs(sPost.curvature) +
        Math.abs(sPost2.curvature)) *
      0.2;
    // Only brief shallow kinks (e.g. Macau Reservoir/Mandarin, Curva Grande, Eau Rouge) use wider chord averaging
    const isHighSpeedKink = Math.abs(rawCv) < 0.025 && wideAvgAbs < 0.015;
    const rawAbsCv = isHighSpeedKink
      ? Math.max(0.0012, wideAvgAbs * 0.70 + Math.abs(rawCv) * 0.30)
      : Math.max(0.0012, Math.abs(rawCv) * 0.96, Math.abs(smoothSignedCv));

    if (d <= 22) immediateCurv = Math.max(immediateCurv, Math.abs(rawCv));
    if (d <= 52) {
      nearCurv = Math.max(nearCurv, Math.abs(rawCv));
      if (Math.abs(rawCv) > Math.abs(nearSignedCurv)) nearSignedCurv = rawCv;
    }
    if (d >= 18 && d <= 86 && Math.abs(rawCv) > Math.abs(leadSignedCurv)) leadSignedCurv = rawCv;

    // Out-in-out chord relief + radius adjustment when running an alternate/outside dispersion line
    const roadW = sMid.w || 14;
    const chordRelief = isHighSpeedKink
      ? Math.min(16.0, roadW * (0.42 + 0.78 * effApexW))
      : Math.min(2.1, roadW * (0.045 + 0.135 * effApexW));
    let altRadiusDelta = 0;
    if ((car.aiAltLineTimer || 0) > 0 && Math.abs(rawCv) > 0.008) {
      // Outside of turn is +sign(rawCv) along right vector -> larger turning radius (+deltaR)
      const optLatHere = sMid.optLat || 0;
      const laneDiffFromOpt = (car.aiAltLaneOffset || 0) - optLatHere;
      const outwardShift = laneDiffFromOpt * Math.sign(rawCv);
      altRadiusDelta = Math.max(-2.2, Math.min(4.2, outwardShift * 0.65));
    }
    let cv = 1.0 / Math.max(3.5, (1.0 / rawAbsCv) + chordRelief + altRadiusDelta);
    if (d <= 9 && isOpeningExit && tier !== "AMATEUR") {
      cv *= 0.85;
    }

    // Strictly physics-grounded lateral grip limit matching stepCarPhysics (maxLatAccel = totalGrip * 16.5)
    const estV = Math.min(phys.topSpeedMs, Math.max(18, Math.sqrt((16.0 * (effGripBase + baseDownforce * 0.68)) / cv)));
    const dynDownforce = baseDownforce * Math.min(1.50, (estV * estV) / 4200);
    const dynGrip = effGripBase + dynDownforce;
    const stabilityMargin = 1.0 - Math.max(0, (phys.oversteerBias || 0) - 0.16) * 0.22;
    const latK = isHighSpeedKink ? (isEliteTier ? 17.6 : 16.8) : 16.2;
    const vGrip = Math.sqrt((latK * dynGrip) / cv) * stabilityMargin;
    const vSteer = ((isSennaTier ? 1.78 : isEliteTier ? 1.74 : tier === "PRO" ? 1.66 : 1.60) * (phys.turnInBias || 1.05)) / cv;
    const hairpinMargin = cv > 0.115 ? 0.88 : cv > 0.060 ? 0.93 : 1.0;
    const effCornerMult = isHighSpeedKink && isEliteTier ? 0.992 : cornerMult;
    const cornerV = Math.min(vGrip, vSteer) * effCornerMult * hairpinMargin;

    // Conservative actual braking decel -> dynamic brake distance (v^2 - v_corner^2) / (2 * a)
    const dragBrake = (estV * estV) * (phys.aeroDragCoeff || 0.00016) * 0.90;
    const effBrake = Math.max(
      11.5,
      (phys.brakePower || 34) * 0.515 * (1 + lightChassisBonus) * tierBrakeSetup * brakeMult + dragBrake + 0.90
    );
    const effDist = Math.max(0, d - rampBuffer);
    const allowV = effDist <= 0 ? cornerV : Math.sqrt(cornerV * cornerV + 2 * effBrake * effDist);
    if (allowV < safeSpeed) {
      safeSpeed = allowV;
      controllingCornerCv = cv;
    }
  }

  // Strict safe lateral boundary inside asphalt edge (prevents grass/wall excursions on all maneuvers)
  const safeEdge = Math.max(1.8, hwNow - 1.35);

  // Follow the minimum-curvature Out-In-Out Optimal Racing Line solved in ClosedSplineTrack
  // (SENNA locks 100% onto the pure optimal line; other tiers blend subtle natural variety)
  const optSampleAhead = spline.sampleAtS(car.trackS + Math.min(24, 6 + curSpd * 0.22));
  const rawOptLat = (sampleNow.optLat || 0) * 0.55 + (optSampleAhead.optLat || 0) * 0.45;
  const personalBias = isSennaTier
    ? 0
    : (car.aiLinePref || 0) * safeEdge * (nearCurv > 0.025 ? 0.18 : nearCurv > 0.008 ? 0.30 : 0.42);
  const optBlend = isSennaTier ? 1.0 : Math.max(0.45, Math.min(1.0, 0.35 + effApexW * 0.72));
  let racingLineOffset = rawOptLat * optBlend + personalBias;
  racingLineOffset = Math.max(-safeEdge, Math.min(safeEdge, racingLineOffset));

  // Tiered AI defending, smart overtaking & Multi-Line Dispersion (prevents 10-20 AI trains!)
  const defendAggro = isEliteTier ? 1.0 : tier === "PRO" ? 0.76 : 0.42;
  const defendRange = isSennaTier ? 42.0 : tier === "GT_LEGEND" ? 34.0 : tier === "PRO" ? 20.0 : 14.0;
  const overtakeRange = isSennaTier ? 28.0 : tier === "GT_LEGEND" ? 24.0 : tier === "PRO" ? 15.0 : 12.5;
  if (car.aiDefendLockTimer > 0) car.aiDefendLockTimer = Math.max(0, car.aiDefendLockTimer - dt);
  if (car.aiOvertakeTimer > 0) car.aiOvertakeTimer = Math.max(0, car.aiOvertakeTimer - dt);
  if (car.aiAltLineTimer > 0) car.aiAltLineTimer = Math.max(0, car.aiAltLineTimer - dt);

  let laneOffset = racingLineOffset;
  if (raceTime < 1.8 && car.gridSide) {
    // Hold staggered grid lane cleanly off the line before merging onto racing line
    laneOffset = car.gridSide * Math.min(3.6, hwNow * 0.46);
  }
  let draftTargetAhead = null;
  let bestAheadDist = Infinity;
  let defending = false;
  let overtaking = false;
  let sideBySideThreat = null;
  let closestBehind = null;
  let closestBehindDist = Infinity;
  let blockerAhead = null;
  let blockerAheadDist = Infinity;
  let idealLineTraffic = 0;
  const packAheadCars = [];

  if (allCars && allCars.length > 1) {
    for (let i = 0; i < allCars.length; i++) {
      const other = allCars[i];
      if (other === car || Math.abs(other.pos[1] - car.pos[1]) > 3.0) continue;
      const dPos = Vec3.sub(other.pos, car.pos);
      const dist = Vec3.len(dPos);
      const fwdDot = Vec3.dot(dPos, sampleNow.tangent);
      const latOther = Vec3.dot(Vec3.sub(other.pos, sampleNow.pos), sampleNow.right);
      const latGap = Math.abs(latOther - latSelf);

      // Detect side-by-side wheel-to-wheel battle (extended longitudinal envelope so AI never chops across a rival's nose!)
      if (Math.abs(fwdDot) <= 5.6 && latGap < 3.6) {
        if (!sideBySideThreat || latGap < sideBySideThreat.latGap) {
          sideBySideThreat = { other, latOther, latGap, fwdDot };
        }
      }

      // Detect rival attacking from behind (all tiers defend, scaled by tier aggression)
      if (fwdDot < -1.5 && fwdDot > -defendRange) {
        const closing = other.speed >= car.speed - 2.5 || -fwdDot < defendRange * 0.55;
        if (closing && -fwdDot < closestBehindDist) {
          closestBehindDist = -fwdDot;
          closestBehind = { other, latOther, fwdDot };
        }
      }

      if (fwdDot <= 0) continue;

      // Multi-Line Dispersion congestion scan (12m - 60m ahead along the optimal racing line)
      if (fwdDot >= 8.0 && fwdDot <= 60.0) {
        packAheadCars.push({ fwdDot, latOther });
        if (fwdDot >= 12.0 && Math.abs(latOther - racingLineOffset) < 2.95) {
          idealLineTraffic++;
        }
      }

      // Slipstream hunting (PRO & GT LEGEND on straights)
      if ((huntSlipstream || tier === "PRO") && nearCurv < 0.008 && fwdDot > 7.5 && fwdDot < 38.0 && fwdDot < bestAheadDist) {
        bestAheadDist = fwdDot;
        draftTargetAhead = other;
      }

      // Early closing-speed detection for slower / braking cars ahead -> dodge cleanly instead of rear-ending!
      const closingSpd = car.speed - other.speed;
      const fasterThanAhead = closingSpd > -1.2 || other.braking;
      const dynamicCheckDist = Math.min(
        34.0,
        Math.max(fasterThanAhead ? overtakeRange : avoidDist, closingSpd > 2.5 ? 10.0 + closingSpd * 0.95 : avoidDist)
      );
      if (dist < dynamicCheckDist && fwdDot < dynamicCheckDist && latGap < 2.85 && fwdDot < blockerAheadDist) {
        blockerAheadDist = fwdDot;
        blockerAhead = { other, latOther, latGap, fwdDot, closingSpd };
      }
    }

    // 1. Active High-Speed Overtaking / Early Rear-End Dodge: commit smoothly to open lane with generous safety margin
    let boxedInBehind = false;
    if (blockerAhead) {
      const latB = blockerAhead.latOther;
      const passGap = isSennaTier ? 2.65 : tier === "GT_LEGEND" ? 2.70 : 2.90;
      const leftLane = latB - passGap;
      const rightLane = latB + passGap;
      const leftRoom = leftLane >= -safeEdge;
      const rightRoom = rightLane <= safeEdge;

      let chosenLane = latSelf;
      if (leftRoom && rightRoom) {
        if (Math.abs(leadSignedCurv) > 0.005 && tier !== "AMATEUR") {
          const insideSign = -Math.sign(leadSignedCurv);
          chosenLane = insideSign < 0 ? leftLane : rightLane;
        } else {
          const leftClear = Math.abs(-safeEdge - leftLane);
          const rightClear = Math.abs(safeEdge - rightLane);
          chosenLane = leftClear > rightClear + 0.5 ? leftLane : rightClear > leftClear + 0.5 ? rightLane : (latSelf < latB ? leftLane : rightLane);
        }
      } else if (leftRoom) {
        chosenLane = leftLane;
      } else if (rightRoom) {
        chosenLane = rightLane;
      } else {
        chosenLane = latB > 0 ? -safeEdge : safeEdge;
        if (blockerAhead.fwdDot < 7.5 && blockerAhead.latGap < 2.25) {
          boxedInBehind = true;
        }
      }
      car.aiOvertakeOffset = Math.max(-safeEdge, Math.min(safeEdge, chosenLane));
      car.aiOvertakeTimer = isSennaTier ? 0.75 : tier === "GT_LEGEND" ? 0.85 : 1.05;
      laneOffset = car.aiOvertakeOffset;
      overtaking = true;
    } else if (car.aiOvertakeTimer > 0) {
      laneOffset = car.aiOvertakeOffset;
      overtaking = true;
    }

    // 2. Clean Side-by-Side Safety Margin (NEVER cut across a car that is alongside!)
    if (sideBySideThreat) {
      const rivalSide = sideBySideThreat.latOther >= latSelf ? 1 : -1;
      const minSep = isSennaTier ? 2.65 : tier === "GT_LEGEND" ? 2.85 : tier === "PRO" ? 2.95 : 3.15;
      const safeCap = sideBySideThreat.latOther - rivalSide * minSep;
      // Enforce strict lateral separation even if overtaking/racing-line wanted to cut across rival
      if (rivalSide > 0) {
        laneOffset = Math.min(laneOffset, safeCap);
      } else {
        laneOffset = Math.max(laneOffset, safeCap);
      }
      laneOffset = Math.max(-safeEdge, Math.min(safeEdge, laneOffset));
      defending = true;
    }

    // 3. Coordinated Multi-Car Corner Blocking ("Block the Corner") & Tiered Defensive Positioning
    if (!overtaking && !defending && closestBehind) {
      const hasCornerAhead = Math.abs(leadSignedCurv) > 0.0045 || Math.abs(nearSignedCurv) > 0.0055;
      let multiBlocked = false;

      if (hasCornerAhead && playerCar && !car.isPlayer) {
        const myAheadOfPlayer = car.totalDistance - playerCar.totalDistance;
        if (myAheadOfPlayer > 1.5 && myAheadOfPlayer < 46.0) {
          const defenders = allCars
            .filter(
              (c) =>
                !c.isPlayer &&
                Math.abs(c.pos[1] - car.pos[1]) < 3.0 &&
                c.totalDistance - playerCar.totalDistance > 1.5 &&
                c.totalDistance - playerCar.totalDistance < 46.0
            )
            .sort((a, b) => a.totalDistance - b.totalDistance);

          if (defenders.length >= 2) {
            const mySlot = defenders.indexOf(car);
            if (mySlot >= 0 && mySlot < 3) {
              const cornerSign = Math.abs(nearSignedCurv) > 0.0055 ? nearSignedCurv : leadSignedCurv;
              const insideSign = -Math.sign(cornerSign || 1);
              // Slot 0 locks inside apex, Slot 1 covers center/mid-exit, Slot 2 covers outside line
              let slotOffset;
              if (mySlot === 0) slotOffset = insideSign * safeEdge * 0.70;
              else if (mySlot === 1) slotOffset = -insideSign * safeEdge * 0.14;
              else slotOffset = -insideSign * safeEdge * 0.66;
              laneOffset = Math.max(-safeEdge, Math.min(safeEdge, slotOffset));
              defending = true;
              multiBlocked = true;
            }
          }
        }
      }

      if (!multiBlocked && hasCornerAhead) {
        // Single-car inside apex protection (Senna hugs the inside tightly on fast kinks & bends so no gap opens)
        const cornerSign = Math.abs(nearSignedCurv) > 0.006 ? nearSignedCurv : leadSignedCurv;
        const insideSign = -Math.sign(cornerSign);
        const insideDepth = (isSennaTier ? 0.74 : tier === "GT_LEGEND" ? 0.60 : tier === "PRO" ? 0.42 : 0.28) * (isEliteTier ? Math.max(isSennaTier ? 0.74 : 0.66, barRoom) : barRoom);
        const defendTarget = Math.max(-safeEdge, Math.min(safeEdge, insideSign * hwNow * insideDepth));
        laneOffset = laneOffset * (1 - defendAggro) + defendTarget * defendAggro;
        defending = true;
      } else if (!multiBlocked && (isEliteTier || (tier === "PRO" && closestBehindDist < 12.0))) {
        // Single clean defensive block on straight to break slipstream (locked for 1.3s -> no zig-zagging!)
        if (car.aiDefendLockTimer <= 0) {
          const blockTarget = Math.max(-safeEdge * 0.72, Math.min(safeEdge * 0.72, closestBehind.latOther));
          car.aiDefendOffset = latSelf + (blockTarget - latSelf) * (isSennaTier ? 0.96 : tier === "GT_LEGEND" ? 0.85 : 0.55);
          car.aiDefendLockTimer = isSennaTier ? 1.15 : tier === "GT_LEGEND" ? 1.4 : 1.8;
        }
        laneOffset = Math.max(-safeEdge, Math.min(safeEdge, car.aiDefendOffset));
        defending = true;
      }
    }

    // 4. Multi-Line Dispersion (10-20 AI pack fanning across Outside / Mid / Inside lines)
    // Prevents single-file conga lines on Lap 1 and heavy braking zones, returning smoothly only when clear!
    if (!overtaking && !defending && !isSennaTier && raceTime >= 1.6) {
      const inBrakingApproach = car.speed > safeSpeed * 0.93 || nearCurv > 0.015;
      const congested = idealLineTraffic >= 2 || (idealLineTraffic >= 1 && (raceTime < 14.0 || inBrakingApproach));

      if (congested) {
        car.aiIdealClearTimer = 0;
        if ((car.aiAltLineTimer || 0) <= 0) {
          // Candidate lanes: Outside line (preferred in braking/corners), Center/Mid line, Defensive Inside line
          const cornerSign = Math.abs(nearSignedCurv) > 0.005 ? nearSignedCurv : (Math.abs(leadSignedCurv) > 0.005 ? leadSignedCurv : (racingLineOffset >= 0 ? -1 : 1));
          const outsideSign = Math.sign(cornerSign || 1);
          const candidates = [
            { offset: outsideSign * safeEdge * 0.72, pref: inBrakingApproach ? -0.35 : -0.15 }, // Outside line
            { offset: 0, pref: 0.0 }, // Mid line
            { offset: -outsideSign * safeEdge * 0.68, pref: 0.15 }, // Inside line
          ];

          let bestLane = candidates[0].offset;
          let bestScore = Infinity;
          for (const cand of candidates) {
            const cOff = Math.max(-safeEdge, Math.min(safeEdge, cand.offset));
            // Skip candidate too close to already-congested ideal line
            let score = cand.pref + (Math.abs(cOff - racingLineOffset) < 1.8 ? 1.8 : 0);
            for (const p of packAheadCars) {
              const dLat = Math.abs(p.latOther - cOff);
              if (dLat < 2.85) {
                score += (2.85 - dLat) * (p.fwdDot < 28 ? 2.4 : 1.2);
              }
            }
            // Prefer smoother transition from current lateral position
            score += Math.abs(cOff - latSelf) * 0.08;
            if (score < bestScore) {
              bestScore = score;
              bestLane = cOff;
            }
          }
          car.aiAltLaneOffset = bestLane;
          car.aiAltLineTimer = 2.2 + Math.random() * 1.3;
        }
        laneOffset = car.aiAltLaneOffset;
      } else if ((car.aiAltLineTimer || 0) > 0) {
        // Hold alternate line smoothly until ideal line ahead stays clear for >= 1.1s
        car.aiIdealClearTimer = (car.aiIdealClearTimer || 0) + dt;
        if (car.aiIdealClearTimer >= 1.1) {
          car.aiAltLineTimer = 0;
          car.aiIdealClearTimer = 0;
        } else {
          laneOffset = car.aiAltLaneOffset;
        }
      }
    }

    // 5. Slipstream hunting when clear ahead (only when not dispersed onto an alternate lane)
    if (!overtaking && !defending && (car.aiAltLineTimer || 0) <= 0 && draftTargetAhead && bestAheadDist >= 11.0 && draftTargetAhead.speed >= car.speed * 0.88) {
      const latAhead = Vec3.dot(Vec3.sub(draftTargetAhead.pos, sampleNow.pos), sampleNow.right);
      laneOffset = Math.max(-safeEdge, Math.min(safeEdge, latAhead));
    }
  }

  // Edge-deviation recovery: if drifting past 72% of half-width, pull firmly back inside safe asphalt
  let edgeRecoveryBoost = 1.0;
  let edgeThrottleCap = 1.0;
  if (edgeRatio > 0.72) {
    const excess = Math.min(1, (edgeRatio - 0.72) / 0.28);
    const pullInside = -Math.sign(latSelf) * Math.min(safeEdge * 0.45, hwNow * 0.35 * excess);
    laneOffset = laneOffset * (1 - excess * 0.78) + pullInside * (excess * 0.78);
    edgeRecoveryBoost = 1.0 + excess * 0.65;
    const movingOutward = Math.sign(latSelf) * (car.lateralSpeed || 0) > 0.4;
    if (movingOutward || edgeRatio > 0.88) {
      edgeThrottleCap = Math.max(0.58, 1.0 - excess * 0.42);
    }
  }
  laneOffset = Math.max(-safeEdge, Math.min(safeEdge, laneOffset));

  // Smoothly slew lateral target so overtaking/defending never causes violent steering scrub on straights
  const laneSlewRate =
    sideBySideThreat
      ? 8.5
      : isSennaTier
        ? (overtaking ? 6.8 : defending ? 6.0 : 4.8)
        : tier === "GT_LEGEND"
          ? (overtaking ? 6.4 : defending ? 5.6 : 4.4)
          : (overtaking ? 5.0 : defending ? 4.4 : 3.5);
  car.aiSmoothLane += (laneOffset - (car.aiSmoothLane || 0)) * Math.min(1, dt * laneSlewRate);

  const lookDist =
    immediateCurv > 0.095
      ? 3.8 + curSpd * 0.065
      : immediateCurv > 0.045
        ? 4.8 + curSpd * 0.08
        : immediateCurv > 0.024
          ? 6.0 + curSpd * 0.10
          : nearCurv > 0.013
            ? 9.0 + curSpd * 0.15
            : 14.5 + curSpd * 0.23;
  const targetSample = spline.sampleAtS(car.trackS + lookDist);
  const targetSafeEdge = Math.max(1.8, (targetSample.w || 14) * 0.5 - 1.35);
  const clampedOffset = Math.max(-targetSafeEdge, Math.min(targetSafeEdge, car.aiSmoothLane));
  const targetPt = Vec3.add(targetSample.pos, Vec3.scale(targetSample.right, clampedOffset));
  const toTarget = Vec3.sub(targetPt, car.pos);
  const desiredHeading = Math.atan2(toTarget[0], toTarget[2]);
  let headingErr = desiredHeading - car.heading;
  while (headingErr > Math.PI) headingErr -= Math.PI * 2;
  while (headingErr < -Math.PI) headingErr += Math.PI * 2;
  const steerGain = (immediateCurv > 0.022 ? 3.2 : 2.4) * steerMult * edgeRecoveryBoost;
  const steer = Math.max(-1, Math.min(1, headingErr * steerGain));

  let throttle = throttleCap * edgeThrottleCap;
  let brake = 0;
  const speedExcess = car.speed - safeSpeed;
  const isMildCorner = controllingCornerCv < 0.017;
  // On mild high-speed sweepers, use smooth progressive lift-off / gentle trail-brake instead of sudden 100% brake slams;
  // on genuine braking zones, hold full throttle right up to the braking point then brake crisply!
  const brakeStart = isMildCorner ? 2.2 : (isEliteTier ? 0.95 : tier === "PRO" ? 0.75 : 0.55);
  if (speedExcess > brakeStart) {
    const brakeExcess = speedExcess - brakeStart;
    throttle = 0;
    if (isMildCorner) {
      brake = Math.min(0.48, (0.14 + brakeExcess / 8.0) * Math.min(1.15, brakeMult + 0.10));
    } else {
      brake = Math.min(1, (0.34 + brakeExcess / 4.0) * Math.min(1.22, brakeMult + 0.14));
    }
  } else if (speedExcess > 0.10 && !isOpeningExit) {
    if (isMildCorner) {
      const liftFrac = Math.min(1, speedExcess / brakeStart);
      throttle = Math.max(0.35, throttle * (1.0 - liftFrac * 0.52));
    } else {
      throttle = Math.min(throttle, isEliteTier ? 0.92 : tier === "PRO" ? 0.84 : 0.70);
    }
  }

  // Anti-pileup & closing-speed rear-end safety: dodge first (above), then ease/trail-brake cleanly only if closing rapidly directly behind
  if (raceTime < 2.2 && blockerAhead && blockerAheadDist < 6.8 && blockerAhead.latGap < 2.15 && blockerAhead.other.speed < car.speed + 0.5) {
    throttle = Math.min(throttle, 0.55);
  } else if (car.speed > 12 && blockerAhead && blockerAhead.latGap < 2.05 && blockerAhead.closingSpd > 3.2) {
    const tti = blockerAhead.fwdDot / Math.max(1.0, blockerAhead.closingSpd);
    if ((blockerAhead.fwdDot < 5.2 && blockerAhead.closingSpd > 4.0) || (tti < 0.72 && blockerAhead.fwdDot < 11.0)) {
      throttle = 0;
      brake = Math.max(brake, Math.min(0.68, 0.18 + blockerAhead.closingSpd / 20.0));
    } else if (tti < 1.25 && blockerAhead.fwdDot < 13.5) {
      throttle = Math.min(throttle, 0.52);
    }
  }

  // 2026 F1 MOM deployment: deploy aggressively on genuine straights so Apex-26 AI matches player pace
  const momTactical =
    isEliteTier
      ? (overtaking || defending || bestAheadDist < 36 || car.ersBattery > 0.18)
      : tier === "PRO"
        ? (overtaking || defending || bestAheadDist < 26 || car.ersBattery > 0.40)
        : (overtaking && car.ersBattery > 0.80);
  const boost =
    car.def.isF12026 &&
    momTactical &&
    nearCurv < 0.0055 &&
    immediateCurv < 0.0040 &&
    car.ersBattery > (isEliteTier ? 0.14 : tier === "PRO" ? 0.35 : 0.78) &&
    throttle >= 0.92;

  return { throttle, brake, steer, handbrake: false, boost };
}

export function enforceTrackBounds(car, track) {
  const spline = track.spline;
  const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
  car.trackS = proj.s;
  const sSample = proj.sample;
  const sideBarrier = proj.lateral < 0 ? (sSample.barrierL ?? (track.def.barrierOffset ?? 4.5)) : (sSample.barrierR ?? (track.def.barrierOffset ?? 4.5));
  const effectiveBarrier = sSample.bridge ? 0.55 : sideBarrier;
  const maxLat = Math.max(sSample.w * 0.25, sSample.w * 0.5 + effectiveBarrier - 1.25);
  if (Math.abs(proj.lateral) > maxLat) {
    const sign = Math.sign(proj.lateral);
    const clampedPos = Vec3.add(sSample.pos, Vec3.scale(sSample.right, sign * maxLat));
    car.pos[0] = clampedPos[0];
    car.pos[2] = clampedPos[2];
    const normalImpact = Math.max(0, sign * Vec3.dot(car.vel, sSample.right));
    const wallRetain = normalImpact <= 1.5
      ? 0.86
      : Math.max(0.40, 0.86 - (normalImpact - 1.2) * 0.034);
    const tangentSpeed = Vec3.dot(car.vel, sSample.tangent);
    car.vel = Vec3.scale(sSample.tangent, tangentSpeed * wallRetain);
    car.speed = tangentSpeed * wallRetain;
    if (Math.abs(tangentSpeed) > 6) {
      car.wallScrapeTimer = Math.max(car.wallScrapeTimer, Math.min(0.38, 0.20 + normalImpact * 0.022));
    }
  }
  car.pos[1] = getRoadSurfaceY(sSample, proj.lateral, track.def) + 0.002;
}

export function resolveCarCollisions(cars) {
  // Dual-sphere (front + rear axle) car footprint prevents nose/tail and side clipping
  const axleOffset = 1.15;
  const minDist = 2.04;
  const minDistSq = minDist * minDist;

  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      const aFx = Math.sin(a.heading) * axleOffset;
      const aFz = Math.cos(a.heading) * axleOffset;

      for (let j = i + 1; j < cars.length; j++) {
        const b = cars[j];
        if (Math.abs(b.pos[1] - a.pos[1]) > 2.5) continue;

        const bFx = Math.sin(b.heading) * axleOffset;
        const bFz = Math.cos(b.heading) * axleOffset;

        const aSpheres = [
          [a.pos[0] + aFx, a.pos[2] + aFz],
          [a.pos[0] - aFx, a.pos[2] - aFz],
        ];
        const bSpheres = [
          [b.pos[0] + bFx, b.pos[2] + bFz],
          [b.pos[0] - bFx, b.pos[2] - bFz],
        ];

        for (let sa = 0; sa < 2; sa++) {
          for (let sb = 0; sb < 2; sb++) {
            const dx = bSpheres[sb][0] - aSpheres[sa][0];
            const dz = bSpheres[sb][1] - aSpheres[sa][1];
            const dSq = dx * dx + dz * dz;
            if (dSq < minDistSq) {
              const dist = Math.sqrt(dSq);
              const nx = dist > 0.001 ? dx / dist : Math.cos(a.heading);
              const nz = dist > 0.001 ? dz / dist : -Math.sin(a.heading);
              const overlap = (minDist - dist) * 0.52;

              a.pos[0] -= nx * overlap;
              a.pos[2] -= nz * overlap;
              b.pos[0] += nx * overlap;
              b.pos[2] += nz * overlap;

              if (iter === 0) {
                const rvx = b.vel[0] - a.vel[0];
                const rvz = b.vel[2] - a.vel[2];
                const relNorm = rvx * nx + rvz * nz;
                if (relNorm < 0) {
                  if (relNorm < -1.8) {
                    const hitStrength = Math.min(1, Math.abs(relNorm) / 28);
                    if (a.isPlayer) {
                      a.collisionCount += 1;
                      a.pendingCollision = Math.max(a.pendingCollision, hitStrength);
                    }
                    if (b.isPlayer) {
                      b.collisionCount += 1;
                      b.pendingCollision = Math.max(b.pendingCollision, hitStrength);
                    }
                  }
                  const impulse = -relNorm * 0.68;
                  a.vel[0] -= nx * impulse;
                  a.vel[2] -= nz * impulse;
                  b.vel[0] += nx * impulse;
                  b.vel[2] += nz * impulse;
                  a.speed = a.vel[0] * Math.sin(a.heading) + a.vel[2] * Math.cos(a.heading);
                  b.speed = b.vel[0] * Math.sin(b.heading) + b.vel[2] * Math.cos(b.heading);
                }
              }
            }
          }
        }
      }
    }
  }

  // Hard barrier safety pass after every car-to-car collision.
  for (const car of cars) {
    if (!car._trackSpline) continue;
    const spline = car._trackSpline;
    const barrierOffset = car._trackBarrierOffset ?? 4.5;
    const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
    const effectiveBarrier = proj.sample.bridge ? 0.55 : barrierOffset;
    const maxLat = Math.max(proj.sample.w * 0.25, proj.sample.w * 0.5 + effectiveBarrier - 1.25);

    if (Math.abs(proj.lateral) > maxLat) {
      const sign = Math.sign(proj.lateral);
      const clamped = Vec3.add(proj.sample.pos, Vec3.scale(proj.sample.right, sign * maxLat));
      car.pos[0] = clamped[0];
      car.pos[1] = getRoadSurfaceY(proj.sample, proj.lateral, car._trackDef) + 0.015;
      car.pos[2] = clamped[2];

      const tangentSpeed = Vec3.dot(car.vel, proj.sample.tangent);
      car.vel = Vec3.scale(proj.sample.tangent, tangentSpeed * 0.84);
      car.speed = tangentSpeed * 0.84;
      car.trackS = proj.s;

      const trackHeading = Math.atan2(proj.sample.tangent[0], proj.sample.tangent[2]);
      let diff = trackHeading - car.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      car.heading += diff * 0.35;
    }
  }
}
