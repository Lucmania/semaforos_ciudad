const canvas = document.getElementById("city");
const ctx = canvas.getContext("2d");

const ui = {
  activeCrossing: document.getElementById("activeCrossing"),
  timer: document.getElementById("timer"),
  phaseLabel: document.getElementById("phaseLabel"),
  countA: document.getElementById("countA"),
  countB: document.getElementById("countB"),
  carsActive: document.getElementById("carsActive"),
  incidentsActive: document.getElementById("incidentsActive"),
  toggleRun: document.getElementById("toggleRun"),
  spawnBurst: document.getElementById("spawnBurst"),
  forceCrash: document.getElementById("forceCrash"),
  clearCrash: document.getElementById("clearCrash"),
  spawnRate: document.getElementById("spawnRate"),
  spawnRateOut: document.getElementById("spawnRateOut"),
  crashChance: document.getElementById("crashChance"),
  crashChanceOut: document.getElementById("crashChanceOut"),
};

const PHASE_H = "horizontal";
const PHASE_V = "vertical";
const AVENUE_EAST = "east";
const AVENUE_WEST = "west";
const GREEN_TIME = 15;
const YELLOW_TIME = 3;
const INCIDENT_AUTO_CLEAR_TIME = 10;

function createController(label, x, y, green, verticalDirection) {
  const isAvenueCrossing = label.includes("Av. Hipolito");
  return {
    label,
    center: { x, y },
    green,
    nextGreen: green,
    avenueGreen: isAvenueCrossing ? AVENUE_EAST : null,
    nextAvenueGreen: isAvenueCrossing ? AVENUE_EAST : null,
    mode: "green",
    timer: GREEN_TIME,
    verticalDirection,
    counts: { [PHASE_H]: 0, [PHASE_V]: 0 },
    avenueCounts: { [AVENUE_EAST]: 0, [AVENUE_WEST]: 0 },
    incidentPhase: null,
  };
}

const controllers = {
  ba_san: createController("Buenos Aires x San Martin", 205, 150, PHASE_V, "down"),
  corr_san: createController("Corrientes x San Martin", 535, 150, PHASE_H, "up"),
  rios_san: createController("Entre Rios x San Martin", 885, 150, PHASE_V, "down"),
  ba_av: createController("Buenos Aires x Av. Hipolito Yrigoyen", 205, 535, PHASE_H, "down"),
  corr_av: createController("Corrientes x Av. Hipolito Yrigoyen", 535, 535, PHASE_H, "up"),
  rios_av: createController("Entre Rios x Av. Hipolito Yrigoyen", 885, 535, PHASE_H, "down"),
};

const roadBlocks = [
  { x: 26, y: 120, w: 1038, h: 60 },
  { x: 20, y: 498, w: 1062, h: 86 },
  { x: 165, y: 18, w: 80, h: 566 },
  { x: 495, y: 18, w: 80, h: 570 },
  { x: 845, y: 18, w: 80, h: 705 },
];

const laneLines = [
  [[26, 150], [1064, 150]],
  [[20, 542], [1082, 542]],
  [[205, 18], [205, 584]],
  [[535, 18], [535, 588]],
  [[885, 18], [885, 723]],
];

const portals = [
  { type: "in", x: 166, y: 18, w: 78, h: 58 },
  { type: "in", x: 845, y: 18, w: 80, h: 58 },
  { type: "in", x: 1030, y: 121, w: 72, h: 58 },
  { type: "in", x: 1030, y: 498, w: 72, h: 42 },
  { type: "in", x: 10, y: 542, w: 76, h: 42 },
  { type: "in", x: 206, y: 710, w: 72, h: 50, ramp: true },
  { type: "out", x: -2, y: 121, w: 62, h: 58 },
  { type: "out", x: 496, y: 22, w: 78, h: 58 },
  { type: "out", x: 10, y: 498, w: 76, h: 42 },
  { type: "out", x: 1030, y: 542, w: 72, h: 42 },
  { type: "out", x: 845, y: 666, w: 80, h: 58 },
];

const streetLabels = [
  ["San Martin", 340, 108, 0],
  ["San Martin", 710, 108, 0],
  ["San Martin", 1015, 108, 0],
  ["Av. Hipolito Yrigoyen", 345, 490, 0],
  ["Av. Hipolito Yrigoyen", 705, 490, 0],
  ["Av. Hipolito Yrigoyen", 170, 613, 0],
  ["Av. Hipolito Yrigoyen", 735, 613, 0],
  ["Buenos Aires", 255, 315, Math.PI / 2],
  ["Corrientes", 472, 330, -Math.PI / 2],
  ["Entre Rios", 955, 335, Math.PI / 2],
  ["Entre Rios", 955, 665, Math.PI / 2],
  ["Salida Subnivel (Corrientes)", 382, 708, -0.14],
];

function stop(id, x, y, phase = null) {
  return { id, x, y, phase, s: 0 };
}

