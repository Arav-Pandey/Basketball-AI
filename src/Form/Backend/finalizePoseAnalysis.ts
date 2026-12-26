import {
  averageKneeMeasurements,
  averageLowestKneeAngles,
  averageTopFrames,
  getSimilarity,
} from "./calculations";
import {
  getBendFeedback,
  getFlareFeedbackFromValues,
  getFeetDistanceFeedback,
  getKneeFlareFeedback,
  getKneeDistanceFeedback,
  getSimilarityFeedback,
} from "./feedbackText";
import {
  scoreBendAngle,
  scoreElbowFlare,
  scoreFeetDistance,
  scoreKneeDistance,
  scoreKneeFlare,
} from "./feedbackFunctions";
import type { DetectProps } from "./detect";

const curryBaseline = {
  flare: 0.02,
  kneeAngle: 146.72,
};
const topFrameCount = 5;
const kneeAngleAverageCount = 5;

export function finalizePoseAnalysis(props: DetectProps) {
  const {
    kneeFramesRef,
    topFramesRef,
    similarityRef,
    setErrorFeedback,
    setFlareScore,
    setFlareFeedback,
    setBendScore,
    setBendFeedback,
    setFeetDistanceScore,
    setFeetFeedback,
    setKneeDistanceScore,
    setKneeFeedback,
    setKneeFlareScore,
    setKneeFlareFeedback,
    setSimilarityFeedback,
    dominantHand,
  } = props;

  const averagedLowestKnee = averageLowestKneeAngles(
    kneeFramesRef.current,
    kneeAngleAverageCount,
  );
  const kneeMeasurements = averageKneeMeasurements(kneeFramesRef.current);
  const best = averageTopFrames(
    topFramesRef.current,
    averagedLowestKnee,
    topFrameCount,
  );

  if (!best) {
    similarityRef.current = null;
    setErrorFeedback("⚠️ Unable to detect enough pose landmarks for feedback.");
    return;
  }

  let flareScore: number | null = null;
  if (best.shoulderDistance > 0) {
    console.log("Elbow flare diagnostics", {
      averageRatio: best.flare / best.shoulderDistance,
      frameRatios: best.flareRatios,
    });
    flareScore = scoreElbowFlare(best.flare, best.shoulderDistance);
    setFlareFeedback(
      getFlareFeedbackFromValues(best.flare, best.shoulderDistance),
    );
  }
  setFlareScore(flareScore);

  let bendScore: number | null = null;
  if (Number.isFinite(averagedLowestKnee)) {
    bendScore = scoreBendAngle(averagedLowestKnee);
    setBendFeedback(getBendFeedback(averagedLowestKnee));
  } else {
    setBendFeedback("⚠️ Unable to detect knee bend.");
  }
  setBendScore(bendScore);

  let feetDistanceScore: number | null = null;
  if (best.feetDistance !== 0 && best.hipDistance > 0) {
    feetDistanceScore = scoreFeetDistance(
      best.feetDistance,
      best.hipDistance,
      best.feetDistanceRatios,
    );
    setFeetFeedback(
      getFeetDistanceFeedback(
        best.feetDistance,
        best.hipDistance,
        best.feetDistanceRatios,
      ),
    );
  }
  setFeetDistanceScore(feetDistanceScore);

  let kneeDistanceScore: number | null = null;
  if (
    kneeMeasurements.kneeDistance !== null &&
    kneeMeasurements.hipDistance !== null
  ) {
    kneeDistanceScore = scoreKneeDistance(
      kneeMeasurements.kneeDistance,
      kneeMeasurements.hipDistance,
      kneeMeasurements.kneeAngle,
    );
    setKneeFeedback(
      getKneeDistanceFeedback(
        kneeMeasurements.kneeDistance,
        kneeMeasurements.hipDistance,
        kneeMeasurements.kneeAngle,
      ),
    );
  }
  setKneeDistanceScore(kneeDistanceScore);

  const kneeFlareScore =
    kneeMeasurements.kneeFlare !== null
      ? scoreKneeFlare(kneeMeasurements.kneeFlare, dominantHand)
      : null;
  setKneeFlareScore(kneeFlareScore);
  setKneeFlareFeedback(
    getKneeFlareFeedback(kneeMeasurements.kneeFlare, dominantHand),
  );

  if (best.flare !== 0 && best.wristY !== 0) {
    similarityRef.current = getSimilarity(best, curryBaseline);
    setSimilarityFeedback(getSimilarityFeedback(similarityRef.current));
  } else {
    similarityRef.current = null;
  }

  props.onAnalysisComplete({
    scores: {
      flareScore,
      bendScore,
      feetDistanceScore,
      kneeDistanceScore,
      kneeFlareScore,
      similarityScore: similarityRef.current,
    },
  });
}
