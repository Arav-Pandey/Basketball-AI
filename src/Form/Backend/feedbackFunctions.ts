export const FEET_DISTANCE_IDEAL_MIN = 1.2;
export const FEET_DISTANCE_IDEAL_MAX = 1.85;
export const FEET_DISTANCE_TARGET_RATIO = 1.65;
const FEET_DISTANCE_BEGINNING_MIDDLE_WEIGHT = 0.7;
const FEET_DISTANCE_END_WEIGHT = 0.3;
const FEET_DISTANCE_PHASE_OUTLIER_CHANGE = 0.9;
export const ELBOW_FLARE_IDEAL_MIN = -0.05;
export const ELBOW_FLARE_IDEAL_MAX = 0.25;
const ELBOW_FLARE_TARGET_RATIO = 0.2;
const ELBOW_FLARE_MAX_ERROR = 0.15;
const ELBOW_FLARE_MIN_SCORE = 20;
const KNEE_FLARE_NEAR_STRAIGHT_MAX = 0.02;
const KNEE_FLARE_IDEAL_MIN = 0.06;
const KNEE_FLARE_IDEAL_MAX = 0.14;
const KNEE_FLARE_MAX_OFFSET = 0.3;
const KNEE_FLARE_NEAR_STRAIGHT_SCORE = 90;
const KNEE_FLARE_MIN_SCORE = 25;

export function scoreElbowFlare(
  flareDistance: number,
  shoulderDistance: number,
): number {
  const ratio = flareDistance / shoulderDistance;
  const maxDeviation = Math.max(
    ELBOW_FLARE_TARGET_RATIO - ELBOW_FLARE_IDEAL_MIN,
    ELBOW_FLARE_IDEAL_MAX - ELBOW_FLARE_TARGET_RATIO,
  );
  const clampedRatio = Math.min(
    ELBOW_FLARE_IDEAL_MAX,
    Math.max(ELBOW_FLARE_IDEAL_MIN, ratio),
  );
  const deviation = Math.abs(clampedRatio - ELBOW_FLARE_TARGET_RATIO);
  const scoreAtIdealBoundary = Math.max(
    80,
    Math.round(100 - (deviation / maxDeviation) * 20),
  );

  if (ratio >= ELBOW_FLARE_IDEAL_MIN && ratio <= ELBOW_FLARE_IDEAL_MAX)
    return scoreAtIdealBoundary;

  const distanceOutsideIdealRange =
    ratio < ELBOW_FLARE_IDEAL_MIN
      ? ELBOW_FLARE_IDEAL_MIN - ratio
      : ratio - ELBOW_FLARE_IDEAL_MAX;
  const outsideRangePenalty = Math.min(
    distanceOutsideIdealRange / ELBOW_FLARE_MAX_ERROR,
    1,
  );

  return Math.max(
    ELBOW_FLARE_MIN_SCORE,
    Math.round(
      scoreAtIdealBoundary -
        (scoreAtIdealBoundary - ELBOW_FLARE_MIN_SCORE) * outsideRangePenalty,
    ),
  );
}

