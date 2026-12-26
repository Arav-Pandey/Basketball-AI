import { useCallback, useEffect, useRef, useState } from "react";
import Display from "../Frontend/Display";
import {
  emptyMeasurements,
  updateFeedbackFromLatestMeasurements as updateFeedbackFromLatestMeasurementsFn,
} from "./calculations";
import NoVid from "../Frontend/NoVid";
import {
  getBendFeedback,
  getKneeDirectionFeedback,
  getKneeDistanceFeedback,
  getKneeFlareFeedback,
} from "./feedbackText";
import type { prevMeasurements as PrevMeasurements } from "../types";
import {
  getStoredPreviousMeasurements,
  savePreviousMeasurements,
} from "../../utils/useLocalStorage";
import { usePoseDetection } from "../../utils/usePoseDetection";
import {
  isCareerSession,
  saveCareerSession,
} from "../../Career/careerSessions";
import type { CompletedAnalysis } from "../../Career/careerSessions";
import type { YoloDownloadResource } from "./yolo26Pose";
import { calculateOverallScore } from "./OverallScoreHeader";

interface Props {
  videoURL: string;
  setVideoURL: React.Dispatch<React.SetStateAction<string>>;
  analysisId: string;
  onCareerClick: () => void;
}

export default function Form({
  videoURL,
  setVideoURL,
  analysisId,
  onCareerClick,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [feetFeedback, setFeetFeedback] = useState<string | null>(null);
  const [flareFeedback, setFlareFeedback] = useState<string | null>(null);
  const [bendFeedback, setBendFeedback] = useState<string | null>(null);
  const [kneeFeedback, setKneeFeedback] = useState<string | null>(null);
  const [kneeFlareFeedback, setKneeFlareFeedback] = useState<string | null>(
    null,
  );
  const [kneeDirectionFeedback, setKneeDirectionFeedback] = useState<
    string | null
  >(null);
  const [similarityFeedback, setSimilarityFeedback] = useState<string | null>(
    null,
  );
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);
  const [flareScore, setFlareScore] = useState<number | null>(null);
  const [kneeFlareScore, setKneeFlareScore] = useState<number | null>(null);
  const [bendScore, setBendScore] = useState<number | null>(null);
  const [feetDistanceScore, setFeetDistanceScore] = useState<number | null>(
    null,
  );
  const [kneeDistanceScore, setKneeDistanceScore] = useState<number | null>(
    null,
  );
  const [dominantHand, setDominantHand] = useState<"left" | "right" | null>(
    null,
  );
  const [kneeDirection, setKneeDirection] = useState<
    "right" | "left" | "forward" | null
  >(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalysisComplete, setIsAnalysisComplete] = useState(false);
  const [analysisRunId, setAnalysisRunId] = useState(0);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [downloadingResource, setDownloadingResource] =
    useState<YoloDownloadResource | null>(null);
  const [fastAnalysis, setFastAnalysis] = useState(false);
  const savingAnalysisIdsRef = useRef(new Set<string>());

  const onAnalysisComplete = useCallback(
    async ({ scores }: CompletedAnalysis) => {
      setIsAnalysisComplete(true);
      if (sessionStorage.getItem("guestMode") === "true") return;
      if (savingAnalysisIdsRef.current.has(analysisId)) return;
      savingAnalysisIdsRef.current.add(analysisId);

      try {
        const response = await fetch("/.netlify/functions/career-sessions", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ analysisId, scores }),
          signal: AbortSignal.timeout(15_000),
        });
        const result: unknown = await response.json();

        if (
          !response.ok ||
          typeof result !== "object" ||
          result === null ||
          !("session" in result) ||
          !isCareerSession(result.session) ||
          !("profileCacheKey" in result) ||
          typeof result.profileCacheKey !== "string"
        ) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Career history could not be saved.";
          throw new Error(message);
        }

        saveCareerSession(result.session, result.profileCacheKey);
      } catch (error) {
        console.error(
          "Could not save career session to the user profile.",
          error,
        );
        setErrorFeedback(
          "⚠️ Analysis finished, but career history could not be saved to your profile. Please check your connection and try again.",
        );
      } finally {
        savingAnalysisIdsRef.current.delete(analysisId);
      }
    },
    [analysisId],
  );

  const [prevMeasurements, setPrevMeasurements] = useState<PrevMeasurements>(
    getStoredPreviousMeasurements,
  );

  useEffect(() => {
    savePreviousMeasurements(prevMeasurements, setErrorFeedback);
  }, [prevMeasurements]);

  const updateFeedbackFromLatestMeasurements = () =>
    updateFeedbackFromLatestMeasurementsFn({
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
    });

  useEffect(() => {
    updateFeedbackFromLatestMeasurements();
  }, [dominantHand, kneeDirection]);

  const {
    latestMeasurementsRef,
    similarityRef,
    lowestKneeAngleRef,
    lastVideoTimeRef,
    topFramesRef,
    kneeFramesRef,
    restartAnalysisRef,
    isAnalysisPaused,
    toggleAnalysisPause,
    resetAnalysisPause,
  } = usePoseDetection({
    videoURL,
    analysisRunId,
    dominantHand,
    fastAnalysis,
    videoRef,
    canvasRef,
    setErrorFeedback,
    updateFeedbackFromLatestMeasurements: () =>
      updateFeedbackFromLatestMeasurementsFn({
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
      }),
    setFlareScore,
    setFlareFeedback,
    setFeetDistanceScore,
    setFeetFeedback,
    setKneeDistanceScore,
    setKneeFeedback,
    setKneeFlareScore,
    setKneeFlareFeedback,
    setKneeDirection,
    setBendScore,
    setBendFeedback,
    setSimilarityFeedback,
    setIsAnalyzing,
    setAnalysisProgress,
    setDownloadingResource,
    onAnalysisComplete,
  });

  const clearAnalysisResults = () => {
    setIsAnalysisComplete(false);
    setFeetFeedback(null);
    setFlareFeedback(null);
    setBendFeedback(null);
    setKneeFeedback(null);
    setKneeFlareFeedback(null);
    setKneeDirectionFeedback(null);
    setSimilarityFeedback(null);
    setErrorFeedback(null);
    setFlareScore(null);
    setKneeFlareScore(null);
    setBendScore(null);
    setFeetDistanceScore(null);
    setKneeDistanceScore(null);
    setAnalysisProgress(0);
    topFramesRef.current = [];
    kneeFramesRef.current = [];
    latestMeasurementsRef.current = emptyMeasurements();
    similarityRef.current = null;
    lowestKneeAngleRef.current = Infinity;
    setKneeDirection(null);
    lastVideoTimeRef.current = -1;
  };

  if (!videoURL) return <NoVid setVideoURL={setVideoURL} />;

  const rewatchFeedback = () => {
    if (!videoRef.current) return;

    clearAnalysisResults();
    void restartAnalysisRef.current().catch((error: unknown) => {
      console.error("Failed to restart pose analysis.", error);
      setErrorFeedback("⚠️ Unable to restart video analysis.");
    });
  };

  const toggleFastAnalysis = () => {
    resetAnalysisPause();
    clearAnalysisResults();
    setFastAnalysis((current) => !current);
  };

  const rerunAnalysis = () => {
    resetAnalysisPause();
    clearAnalysisResults();
    setAnalysisRunId((current) => current + 1);
  };

  const selectDominantHand: React.Dispatch<
    React.SetStateAction<"left" | "right" | null>
  > = (hand) => {
    resetAnalysisPause();
    setDominantHand(hand);
  };

  const calculatedOverallScore = calculateOverallScore({
    bendScore,
    flareScore,
    kneeFlareScore,
    feetDistanceScore,
    kneeDistanceScore,
  });
  const overallScore =
    bendScore !== null &&
    flareScore !== null &&
    kneeFlareScore !== null &&
    feetDistanceScore !== null &&
    kneeDistanceScore !== null &&
    calculatedOverallScore !== null
      ? Math.round(calculatedOverallScore)
      : null;

  const retake = () => {
    const measurements: PrevMeasurements = {
      overallScore,
      feetDistanceScore,
      kneeDistanceScore,
      flareScore,
      kneeFlareScore,
      kneeBendScore: bendScore,
    };

    setPrevMeasurements(measurements);
    savePreviousMeasurements(measurements, setErrorFeedback);

    const sourceURL = videoURL.split("#", 1)[0];
    if (sourceURL.startsWith("blob:")) URL.revokeObjectURL(sourceURL);
    setVideoURL("");
  };

  const hasPreviousMeasurements = Object.values(prevMeasurements).some(
    (score) => score !== null,
  );

  return (
    <Display
      videoRef={videoRef}
      canvasRef={canvasRef}
      rewatchFeedback={rewatchFeedback}
      rerunAnalysis={rerunAnalysis}
      retake={retake}
      prevMeasurements={prevMeasurements}
      hasPreviousMeasurements={hasPreviousMeasurements}
      feetFeedback={feetFeedback}
      flareFeedback={flareFeedback}
      bendFeedback={bendFeedback}
      similarityFeedback={similarityFeedback}
      errorFeedback={errorFeedback}
      flareScore={flareScore}
      kneeFlareScore={kneeFlareScore}
      bendScore={bendScore}
      feetDistanceScore={feetDistanceScore}
      kneeDistanceScore={kneeDistanceScore}
      similarity={similarityRef}
      setDominantHand={selectDominantHand}
      kneeFeedback={kneeFeedback}
      kneeFlareFeedback={kneeFlareFeedback}
      kneeDirectionFeedback={kneeDirectionFeedback}
      overallScore={overallScore}
      isAnalyzing={isAnalyzing}
      isAnalysisPaused={isAnalysisPaused}
      onToggleAnalysisPause={toggleAnalysisPause}
      isAnalysisComplete={isAnalysisComplete}
      onDismissError={() => setErrorFeedback(null)}
      fastAnalysis={fastAnalysis}
      onToggleFastAnalysis={toggleFastAnalysis}
      analysisProgress={analysisProgress}
      downloadingResource={downloadingResource}
      onCareerClick={onCareerClick}
    />
  );
}
