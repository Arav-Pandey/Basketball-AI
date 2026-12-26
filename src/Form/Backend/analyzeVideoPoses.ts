import {
  emptyMeasurements,
} from "./calculations";
import type { DetectProps } from "./detect";
import {
  applyPoseReplacements,
  filterIsolatedPoseOutliers,
  YOLO_ANALYSIS_FPS,
  YOLO_FAST_ANALYSIS_FPS,
} from "./detect";
import { normalizeYoloLandmarks } from "./drawPoseFrame";
import { detectYolo26Pose } from "./yolo26Pose";
import type { YoloDownloadStatusChange } from "./yolo26Pose";
import type { PosePoint } from "../types";
import { updatePoseMeasurements } from "./updatePoseMeasurements";

export function getClipRange(videoURL: string) {
  const match = /#t=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(videoURL);
  if (!match) return null;

  const start = Number(match[1]);
  const end = Number(match[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null;
  }

  return { start, end };
}

export function seekVideoTo(
  video: HTMLVideoElement,
  timestamp: number,
  force = false,
) {
  if (!force && Math.abs(video.currentTime - timestamp) <= 0.001) {
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const onLoadedData = () => {
        video.removeEventListener("error", onError);
        resolve();
      };
      const onError = () => {
        video.removeEventListener("loadeddata", onLoadedData);
        reject(new Error("Unable to load the video frame."));
      };

      video.addEventListener("loadeddata", onLoadedData, { once: true });
      video.addEventListener("error", onError, { once: true });
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        video.removeEventListener("loadeddata", onLoadedData);
        video.removeEventListener("error", onError);
        resolve();
      }
    });
  }

  return new Promise<void>((resolve, reject) => {
    const onSeeked = () => {
      video.removeEventListener("error", onError);
      resolve();
    };
    const onError = () => {
      video.removeEventListener("seeked", onSeeked);
      reject(new Error("Unable to seek through the video."));
    };

    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = timestamp;
  });
}

interface VideoPoseAnalysisOptions {
  video: HTMLVideoElement;
  clipStart: number;
  clipEnd: number;
  fastAnalysis: boolean;
  detectProps: DetectProps;
  yoloPoseCacheRef: React.MutableRefObject<Map<number, PosePoint[] | null>>;
  poseReplacementCacheRef: React.MutableRefObject<
    Map<number, Map<number, PosePoint>>
  >;
  analysisPausedRef: React.MutableRefObject<boolean>;
  setAnalysisProgress: React.Dispatch<React.SetStateAction<number>>;
  setIsAnalyzing: React.Dispatch<React.SetStateAction<boolean>>;
  onDownloadStatusChange: YoloDownloadStatusChange;
  setErrorFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  onAnalysisPauseReset: () => void;
  onAnalysisReady: () => Promise<void>;
}

async function waitForAnalysisResume(
  analysisPausedRef: React.MutableRefObject<boolean>,
  isCancelled: () => boolean,
): Promise<boolean> {
  while (analysisPausedRef.current && !isCancelled()) {
    await new Promise<void>((resolve) => setTimeout(resolve, 100));
  }

  return !isCancelled();
}

export function rebuildPoseMeasurements(
  detectProps: DetectProps,
  video: HTMLVideoElement,
  yoloPoseCache: Map<number, PosePoint[] | null>,
  poseReplacementCache: Map<number, Map<number, PosePoint>>,
) {
  detectProps.topFramesRef.current = [];
  detectProps.kneeFramesRef.current = [];
  detectProps.latestMeasurementsRef.current = emptyMeasurements();
  detectProps.lowestKneeAngleRef.current = Infinity;

  const cachedPoses = [...yoloPoseCache.entries()].sort(
    ([firstFrame], [secondFrame]) => firstFrame - secondFrame,
  );
  for (const [frameIndex, pose] of cachedPoses) {
    if (!pose) continue;
    updatePoseMeasurements(
      detectProps,
      normalizeYoloLandmarks(
        applyPoseReplacements(pose, poseReplacementCache.get(frameIndex)) ??
          pose,
        video,
      ),
    );
  }
}

export async function analyzeVideoPoses({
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
  onDownloadStatusChange,
  setErrorFeedback,
  onAnalysisPauseReset,
  onAnalysisReady,
}: VideoPoseAnalysisOptions): Promise<void> {
  try {
    const analysisFps = fastAnalysis
      ? YOLO_FAST_ANALYSIS_FPS
      : YOLO_ANALYSIS_FPS;
    const clipDuration = clipEnd - clipStart;
    const frameCount = Math.max(1, Math.floor(clipDuration * analysisFps) + 1);
    let totalSeekMs = 0;
    let totalSessionLoadMs = 0;
    let totalPreprocessingMs = 0;
    let totalInferenceMs = 0;
    let executionProvider: string | null = null;
    let samples = 0;

    for (let frame = 0; frame < frameCount; frame += 1) {
      if (
        !(await waitForAnalysisResume(
          analysisPausedRef,
          detectProps.isAnalysisCancelled,
        ))
      ) {
        return;
      }
      const timestamp =
        frame === frameCount - 1
          ? Math.max(clipStart, clipEnd - 0.001)
          : Math.min(clipStart + frame / analysisFps, clipEnd - 0.001);
      const frameIndex = Math.floor(timestamp * YOLO_ANALYSIS_FPS);
      const seekStarted = performance.now();
      await seekVideoTo(video, timestamp);
      totalSeekMs += performance.now() - seekStarted;
      if (
        !(await waitForAnalysisResume(
          analysisPausedRef,
          detectProps.isAnalysisCancelled,
        ))
      ) {
        return;
      }

      const pose = await detectYolo26Pose(
        video,
        (timings) => {
          executionProvider = timings.executionProvider;
          totalSessionLoadMs += timings.sessionLoadMs;
          totalPreprocessingMs += timings.preprocessingMs;
          totalInferenceMs += timings.inferenceMs;
          samples += 1;
        },
        onDownloadStatusChange,
      );
      if (
        !(await waitForAnalysisResume(
          analysisPausedRef,
          detectProps.isAnalysisCancelled,
        ))
      ) {
        return;
      }
      yoloPoseCacheRef.current.set(frameIndex, pose);
      setAnalysisProgress((frame + 1) / frameCount);
    }

    if (!fastAnalysis) {
      poseReplacementCacheRef.current = filterIsolatedPoseOutliers(
        yoloPoseCacheRef.current,
      );
    }

    rebuildPoseMeasurements(
      detectProps,
      video,
      yoloPoseCacheRef.current,
      poseReplacementCacheRef.current,
    );

    console.info("YOLO26s-Pose analysis performance", {
      executionProvider,
      samples,
      sampleRate: analysisFps,
      seekingMs: Math.round(totalSeekMs),
      sessionLoadMs: Math.round(totalSessionLoadMs),
      preprocessingMs: Math.round(totalPreprocessingMs),
      inferenceMs: Math.round(totalInferenceMs),
    });
    await onAnalysisReady();
  } catch (error) {
    if (detectProps.isAnalysisCancelled()) return;
    console.error("YOLO analysis failed:", error);
    onAnalysisPauseReset();
    onDownloadStatusChange(null);
    setIsAnalyzing(false);
    setErrorFeedback(
      "⚠️ Unable to complete YOLO analysis. Check your connection and try again.",
    );
  }
}