export function scoreKneeFlare(
  kneeFlare: number,
  dominantHand: "right" | "left" | null,
): number {
  if (dominantHand === null) return 0;

  const targetSign = dominantHand === "right" ? 1 : -1;
  const signedMagnitude = kneeFlare * targetSign;
  const magnitude = Math.abs(signedMagnitude);
  const isCorrectDirection = signedMagnitude >= 0;

  if (magnitude <= KNEE_FLARE_NEAR_STRAIGHT_MAX)
    return KNEE_FLARE_NEAR_STRAIGHT_SCORE;

  if (isCorrectDirection && magnitude <= KNEE_FLARE_IDEAL_MIN) {
    const progress =
      (magnitude - KNEE_FLARE_NEAR_STRAIGHT_MAX) /
      (KNEE_FLARE_IDEAL_MIN - KNEE_FLARE_NEAR_STRAIGHT_MAX);
    return Math.round(
      KNEE_FLARE_NEAR_STRAIGHT_SCORE +
        (100 - KNEE_FLARE_NEAR_STRAIGHT_SCORE) * progress,
    );
  }

  if (isCorrectDirection && magnitude <= KNEE_FLARE_IDEAL_MAX) return 100;

  if (isCorrectDirection) {
    const penalty =
      (Math.min(magnitude, KNEE_FLARE_MAX_OFFSET) - KNEE_FLARE_IDEAL_MAX) /
      (KNEE_FLARE_MAX_OFFSET - KNEE_FLARE_IDEAL_MAX);
    return Math.round(100 - (100 - KNEE_FLARE_MIN_SCORE) * penalty);
  }

  const wrongDirectionPenalty =
    (Math.min(magnitude, KNEE_FLARE_MAX_OFFSET) -
      KNEE_FLARE_NEAR_STRAIGHT_MAX) /
    (KNEE_FLARE_MAX_OFFSET - KNEE_FLARE_NEAR_STRAIGHT_MAX);
  return Math.round(
    KNEE_FLARE_NEAR_STRAIGHT_SCORE -
      (KNEE_FLARE_NEAR_STRAIGHT_SCORE - KNEE_FLARE_MIN_SCORE) *
        wrongDirectionPenalty,
  );
}

export function scoreBendAngle(angle: number): number {
  const idealMin = 129;
  const idealMax = 133;

  if (angle >= idealMin && angle <= idealMax) return 100;

  const error = angle < idealMin ? idealMin - angle : angle - idealMax;
  const maxError = 25;
  const minScore = 25;
  const decay = (100 - minScore) * (error / maxError);
  const score = 100 - decay;

  return Math.max(minScore, Math.min(100, Math.round(score)));
}

export function getKneeDistanceIdealMax(kneeAngle: number | null): number {
  if (kneeAngle === null || !Number.isFinite(kneeAngle) || kneeAngle >= 165) {
    return 1.2;
  }
  if (kneeAngle <= 145) return 1.05;

  return 1.05 + ((kneeAngle - 145) / 20) * 0.15;
}

export function scoreKneeDistance(
  kneeDistance: number,
  hipDistance: number | null,
  kneeAngle: number | null = null,
): number | null {
  if (hipDistance === null || hipDistance <= 0) return null;

  const ratio = kneeDistance / hipDistance;
  const idealMin = 0.9;
  const idealMax = getKneeDistanceIdealMax(kneeAngle);

  if (ratio >= idealMin && ratio <= idealMax) return 100;

  const error = ratio < idealMin ? idealMin - ratio : ratio - idealMax;
  const maxError = 0.3;
  const minScore = 40;
  const decay = (100 - minScore) * (error / maxError);
  const score = 100 - decay;

  return Math.max(minScore, Math.min(100, Math.round(score)));
}

function scoreFeetDistanceRatio(ratio: number): number {
  if (ratio < 0.1) return Math.max(25, 40 - (0.1 - ratio) * 300);

  const maxDeviation = Math.max(
    FEET_DISTANCE_TARGET_RATIO - FEET_DISTANCE_IDEAL_MIN,
    FEET_DISTANCE_IDEAL_MAX - FEET_DISTANCE_TARGET_RATIO,
  );
  const clampedRatio = Math.min(
    FEET_DISTANCE_IDEAL_MAX,
    Math.max(FEET_DISTANCE_IDEAL_MIN, ratio),
  );
  const deviation = Math.abs(clampedRatio - FEET_DISTANCE_TARGET_RATIO);
  const scoreAtIdealBoundary = Math.max(
    80,
    Math.round(100 - (deviation / maxDeviation) * 20),
  );

  if (ratio >= FEET_DISTANCE_IDEAL_MIN && ratio <= FEET_DISTANCE_IDEAL_MAX)
    return scoreAtIdealBoundary;

  const distanceOutsideIdealRange =
    ratio < FEET_DISTANCE_IDEAL_MIN
      ? FEET_DISTANCE_IDEAL_MIN - ratio
      : ratio - FEET_DISTANCE_IDEAL_MAX;
  const outsideRangePenalty = Math.min(distanceOutsideIdealRange / 0.3, 1);
  return Math.max(
    40,
    Math.round(
      scoreAtIdealBoundary - (scoreAtIdealBoundary - 40) * outsideRangePenalty,
    ),
  );
}

