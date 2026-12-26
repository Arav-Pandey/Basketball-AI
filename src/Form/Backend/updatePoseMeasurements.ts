import {
  calculateAngle,
  calculateDistance,
  calculateHorizontalDistance,
  checkKeypointVisibility,
  emptyMeasurements,
  getFlareDirection,
} from "./calculations";
import { getKneeFlareFeedback } from "./feedbackText";
import type { DetectProps } from "./detect";
import { minVisibility } from "./drawPoseFrame";
import type { PosePoint } from "../types";

export function updatePoseMeasurements(
  props: DetectProps,
  landmarks: PosePoint[],
): boolean {
  const {
    dominantHand,
    kneeFramesRef,
    lowestKneeAngleRef,
    topFramesRef,
    setErrorFeedback,
    setKneeDirection,
    setKneeFlareFeedback,
    latestMeasurementsRef,
    updateFeedbackFromLatestMeasurements,
  } = props;
  const video = props.videoRef.current;
  const aspectRatio =
    video && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 0;
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    setErrorFeedback("⚠️ Unable to read video dimensions for pose analysis.");
    return false;
  }

  const shoulder = dominantHand === "right" ? landmarks[12] : landmarks[11];
  const rightShoulder = landmarks[12];
  const leftShoulder = landmarks[11];
  const elbow = dominantHand === "right" ? landmarks[14] : landmarks[13];
  const wrist = dominantHand === "right" ? landmarks[16] : landmarks[15];
  const rightFeet = landmarks[28];
  const leftFeet = landmarks[27];
  const rightKnee = landmarks[26];
  const leftKnee = landmarks[25];
  const rightHip = landmarks[24];
  const leftHip = landmarks[23];
  const hip = dominantHand === "right" ? rightHip : leftHip;
  const knee = dominantHand === "right" ? rightKnee : leftKnee;
  const feet = dominantHand === "right" ? rightFeet : leftFeet;

  if (
    !shoulder ||
    !rightShoulder ||
    !leftShoulder ||
    !elbow ||
    !wrist ||
    !rightFeet ||
    !leftFeet ||
    !rightKnee ||
    !leftKnee ||
    !hip ||
    !knee ||
    !feet
  ) {
    setErrorFeedback("⚠️ Unable to detect all keypoints.");
    return false;
  }

  const measurements = emptyMeasurements();
  let kneeAngle: number | null = null;
  const keypointsVisible = checkKeypointVisibility(
    {
      rightShoulder,
      leftShoulder,
      elbow,
      wrist,
      rightFeet,
      leftFeet,
      rightKnee,
      leftKnee,
    },
    minVisibility,
  );
  const feetVisible =
    leftFeet.visibility > minVisibility &&
    rightFeet.visibility > minVisibility;
  const kneesVisible =
    leftKnee.visibility > minVisibility && rightKnee.visibility > minVisibility;
  const hipsVisible =
    landmarks[23].visibility > minVisibility &&
    landmarks[24].visibility > minVisibility;
  const shouldersVisible =
    rightShoulder.visibility > minVisibility &&
    leftShoulder.visibility > minVisibility;
  const shootingArmVisible =
    shoulder.visibility > minVisibility &&
    elbow.visibility > minVisibility &&
    wrist.visibility > minVisibility;
  const bendVisible =
    hip.visibility > minVisibility &&
    knee.visibility > minVisibility &&
    feet.visibility > minVisibility;

  setErrorFeedback(
    keypointsVisible ? null : "⚠️ Some keypoints not visible enough.",
  );

  if (bendVisible) {
    kneeAngle = calculateAngle(hip, knee, feet, aspectRatio);
    measurements.kneeAngle = kneeAngle;
    lowestKneeAngleRef.current = Math.min(
      lowestKneeAngleRef.current,
      kneeAngle,
    );
  }

  if (feetVisible) {
    measurements.feetDistance = calculateHorizontalDistance(
      rightFeet,
      leftFeet,
    );
  }
  if (kneesVisible) {
    measurements.kneeDistance = calculateDistance(
      rightKnee,
      leftKnee,
      aspectRatio,
    );

    let currentKneeDirection: "right" | "left" | "forward" | null = null;
    let currentKneeFlare: number | null = null;

    if (hipsVisible) {
      measurements.hipDistance = calculateDistance(
        rightHip,
        leftHip,
        aspectRatio,
      );
      const rightKneeOffset =
        (rightKnee.x - rightHip.x) * aspectRatio;
      const leftKneeOffset = (leftKnee.x - leftHip.x) * aspectRatio;
      const averageKneeOffset = (rightKneeOffset + leftKneeOffset) / 2;

      if (measurements.hipDistance > 0) {
        currentKneeFlare = averageKneeOffset / measurements.hipDistance;
      }
      currentKneeDirection =
        currentKneeFlare !== null && currentKneeFlare > 0.02
          ? "left"
          : currentKneeFlare !== null && currentKneeFlare < -0.02
            ? "right"
            : "forward";
      setKneeDirection(currentKneeDirection);
    }

    setKneeFlareFeedback(
      getKneeFlareFeedback(currentKneeFlare, dominantHand),
    );
    measurements.kneeFlare = currentKneeFlare;
  }
  if (shouldersVisible) {
    measurements.shoulderDistance = calculateHorizontalDistance(
      rightShoulder,
      leftShoulder,
    );
  }

  if (
    shootingArmVisible &&
    shouldersVisible &&
    feetVisible &&
    kneesVisible &&
    hipsVisible
  ) {
    const flareDirection = getFlareDirection(
      dominantHand,
      rightShoulder,
      leftShoulder,
    );
    measurements.flareDistance =
      (elbow.x - shoulder.x) * flareDirection;
    topFramesRef.current.push({
      wristY: wrist.y,
      flare: measurements.flareDistance,
      shoulderDistance: measurements.shoulderDistance ?? 0,
      feetDistance: measurements.feetDistance ?? 0,
      hipDistance: calculateHorizontalDistance(rightHip, leftHip),
    });
  }

  if (
    kneeAngle !== null ||
    measurements.kneeDistance !== null ||
    measurements.kneeFlare !== null
  ) {
    kneeFramesRef.current.push({
      kneeAngle,
      kneeDistance: measurements.kneeDistance,
      hipDistance: measurements.hipDistance,
      kneeFlare: measurements.kneeFlare,
    });
  }

  latestMeasurementsRef.current = measurements;
  updateFeedbackFromLatestMeasurements();
  return true;
}
