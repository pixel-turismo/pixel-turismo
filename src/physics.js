import { Vec3 } from "./math.js";

export class CarEntity {
  constructor(carDef, colorIdx, isPlayer = false, startSlot = 0) {
    this.def = carDef;
    this.colorIdx = colorIdx;
    this.isPlayer = isPlayer;
    this.startSlot = startSlot;

    this.pos = [0, 0, 0];
    this.vel = [0, 0, 0];
    this.heading = 0; // radians in XZ plane, 0 => +Z
    this.angularVel = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;

    this.speed = 0; // signed forward speed (m/s)
    this.lateralSpeed = 0;
    this.slipRatio = 0;
    this.rpm = 1400;
    this.gear = 1;
    this.shiftFlash = 0;
    this.braking = false;
    this.brakeLevel = 0;
    this.stopHoldTimer = 0;
    this.onKerb = false;
    this.offRoad = false;
    this.onGravel = false;
    this.scrubLoad = 0;

    // Suspension visual pitch/roll
    this.bodyRoll = 0;
    this.bodyPitch = 0;

    // 2026 F1 Active Aero & MOM Boost
    this.aeroMode = "Z"; // "X" low drag | "Z" high downforce
    this.activeWingOpen = 0; // 0..1
    this.ersBattery = 1.0; // 0..1
    this.momActive = false;

    // Track progress & lap timing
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

    // AI state
    this.aiTargetOffset = 0;
    this.aiSkill = 0.92 + Math.random() * 0.1;
    this.aiLaneTimer = Math.random() * 3;
  }

  placeOnGrid(spline, slotIndex, totalGrid = 6) {
    // Staggered F1 starting grid behind start line (s = totalLength - offset)
    const row = Math.floor(slotIndex / 2);
    const side = slotIndex % 2 === 0 ? -1 : 1;
    const distBehind = 12 + row * 11;
    const s = (spline.totalLength - distBehind + spline.totalLength) % spline.totalLength;
    const sample = spline.sampleAtS(s);
    const lateral = side * 3.1;

    this.pos = Vec3.add(sample.pos, Vec3.scale(sample.right, lateral));
    this.vel = [0, 0, 0];
    this.heading = Math.atan2(sample.tangent[0], sample.tangent[2]);
    this.angularVel = 0;
    this.speed = 0;
    this.trackS = s;
    this.prevTrackS = s;
    this.lap = 0; // crosses start line shortly after launch -> enters Lap 1! Wait: let's start at lap 1 and count crossings cleanly:
    this.lap = 1;
    this.crossedStart = false;
    this.totalDistance = -distBehind;
    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.bestLapTime = Infinity;
    this.lapTimes = [];
    this.finished = false;
    this.finishTime = 0;
    this.ersBattery = 1.0;
    this.aiTargetOffset = lateral * 0.7;
  }
}