const routeDefs = [
  {
    name: "San Martin oeste carril derecho",
    phase: PHASE_H,
    laneGroup: "san_martin_oeste_derecho",
    spawnGroup: "san_martin_este",
    lane: "recto",
    path: [[1115, 158], [885, 158], [535, 158], [205, 158], [-40, 158]],
    stops: [stop("rios_san", 915, 158), stop("corr_san", 565, 158), stop("ba_san", 235, 158)],
  },
  {
    name: "San Martin oeste carril izquierdo",
    phase: PHASE_H,
    laneGroup: "san_martin_oeste_izquierdo",
    spawnGroup: "san_martin_este",
    lane: "recto",
    path: [[1115, 142], [885, 142], [535, 142], [205, 142], [-40, 142]],
    stops: [stop("rios_san", 915, 142), stop("corr_san", 565, 142), stop("ba_san", 235, 142)],
  },
  {
    name: "Buenos Aires giro oeste",
    phase: PHASE_V,
    laneGroup: "buenos_aires_giro_oeste",
    spawnGroup: "buenos_aires_norte",
    lane: "giro",
    path: [[192, -45], [192, 150], [192, 520], [-45, 520]],
    stops: [stop("ba_san", 192, 112), stop("ba_av", 192, 495)],
  },
  {
    name: "Buenos Aires giro este",
    phase: PHASE_V,
    laneGroup: "buenos_aires_giro_este",
    spawnGroup: "buenos_aires_norte",
    lane: "giro",
    path: [[218, -45], [218, 150], [218, 535], [218, 563], [535, 563], [885, 563], [1115, 563]],
    stops: [stop("ba_san", 218, 112), stop("ba_av", 218, 495)],
  },
  {
    name: "Entre Rios hacia sur",
    phase: PHASE_V,
    laneGroup: "entre_rios_recto",
    spawnGroup: "entre_rios_norte",
    lane: "recto",
    path: [[898, -45], [898, 150], [898, 535], [898, 740]],
    stops: [stop("rios_san", 898, 112), stop("rios_av", 898, 495)],
  },
  {
    name: "Entre Rios giro a avenida",
    phase: PHASE_V,
    laneGroup: "entre_rios_giro",
    spawnGroup: "entre_rios_norte",
    lane: "giro",
    path: [[872, -45], [872, 150], [872, 535], [872, 563], [1115, 563]],
    stops: [stop("rios_san", 872, 112), stop("rios_av", 872, 495)],
  },
  {
    name: "Subnivel a Corrientes",
    phase: PHASE_V,
    laneGroup: "subnivel_unico",
    spawnGroup: "subnivel",
    lane: "recto",
    path: [[236, 744], [256, 708], [342, 680], [452, 660], [522, 628], [522, 588], [522, 558], [522, 535], [522, 150], [522, -45]],
    stops: [stop("corr_av", 522, 588), stop("corr_san", 522, 188)],
  },
  {
    name: "Subnivel giro oeste",
    phase: PHASE_V,
    laneGroup: "subnivel_unico",
    spawnGroup: "subnivel",
    lane: "giro",
    path: [[236, 744], [256, 708], [342, 680], [452, 660], [522, 628], [522, 588], [522, 520], [205, 520], [-45, 520]],
    stops: [stop("corr_av", 522, 588)],
  },
  {
    name: "Subnivel giro este",
    phase: PHASE_V,
    laneGroup: "subnivel_unico",
    spawnGroup: "subnivel",
    lane: "giro",
    path: [[236, 744], [256, 708], [342, 680], [452, 660], [522, 628], [522, 588], [522, 563], [885, 563], [1115, 563]],
    stops: [stop("corr_av", 522, 588)],
  },
  {
    name: "Avenida hacia oeste",
    phase: PHASE_H,
    avenueDirection: AVENUE_WEST,
    laneGroup: "avenida_oeste_recto",
    spawnGroup: "avenida_este",
    lane: "recto",
    path: [[1115, 520], [885, 520], [535, 520], [205, 520], [-45, 520]],
    stops: [stop("rios_av", 915, 520), stop("corr_av", 565, 520), stop("ba_av", 235, 520)],
  },
  {
    name: "Avenida oeste a Corrientes",
    phase: PHASE_H,
    avenueDirection: AVENUE_WEST,
    laneGroup: "avenida_oeste_giro_corrientes",
    spawnGroup: "avenida_este",
    lane: "giro",
    path: [[1115, 520], [885, 520], [535, 520], [522, 520], [522, 150], [522, -45]],
    stops: [stop("rios_av", 915, 520), stop("corr_av", 565, 520), stop("corr_san", 522, 188, PHASE_V)],
  },
  {
    name: "Avenida oeste a Entre Rios",
    phase: PHASE_H,
    avenueDirection: AVENUE_WEST,
    laneGroup: "avenida_oeste_giro_rios",
    spawnGroup: "avenida_este",
    lane: "giro",
    path: [[1115, 520], [898, 520], [898, 535], [898, 740]],
    stops: [stop("rios_av", 915, 520)],
  },
  {
    name: "Avenida hacia este",
    phase: PHASE_H,
    avenueDirection: AVENUE_EAST,
    laneGroup: "avenida_este_recto",
    spawnGroup: "avenida_oeste",
    lane: "recto",
    path: [[-45, 563], [205, 563], [535, 563], [885, 563], [1115, 563]],
    stops: [stop("ba_av", 165, 563), stop("corr_av", 495, 563), stop("rios_av", 845, 563)],
  },
  {
    name: "Avenida este a Corrientes",
    phase: PHASE_H,
    avenueDirection: AVENUE_EAST,
    laneGroup: "avenida_este_giro_corrientes",
    spawnGroup: "avenida_oeste",
    lane: "giro",
    path: [[-45, 563], [205, 563], [535, 563], [522, 563], [522, 535], [522, 150], [522, -45]],
    stops: [stop("ba_av", 165, 563), stop("corr_av", 495, 563), stop("corr_san", 522, 188, PHASE_V)],
  },
  {
    name: "Avenida este a Entre Rios",
    phase: PHASE_H,
    avenueDirection: AVENUE_EAST,
    laneGroup: "avenida_este_giro_rios",
    spawnGroup: "avenida_oeste",
    lane: "giro",
    path: [[-45, 563], [205, 563], [535, 563], [885, 563], [898, 563], [898, 740]],
    stops: [stop("ba_av", 165, 563), stop("corr_av", 495, 563), stop("rios_av", 845, 563)],
  },
];

