import { useCallback, useEffect, useRef, useState } from "react";
import type { DetectProps } from "../Form/Backend/detect";
import {
  emptyMeasurements,
  type KneeFrame,
  type Measurements,
  type TopFrame,
} from "../Form/Backend/calculations";
import detect from "../Form/Backend/detect";
import {
  analyzeVideoPoses,
  getClipRange,
  rebuildPoseMeasurements,
  seekVideoTo,
} from "../Form/Backend/analyzeVideoPoses";
import type { CompletedAnalysis } from "../Career/careerSessions";
import type { PosePoint } from "../Form/types";
import type { YoloDownloadResource } from "../Form/Backend/yolo26Pose";

interface UsePoseDetectionProps {
  videoURL: string;
  analysisRunId: number;
  dominantHand: "left" | "right" | null;
  fastAnalysis: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  setErrorFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  updateFeedbackFromLatestMeasurements: () => void;
  setFlareScore: React.Dispatch<React.SetStateAction<number | null>>;
  setFlareFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setFeetDistanceScore: React.Dispatch<React.SetStateAction<number | null>>;
  setFeetFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeDistanceScore: React.Dispatch<React.SetStateAction<number | null>>;
  setKneeFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeFlareScore: React.Dispatch<React.SetStateAction<number | null>>;
  setKneeFlareFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setKneeDirection: React.Dispatch<
    React.SetStateAction<"right" | "left" | "forward" | null>
  >;
  setBendScore: React.Dispatch<React.SetStateAction<number | null>>;
  setBendFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  setSimilarityFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  onAnalysisComplete: (analysis: CompletedAnalysis) => void;
  setIsAnalyzing: React.Dispatch<React.SetStateAction<boolean>>;
  setAnalysisProgress: React.Dispatch<React.SetStateAction<number>>;
  setDownloadingResource: React.Dispatch<
    React.SetStateAction<YoloDownloadResource | null>
  >;
}