export function stepCarPhysics(car, input, track, dt, raceTime, particles) {
  const spline = track.spline;
  const phys = car.def.physics;
  const barrierOffset = track.def.barrierOffset ?? 4.5;

  const throttle = Math.max(0, Math.min(1, input.throttle || 0));
  const brake = Math.max(0, Math.min(1, input.brake || 0));
  const steerIn = Math.max(-1, Math.min(1, input.steer || 0));
  const handbrake = !!input.handbrake;
  const momInput = !!input.boost;

  const forward = [Math.sin(car.heading), 0, Math.cos(car.heading)];
  const right = [Math.cos(car.heading), 0, -Math.sin(car.heading)];

  let vFwd = Vec3.dot(car.vel, forward);
  let vLat = Vec3.dot(car.vel, right);

  // 2026 F1 Active Aero (X-Mode / Z-Mode) & Manual Override Mode (MOM)
  car.momActive = false;
  let boostMult = 1.0;
  let dragMult = 1.0;
  let extraDownforce = 0;

  if (car.def.isF12026) {
    const absSteer = Math.abs(steerIn);
    const straightish = absSteer < 0.22 && Math.abs(vLat) < 3.5 && brake < 0.1;
    if (straightish && vFwd > 42) {
      car.aeroMode = "X";
      car.activeWingOpen = Math.min(1, car.activeWingOpen + dt * 5.5);
      dragMult = 0.76; // Low drag on straights!
    } else {
      car.aeroMode = "Z";
      car.activeWingOpen = Math.max(0, car.activeWingOpen - dt * 7.5);
      extraDownforce = 0.25; // High downforce in corners!
    }

    if (momInput && car.ersBattery > 0.03 && throttle > 0.2) {
      car.momActive = true;
      car.ersBattery = Math.max(0, car.ersBattery - dt * 0.24);
      boostMult = 1.28; // +350kW MGU-K surge!
    } else {
      // Harvest ERS under braking and coasting
      const regen = brake > 0.1 ? 0.18 : 0.05;
      car.ersBattery = Math.min(1.0, car.ersBattery + dt * regen);
    }
  }

  // Smooth steering angle with speed sensitivity
  const speedNorm = Math.min(1, Math.abs(vFwd) / 75);
  const maxSteer = 0.62 - speedNorm * 0.34;
  const targetSteer = steerIn * maxSteer;
  const steerRate = car.isPlayer ? 6.5 : 8.5;
  car.steerAngle += (targetSteer - car.steerAngle) * Math.min(1, dt * steerRate);

  // Acceleration & Progressive Braking
  const topSpeed = phys.topSpeedMs * (car.aeroMode === "X" ? 1.07 : 1.0) * (car.momActive ? 1.06 : 1.0);
  const aeroDrag = 0.00016 * dragMult * (1 + phys.downforce * 0.1);
  const rollingRes = car.onGravel ? 4.2 : car.offRoad ? 2.2 : 0.012;

  let accelForce = 0;
  if (throttle > 0) {
    const speedRatio = Math.max(0, vFwd / topSpeed);
    const torqueBand = Math.max(0.0, 1.2 - 0.96 * Math.pow(speedRatio, 1.6));
    accelForce += throttle * phys.accel * 0.4 * torqueBand * boostMult;
  }

  car.braking = false;
  if (brake > 0) {
    // Progressive brake pedal pressure ramp so braking never feels like hitting a brick wall
    car.brakeLevel = Math.min(1.0, car.brakeLevel + dt * 3.4);
    if (vFwd > 0.8) {
      accelForce -= car.brakeLevel * phys.brakePower * 0.56;
      car.braking = true;
      car.stopHoldTimer = 0;
    } else {
      // Brief pause at standstill before engaging reverse gear
      car.stopHoldTimer += dt;
      if (car.stopHoldTimer > 0.35) {
        accelForce -= brake * 11.5;
      } else {
        vFwd = Math.max(0, vFwd - 12 * dt);
      }
    }
  } else {
    car.brakeLevel = Math.max(0, car.brakeLevel - dt * 8.0);
    car.stopHoldTimer = 0;
  }

  // Apply drag & surface resistance
  const prevVFwd = vFwd;
  accelForce -= vFwd * Math.abs(vFwd) * aeroDrag + vFwd * rollingRes;
  vFwd += accelForce * dt;
  // Prevent a braking step from snapping straight past 0 into reverse
  if (car.braking && prevVFwd > 0 && vFwd < 0) {
    vFwd = 0;
  }
  if (vFwd < -18) vFwd = -18;

  // Cornering, Tire Grip Budget & Realistic Scrub Resistance
  const gripBase = phys.grip * (car.onGravel ? 0.54 : car.offRoad ? 0.68 : car.onKerb ? 0.94 : 1.0);
  const downforceGrip = (phys.downforce + extraDownforce) * Math.min(1.35, (vFwd * vFwd) / 4500);
  const totalGrip = gripBase + downforceGrip;

  // Trail-braking weight transfer: progressive braking loads front axle (+12% turn-in)
  let trailBite = 1.0;
  if (car.braking) {
    trailBite = car.brakeLevel < 0.72 ? 1.12 : 0.88;
  } else if (throttle > 0.8 && (car.def.drivetrain === "4WD" || car.def.drivetrain === "FF")) {
    trailBite = 0.95; // subtle on-power front push
  }

  // Requested yaw rate vs physical lateral tire grip limit
  const dirSign = vFwd >= -0.2 ? 1 : -1;
  const turnAuthority = Math.min(1.0, Math.abs(vFwd) / 6.5);
  const handbrakeTurnBoost = handbrake && !car.def.isF12026 ? 1.38 : 1.0;
  const requestedYaw =
    (car.steerAngle * 2.95 * turnAuthority * handbrakeTurnBoost * trailBite * dirSign) /
    (1 + Math.abs(vFwd) * 0.0055);

  const reqLatAccel = Math.abs(vFwd * requestedYaw);
  const maxLatAccel = totalGrip * 16.5;
  let yawRate = requestedYaw;
  car.scrubLoad = 0;

  if (reqLatAccel > maxLatAccel && Math.abs(vFwd) > 6) {
    // Tire grip saturation -> realistic understeer push when entering corners too fast
    const overload = reqLatAccel / maxLatAccel;
    const satFactor = (1.0 + 0.22 * Math.tanh(overload - 1.0)) / overload;
    yawRate = requestedYaw * satFactor;
    car.scrubLoad = Math.min(1.0, (overload - 0.75) * 1.15);
  } else if (Math.abs(car.steerAngle) > 0.04 && Math.abs(vFwd) > 8) {
    car.scrubLoad = Math.min(0.65, (reqLatAccel / Math.max(1, maxLatAccel)) * 0.65);
  }

  car.heading += yawRate * dt;

  // Update world velocity with controlled lateral damping (allows satisfying drift!)
  const newFwd = [Math.sin(car.heading), 0, Math.cos(car.heading)];
  const newRight = [Math.cos(car.heading), 0, -Math.sin(car.heading)];

  const latSlipDamp = handbrake && !car.def.isF12026 ? 2.5 : 6.0 * totalGrip;
  const worldVel = Vec3.add(Vec3.scale(forward, vFwd), Vec3.scale(right, vLat));
  let nextFwd = Vec3.dot(worldVel, newFwd);
  let nextLat = Vec3.dot(worldVel, newRight);

  // Dampen lateral velocity according to tire grip
  nextLat *= Math.exp(-latSlipDamp * dt);

  // Realistic longitudinal cornering resistance:
  // 1) Front tire cornering scrub proportional to steering angle & lateral load
  // 2) Induced aero drag from high downforce when turning
  // 3) Progressive lateral slip-angle drag
  const slip = Math.abs(nextLat) / (Math.abs(nextFwd) + 4);
  car.slipRatio = Math.min(1, Math.max(slip * 1.45, car.scrubLoad * 0.72));

  if (Math.abs(nextFwd) > 2.5) {
    const cornerLoad = Math.min(2.6, reqLatAccel / 12.0);
    const steerScrub = Math.sin(Math.abs(car.steerAngle)) * cornerLoad * (7.5 + totalGrip * 3.2);
    const inducedAeroDrag = (phys.downforce + extraDownforce) * Math.abs(car.steerAngle) * Math.abs(nextFwd) * 0.14;
    const slipDrag = Math.max(0, slip - 0.04) * (10.5 + totalGrip * 6.5) + Math.abs(nextLat * yawRate) * 0.35;
    const totalCornerDrag = (steerScrub + inducedAeroDrag + slipDrag) * dt;
    nextFwd -= Math.sign(nextFwd) * Math.min(Math.abs(nextFwd) * 0.45, totalCornerDrag);
  }

  car.vel = Vec3.add(Vec3.scale(newFwd, nextFwd), Vec3.scale(newRight, nextLat));
  car.pos = Vec3.add(car.pos, Vec3.scale(car.vel, dt));
  car.speed = nextFwd;
  car.lateralSpeed = nextLat;
  car.wheelSpin += (car.speed / 0.33) * dt;

  // Visual suspension pitch & roll
  const targetRoll = Math.max(-0.08, Math.min(0.08, (nextLat * 0.008) - steerIn * 0.035));
  const targetPitch = Math.max(-0.05, Math.min(0.05, -accelForce * 0.0018));
  car.bodyRoll += (targetRoll - car.bodyRoll) * Math.min(1, dt * 10);
  car.bodyPitch += (targetPitch - car.bodyPitch) * Math.min(1, dt * 10);

  // Track projection & barrier collision (local search prevents Suzuka overpass confusion!)
  const proj = spline.findClosestNearS(car.pos, car.trackS, 45);
  car.prevTrackS = car.trackS;
  car.trackS = proj.s;
  const sSample = proj.sample;
  const hw = sSample.w * 0.5;
  const absLat = Math.abs(proj.lateral);

  car.onKerb = absLat >= hw - 0.3 && absLat <= hw + 1.25;
  car.offRoad = absLat > hw + 1.25;
  car.onGravel =
    car.offRoad &&
    !track.def.hasHarbor &&
    !sSample.bridge &&
    !sSample.tunnel &&
    ((proj.lateral < 0 && sSample.curvature > 0.013) || (proj.lateral > 0 && sSample.curvature < -0.013));

  // Barrier collision
  const maxLat = hw + barrierOffset - 0.95;
  if (absLat > maxLat) {
    const sign = Math.sign(proj.lateral);
    const clampedPos = Vec3.add(sSample.pos, Vec3.scale(sSample.right, sign * maxLat));
    car.pos[0] = clampedPos[0];
    car.pos[2] = clampedPos[2];

    // Project velocity onto track tangent so car scrapes smoothly instead of sticking
    const tangentSpeed = Vec3.dot(car.vel, sSample.tangent);
    car.vel = Vec3.scale(sSample.tangent, tangentSpeed * 0.84);
    car.speed = tangentSpeed * 0.84;

    // Gentle nose realignment along barrier
    const trackHeading = Math.atan2(sSample.tangent[0], sSample.tangent[2]);
    let diff = trackHeading - car.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    car.heading += diff * Math.min(1, dt * 7);

    // Emit sparks!
    if (particles && Math.abs(car.speed) > 10 && Math.random() < 0.7) {
      particles.push({
        pos: [car.pos[0], sSample.pos[1] + 0.5, car.pos[2]],
        vel: [(Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6],
        color: [1.0, 0.82, 0.25],
        size: 0.26,
        life: 0.25,
      });
    }
  }

  // Ground height & kerb vibration
  const kerbBump = car.onKerb && Math.abs(car.speed) > 8 ? Math.sin(raceTime * 55) * 0.03 : 0;
  car.pos[1] = sSample.pos[1] + kerbBump;

  // Tire smoke & exhaust flame particles
  if (particles) {
    if ((car.slipRatio > 0.28 || (handbrake && Math.abs(car.speed) > 8)) && Math.random() < 0.55) {
      particles.push({
        pos: [
          car.pos[0] - newFwd[0] * 1.4 + (Math.random() - 0.5) * 1.2,
          car.pos[1] + 0.2,
          car.pos[2] - newFwd[2] * 1.4 + (Math.random() - 0.5) * 1.2,
        ],
        vel: [(Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.2, (Math.random() - 0.5) * 1.5],
        color: car.onGravel ? [0.76, 0.66, 0.48] : car.offRoad ? [0.46, 0.56, 0.34] : [0.85, 0.86, 0.88],
        size: 0.55 + Math.random() * 0.35,
        life: 0.42,
      });
    }
    if (car.momActive && Math.random() < 0.75) {
      particles.push({
        pos: [car.pos[0] - newFwd[0] * 2.1, car.pos[1] + 0.32, car.pos[2] - newFwd[2] * 2.1],
        vel: [-newFwd[0] * 4, 0.4, -newFwd[2] * 4],
        color: [0.2, 0.85, 1.0],
        size: 0.34,
        life: 0.18,
      });
    }
  }

  // Gearbox & RPM Calculation
  const prevGear = car.gear;
  if (car.speed < -0.5) {
    car.gear = 0; // Reverse
    car.rpm = 1800 + Math.min(4500, Math.abs(car.speed) * 260);
  } else {
    const gears = phys.gears || 6;
    const normSpd = Math.max(0, car.speed) / phys.topSpeedMs;
    const g = Math.max(1, Math.min(gears, Math.floor(normSpd * gears * 0.96) + 1));
    car.gear = g;
    const gearFloor = ((g - 1) / gears) * phys.topSpeedMs * 0.88;
    const gearCeil = (g / gears) * phys.topSpeedMs * 1.04;
    const inGearFrac = Math.max(0, Math.min(1.05, (car.speed - gearFloor) / Math.max(5, gearCeil - gearFloor)));
    const idle = car.def.isF12026 ? 4200 : 1250;
    car.rpm = idle + inGearFrac * (car.def.redlineRPM - idle);
  }
  if (car.gear > prevGear && car.gear > 1) {
    car.shiftFlash = 0.14;
    if (particles) {
      particles.push({
        pos: [car.pos[0] - newFwd[0] * 2.1, car.pos[1] + 0.3, car.pos[2] - newFwd[2] * 2.1],
        vel: [-newFwd[0] * 3, 0.3, -newFwd[2] * 3],
        color: [1.0, 0.55, 0.15],
        size: 0.42,
        life: 0.12,
      });
    }
  }
  car.shiftFlash = Math.max(0, car.shiftFlash - dt);

  // Continuous Lap & Progress Tracking
  let ds = car.trackS - car.prevTrackS;
  const halfLen = spline.totalLength * 0.5;
  if (ds < -halfLen) {
    // Crossed Start/Finish forward!
    ds += spline.totalLength;
    if (!car.crossedStart) {
      car.crossedStart = true;
      car.lapStartTime = raceTime;
    } else if (!car.finished) {
      const lapTime = raceTime - car.lapStartTime;
      if (lapTime > 15 && car.totalDistance >= spline.totalLength * (car.lap - 0.25)) {
        car.lapTimes.push(lapTime);
        if (lapTime < car.bestLapTime) car.bestLapTime = lapTime;
        car.lapStartTime = raceTime;
        car.lap += 1;
      }
    }
  } else if (ds > halfLen) {
    // Crossed backward
    ds -= spline.totalLength;
  }

  car.totalDistance += ds;
  if (car.crossedStart && !car.finished) {
    car.currentLapTime = raceTime - car.lapStartTime;
  }

  return sSample;
}

export function computeAIInput(car, track, allCars, dt) {
  const spline = track.spline;
  car.aiLaneTimer -= dt;
  if (car.aiLaneTimer <= 0) {
    car.aiLaneTimer = 2.0 + Math.random() * 2.5;
    car.aiTargetOffset = (Math.random() - 0.5) * 4.5;
  }

  // Avoid nearby cars ahead
  let laneOffset = car.aiTargetOffset;
  for (const other of allCars) {
    if (other === car) continue;
    const dPos = Vec3.sub(other.pos, car.pos);
    const dist = Vec3.len(dPos);
    if (dist < 11) {
      const sCurr = spline.sampleAtS(car.trackS);
      const fwdDot = Vec3.dot(dPos, sCurr.tangent);
      if (fwdDot > 0 && fwdDot < 10) {
        const latOther = Vec3.dot(Vec3.sub(other.pos, sCurr.pos), sCurr.right);
        const latSelf = Vec3.dot(Vec3.sub(car.pos, sCurr.pos), sCurr.right);
        laneOffset = latOther > latSelf ? latOther - 3.6 : latOther + 3.6;
      }
    }
  }

  // Look ahead for steering target
  const lookDist = 14 + Math.max(0, car.speed) * 0.28;
  const targetSample = spline.sampleAtS(car.trackS + lookDist);
  const clampedOffset = Math.max(-targetSample.w * 0.36, Math.min(targetSample.w * 0.36, laneOffset));
  const targetPt = Vec3.add(targetSample.pos, Vec3.scale(targetSample.right, clampedOffset));

  const toTarget = Vec3.sub(targetPt, car.pos);
  const desiredHeading = Math.atan2(toTarget[0], toTarget[2]);
  let headingErr = desiredHeading - car.heading;
  while (headingErr > Math.PI) headingErr -= Math.PI * 2;
  while (headingErr < -Math.PI) headingErr += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, headingErr * 2.2));

  // Corner curvature preview for smart braking
  let maxCurv = 0;
  for (const d of [22, 48, 82, 128]) {
    const sAhead = spline.sampleAtS(car.trackS + d);
    maxCurv = Math.max(maxCurv, Math.abs(sAhead.curvature));
  }

  // Cornering target speed matched to tire lateral grip limit
  const gripFactor = car.def.physics.grip + car.def.physics.downforce * 0.45;
  const safeSpeed = Math.min(
    car.def.physics.topSpeedMs * car.aiSkill,
    (3.55 * Math.sqrt(gripFactor)) / Math.sqrt(Math.max(0.0025, maxCurv))
  );

  let throttle = 1.0;
  let brake = 0.0;
  if (car.speed > safeSpeed * 1.06) {
    throttle = 0.0;
    brake = Math.min(1.0, (car.speed - safeSpeed) / 10);
  } else if (car.speed > safeSpeed * 0.96) {
    throttle = 0.45;
  }

  const boost = car.def.isF12026 && maxCurv < 0.008 && car.ersBattery > 0.45 && throttle > 0.9;

  return { throttle, brake, steer, handbrake: false, boost };
}

export function resolveCarCollisions(cars) {
  const minDist = 2.55;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.pos[0] - a.pos[0];
      const dy = b.pos[1] - a.pos[1];
      const dz = b.pos[2] - a.pos[2];
      // Ignore bridge vs underpass vertical separation!
      if (Math.abs(dy) > 2.5) continue;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.5;
        a.pos[0] -= nx * overlap;
        a.pos[2] -= nz * overlap;
        b.pos[0] += nx * overlap;
        b.pos[2] += nz * overlap;

        const rvx = b.vel[0] - a.vel[0];
        const rvz = b.vel[2] - a.vel[2];
        const relNorm = rvx * nx + rvz * nz;
        if (relNorm < 0) {
          const impulse = -relNorm * 0.65;
          a.vel[0] -= nx * impulse;
          a.vel[2] -= nz * impulse;
          b.vel[0] += nx * impulse;
          b.vel[2] += nz * impulse;
        }
      }
    }
  }
}