const cars = [];
const incidents = [];
let carId = 1;
let running = false;
let lastTime = performance.now();
let spawnAccumulator = 0;
let incidentCooldown = 0;
let selectedController = controllers.corr_san;

function point(pair) {
  return { x: pair[0], y: pair[1] };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function buildRoute(def) {
  let total = 0;
  const segments = [];
  for (let i = 0; i < def.path.length - 1; i += 1) {
    const a = point(def.path[i]);
    const b = point(def.path[i + 1]);
    const length = distance(a, b);
    segments.push({ a, b, length, start: total, end: total + length });
    total += length;
  }
  const route = { ...def, segments, total, stops: def.stops.map((item) => ({ ...item })) };
  for (const item of route.stops) item.s = closestS(route, item);
  return route;
}

const routes = routeDefs.map(buildRoute);

function closestS(route, target) {
  let best = { s: 0, d: Infinity };
  for (const segment of route.segments) {
    const vx = segment.b.x - segment.a.x;
    const vy = segment.b.y - segment.a.y;
    const raw = ((target.x - segment.a.x) * vx + (target.y - segment.a.y) * vy) / (vx * vx + vy * vy);
    const t = Math.max(0, Math.min(1, raw));
    const x = segment.a.x + vx * t;
    const y = segment.a.y + vy * t;
    const d = Math.hypot(target.x - x, target.y - y);
    if (d < best.d) best = { s: segment.start + segment.length * t, d };
  }
  return best.s;
}

function posAt(route, s) {
  const clamped = Math.max(0, Math.min(route.total, s));
  const segment = route.segments.find((item) => clamped <= item.end) || route.segments[route.segments.length - 1];
  const t = segment.length === 0 ? 0 : (clamped - segment.start) / segment.length;
  return {
    x: lerp(segment.a.x, segment.b.x, t),
    y: lerp(segment.a.y, segment.b.y, t),
    angle: Math.atan2(segment.b.y - segment.a.y, segment.b.x - segment.a.x),
  };
}

function randomRoute() {
  const weights = [0.75, 0.6, 0.55, 0.55, 0.8, 0.55, 0.65, 0.45, 0.45, 0.95, 0.42, 0.42, 0.95, 0.42, 0.42];
  const total = weights.reduce((sum, value) => sum + value, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < routes.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return routes[i];
  }
  return routes[0];
}

function makeCar(route = randomRoute()) {
  const colors = ["#e55245", "#2d73b9", "#e3b43c", "#2c9b63", "#3b3f4a", "#f4f0e7"];
  return {
    id: carId += 1,
    route,
    s: Math.random() * 14,
    speed: 0,
    desired: 58 + Math.random() * 36,
    length: 22,
    width: 12,
    color: colors[Math.floor(Math.random() * colors.length)],
    crashed: false,
    idleTime: 0,
  };
}

function spawnCar(route) {
  const chosen = route || randomRoute();
  const blocked = cars.some((car) => {
    const sameLane = car.route.laneGroup === chosen.laneGroup;
    const sameSpawn = car.route.spawnGroup && car.route.spawnGroup === chosen.spawnGroup;
    return (sameLane && car.s < 54) || (sameSpawn && car.s < 78);
  });
  if (!blocked) cars.push(makeCar(chosen));
}

function getSignalState(controller, phase, avenueDirection = null) {
  if (controller.incidentPhase === phase) return "blink";
  if (controller.avenueGreen && phase === PHASE_H && avenueDirection) {
    if (controller.green !== PHASE_H) return "red";
    if (controller.mode === "yellow" && controller.green === PHASE_H) {
      return avenueDirection === controller.avenueGreen ? "yellow" : "red";
    }
    return avenueDirection === controller.avenueGreen ? "green" : "red";
  }
  if (controller.mode === "yellow" && controller.green === phase) return "yellow";
  return controller.green === phase ? "green" : "red";
}

function nextStopFor(car) {
  return car.route.stops.find((item) => item.s > car.s + 2);
}

function updateControllers(dt) {
  for (const controller of Object.values(controllers)) {
    controller.counts[PHASE_H] = 0;
    controller.counts[PHASE_V] = 0;
    controller.avenueCounts[AVENUE_EAST] = 0;
    controller.avenueCounts[AVENUE_WEST] = 0;
  }

  for (const car of cars) {
    if (car.crashed) continue;
    for (const item of car.route.stops) {
      const delta = item.s - car.s;
      if (delta > 0 && delta < 185) {
        const controller = controllers[item.id];
        const stopPhase = item.phase || car.route.phase;
        controller.counts[stopPhase] += 1;
        if (controller.avenueGreen && stopPhase === PHASE_H && car.route.avenueDirection) {
          controller.avenueCounts[car.route.avenueDirection] += 1;
        }
      }
    }
  }

  for (const controller of Object.values(controllers)) {
    controller.timer -= dt;
    if (controller.timer > 0) continue;

    if (controller.mode === "yellow") {
      controller.green = controller.nextGreen;
      controller.avenueGreen = controller.nextAvenueGreen;
      controller.mode = "green";
      controller.timer = GREEN_TIME;
      continue;
    }

    const wanted = controller.counts[PHASE_V] > controller.counts[PHASE_H] ? PHASE_V : PHASE_H;
    const wantedAvenue = wanted === PHASE_H && controller.avenueGreen ? wantedAvenueDirection(controller) : controller.avenueGreen;
    if (wanted === controller.green) {
      if (wanted === PHASE_H && controller.avenueGreen && wantedAvenue !== controller.avenueGreen) {
        controller.nextGreen = PHASE_H;
        controller.nextAvenueGreen = wantedAvenue;
        controller.mode = "yellow";
        controller.timer = YELLOW_TIME;
      } else {
        controller.timer = GREEN_TIME;
      }
    } else {
      controller.nextGreen = wanted;
      controller.nextAvenueGreen = wantedAvenue;
      controller.mode = "yellow";
      controller.timer = YELLOW_TIME;
    }
  }
}

function wantedAvenueDirection(controller) {
  const east = controller.avenueCounts[AVENUE_EAST];
  const west = controller.avenueCounts[AVENUE_WEST];
  if (east === west) return controller.avenueGreen || AVENUE_EAST;
  return east > west ? AVENUE_EAST : AVENUE_WEST;
}

function updateCars(dt) {
  const sortedByLane = new Map();
  for (const car of cars) {
    car.pos = posAt(car.route, car.s);
    if (!sortedByLane.has(car.route.laneGroup)) sortedByLane.set(car.route.laneGroup, []);
    sortedByLane.get(car.route.laneGroup).push(car);
  }
  for (const group of sortedByLane.values()) group.sort((a, b) => b.s - a.s);

  for (const car of cars) {
    if (car.crashed) {
      car.speed = 0;
      continue;
    }

    let targetSpeed = car.desired;
    const laneGroup = sortedByLane.get(car.route.laneGroup);
    const ahead = laneGroup.find((other) => other.s > car.s && other.id !== car.id);
    if (ahead) {
      const gap = ahead.s - car.s;
      if (gap < 56) targetSpeed = Math.min(targetSpeed, Math.max(0, ahead.speed - 18));
      if (gap < 30) targetSpeed = 0;
    }

    const stopAhead = nextStopFor(car);
    if (stopAhead) {
      const controller = controllers[stopAhead.id];
      const stopPhase = stopAhead.phase || car.route.phase;
      const signal = getSignalState(controller, stopPhase, car.route.avenueDirection);
      const distToStop = stopAhead.s - car.s;
      if (signal === "red" && distToStop > 0 && distToStop < 92) {
        targetSpeed = Math.min(targetSpeed, Math.max(0, (distToStop - 18) * 1.45));
      }
      if (signal === "yellow" && distToStop > 0 && distToStop < 62) {
        targetSpeed = Math.min(targetSpeed, Math.max(12, (distToStop - 10) * 1.55));
      }
      if (signal === "blink" && distToStop > 0 && distToStop < 74) {
        targetSpeed = Math.min(targetSpeed, 28);
      }
    }

    for (const incident of incidents) {
      if (incident.route === car.route && incident.s > car.s && incident.s - car.s < 96) {
        const gap = incident.s - car.s;
        targetSpeed = Math.min(targetSpeed, Math.max(0, (gap - 34) * 1.25));
      }
      const blockedIncident = incidentBlockerAhead(car, incident);
      if (blockedIncident) {
        targetSpeed = Math.min(targetSpeed, Math.max(0, (blockedIncident.forward - 32) * 1.15));
      } else if (car.pos && distance(car.pos, incident) < 86) {
        targetSpeed = Math.min(targetSpeed, 18);
      }
    }

    const crashedBlocker = crashedCarAhead(car);
    if (crashedBlocker) {
      targetSpeed = Math.min(targetSpeed, Math.max(0, (crashedBlocker.forward - 34) * 1.1));
    }

    const insideCrossing = isInsideAnyCrossing(car.pos);
    if (!insideCrossing) {
      const nearby = nearestBlockingCar(car);
      if (nearby) {
        targetSpeed = Math.min(targetSpeed, Math.max(0, nearby.speed - 20));
        if (distance(car.pos, nearby.pos) < 24) targetSpeed = 0;
      }

      const occupiedCrossing = crossingOccupiedAhead(car);
      if (occupiedCrossing) {
        targetSpeed = Math.min(targetSpeed, 18);
        if (occupiedCrossing.distance < 50) targetSpeed = 0;
      }
    }

    const accel = targetSpeed > car.speed ? 52 : 92;
    const direction = targetSpeed > car.speed ? 1 : -1;
    car.speed += direction * accel * dt;
    if ((direction > 0 && car.speed > targetSpeed) || (direction < 0 && car.speed < targetSpeed)) car.speed = targetSpeed;
    const nextS = car.s + car.speed * dt;
    const predicted = posAt(car.route, nextS);
    const blocker = predictedOverlap(car, predicted);
    if (blocker) {
      car.speed = 0;
      car.idleTime += dt;
      car.pos = posAt(car.route, car.s);
    } else {
      car.s = nextS;
      car.pos = predicted;
      car.idleTime = car.speed < 1 ? car.idleTime + dt : 0;
    }
  }

  detectVehicleCrashes();

  for (let i = cars.length - 1; i >= 0; i -= 1) {
    if (isFullyInsideExit(cars[i]) || cars[i].s > cars[i].route.total + 60) cars.splice(i, 1);
  }
}

function isFullyInsideExit(car) {
  const pos = car.pos || posAt(car.route, car.s);
  const half = Math.max(car.length, car.width) / 2;
  return portals.some((portal) => {
    if (portal.type !== "out") return false;
    const padX = Math.min(half, Math.max(0, portal.w / 2 - 4));
    const padY = Math.min(half, Math.max(0, portal.h / 2 - 4));
    return pos.x >= portal.x + padX
      && pos.x <= portal.x + portal.w - padX
      && pos.y >= portal.y + padY
      && pos.y <= portal.y + portal.h - padY;
  });
}

function incidentBlockerAhead(car, incident) {
  if (!car.pos) return null;
  const heading = { x: Math.cos(car.pos.angle), y: Math.sin(car.pos.angle) };
  const dx = incident.x - car.pos.x;
  const dy = incident.y - car.pos.y;
  const forward = dx * heading.x + dy * heading.y;
  const side = Math.abs(-dx * heading.y + dy * heading.x);
  if (forward <= 0 || forward > 120 || side > 18) return null;
  return { forward, side };
}

function crashedCarAhead(car) {
  if (!car.pos) return null;
  const heading = { x: Math.cos(car.pos.angle), y: Math.sin(car.pos.angle) };
  let closest = null;
  for (const other of cars) {
    if (other.id === car.id || !other.crashed) continue;
    const otherPos = other.pos || posAt(other.route, other.s);
    const dx = otherPos.x - car.pos.x;
    const dy = otherPos.y - car.pos.y;
    const forward = dx * heading.x + dy * heading.y;
    const side = Math.abs(-dx * heading.y + dy * heading.x);
    if (forward <= 0 || forward > 130 || side > 20) continue;
    if (!closest || forward < closest.forward) closest = { forward, side };
  }
  return closest;
}

function predictedOverlap(car, predicted) {
  for (const other of cars) {
    if (other.id === car.id || other.crashed || !other.pos) continue;
    const sameLane = car.route.laneGroup === other.route.laneGroup;
    const angleGap = Math.abs(Math.sin(predicted.angle - other.pos.angle));
    const sameDirection = angleGap < 0.2;
    const gap = distance(predicted, other.pos);
    const heading = { x: Math.cos(predicted.angle), y: Math.sin(predicted.angle) };
    const dx = other.pos.x - predicted.x;
    const dy = other.pos.y - predicted.y;
    const forward = dx * heading.x + dy * heading.y;
    const side = Math.abs(-dx * heading.y + dy * heading.x);
    const samePhysicalLane = sameDirection && side < 9 && Math.abs(forward) < 34;
    const minGap = sameLane ? 32 : samePhysicalLane ? 30 : 18;
    if (gap < minGap) {
      const chance = Number(ui.crashChance.value) / 100;
      if (!sameLane && angleGap > 0.35 && gap < 17 && Math.random() < chance * 0.55) {
        car.pos = predicted;
        createVehicleCrash(car, other);
      }
      if (sameLane || samePhysicalLane) return other;
    }
  }
  return null;
}

function isInsideAnyCrossing(pos) {
  return Object.values(controllers).some((controller) => distance(pos, controller.center) < 58);
}

function crossingOccupiedAhead(car) {
  const stopAhead = nextStopFor(car);
  if (!stopAhead) return null;
  const center = controllers[stopAhead.id].center;
  const carToCenter = distance(car.pos, center);
  const distToStop = stopAhead.s - car.s;
  if (distToStop < 16) return null;
  if (carToCenter > 112) return null;
  for (const other of cars) {
    if (other.id === car.id || other.crashed || !other.pos || other.route.laneGroup === car.route.laneGroup) continue;
    const otherToCenter = distance(other.pos, center);
    if (otherToCenter < 46) return { car: other, distance: carToCenter };
  }
  return null;
}

function nearestBlockingCar(car) {
  let best = null;
  const heading = { x: Math.cos(car.pos.angle), y: Math.sin(car.pos.angle) };
  for (const other of cars) {
    if (other.id === car.id || other.crashed || other.route.laneGroup === car.route.laneGroup || !other.pos) continue;
    const dx = other.pos.x - car.pos.x;
    const dy = other.pos.y - car.pos.y;
    const forward = dx * heading.x + dy * heading.y;
    const side = Math.abs(-dx * heading.y + dy * heading.x);
    if (forward <= 0 || forward > 56 || side > 18) continue;
    if (!best || forward < best.forward) best = { ...other, forward };
  }
  return best;
}

function detectVehicleCrashes() {
  const chance = Number(ui.crashChance.value) / 100;
  if (chance <= 0 || incidents.length > 3 || incidentCooldown > 0) return;
  for (let i = 0; i < cars.length; i += 1) {
    const a = cars[i];
    if (a.crashed || !a.pos) continue;
    for (let j = i + 1; j < cars.length; j += 1) {
      const b = cars[j];
      if (b.crashed || !b.pos || a.route.laneGroup === b.route.laneGroup) continue;
      const gap = distance(a.pos, b.pos);
      const angleGap = Math.abs(Math.sin(a.pos.angle - b.pos.angle));
      if (gap < 18 && angleGap > 0.35 && Math.random() < chance * 0.9) {
        createVehicleCrash(a, b);
        return;
      }
    }
  }
}

function maybeIncident(dt) {
  const chance = Number(ui.crashChance.value) / 100;
  if (incidents.length > 2 || cars.length < 8 || chance <= 0 || incidentCooldown > 0) return;
  if (Math.random() > chance * dt * 0.012) return;
  createIncident();
}

function createIncident() {
  const moving = cars.filter((car) => !car.crashed && car.s > 115 && car.s < car.route.total - 125);
  if (!moving.length) return;
  const car = moving[Math.floor(Math.random() * moving.length)];
  const pos = posAt(car.route, car.s);
  car.crashed = true;
  incidents.push({ route: car.route, s: car.s, x: pos.x, y: pos.y, angle: pos.angle, label: car.route.name, age: 0 });

  const previousStop = [...car.route.stops].reverse().find((item) => item.s < car.s);
  if (previousStop) {
    controllers[previousStop.id].incidentPhase = car.route.phase;
    selectedController = controllers[previousStop.id];
  }
}

function createVehicleCrash(carA, carB) {
  const x = (carA.pos.x + carB.pos.x) / 2;
  const y = (carA.pos.y + carB.pos.y) / 2;
  carA.crashed = true;
  carB.crashed = true;
  carA.speed = 0;
  carB.speed = 0;
  incidents.push({
    route: carA.route,
    s: carA.s,
    x,
    y,
    angle: Math.atan2(carB.pos.y - carA.pos.y, carB.pos.x - carA.pos.x),
    label: "Choque entre vehiculos",
    vehicles: [carA.id, carB.id],
    age: 0,
  });
  markPreviousSignal(carA);
  markPreviousSignal(carB);
}

function markPreviousSignal(car) {
  const previousStop = [...car.route.stops].reverse().find((item) => item.s < car.s);
  if (!previousStop) return;
  controllers[previousStop.id].incidentPhase = car.route.phase;
  selectedController = controllers[previousStop.id];
}

function clearIncidents() {
  const blockedZones = incidents.map((incident) => ({ x: incident.x, y: incident.y }));
  for (let i = cars.length - 1; i >= 0; i -= 1) {
    const car = cars[i];
    const pos = car.pos || posAt(car.route, car.s);
    const nearIncident = blockedZones.some((zone) => distance(pos, zone) < 72);
    if (car.crashed || nearIncident) cars.splice(i, 1);
    else {
      car.speed = Math.min(car.speed, 18);
      car.idleTime = 0;
    }
  }
  incidents.splice(0, incidents.length);
  for (const controller of Object.values(controllers)) {
    controller.incidentPhase = null;
    if (controller.mode === "yellow") {
      controller.mode = "green";
      controller.timer = Math.max(controller.timer, 2);
    }
  }
  incidentCooldown = 3;
}

function updateIncidents(dt) {
  if (!incidents.length) return;
  for (const incident of incidents) incident.age = (incident.age || 0) + dt;
  if (incidents.some((incident) => incident.age >= INCIDENT_AUTO_CLEAR_TIME)) clearIncidents();
}

function update(dt) {
  if (!running) return;
  incidentCooldown = Math.max(0, incidentCooldown - dt);
  updateIncidents(dt);
  spawnAccumulator += dt * Number(ui.spawnRate.value) / 60;
  while (spawnAccumulator >= 1) {
    spawnCar();
    spawnAccumulator -= 1;
  }
  updateControllers(dt);
  updateCars(dt);
  maybeIncident(dt);
}

function drawMap() {
  ctx.fillStyle = "#f5f5f0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const road of roadBlocks) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#9ba29e";
    ctx.lineWidth = 1.2;
    ctx.fillRect(road.x, road.y, road.w, road.h);
    ctx.strokeRect(road.x, road.y, road.w, road.h);
  }

  drawAvenueDivider();
  drawLaneLines();
  drawSubnivel();
  drawPortals();
  drawCrosswalks();
  drawStreetLabels();
}

