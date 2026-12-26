import {
  ELBOW_FLARE_IDEAL_MAX,
  ELBOW_FLARE_IDEAL_MIN,
  FEET_DISTANCE_IDEAL_MAX,
  FEET_DISTANCE_IDEAL_MIN,
  FEET_DISTANCE_TARGET_RATIO,
  getFeetDistanceFrameAverageScore,
  getFeetDistancePhaseOutlier,
  getKneeDistanceIdealMax,
  scoreBendAngle,
  scoreElbowFlare,
  scoreFeetDistance,
  scoreKneeDistance,
  scoreKneeFlare,
} from "./feedbackFunctions";

export function getBendFeedback(angle: number) {
  const MIN = 129;
  const MAX = 133;
  const score = scoreBendAngle(angle);

  if (score === 100) return "Good bend! Keep it up!";

  const isSlight = score >= 65;
  if (angle < MIN) {
    const adjustment = MIN - angle;
    return `${isSlight ? "Slightly reduce" : "Reduce"} your knee bend by about ${adjustment.toFixed(1)}° (current angle: ${angle.toFixed(1)}°, aim for 129–133°).`;
  }

  if (angle > MAX) {
    const adjustment = angle - MAX;
    return `${isSlight ? "Slightly increase" : "Increase"} your knee bend by about ${adjustment.toFixed(1)}° (current angle: ${angle.toFixed(1)}°, aim for 129–133°).`;
  }

  return "Good bend! Keep it up!";
}

export function getFeetDistanceFeedback(
  feetDistance: number | null,
  hipDistance: number | null,
  frameRatios: number[] = [],
) {
  if (feetDistance === null) return "Unable to detect feet distance.";
  if (hipDistance === null || hipDistance <= 0)
    return "Unable to detect hip distance.";

  const ratio = feetDistance / hipDistance;

  const frameAverageScore = getFeetDistanceFrameAverageScore(frameRatios);
  const score = scoreFeetDistance(feetDistance, hipDistance, frameRatios);
  const describeRatio = (frameRatio: number) => {
    if (frameRatio < FEET_DISTANCE_IDEAL_MIN) return "too close";
    if (frameRatio > FEET_DISTANCE_IDEAL_MAX) return "too wide";
    return "in a good range";
  };
  const describeRatioChange = (frameRatio: number) => {
    if (frameRatio < FEET_DISTANCE_IDEAL_MIN) return "too close together";
    if (frameRatio > FEET_DISTANCE_IDEAL_MAX) return "far apart";
    return "in a good range";
  };
  const firstRatioDescription =
    frameRatios.length > 0 ? describeRatio(frameRatios[0]) : null;
  const lastRatioDescription =
    frameRatios.length > 0
      ? describeRatio(frameRatios[frameRatios.length - 1])
      : null;
  const phaseOutlier = getFeetDistancePhaseOutlier(frameRatios);
  if (phaseOutlier !== null) {
    const phaseLabel =
      phaseOutlier.phase === "beginning"
        ? "At the beginning of your shot"
        : phaseOutlier.phase === "middle"
          ? "In the middle of your shot"
          : "At the end of your shot";
    const phaseDescription = describeRatioChange(phaseOutlier.phaseRatio);
    const comparisonDescription = describeRatioChange(
      phaseOutlier.comparisonRatio,
    );

    if (phaseDescription === "in a good range") {
      return `${phaseLabel}, your feet were in a good range (${phaseOutlier.phaseRatio.toFixed(2)} times hip-width), while most of the shot was ${comparisonDescription} (${phaseOutlier.comparisonRatio.toFixed(2)} times hip-width).`;
    }

    return `${phaseLabel}, your feet were ${phaseDescription} (${phaseOutlier.phaseRatio.toFixed(2)} times hip-width), while most of the shot averaged ${phaseOutlier.comparisonRatio.toFixed(2)} times hip-width.`;
  }

  if (
    frameAverageScore !== null &&
    frameAverageScore < 85 &&
    frameRatios.length >= 2 &&
    firstRatioDescription === lastRatioDescription
  ) {
    if (firstRatioDescription === "too close") {
      return "Your feet are too close together. Try keeping them wider.";
    }
    if (firstRatioDescription === "too wide") {
      return "Your feet are too wide apart. Try bringing them closer together.";
    }
  }

  if (score === 100) return "Good feet placement! Keep it up!";

  const MIN = hipDistance * FEET_DISTANCE_IDEAL_MIN;
  const MAX = hipDistance * FEET_DISTANCE_IDEAL_MAX;

  if (feetDistance < MIN) {
    const isSlight = score >= 65;
    return `${isSlight ? "Feet are slightly too close" : "Feet are too close"} together. Try keeping your feet a little wider than hip-width.`;
  }

  if (feetDistance > MAX) {
    const isSlight = score >= 65;
    if (isSlight)
      return `Feet need to be a little closer together. Your feet distance was ${ratio.toFixed(2)} times hip-width. Aim for ${FEET_DISTANCE_IDEAL_MIN}–${FEET_DISTANCE_IDEAL_MAX}.`;

    return `Feet are much too far apart. Try bringing them closer together, closer to ${FEET_DISTANCE_IDEAL_MIN}–${FEET_DISTANCE_IDEAL_MAX} times hip-width.`;
  }

  const adjustment =
    ratio < FEET_DISTANCE_TARGET_RATIO ? "farther apart" : "closer together";
  return `Feet need to be slightly ${adjustment}. Your feet distance was ${ratio.toFixed(2)} times hip-width. Aim for ${FEET_DISTANCE_IDEAL_MIN}–${FEET_DISTANCE_IDEAL_MAX}.`;
}