function getMedianRatio(ratios: number[]): number | null {
  if (ratios.length === 0) return null;

  const sortedRatios = [...ratios].sort((a, b) => a - b);
  const midpoint = Math.floor(sortedRatios.length / 2);

  if (sortedRatios.length % 2 === 1) return sortedRatios[midpoint];

  return (sortedRatios[midpoint - 1] + sortedRatios[midpoint]) / 2;
}

export function getFeetDistancePhaseOutlier(frameRatios: number[]): {
  phase: "beginning" | "middle" | "end";
  phaseRatio: number;
  comparisonRatio: number;
} | null {
  const validRatios = frameRatios.filter(Number.isFinite);
  if (validRatios.length < 2) return null;

  const phaseSamples = [
    { phase: "beginning" as const, index: 0 },
    ...(validRatios.length >= 3
      ? [
          {
            phase: "middle" as const,
            index: Math.floor(validRatios.length / 2),
          },
        ]
      : []),
    { phase: "end" as const, index: validRatios.length - 1 },
  ];

  let outlier: {
    phase: "beginning" | "middle" | "end";
    phaseRatio: number;
    comparisonRatio: number;
    difference: number;
  } | null = null;

  for (const phase of phaseSamples) {
    const phaseRatio = validRatios[phase.index];
    const comparisonRatio = getMedianRatio(
      validRatios.filter((_, index) => index !== phase.index),
    );

    if (phaseRatio === null || comparisonRatio === null) continue;

    const difference = Math.abs(phaseRatio - comparisonRatio);
    if (
      difference + Number.EPSILON >= FEET_DISTANCE_PHASE_OUTLIER_CHANGE &&
      (outlier === null || difference > outlier.difference)
    ) {
      outlier = { ...phase, phaseRatio, comparisonRatio, difference };
    }
  }

  return outlier;
}

export function getFeetDistanceFrameAverageScore(
  frameRatios: number[],
): number | null {
  const validRatios = frameRatios.filter(Number.isFinite);
  if (validRatios.length === 0) return null;

  const frameScoreSum = validRatios.reduce(
    (sum, ratio) => sum + scoreFeetDistanceRatio(ratio),
    0,
  );

  return frameScoreSum / validRatios.length;
}

export function scoreFeetDistance(
  feetDistance: number,
  hipDistance: number,
  frameRatios: number[] = [],
): number {
  const finalRatio = feetDistance / hipDistance;
  const averageScore = scoreFeetDistanceRatio(finalRatio);

  const validRatios = frameRatios.filter(Number.isFinite);

  if (validRatios.length === 0) return averageScore;

  const beginningMiddleEndIndex = Math.min(
    validRatios.length - 1,
    Math.ceil(validRatios.length * FEET_DISTANCE_BEGINNING_MIDDLE_WEIGHT),
  );
  const beginningMiddleScore =
    getFeetDistanceFrameAverageScore(
      validRatios.slice(0, beginningMiddleEndIndex),
    ) ?? averageScore;
  const endScore =
    getFeetDistanceFrameAverageScore(
      validRatios.slice(beginningMiddleEndIndex),
    ) ?? averageScore;

  return Math.round(
    beginningMiddleScore * FEET_DISTANCE_BEGINNING_MIDDLE_WEIGHT +
      endScore * FEET_DISTANCE_END_WEIGHT,
  );
}