function drawLaneLines() {
  ctx.save();
  ctx.strokeStyle = "#d2d8d4";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 16]);
  for (const [a, b] of laneLines) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAvenueDivider() {
  ctx.save();
  ctx.strokeStyle = "#bfc6c2";
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.moveTo(20, 542);
  ctx.lineTo(1082, 542);
  ctx.stroke();
  ctx.restore();
}

function drawSubnivel() {
  ctx.save();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 42;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(236, 744);
  ctx.bezierCurveTo(244, 706, 286, 682, 356, 668);
  ctx.bezierCurveTo(438, 652, 514, 642, 528, 592);
  ctx.bezierCurveTo(533, 574, 535, 564, 535, 542);
  ctx.stroke();

  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#9ba29e";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(214, 744);
  ctx.bezierCurveTo(228, 700, 286, 662, 352, 650);
  ctx.bezierCurveTo(432, 636, 498, 626, 508, 584);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(258, 744);
  ctx.bezierCurveTo(276, 724, 312, 704, 366, 692);
  ctx.bezierCurveTo(460, 674, 548, 656, 550, 590);
  ctx.stroke();
  ctx.restore();
}

function drawPortals() {
  for (const portal of portals) {
    ctx.fillStyle = portal.type === "in" ? "#3fc153" : "#dd252f";
    if (portal.ramp) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(portal.x, portal.y + portal.h);
      ctx.lineTo(portal.x + portal.w, portal.y + portal.h);
      ctx.quadraticCurveTo(portal.x + portal.w - 6, portal.y + 12, portal.x + portal.w - 34, portal.y + 4);
      ctx.quadraticCurveTo(portal.x + 10, portal.y, portal.x, portal.y + portal.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      continue;
    }
    ctx.fillRect(portal.x, portal.y, portal.w, portal.h);
  }
}

