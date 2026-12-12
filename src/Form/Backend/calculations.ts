import type { curry, PosePoint, user } from "../types";
export {
  averageKneeMeasurements,
  averageLowestKneeAngles,
  averageTopFrames,
  calculateAngle,
  calculateDistance,
  calculateHorizontalDistance,
  type KneeFrame,
  type TopFrame,
} from "./measurementGeometry";

export function getSimilarity(user: user, curry: curry) {
  function normalize(diff: number, tolerance: number) {
    return Math.max(0, 1 - diff / tolerance);
  }

  const flareScore = normalize(Math.abs(user.flare - curry.flare), 0.1);

  const kneeScore = normalize(
    Math.abs(user.kneeAngle - curry.kneeAngle),
    15, // degrees
  );

  const total = flareScore * 0.65 + kneeScore * 0.35;

  return Math.round(total * 100);
}

interface KeypointVisibilityProps {
  rightShoulder: PosePoint;
  leftShoulder: PosePoint;
  elbow: PosePoint;
  wrist: PosePoint;
  rightAnkle: PosePoint;
  leftAnkle: PosePoint;
  rightKnee: PosePoint;
  leftKnee: PosePoint;
}

export function checkKeypointVisibility(
  {
    rightShoulder,
    leftShoulder,
    elbow,
    wrist,
    rightAnkle,
    leftAnkle,
    rightKnee,
    leftKnee,
  }: KeypointVisibilityProps,
  threshold: number,
) {
  if (
    rightShoulder.visibility < threshold ||
    leftShoulder.visibility < threshold ||
    elbow.visibility < threshold ||
    wrist.visibility < threshold ||
    rightAnkle.visibility < threshold ||
    leftAnkle.visibility < threshold ||
    rightKnee.visibility < threshold ||
    leftKnee.visibility < threshold
  ) {
    return false;
  }
  return true;
}

export interface Measurements {
  feetDistance: number | null;
  kneeDistance: number | null;
  kneeAngle: number | null;
  shoulderDistance: number | null;
  hipDistance: number | null;
  flareDistance: number | null;
  kneeFlare: number | null;
}

export function emptyMeasurements(): Measurements {
  return {
    feetDistance: null,
    kneeDistance: null,
    kneeAngle: null,
    shoulderDistance: null,
    hipDistance: null,
    flareDistance: null,
    kneeFlare: null,
  };
}

interface MeasurementProps {
  latestMeasurementsRef: React.MutableRefObject<Measurements>;
  lowestKneeAngleRef: React.MutableRefObject<number | null>;
  kneeDirection: "right" | "left" | "forward" | null;
  setFlareFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setFeetFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeFlareFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeDirectionFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setBendFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  dominantHand: "right" | "left" | null;
  getFlareFeedbackFromValues: (
    flareDistance: number | null,
    shoulderDistance: number | null,
  ) => string;
  getFeetDistanceFeedback: (
    feetDistance: number | null,
    hipDistance: number | null,
  ) => string;
  getKneeDistanceFeedback: (
    kneeDistance: number | null,
    hipDistance: number | null,
    kneeAngle: number | null,
  ) => string;
  getBendFeedback: (lowestKneeAngle: number) => string;
  getKneeFlareFeedback: (
    kneeFlare: number | null,
    hipDistance: number | null,
  ) => string;
  getKneeDirectionFeedback: (
    dominantHand: "right" | "left" | null,
    kneeDirection: "right" | "left" | "forward" | null,
  ) => string;
}

export function updateFeedbackFromLatestMeasurements({
  latestMeasurementsRef,
  lowestKneeAngleRef,
  kneeDirection,
  setFlareFeedback,
  setFeetFeedback,
  setKneeFeedback,
  setKneeFlareFeedback,
  setKneeDirectionFeedback,
  setBendFeedback,
  dominantHand,
  getBendFeedback,
  getFlareFeedbackFromValues,
  getFeetDistanceFeedback,
  getKneeDistanceFeedback,
  getKneeFlareFeedback,
  getKneeDirectionFeedback,
}: MeasurementProps) {
  const measurements = latestMeasurementsRef.current;
  const hasMeasurementData =
    measurements.feetDistance !== null ||
    measurements.kneeDistance !== null ||
    measurements.shoulderDistance !== null ||
    measurements.flareDistance !== null ||
    measurements.kneeFlare !== null ||
    Number.isFinite(lowestKneeAngleRef.current) ||
    kneeDirection !== null;

  if (!hasMeasurementData) return;

  setFlareFeedback(
    getFlareFeedbackFromValues(
      measurements.flareDistance,
      measurements.shoulderDistance,
    ),
  );
  setFeetFeedback(
    getFeetDistanceFeedback(
      measurements.feetDistance,
      measurements.hipDistance,
    ),
  );
  setKneeFeedback(
    getKneeDistanceFeedback(
      measurements.kneeDistance,
      measurements.hipDistance,
      measurements.kneeAngle,
    ),
  );
  setKneeFlareFeedback(
    getKneeFlareFeedback(measurements.kneeFlare, measurements.hipDistance),
  );
  setKneeDirectionFeedback(
    getKneeDirectionFeedback(dominantHand, kneeDirection),
  );

  const lowestKneeAngle = lowestKneeAngleRef.current;
  if (typeof lowestKneeAngle === "number" && Number.isFinite(lowestKneeAngle)) {
    setBendFeedback(getBendFeedback(lowestKneeAngle));
  } else {
    setBendFeedback("⚠️ Unable to detect knee bend.");
  }
}
