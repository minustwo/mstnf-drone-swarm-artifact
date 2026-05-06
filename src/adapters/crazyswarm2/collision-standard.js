export const CRAZYSWARM2_SOURCE = Object.freeze({
  project: "IMRCLab/crazyswarm2",
  inspectedCommit: "1b75fa88cbcdda8d500bf6f1f01d4ce1d5178342",
  utilPath: "crazyflie_py/crazyflie_py/util.py",
  collisionTestPath: "ros_ws/src/crazyswarm/scripts/test_collisionAvoidance.py",
  systemTestWorkflowPath: ".github/workflows/systemtests_sim.yml"
});

export const CRAZYSWARM2_RADII = Object.freeze([0.125, 0.125, 0.375]);
export const CRAZYSWARM2_COLLISION_THRESHOLD = 1.97;
export const CRAZYSWARM2_TEST_Z = 1.0;

export function checkEllipsoidCollisions(
  positions,
  radii = CRAZYSWARM2_RADII,
  threshold = CRAZYSWARM2_COLLISION_THRESHOLD
) {
  validatePositions(positions);
  const colliding = Array.from({ length: positions.length }, () => false);

  for (let left = 0; left < positions.length; left += 1) {
    for (let right = left + 1; right < positions.length; right += 1) {
      if (scaledDistance(positions[left], positions[right], radii) < threshold) {
        colliding[left] = true;
        colliding[right] = true;
      }
    }
  }

  return colliding;
}

export function collisionPairs(
  positions,
  radii = CRAZYSWARM2_RADII,
  threshold = CRAZYSWARM2_COLLISION_THRESHOLD
) {
  validatePositions(positions);
  const pairs = [];

  for (let left = 0; left < positions.length; left += 1) {
    for (let right = left + 1; right < positions.length; right += 1) {
      const distance = scaledDistance(positions[left], positions[right], radii);
      if (distance < threshold) {
        pairs.push({ left, right, scaledDistance: round(distance) });
      }
    }
  }

  return pairs;
}

export function scaledDistance(left, right, radii = CRAZYSWARM2_RADII) {
  validateVector(left);
  validateVector(right);
  validateVector(radii);

  const squared = left.reduce((sum, value, index) => {
    const radius = radii[index];
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new Error(`invalid ellipsoid radius at index ${index}`);
    }
    return sum + ((value - right[index]) / radius) ** 2;
  }, 0);

  return Math.sqrt(squared);
}

export function createCrazyswarm2CrossingTrace(options = {}) {
  const mode = options.mode ?? "uncoordinated";
  const dt = options.dt ?? 0.05;
  const durationSeconds = options.durationSeconds ?? 5;
  const lateralOffsetMeters = options.lateralOffsetMeters ?? 0.4;
  const trace = [];

  for (let t = 0; t <= durationSeconds + 1e-9; t += dt) {
    const progress = Math.min(1, t / durationSeconds);
    const cf0x = -1 + 2 * progress;
    const cf1x = 1 - 2 * progress;
    const offset = mode === "mstnf-deconflicted"
      ? lateralOffsetMeters * Math.sin(Math.PI * progress)
      : 0;

    trace.push({
      t: round(t),
      positions: [
        [round(cf0x), round(offset), CRAZYSWARM2_TEST_Z],
        [round(cf1x), round(-offset), CRAZYSWARM2_TEST_Z]
      ]
    });
  }

  return trace;
}

export function evaluateCollisionTrace(
  trace,
  radii = CRAZYSWARM2_RADII,
  threshold = CRAZYSWARM2_COLLISION_THRESHOLD
) {
  let firstCollision = null;
  let collidingSamples = 0;
  let minScaledDistance = Number.POSITIVE_INFINITY;

  for (const sample of trace) {
    const positions = sample.positions;
    validatePositions(positions);

    for (let left = 0; left < positions.length; left += 1) {
      for (let right = left + 1; right < positions.length; right += 1) {
        minScaledDistance = Math.min(
          minScaledDistance,
          scaledDistance(positions[left], positions[right], radii)
        );
      }
    }

    const pairs = collisionPairs(positions, radii, threshold);
    if (pairs.length > 0) {
      collidingSamples += 1;
      if (!firstCollision) {
        firstCollision = {
          t: sample.t,
          pairs
        };
      }
    }
  }

  return {
    source: CRAZYSWARM2_SOURCE,
    radii,
    collisionThreshold: threshold,
    samples: trace.length,
    collided: firstCollision !== null,
    collidingSamples,
    minScaledDistance: round(minScaledDistance),
    firstCollision
  };
}

export function runCrazyswarm2StandardFixtures() {
  const withoutAvoidance = evaluateCollisionTrace(
    createCrazyswarm2CrossingTrace({ mode: "uncoordinated" })
  );
  const mstnfDeconflicted = evaluateCollisionTrace(
    createCrazyswarm2CrossingTrace({ mode: "mstnf-deconflicted" })
  );

  return {
    standard: "Crazyswarm2 simulated ellipsoid collision avoidance fixture",
    withoutAvoidance,
    mstnfDeconflicted,
    passed:
      withoutAvoidance.collided === true &&
      mstnfDeconflicted.collided === false
  };
}

function validatePositions(positions) {
  if (!Array.isArray(positions) || positions.length === 0) {
    throw new Error("positions must be a non-empty array");
  }
  for (const position of positions) validateVector(position);
}

function validateVector(vector) {
  if (!Array.isArray(vector) || vector.length !== 3) {
    throw new Error("expected a 3D vector");
  }
  for (const value of vector) {
    if (!Number.isFinite(value)) throw new Error("vector contains a non-finite value");
  }
}

function round(value) {
  return Number(value.toFixed(6));
}
