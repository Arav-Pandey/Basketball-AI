import type { curry, PosePoint, user } from "../types";
export {
  averageKneeMeasurements,
  averageLowestKneeAngles,
  averageTopFrames,
  calculateAngle,
  calculateDistance,
  calculateHorizontalDistance,
  getFlareDirection,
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
  rightFeet: PosePoint;
  leftFeet: PosePoint;
  rightKnee: PosePoint;
  leftKnee: PosePoint;
}

export function checkKeypointVisibility(
  {
    rightShoulder,
    leftShoulder,
    elbow,
    wrist,
    rightFeet,
    leftFeet,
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
    rightFeet.visibility < threshold ||
    leftFeet.visibility < threshold ||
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
  setKneeFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeFlareFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeDirectionFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setBendFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  dominantHand: "right" | "left" | null;
  getKneeDistanceFeedback: (
    kneeDistance: number | null,
    hipDistance: number | null,
    kneeAngle: number | null,
  ) => string;
  getBendFeedback: (lowestKneeAngle: number) => string;
  getKneeFlareFeedback: (
    kneeFlare: number | null,
    dominantHand: "right" | "left" | null,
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
  setKneeFeedback,
  setKneeFlareFeedback,
  setKneeDirectionFeedback,
  setBendFeedback,
  dominantHand,
  getBendFeedback,
  getKneeDistanceFeedback,
  getKneeFlareFeedback,
  getKneeDirectionFeedback,
}: MeasurementProps) {
  const measurements = latestMeasurementsRef.current;
  const hasMeasurementData =
    measurements.kneeDistance !== null ||
    measurements.kneeFlare !== null ||
    Number.isFinite(lowestKneeAngleRef.current) ||
    kneeDirection !== null;

  if (!hasMeasurementData) return;

  setKneeFeedback(
    getKneeDistanceFeedback(
      measurements.kneeDistance,
      measurements.hipDistance,
      measurements.kneeAngle,
    ),
  );
  setKneeFlareFeedback(
    getKneeFlareFeedback(measurements.kneeFlare, dominantHand),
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