function drawCrosswalks() {
  for (const [id, controller] of Object.entries(controllers)) {
    const { x, y } = controller.center;
    const horizontalTop = y > 300 ? 498 : 120;
    const horizontalHeight = y > 300 ? 86 : 60;
    const verticalLeft = x - 40;
    const verticalWidth = 80;
    if (id === "ba_av") {
      drawCrosswalk(x - 54, horizontalTop, 12, horizontalHeight, "v");
      drawCrosswalk(x + 42, horizontalTop, 12, horizontalHeight, "v");
      drawCrosswalk(verticalLeft, y - 54, verticalWidth, 12, "h");
      continue;
    }
    drawCrosswalk(x - 54, horizontalTop, 12, horizontalHeight, "v");
    drawCrosswalk(x + 42, horizontalTop, 12, horizontalHeight, "v");
    drawCrosswalk(verticalLeft, y - 54, verticalWidth, 12, "h");
    drawCrosswalk(verticalLeft, y + 42, verticalWidth, 12, "h");
  }
}

function drawCrosswalk(x, y, width, height, orientation) {
  ctx.save();
  ctx.strokeStyle = "#6d7471";
  ctx.lineWidth = 1;
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    if (orientation === "h") {
      const stripeX = x + i * (width / stripes);
      ctx.strokeRect(stripeX, y, 4, height);
    } else {
      const stripeY = y + i * (height / stripes);
      ctx.strokeRect(x, stripeY, width, 4);
    }
  }
  ctx.restore();
}

