interface LandmarkPosition {
  x: number;
  y: number;
  z: number;
}

export function calculateDistance(
  a: LandmarkPosition,
  b: LandmarkPosition,
  aspectRatio: number,
) {
  return Math.hypot((a.x - b.x) * aspectRatio, a.y - b.y);
}

export function calculateHorizontalDistance(
  a: LandmarkPosition,
  b: LandmarkPosition,
) {
  return Math.abs(a.x - b.x);
}

export function getFlareDirection(
  dominantHand: "right" | "left" | null,
  rightShoulder: Pick<LandmarkPosition, "x">,
  leftShoulder: Pick<LandmarkPosition, "x">,
) {
  const isFacingCamera = rightShoulder.x < leftShoulder.x;
  const isRightHand = dominantHand === "right";

  // A front-facing person's right side appears on the viewer's left.
  return isRightHand === isFacingCamera ? -1 : 1;
}

export function calculateAngle(
  a: LandmarkPosition,
  b: LandmarkPosition,
  c: LandmarkPosition,
  aspectRatio: number,
) {
  const ba = {
    x: (a.x - b.x) * aspectRatio,
    y: a.y - b.y,
    z: (a.z - b.z) * aspectRatio,
  };

  const bc = {
    x: (c.x - b.x) * aspectRatio,
    y: c.y - b.y,
    z: (c.z - b.z) * aspectRatio,
  };

  const dot = ba.x * bc.x + ba.y * bc.y + ba.z * bc.z;

  const magBA = Math.hypot(ba.x, ba.y, ba.z);
  const magBC = Math.hypot(bc.x, bc.y, bc.z);

  if (magBA === 0 || magBC === 0) {
    return 0;
  }

  const cosine = Math.max(-1, Math.min(1, dot / (magBA * magBC)));

  return Math.acos(cosine) * (180 / Math.PI);
}

export interface KneeFrame {
  kneeAngle: number | null;
  kneeDistance: number | null;
  hipDistance: number | null;
  kneeFlare: number | null;
}

export function averageLowestKneeAngles(frames: KneeFrame[], count: number) {
  const angles = frames
    .map((frame) => frame.kneeAngle)
    .filter(
      (angle): angle is number => angle !== null && Number.isFinite(angle),
    );
  const validAngles = angles.map((_, index) =>
    median(angles.slice(Math.max(0, index - 1), index + 2)),
  );
  if (validAngles.length === 0) return Infinity;

  const sampleCount = Math.min(
    validAngles.length,
    Math.max(count, Math.ceil(validAngles.length * 0.2)),
  );
  const lowest = [...validAngles].sort((a, b) => a - b).slice(0, sampleCount);

  // The median is less sensitive to one incorrectly predicted angle.
  return median(lowest);
}

export interface TopFrame {
  wristY: number;
  flare: number;
  shoulderDistance: number;
  feetDistance: number;
  hipDistance: number;
}

function median(values: number[]): number {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);

  if (sorted.length === 0) return 0;

  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function average(values: number[]): number {
  const finiteValues = values.filter(Number.isFinite);
  if (finiteValues.length === 0) return 0;

  return (
    finiteValues.reduce((sum, value) => sum + value, 0) /
    finiteValues.length
  );
}

export function averageTopFrames(
  frames: TopFrame[],
  kneeAngle: number,
  topFrameCount: number,
) {
  if (frames.length === 0) return null;

  const visibleFrames = frames.filter((frame) => Number.isFinite(frame.wristY));
  if (visibleFrames.length === 0) return null;

  const sampleCount = Math.min(
    visibleFrames.length,
    Math.max(topFrameCount * 3, Math.ceil(visibleFrames.length * 0.2)),
  );
  const topFrames = [...visibleFrames]
    .sort((a, b) => a.wristY - b.wristY)
    .slice(0, sampleCount);

  const medianOf = (getValue: (frame: TopFrame) => number) =>
    median(topFrames.map(getValue));
  const averageOf = (getValue: (frame: TopFrame) => number) =>
    average(visibleFrames.map(getValue));
  const shoulderDistance = median(
    visibleFrames.map((frame) => frame.shoulderDistance),
  );
  const flareRatios = visibleFrames
    .filter((frame) => frame.shoulderDistance > 0)
    .map((frame) => frame.flare / frame.shoulderDistance);
  const averageFlareRatio = average(flareRatios);
  const feetDistanceRatios = visibleFrames
    .filter((frame) => frame.hipDistance > 0)
    .map((frame) => frame.feetDistance / frame.hipDistance);

  return {
    wristY: medianOf((frame) => frame.wristY),
    flare: averageFlareRatio * shoulderDistance,
    shoulderDistance,
    flareRatios,
    feetDistance: averageOf((frame) => frame.feetDistance),
    hipDistance: averageOf((frame) => frame.hipDistance),
    feetDistanceRatios,
    kneeAngle,
  };
}

export function averageKneeMeasurements(frames: KneeFrame[]) {
  const distanceFrames = frames.filter(
    (
      frame,
    ): frame is KneeFrame & {
      kneeDistance: number;
      hipDistance: number;
    } =>
      typeof frame.kneeDistance === "number" &&
      Number.isFinite(frame.kneeDistance) &&
      typeof frame.hipDistance === "number" &&
      Number.isFinite(frame.hipDistance) &&
      frame.hipDistance > 0,
  );
  const flareFrames = frames.filter(
    (frame): frame is KneeFrame & { kneeFlare: number } =>
      typeof frame.kneeFlare === "number" && Number.isFinite(frame.kneeFlare),
  );
  const distanceAngles = distanceFrames
    .map((frame) => frame.kneeAngle)
    .filter((angle): angle is number => Number.isFinite(angle));

  return {
    kneeDistance:
      distanceFrames.length > 0
        ? median(distanceFrames.map((frame) => frame.kneeDistance))
        : null,
    hipDistance:
      distanceFrames.length > 0
        ? median(distanceFrames.map((frame) => frame.hipDistance))
        : null,
    kneeAngle: distanceAngles.length > 0 ? median(distanceAngles) : null,
    kneeFlare:
      flareFrames.length > 0
        ? average(flareFrames.map((frame) => frame.kneeFlare))
        : null,
  };
}