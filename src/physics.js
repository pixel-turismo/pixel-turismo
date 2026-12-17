import { Vec3 } from "./math.js";

export function getRoadSurfaceY(sample, lateral = 0, trackDef = null) {
  const hw = (sample.w || 14) * 0.5;
  const absLat = Math.abs(lateral);
  let y = sample.pos[1] + (sample.right[1] || 0) * lateral;
  const kerbThresh = trackDef?.id === "spa" ? 0.0028 : 0.0095;
  const sharp = Math.abs(sample.curvature || 0) > kerbThresh;
  if (sharp && absLat > hw && absLat <= hw + 1.25) {
    const kerbFrac = (absLat - hw) / 1.25;
    y += 0.07 * (sample.up[1] || 1) * kerbFrac;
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
    this.rpm = 1400;
    this.gear = 1;
    this.shiftFlash = 0;
    this.braking = false;
    this.brakeLevel = 0;
    this.throttleInput = 0;
    this.brakeInput = 0;
    this.prevThrottle = 0;
    this.boostPressure = 0;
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
    this.slipstreamActive = 0;
  }

  placeOnGrid(spline, slotIndex, totalGrid = 6, trackDef = null) {
    const row = Math.floor(slotIndex / 2);
    const side = slotIndex % 2 === 0 ? -1 : 1;
    const distBehind = 11 + row * 9.5;
    const s = (spline.totalLength - distBehind + spline.totalLength) % spline.totalLength;
    const sample = spline.sampleAtS(s);
    const lat = side * 3.1;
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
    this.pendingShift = 0;
    this.pendingBOV = 0;
    this.pendingCollision = 0;
    this.curSectorIdx = 0;
    this.sectorTimes = [0, 0, 0, 0];
    this.bestSectorTimes = [null, null, null, null];
    this.lastSplitDelta = null;
    this.lastSplitTimer = 0;
    this.aiTargetOffset = side * 3.1 * 0.7;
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
  const isTurboCar = car.def.engineType.includes("turbo") || car.def.engineType === "rotary";
  if (isTurboCar) {
    const targetBoost = throttle > 0.12 ? Math.min(1.0, throttle * 0.62 + (car.rpm / car.def.redlineRPM) * 0.45) : 0;
    if (car.isPlayer && car.prevThrottle > 0.45 && throttle < 0.14 && car.boostPressure > 0.36) {
      car.pendingBOV = Math.max(car.pendingBOV, car.boostPressure);
    }
    car.boostPressure += (targetBoost - car.boostPressure) * Math.min(1, dt * (throttle > 0.12 ? 4.8 : 8.5));
  } else if (car.def.isF12026) {
    car.boostPressure = car.momActive ? 1.0 : car.ersBattery * 0.45;
  } else {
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
      if (fwdDot > 3.5 && fwdDot < 34.0) {
        const latDiff = Math.abs(dx * right[0] + dz * right[2]);
        if (latDiff < 2.6) {
          const strength = (1.0 - (fwdDot - 3.5) / 30.5) * (1.0 - latDiff / 2.6);
          if (strength > car.slipstreamActive) car.slipstreamActive = strength;
        }
      }
    }
    if (car.slipstreamActive > 0) {
      dragMult *= 1.0 - car.slipstreamActive * 0.24;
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
  const maxSteer = 0.62 - speedNorm * 0.34;
  car.steerAngle += ((steerIn * maxSteer) - car.steerAngle) * Math.min(1, dt * (car.isPlayer ? 6.5 : 8.5) * (phys.steerResponse || 1));

  const topSpeed =
    phys.topSpeedMs *
    (car.aeroMode === "X" ? 1.07 : 1.0) *
    (car.momActive ? 1.06 : 1.0) *
    (1 + car.slipstreamActive * 0.045);
  const aeroDrag = 0.00016 * dragMult * (1 + phys.downforce * 0.1);
  const rollingRes = car.onGravel ? 7.5 : car.offRoad ? 4.6 : 0.012;

  let accelForce = 0;
  if (throttle > 0) {
    const speedRatio = Math.max(0, vFwd / topSpeed);
    const torqueBand = Math.max(0, 1.2 - 0.96 * Math.pow(speedRatio, 1.6));
    const offTrackPowerCut = car.onGravel ? 0.45 : car.offRoad && vFwd > 24 ? 0.62 : 1.0;
    accelForce += throttle * phys.accel * 0.4 * torqueBand * boostMult * offTrackPowerCut;
  }

  car.braking = false;
  if (brake > 0) {
    car.brakeLevel = Math.min(1, car.brakeLevel + dt * 3.4);
    if (vFwd > 0.8) {
      accelForce -= car.brakeLevel * phys.brakePower * 0.56;
      car.braking = true;
      car.stopHoldTimer = 0;
    } else {
      car.stopHoldTimer += dt;
      if (car.stopHoldTimer > 0.35) accelForce -= brake * 11.5;
      else vFwd = Math.max(0, vFwd - 12 * dt);
    }
  } else {
    car.brakeLevel = Math.max(0, car.brakeLevel - dt * 8);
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

  const gripBase = phys.grip * (car.onGravel ? 0.54 : car.offRoad ? 0.68 : car.onKerb ? 0.94 : 1.0);
  const downforceGrip = (phys.downforce + extraDownforce) * Math.min(1.35, (vFwd * vFwd) / 4500);
  const totalGrip = gripBase + downforceGrip;

  const df = phys.driftFactor ?? 0.90;
  let trailBite = 1.0;
  if (car.braking) trailBite = car.brakeLevel < 0.72 ? (1.12 + (1 - df) * 0.14) : 0.88;
  else if (throttle > 0.8 && (car.def.drivetrain === "4WD" || car.def.drivetrain === "FF")) trailBite = 0.95;

  const dirSign = vFwd >= -0.2 ? 1 : -1;
  const turnAuthority = Math.min(1, Math.abs(vFwd) / 5.5);
  const canDrift = handbrake && !car.def.isF12026 && Math.abs(vFwd) > 7;
  const heavyTrailDrift = !canDrift && car.braking && car.brakeLevel > 0.55 && Math.abs(steerIn) > 0.35 && df < 0.82 && Math.abs(vFwd) > 14;
  const handbrakeTurnBoost = canDrift ? (1.58 + (1 - df) * 0.68) : 1.0;
  const requestedYaw = (car.steerAngle * 3.15 * turnAuthority * handbrakeTurnBoost * trailBite * dirSign) / (1 + Math.abs(vFwd) * 0.0042);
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
      ? 4.6 * totalGrip * (0.76 + df * 0.28)
      : 6.0 * totalGrip;
  const worldVel = Vec3.add(Vec3.scale(forward, vFwd), Vec3.scale(right, vLat));
  let nextFwd = Vec3.dot(worldVel, newFwd);
  let nextLat = Vec3.dot(worldVel, newRight);

  if (canDrift && Math.abs(steerIn) > 0.15) {
    const kickScale = 0.22 + (1 - df) * 0.16;
    nextLat -= Math.sign(steerIn) * Math.min(16, Math.abs(nextFwd) * kickScale) * Math.abs(steerIn) * dt * 5.8;
  }

  nextLat *= Math.exp(-latSlipDamp * dt);

  const slip = Math.abs(nextLat) / (Math.abs(nextFwd) + 4);
  car.slipRatio = Math.min(1, Math.max(slip * 1.65, canDrift ? 0.55 : car.scrubLoad * 0.72));

  if (Math.abs(nextFwd) > 2.5) {
    const cornerLoad = Math.min(2.6, reqLatAccel / 12);
    const steerScrub = Math.sin(Math.abs(car.steerAngle)) * cornerLoad * (canDrift ? 4.2 : 7.5 + totalGrip * 3.2);
    const inducedAeroDrag = (phys.downforce + extraDownforce) * Math.abs(car.steerAngle) * Math.abs(nextFwd) * 0.14;
    const slipDragMult = canDrift ? 0.52 : 1.0;
    const slipDrag = (Math.max(0, slip - 0.04) * (10.5 + totalGrip * 6.5) + Math.abs(nextLat * yawRate) * 0.35) * slipDragMult;
    nextFwd -= Math.sign(nextFwd) * Math.min(Math.abs(nextFwd) * 0.45, (steerScrub + inducedAeroDrag + slipDrag) * dt);
  }

  car.vel = Vec3.add(Vec3.scale(newFwd, nextFwd), Vec3.scale(newRight, nextLat));
  car.pos = Vec3.add(car.pos, Vec3.scale(car.vel, dt));
  car.speed = nextFwd;
  car.lateralSpeed = nextLat;
  car.wheelSpin += (car.speed / 0.33) * dt;

  car.bodyRoll += (Math.max(-0.08, Math.min(0.08, (nextLat * 0.008) - steerIn * 0.035)) - car.bodyRoll) * Math.min(1, dt * 10);
  car.bodyPitch += (Math.max(-0.05, Math.min(0.05, -accelForce * 0.0018)) - car.bodyPitch) * Math.min(1, dt * 10);

  const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
  car.prevTrackS = car.trackS;
  car.trackS = proj.s;
  const sSample = proj.sample;
  const hw = sSample.w * 0.5;
  const absLat = Math.abs(proj.lateral);

  car.onKerb = absLat >= hw - 0.3 && absLat <= hw + 1.25;
  car.offRoad = absLat > hw + 1.25;
  car.onGravel = car.offRoad && !track.def.hasHarbor && !sSample.bridge && !sSample.tunnel && ((proj.lateral < 0 && sSample.curvature > 0.013) || (proj.lateral > 0 && sSample.curvature < -0.013));

  // Barrier collision (bridge uses tighter 0.55m deck guardrail!)
  const effectiveBarrier = sSample.bridge ? 0.55 : barrierOffset;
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

    // Project velocity onto track tangent with slight inward bounce so car never clips past wall
    const tangentSpeed = Vec3.dot(car.vel, sSample.tangent);
    const inwardVel = Vec3.scale(sSample.right, -sign * 1.8);
    car.vel = Vec3.add(Vec3.scale(sSample.tangent, tangentSpeed * 0.84), inwardVel);
    car.speed = tangentSpeed * 0.84;

    const trackHeading = Math.atan2(sSample.tangent[0], sSample.tangent[2]);
    let diff = trackHeading - car.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    car.heading += diff * Math.min(1, dt * 7);

    if (particles && Math.abs(car.speed) > 10 && Math.random() < 0.7) {
      particles.push({ pos: [car.pos[0], sSample.pos[1] + 0.5, car.pos[2]], vel: [(Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6], color: [1, 0.82, 0.25], size: 0.26, life: 0.25 });
    }
  }

  const kerbBump = car.onKerb && Math.abs(car.speed) > 8 ? Math.abs(Math.sin(raceTime * 55)) * 0.025 : 0;
  car.pos[1] = getRoadSurfaceY(sSample, proj.lateral, track.def) + kerbBump + 0.015;

  if (particles) {
    if ((car.slipRatio > 0.28 || (handbrake && Math.abs(car.speed) > 8)) && Math.random() < 0.55) {
      particles.push({ pos: [car.pos[0] - newFwd[0] * 1.4 + (Math.random() - 0.5) * 1.2, car.pos[1] + 0.2, car.pos[2] - newFwd[2] * 1.4 + (Math.random() - 0.5) * 1.2], vel: [(Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.2, (Math.random() - 0.5) * 1.5], color: car.onGravel ? [0.76, 0.66, 0.48] : car.offRoad ? [0.46, 0.56, 0.34] : [0.85, 0.86, 0.88], size: 0.55 + Math.random() * 0.35, life: 0.42 });
    }
    if (car.momActive && Math.random() < 0.75) {
      particles.push({ pos: [car.pos[0] - newFwd[0] * 2.1, car.pos[1] + 0.32, car.pos[2] - newFwd[2] * 2.1], vel: [-newFwd[0] * 4, 0.4, -newFwd[2] * 4], color: [0.2, 0.85, 1], size: 0.34, life: 0.18 });
    }
  }

  const prevGear = car.gear;
  if (car.speed < -0.5) {
    car.gear = 0;
    car.rpm = 1800 + Math.min(4500, Math.abs(car.speed) * 260);
  } else {
    const gears = phys.gears || 6;
    const normSpd = Math.max(0, car.speed) / phys.topSpeedMs;
    car.gear = Math.max(1, Math.min(gears, Math.floor(normSpd * gears * 0.96) + 1));
    const gearFloor = ((car.gear - 1) / gears) * phys.topSpeedMs * 0.88;
    const gearCeil = (car.gear / gears) * phys.topSpeedMs * 1.04;
    const inGearFrac = Math.max(0, Math.min(1.05, (car.speed - gearFloor) / Math.max(5, gearCeil - gearFloor)));
    car.rpm = (car.def.isF12026 ? 4200 : 1250) + inGearFrac * (car.def.redlineRPM - (car.def.isF12026 ? 4200 : 1250));
  }
  if (car.gear > prevGear && car.gear > 1) {
    car.shiftFlash = 0.14;
    if (car.isPlayer && car.speed > 6) car.pendingShift = 1;
    if (particles) {
      particles.push({ pos: [car.pos[0] - newFwd[0] * 2.1, car.pos[1] + 0.3, car.pos[2] - newFwd[2] * 2.1], vel: [-newFwd[0] * 3, 0.3, -newFwd[2] * 3], color: [1, 0.55, 0.15], size: 0.42, life: 0.12 });
    }
  } else if (car.gear < prevGear && car.gear >= 1 && car.isPlayer && car.speed > 12) {
    car.pendingShift = -1;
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

export function computeAIInput(car, track, allCars, dt) {
  const spline = track.spline;
  const phys = car.tunedPhysics || car.def.physics;
  car.aiLaneTimer -= dt;
  if (car.aiLaneTimer <= 0) {
    car.aiLaneTimer = 2.0 + Math.random() * 2.4;
    car.aiTargetOffset = (Math.random() - 0.5) * 2.8;
  }

  const tier =
    car.aiTier ||
    (car.aiSkill >= 1.07 ? "GT_LEGEND" : car.aiSkill >= 0.99 ? "PRO" : "AMATEUR");
  // Fine slot-by-slot micro-variation keeps packs spread cleanly without breaking tier separation
  const slotSpread = Math.max(-0.02, Math.min(0.02, (car.aiSkill - (tier === "GT_LEGEND" ? 1.10 : tier === "PRO" ? 1.03 : 0.96)) * 0.35));

  let throttleCap = 0.875;
  let brakeMult = 0.72;
  let cornerMult = 0.84;
  let apexWeight = 0.14;
  let huntSlipstream = false;
  let steerMult = 0.92;
  let avoidDist = 13.0;
  let rampBase = 10.5;
  let rampVel = 0.23;

  if (tier === "PRO") {
    throttleCap = Math.min(0.985, 0.975 + slotSpread * 0.25);
    brakeMult = 0.98 + slotSpread;
    cornerMult = 0.995 + slotSpread;
    apexWeight = 0.66;
    huntSlipstream = false;
    steerMult = 1.04;
    avoidDist = 11.0;
    rampBase = 5.2;
    rampVel = 0.125;
  } else if (tier === "GT_LEGEND") {
    throttleCap = 1.0;
    brakeMult = 1.08 + slotSpread;
    cornerMult = 1.075 + slotSpread;
    apexWeight = 0.86;
    huntSlipstream = true;
    steerMult = 1.12;
    avoidDist = 10.5;
    rampBase = 2.6;
    rampVel = 0.075;
  } else {
    throttleCap = Math.max(0.85, Math.min(0.90, 0.875 + slotSpread * 0.4));
    brakeMult = 0.72 + slotSpread * 0.6;
    cornerMult = 0.84 + slotSpread * 0.6;
  }

  // Dynamic weight/downforce/power scaling across 130 PS AE86 -> 1020 PS 2026 F1
  const weightKg = car.def.weightKg || 1350;
  const weightBrakeBonus = Math.max(0.88, Math.min(1.12, 1300 / weightKg)) * 0.15 + 0.85;
  const curSpd = Math.max(0, car.speed);
  const rampBuffer = rampBase + curSpd * rampVel;
  let safeSpeed = phys.topSpeedMs * (tier === "GT_LEGEND" ? 1.04 : tier === "PRO" ? 0.99 : 0.93);
  let immediateCurv = 0;
  let nearCurv = 0;
  let nearSignedCurv = 0;
  let leadSignedCurv = 0;

  const lookDists = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 80, 88, 96, 106, 118, 132, 148, 168, 192, 220, 252];
  for (const d of lookDists) {
    const rawCv = spline.sampleAtS(car.trackS + d).curvature;
    const cv = Math.max(0.0014, Math.abs(rawCv));
    if (d <= 20) immediateCurv = Math.max(immediateCurv, cv);
    if (d <= 48) {
      nearCurv = Math.max(nearCurv, cv);
      if (Math.abs(rawCv) > Math.abs(nearSignedCurv)) nearSignedCurv = rawCv;
    }
    if (d >= 20 && d <= 80 && Math.abs(rawCv) > Math.abs(leadSignedCurv)) leadSignedCurv = rawCv;

    // Speed-dependent aerodynamic downforce & steering envelope matched to actual car physics
    const estV = Math.min(phys.topSpeedMs, Math.max(16, Math.sqrt((16.5 * (phys.grip + phys.downforce * 0.5)) / cv)));
    const dynDownforce = (phys.downforce || 0.2) * Math.min(1.35, (estV * estV) / 4500);
    const dynGrip = phys.grip + dynDownforce;
    const vGrip = Math.sqrt((15.4 * dynGrip) / cv);
    const vSteer = 1.38 / cv;
    const hairpinMargin = cv > 0.042 ? 0.84 : 1.0;
    const cornerV = Math.min(vGrip, vSteer) * cornerMult * hairpinMargin;

    const effBrake = Math.max(11.0, ((phys.brakePower || 34) * 0.44 * brakeMult * weightBrakeBonus) + (estV * estV) * 0.00014);
    const effDist = Math.max(0, d - rampBuffer);
    const allowV = effDist <= 0 ? cornerV : Math.sqrt(cornerV * cornerV + 2 * effBrake * effDist);
    if (allowV < safeSpeed) safeSpeed = allowV;
  }

  // Out-in-out Apex racing line scaled cleanly by street/circuit barrier clearance
  const sampleNow = spline.sampleAtS(car.trackS);
  const hwNow = (sampleNow.w || 14) * 0.5;
  const barRoom = Math.max(0.24, Math.min(1.0, ((track.def.barrierOffset ?? 4.5) - 0.85) / 2.0));
  let racingLineOffset = car.aiTargetOffset * barRoom * (nearCurv > 0.011 ? 0.0 : nearCurv > 0.006 ? 0.25 : 0.75);
  const effApexW = apexWeight * barRoom;
  if (effApexW > 0.08) {
    if (Math.abs(nearSignedCurv) > 0.045) {
      racingLineOffset = -Math.sign(nearSignedCurv) * hwNow * 0.14 * effApexW;
    } else if (Math.abs(nearSignedCurv) > 0.0065) {
      racingLineOffset = -Math.sign(nearSignedCurv) * hwNow * 0.34 * effApexW;
    } else if (Math.abs(leadSignedCurv) > 0.0085) {
      racingLineOffset = Math.sign(leadSignedCurv) * hwNow * 0.34 * effApexW;
    }
  }

  // Slipstream hunting, inside defense & clean overtaking (GT LEGEND) + multi-car avoidance
  let laneOffset = racingLineOffset;
  let draftTargetAhead = null;
  let bestAheadDist = Infinity;
  let defending = false;

  if (allCars && allCars.length > 1) {
    const latSelf = Vec3.dot(Vec3.sub(car.pos, sampleNow.pos), sampleNow.right);
    for (let i = 0; i < allCars.length; i++) {
      const other = allCars[i];
      if (other === car || Math.abs(other.pos[1] - car.pos[1]) > 3.0) continue;
      const dPos = Vec3.sub(other.pos, car.pos);
      const dist = Vec3.len(dPos);
      const fwdDot = Vec3.dot(dPos, sampleNow.tangent);

      // GT LEGEND inside defense when a rival attacks from behind near a corner
      if (huntSlipstream && fwdDot < -1.5 && fwdDot > -18.0 && Math.abs(leadSignedCurv) > 0.005) {
        const insideSign = -Math.sign(leadSignedCurv);
        laneOffset = insideSign * hwNow * 0.34 * barRoom;
        defending = true;
      }

      if (fwdDot <= 0) continue;

      if (huntSlipstream && nearCurv < 0.008 && fwdDot > 6.0 && fwdDot < 38.0 && fwdDot < bestAheadDist) {
        bestAheadDist = fwdDot;
        draftTargetAhead = other;
      }

      const checkDist = huntSlipstream && other.speed < car.speed * 0.96 ? avoidDist + 4.5 : avoidDist;
      if (dist < checkDist && fwdDot < checkDist) {
        const latOther = Vec3.dot(Vec3.sub(other.pos, sampleNow.pos), sampleNow.right);
        if (Math.abs(latOther - latSelf) < 3.6) {
          if (huntSlipstream && Math.abs(leadSignedCurv) > 0.005) {
            // GT LEGEND dives to the inside of upcoming corner to overtake
            const insideSign = -Math.sign(leadSignedCurv);
            laneOffset = latOther + insideSign * 3.2;
          } else {
            laneOffset = latOther > latSelf ? latOther - 3.3 : latOther + 3.3;
          }
        }
      }
    }

    if (!defending && draftTargetAhead && bestAheadDist >= 11.5 && draftTargetAhead.speed >= car.speed * 0.90) {
      const latAhead = Vec3.dot(Vec3.sub(draftTargetAhead.pos, sampleNow.pos), sampleNow.right);
      laneOffset = latAhead;
    }
  }

  const lookDist =
    immediateCurv > 0.045
      ? 4.4 + curSpd * 0.075
      : immediateCurv > 0.024
        ? 5.5 + curSpd * 0.09
        : nearCurv > 0.013
          ? 8.5 + curSpd * 0.14
          : 13.0 + curSpd * 0.22;
  const targetSample = spline.sampleAtS(car.trackS + lookDist);
  const maxOffsetFrac = immediateCurv > 0.022 ? 0.12 : nearCurv > 0.013 ? 0.24 : 0.34;
  const clampedOffset = Math.max(-targetSample.w * maxOffsetFrac, Math.min(targetSample.w * maxOffsetFrac, laneOffset));
  const targetPt = Vec3.add(targetSample.pos, Vec3.scale(targetSample.right, clampedOffset));
  const toTarget = Vec3.sub(targetPt, car.pos);
  const desiredHeading = Math.atan2(toTarget[0], toTarget[2]);
  let headingErr = desiredHeading - car.heading;
  while (headingErr > Math.PI) headingErr -= Math.PI * 2;
  while (headingErr < -Math.PI) headingErr += Math.PI * 2;
  const steerGain = (immediateCurv > 0.022 ? 3.05 : 2.4) * steerMult;
  const steer = Math.max(-1, Math.min(1, headingErr * steerGain));

  let throttle = throttleCap;
  let brake = 0;
  const coastThresh = tier === "GT_LEGEND" ? 0.992 : tier === "PRO" ? 0.985 : 0.97;
  if (car.speed > safeSpeed * (tier === "GT_LEGEND" ? 1.02 : 1.015)) {
    throttle = 0;
    brake = Math.min(1, (0.28 + (car.speed - safeSpeed) / 5.0) * Math.min(1.18, brakeMult + 0.12));
  } else if (car.speed > safeSpeed * coastThresh) {
    throttle = Math.min(throttleCap, tier === "GT_LEGEND" ? 0.78 : 0.65);
  }

  const boost =
    car.def.isF12026 &&
    nearCurv < 0.008 &&
    car.ersBattery > (tier === "GT_LEGEND" ? 0.25 : tier === "PRO" ? 0.60 : 0.85) &&
    throttle >= 0.92;

  return { throttle, brake, steer, handbrake: false, boost };
}

export function enforceTrackBounds(car, track) {
  const spline = track.spline;
  const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
  car.trackS = proj.s;
  const sSample = proj.sample;
  const effectiveBarrier = sSample.bridge ? 0.55 : (track.def.barrierOffset ?? 4.5);
  const maxLat = Math.max(sSample.w * 0.25, sSample.w * 0.5 + effectiveBarrier - 1.25);
  if (Math.abs(proj.lateral) > maxLat) {
    const sign = Math.sign(proj.lateral);
    const clampedPos = Vec3.add(sSample.pos, Vec3.scale(sSample.right, sign * maxLat));
    car.pos[0] = clampedPos[0];
    car.pos[2] = clampedPos[2];
    const tangentSpeed = Vec3.dot(car.vel, sSample.tangent);
    car.vel = Vec3.scale(sSample.tangent, tangentSpeed * 0.9);
    car.speed = tangentSpeed * 0.9;
  }
  car.pos[1] = getRoadSurfaceY(sSample, proj.lateral, track.def) + 0.015;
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
