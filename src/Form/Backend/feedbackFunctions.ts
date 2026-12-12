export function scoreElbowFlare(
  flareDistance: number,
  shoulderDistance: number,
): number {
  const ratio = Math.abs(flareDistance / shoulderDistance);
  const idealMax = 0.04;
  const error = Math.max(0, ratio - idealMax);
  const maxError = 0.2;
  const minScore = 20;
  const score = 100 - (100 - minScore) * (error / maxError);

  return Math.max(minScore, Math.min(100, Math.round(score)));
}

export function scoreKneeFlare(kneeFlare: number): number {
  const ideal = 0;
  const maxError = 0.22;

  const error = Math.abs(kneeFlare - ideal);
  const score = 100 * (1 - error / maxError);

  return Math.max(0, Math.min(100, Math.round(score)));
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

export function scoreFeetDistance(
  feetDistance: number,
  hipDistance: number,
): number {
  const ratio = feetDistance / hipDistance;
  const idealMin = 1.15;
  const idealMax = 1.45;

  if (ratio >= idealMin && ratio <= idealMax) return 100;

  if (ratio < idealMin) {
    const error = idealMin - ratio;
    const maxTooCloseError = 0.65;
    return Math.max(0, Math.round(100 * (1 - error / maxTooCloseError)));
  }

  if (ratio <= 1.5) {
    const error = ratio - idealMax;
    return Math.max(75, Math.round(100 - (error / 0.05) * 25));
  }

  const widerStanceProgress = Math.min((ratio - 1.5) / 0.15, 1);
  return Math.round(75 - widerStanceProgress * 10);
}

export function getBendFeedback(angle: number) {
  const MIN = 129;
  const MAX = 133;
  const score = scoreBendAngle(angle);

  if (score === 100) return "Good bend! Keep it up!";

  const isSlight = score >= 65;
  if (angle < MIN)
    return `${isSlight ? "Slightly reduce" : "Reduce"} your knee bend (aim around 129–133°).`;

  if (angle > MAX)
    return `${isSlight ? "Slightly increase" : "Increase"} your knee bend (aim around 129–133°).`;

  return "Good bend! Keep it up!";
}

export function getFeetDistanceFeedback(
  feetDistance: number | null,
  hipDistance: number | null,
) {
  if (feetDistance === null) return "Unable to detect feet distance.";
  if (hipDistance === null || hipDistance <= 0)
    return "Unable to detect hip distance.";

  const score = scoreFeetDistance(feetDistance, hipDistance);
  if (score === 100) return "Good feet placement! Keep it up!";

  const isSlight = score >= 65;
  const MIN = hipDistance * 1.15;
  const MAX = hipDistance * 1.45;

  if (feetDistance < MIN)
    return `${isSlight ? "Feet are slightly too close" : "Feet are too close"} together. Try keeping your feet a little wider than hip-width.`;

  if (feetDistance > MAX) {
    if (isSlight)
      return "Feet need to be a little closer together, but your stance is still good. Aim for 1.15–1.45 times hip-width.";

    return "Feet are much too far apart. Try bringing them closer together, closer to 1.15–1.45 times hip-width.";
  }

  return "Good feet placement! Keep it up!";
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
  return `Elbow is ${isSlight ? "slightly " : ""}too far from your shooting shoulder line. Bring it closer.`;
}

export function getKneeFlareFeedback(kneeFlare: number | null) {
  if (kneeFlare === null)
    return "Knees or hips not fully visible. Unable to calculate knee flare feedback.";

  const score = scoreKneeFlare(kneeFlare);
  if (score === 100) return "Good knee alignment! Keep it up!";

  if (score < 65)
    return "Knees are flaring outward too much. Try keeping your knees more in line with your hips and toes.";

  return "Knees are slightly flaring outward. Consider keeping them more aligned during your shot.";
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