export function usePoseDetection(props: UsePoseDetectionProps) {
  const {
    videoURL,
    analysisRunId,
    dominantHand,
    fastAnalysis,
    videoRef,
    canvasRef,
    setErrorFeedback,
    updateFeedbackFromLatestMeasurements,
    setIsAnalyzing,
    setAnalysisProgress,
    setDownloadingResource,
    ...setters
  } = props;

  const startDetectingRef = useRef<() => void>(() => {});
  const restartAnalysisRef = useRef<() => Promise<void>>(async () => {});
  const topFramesRef = useRef<TopFrame[]>([]);
  const kneeFramesRef = useRef<KneeFrame[]>([]);
  const latestMeasurementsRef = useRef<Measurements>(emptyMeasurements());
  const similarityRef = useRef<number | null>(null);
  const lowestKneeAngleRef = useRef<number>(Infinity);
  const animationFrameIdRef = useRef<number>(0);
  const lastVideoTimeRef = useRef(-1);
  const analysisPausedRef = useRef(false);
  const [isAnalysisPaused, setIsAnalysisPaused] = useState(false);
  const analysisFinalizedRef = useRef(false);
  const yoloPoseCacheRef = useRef<Map<number, PosePoint[] | null>>(new Map());
  const poseReplacementCacheRef = useRef<Map<number, Map<number, PosePoint>>>(
    new Map(),
  );
  const toggleAnalysisPause = useCallback(() => {
    analysisPausedRef.current = !analysisPausedRef.current;
    setIsAnalysisPaused(analysisPausedRef.current);
  }, []);
  const resetAnalysisPause = useCallback(() => {
    analysisPausedRef.current = false;
    setIsAnalysisPaused(false);
  }, []);

  useEffect(() => {
    if (!videoURL || dominantHand === null) return;

    const clipRange = getClipRange(videoURL);
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    analysisPausedRef.current = false;
    setDownloadingResource(null);
    const playbackRate = fastAnalysis ? 1 : 0.6;
    setIsAnalyzing(true);
    videoRef.current?.pause();

    async function init() {
      if (video) {
        video.crossOrigin = "anonymous";
        video.onloadedmetadata = () => {
          if (!Number.isFinite(video.duration) || video.duration <= 0) {
            resetAnalysisPause();
            setIsAnalyzing(false);
            setErrorFeedback("⚠️ Video duration is unavailable for analysis.");
            return;
          }

          const clipStart = Math.max(0, clipRange?.start ?? 0);
          const clipEnd = Math.min(
            video.duration,
            clipRange?.end ?? video.duration,
          );
          if (clipStart >= clipEnd) {
            resetAnalysisPause();
            setIsAnalyzing(false);
            setErrorFeedback(
              "⚠️ The selected video clip has no usable duration.",
            );
            return;
          }

          topFramesRef.current = [];
          kneeFramesRef.current = [];
          latestMeasurementsRef.current = emptyMeasurements();
          lowestKneeAngleRef.current = Infinity;
          similarityRef.current = null;
          lastVideoTimeRef.current = -1;
          analysisFinalizedRef.current = false;

          const canvas = canvasRef.current;
          if (!canvas) {
            resetAnalysisPause();
            setIsAnalyzing(false);
            setErrorFeedback("⚠️ Unable to prepare video analysis.");
            return;
          }
          canvas.width = video.clientWidth;
          canvas.height = video.clientHeight;

          const detectProps: DetectProps = {
            videoRef,
            canvasRef,
            yoloPoseCacheRef,
            poseReplacementCacheRef,
            analysisFinalizedRef,
            isAnalysisCancelled: () => cancelled,
            animationFrameIdRef,
            lastVideoTimeRef,
            latestMeasurementsRef,
            kneeFramesRef,
            topFramesRef,
            lowestKneeAngleRef,
            similarityRef,
            dominantHand,
            fastAnalysis,
            endTime: clipEnd,
            setErrorFeedback,
            updateFeedbackFromLatestMeasurements,
            ...setters,
          };

          startDetectingRef.current = () => detect(detectProps);
          video.playbackRate = playbackRate;

          restartAnalysisRef.current = async () => {
            cancelAnimationFrame(animationFrameIdRef.current);
            video.pause();
            analysisFinalizedRef.current = false;
            lastVideoTimeRef.current = -1;
            rebuildPoseMeasurements(
              detectProps,
              video,
              yoloPoseCacheRef.current,
              poseReplacementCacheRef.current,
            );
            await seekVideoTo(video, clipStart);
            video.playbackRate = playbackRate;
            await video.play();
          };

          const startPlayback = async () => {
            if (cancelled) return;
            while (analysisPausedRef.current && !cancelled) {
              await new Promise<void>((resolve) => setTimeout(resolve, 100));
            }
            if (cancelled) return;
            await seekVideoTo(video, clipStart);
            if (cancelled) return;
            while (analysisPausedRef.current && !cancelled) {
              await new Promise<void>((resolve) => setTimeout(resolve, 100));
            }
            if (cancelled) return;
            lastVideoTimeRef.current = -1;
            video.playbackRate = playbackRate;
            resetAnalysisPause();
            setIsAnalyzing(false);
            video.onplaying = () => startDetectingRef.current();
            video.ontimeupdate = () => {
              if (video.currentTime >= clipEnd) video.pause();
            };
            try {
              await video.play();
            } catch (err) {
              console.error("Playback failed:", err);
              setErrorFeedback("⚠️ Unable to play video analysis.");
            }
          };

          setIsAnalyzing(true);
          setAnalysisProgress(0);
          yoloPoseCacheRef.current.clear();
          poseReplacementCacheRef.current.clear();
          void analyzeVideoPoses({
            video,
            clipStart,
            clipEnd,
            fastAnalysis,
            detectProps,
            yoloPoseCacheRef,
            poseReplacementCacheRef,
            analysisPausedRef,
            setAnalysisProgress,
            setIsAnalyzing,
            onDownloadStatusChange: setDownloadingResource,
            setErrorFeedback,
            onAnalysisPauseReset: resetAnalysisPause,
            onAnalysisReady: startPlayback,
          });
        };
        video.src = videoURL;
      }
    }

    void init().catch((err) => {
      console.error("Initialization failed:", err);
      resetAnalysisPause();
      setIsAnalyzing(false);
      setErrorFeedback("⚠️ Unable to initialize pose detection.");
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrameIdRef.current);
      if (video) {
        video.onloadedmetadata = null;
        video.onplaying = null;
        video.ontimeupdate = null;
      }
    };
  }, [
    videoURL,
    analysisRunId,
    dominantHand,
    fastAnalysis,
    setDownloadingResource,
    resetAnalysisPause,
  ]);

  return {
    isAnalysisPaused,
    toggleAnalysisPause,
    resetAnalysisPause,
    topFramesRef,
    kneeFramesRef,
    latestMeasurementsRef,
    similarityRef,
    lowestKneeAngleRef,
    animationFrameIdRef,
    lastVideoTimeRef,
    restartAnalysisRef,
    yoloPoseCacheRef,
  };
}