export function getFlareFeedbackFromValues(
  flareDistance: number | null,
  shoulderDistance: number | null,
) {
  if (flareDistance === null)
    return "Arms not fully visible. Unable to calculate elbow flare.";
  if (shoulderDistance === null || shoulderDistance <= 0)
    return "Unable to detect shoulder distance.";

  const score = scoreElbowFlare(flareDistance, shoulderDistance);
  if (score === 100) return "Good elbow alignment! Keep it up!";

  const isSlight = score >= 65;
  if (flareDistance < 0) {
    if (isSlight)
      return "Elbow is slightly tucked inside your shooting shoulder line. Move it outward until it is in line or slightly wider.";

    return "Elbow is too close to your shooting shoulder line. Move it outward until it is in line or slightly wider.";
  }

  if (
    flareDistance / shoulderDistance >= ELBOW_FLARE_IDEAL_MIN &&
    flareDistance / shoulderDistance <= ELBOW_FLARE_IDEAL_MAX
  )
    return "Slightly widen your elbow alignment (aim for a little wider than your shooting shoulder line).";

  return `Elbow is ${isSlight ? "slightly " : ""}too far from your shooting shoulder line. Bring it closer.`;
}

export function getKneeFlareFeedback(
  kneeFlare: number | null,
  dominantHand: "right" | "left" | null,
) {
  if (kneeFlare === null)
    return "Knees or hips not fully visible. Unable to calculate knee flare feedback.";
  if (dominantHand === null) return "Dominant Hand not selected.";

  const score = scoreKneeFlare(kneeFlare, dominantHand);
  const targetSide = dominantHand === "right" ? "left" : "right";
  const targetClock = dominantHand === "right" ? "10-12" : "12-2";

  if (score === 100)
    return `Good knee alignment! Your knees have a slight tilt toward the ${targetSide}, around ${targetClock} o'clock.`;

  if (score >= 90)
    return `Your knees are nearly straight. A slight tilt toward the ${targetSide}, around ${targetClock} o'clock, would be ideal.`;

  if (score < 65)
    return `Your knees are facing the wrong direction or tilting too much. For a ${dominantHand}-handed shooter, aim for a slight tilt toward the ${targetSide} (${targetClock} o'clock).`;

  return `Your knees are slightly off the ideal tilt. Aim for a small tilt toward the ${targetSide}, around ${targetClock} o'clock.`;
}

export function getKneeDirectionFeedback(
  dominantHand: "right" | "left" | null,
  kneeDirection: "right" | "left" | "forward" | null,
) {
  if (dominantHand === null) return "Dominant Hand not selected.";
  if (kneeDirection === null)
    return "Knee Direction was not able to be calculated.";

  const isRightHand = dominantHand === "right";
  const correctKnee = isRightHand ? "left" : "right";
  const targetClock = isRightHand ? "10-12" : "12-2";

  if (kneeDirection === correctKnee)
    return `Overall Knee Direction is good! Make sure your knees are pointing at ${targetClock} o'clock.`;

  return `Knee is not facing in the right direction. Since you are a ${dominantHand} handed shooter, keep your knees facing at ${targetClock} o'clock`;
}

export function getKneeDistanceFeedback(
  kneeDistance: number | null,
  hipDistance: number | null,
  kneeAngle: number | null = null,
) {
  if (kneeDistance === null)
    return "Knee distance was unable to be calculated.";
  if (hipDistance === null || hipDistance <= 0)
    return "Hip distance was unable to be calculated.";

  const score = scoreKneeDistance(kneeDistance, hipDistance, kneeAngle);
  if (score === 100) return "Good knee distance! Keep it up!";

  const MIN = hipDistance * 0.9;
  const MAX = hipDistance * getKneeDistanceIdealMax(kneeAngle);
  const isSlight = score !== null && score >= 65;

  if (kneeDistance < MIN)
    return `Knees are ${isSlight ? "slightly too close" : "too close"} together. Try keeping them just a little closer than your hip width.`;

  if (kneeDistance > MAX)
    return `Knee distance is ${isSlight ? "slightly too wide" : "too wide"}. Try keeping your knees ${kneeAngle !== null && kneeAngle <= 145 ? "at hip width or closer while bent" : "no more than a little wider than hip width"}.`;

  return "Good knee distance! Keep it up!";
}

export function getSimilarityFeedback(similarity: number) {
  const same = `You have ${similarity}% resemblance to Stephen Curry's shot.`;
  if (similarity >= 90) return `Amazing! ${same}`;
  if (similarity >= 75) return `Great! ${same}`;
  if (similarity >= 60) return `Good! ${same}`;
  if (similarity >= 40)
    return `Not quite similar to Stephen Curry's shot. ${same}`;
  return `Not at all similar to Stephen Curry's form yet. ${same}`;
}