function drawStreetLabels() {
  ctx.save();
  ctx.fillStyle = "#1f2423";
  ctx.font = "18px Segoe Print, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [text, x, y, angle] of streetLabels) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawLaneArrows() {
  const arrows = [
    [975, 150, Math.PI], [640, 150, Math.PI], [320, 150, Math.PI], [130, 150, Math.PI],
    [205, 95, Math.PI / 2], [205, 285, Math.PI / 2], [205, 450, Math.PI / 2],
    [535, 455, -Math.PI / 2], [535, 280, -Math.PI / 2], [535, 90, -Math.PI / 2],
    [885, 95, Math.PI / 2], [885, 285, Math.PI / 2], [885, 450, Math.PI / 2], [885, 630, Math.PI / 2],
    [980, 515, Math.PI], [660, 515, Math.PI], [330, 515, Math.PI], [120, 515, Math.PI],
    [120, 558, 0], [330, 558, 0], [660, 558, 0], [980, 558, 0],
    [390, 648, -0.1],
  ];
  for (const [x, y, angle] of arrows) drawArrow(x, y, angle);
}

function drawArrow(x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = "#1f80de";
  ctx.fillStyle = "#1f80de";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(18, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(9, -5);
  ctx.lineTo(9, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCameraCones() {
  for (const controller of Object.values(controllers)) {
    cone(controller.center.x + 34, controller.center.y, 0, 84);
    if (controller.verticalDirection === "up") cone(controller.center.x, controller.center.y + 34, -Math.PI / 2, 84);
    else cone(controller.center.x, controller.center.y - 34, Math.PI / 2, 84);
  }
}

function cone(x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(80, 86, 86, 0.09)";
  ctx.strokeStyle = "rgba(80, 86, 86, 0.3)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, -34);
  ctx.lineTo(length, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTrafficLight(x, y, angle, state) {
  const blinkOn = Math.floor(performance.now() / 350) % 2 === 0;
  const color = state === "green" ? "#35c56b" : state === "red" ? "#dd4942" : state === "blink" && !blinkOn ? "#4d493c" : "#f0c84c";
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#222b2a";
  ctx.fillRect(-7, -18, 14, 36);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 5.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSignals() {
  for (const [id, controller] of Object.entries(controllers)) {
    const { x, y } = controller.center;
    const isAvenue = id.endsWith("_av");
    if (isAvenue) {
      drawTrafficLight(x - 38, y + 30, 0, getSignalState(controller, PHASE_H, AVENUE_EAST));
      drawTrafficLight(x + 38, y - 30, Math.PI, getSignalState(controller, PHASE_H, AVENUE_WEST));
    } else {
      drawTrafficLight(x + 36, y + 20, 0, getSignalState(controller, PHASE_H));
    }
    const vY = controller.verticalDirection === "up" ? y + 38 : y - 38;
    const vX = id === "corr_av" ? x + 22 : x - 22;
    drawTrafficLight(vX, vY, Math.PI / 2, getSignalState(controller, PHASE_V));
  }
}

function drawCar(car) {
  const pos = posAt(car.route, car.s);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(pos.angle);
  ctx.fillStyle = car.crashed ? "#252525" : car.color;
  ctx.strokeStyle = "#1c2422";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-car.length / 2, -car.width / 2, car.length, car.width, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillRect(0, -car.width / 2 + 2, 5, car.width - 4);
  ctx.restore();
}

function drawIncident(incident) {
  const pulse = 1 + Math.sin(performance.now() / 120) * 0.16;
  ctx.save();
  ctx.translate(incident.x, incident.y);
  ctx.rotate(incident.angle);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#e03e35";
  ctx.strokeStyle = "#fff7df";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(24, 18);
  ctx.lineTo(-24, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff7df";
  ctx.font = "bold 24px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("!", 0, 13);
  ctx.restore();
}

function drawCounts() {
  for (const controller of Object.values(controllers)) {
    ctx.save();
    ctx.translate(controller.center.x, controller.center.y);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.strokeStyle = "rgba(23,33,31,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-50, -22, 100, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1d2927";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`H: ${controller.counts[PHASE_H]} | V: ${controller.counts[PHASE_V]}`, 0, -4);
    ctx.font = "11px Segoe UI, sans-serif";
    const horizontalState = controller.avenueGreen
      ? `verde H ${controller.avenueGreen === AVENUE_EAST ? ">" : "<"}`
      : "verde H";
    const state = controller.mode === "yellow" ? "cambio" : controller.green === PHASE_H ? horizontalState : "verde V";
    ctx.fillText(state, 0, 13);
    ctx.restore();
  }
}

function render() {
  drawMap();
  drawSignals();
  drawCounts();
  for (const incident of incidents) drawIncident(incident);
  for (const car of cars) drawCar(car);
}

function updateUi() {
  ui.activeCrossing.textContent = selectedController.label;
  ui.timer.textContent = Math.max(0, selectedController.timer).toFixed(1);
  const active = selectedController.mode === "yellow"
    ? "Amarillo de transicion"
    : selectedController.green === PHASE_H ? "Verde horizontal" : "Verde vertical";
  ui.phaseLabel.textContent = selectedController.incidentPhase ? "Alerta por siniestro" : active;
  ui.countA.textContent = selectedController.counts[PHASE_H];
  ui.countB.textContent = selectedController.counts[PHASE_V];
  ui.carsActive.textContent = cars.length;
  ui.incidentsActive.textContent = incidents.length;
  ui.spawnRateOut.textContent = ui.spawnRate.value;
  ui.crashChanceOut.textContent = `${ui.crashChance.value}%`;
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  updateUi();
  requestAnimationFrame(loop);
}

ui.toggleRun.addEventListener("click", () => {
  running = !running;
  ui.toggleRun.textContent = running ? "Pausar" : "Iniciar";
});

ui.spawnBurst.addEventListener("click", () => {
  if (!running) {
    running = true;
    ui.toggleRun.textContent = "Pausar";
  }
  for (let i = 0; i < 18; i += 1) setTimeout(() => spawnCar(routes[i % routes.length]), i * 180);
});

ui.forceCrash.addEventListener("click", createIncident);
ui.clearCrash.addEventListener("click", clearIncidents);

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const p = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  let best = null;
  for (const controller of Object.values(controllers)) {
    const d = distance(p, controller.center);
    if (!best || d < best.d) best = { controller, d };
  }
  if (best && best.d < 120) selectedController = best.controller;
});

requestAnimationFrame(loop);
