import type { KneeFrame, Measurements, TopFrame } from "./calculations";
import type { PosePoint } from "../types";
import type { CompletedAnalysis } from "../../Career/careerSessions";
import {
  drawPoseFrame,
  minVisibility,
  normalizeYoloLandmarks,
} from "./drawPoseFrame";
import { finalizePoseAnalysis } from "./finalizePoseAnalysis";
import { detectYolo26Pose } from "./yolo26Pose";
import { updatePoseMeasurements } from "./updatePoseMeasurements";

export const YOLO_ANALYSIS_FPS = 20;
export const YOLO_FAST_ANALYSIS_FPS = 10;

export interface DetectProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  yoloPoseCacheRef: React.MutableRefObject<Map<number, PosePoint[] | null>>;
  poseReplacementCacheRef: React.MutableRefObject<
    Map<number, Map<number, PosePoint>>
  >;
  analysisFinalizedRef: React.MutableRefObject<boolean>;
  isAnalysisCancelled: () => boolean;
  animationFrameIdRef: React.MutableRefObject<number>;
  latestMeasurementsRef: React.MutableRefObject<Measurements>;
  kneeFramesRef: React.MutableRefObject<KneeFrame[]>;
  topFramesRef: React.MutableRefObject<TopFrame[]>;
  lowestKneeAngleRef: React.MutableRefObject<number>;
  similarityRef: React.MutableRefObject<number | null>;
  dominantHand: "right" | "left" | null;
  fastAnalysis: boolean;
  endTime: number;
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
  setErrorFeedback: React.Dispatch<React.SetStateAction<string | null>>;
  onAnalysisComplete: (analysis: CompletedAnalysis) => void;
  updateFeedbackFromLatestMeasurements: () => void;
  lastVideoTimeRef: React.MutableRefObject<number>;
}

const IMPORTANT_JOINTS = [
  11,
  12,
  13,
  14,
  15,
  16,
  23,
  24,
  25,
  26,
  27,
  28,
];

export function filterIsolatedPoseOutliers(
  cache: Map<number, PosePoint[] | null>,
): Map<number, Map<number, PosePoint>> {
  const entries = [...cache.entries()].sort(([a], [b]) => a - b);
  const replacements = new Map<number, Map<number, PosePoint>>();

  for (let i = 1; i < entries.length - 1; i++) {
    const [frameIndex, current] = entries[i];
    const previous = entries[i - 1][1];
    const next = entries[i + 1][1];

    if (!current || !previous || !next) continue;

    // Scale the filter to the player's body so larger poses allow more motion.
    const previousShoulderWidth = Math.abs(previous[11].x - previous[12].x);
    const nextShoulderWidth = Math.abs(next[11].x - next[12].x);
    const shoulderWidth = (previousShoulderWidth + nextShoulderWidth) / 2;
    const threshold = Math.max(0.035, shoulderWidth * 0.45);

    for (const jointIndex of IMPORTANT_JOINTS) {
      const before = previous[jointIndex];
      const currentJoint = current[jointIndex];
      const after = next[jointIndex];

      if (!before || !currentJoint || !after) continue;
      // Ignore uncertain detections rather than replacing them with guesses.
      if (
        before.visibility < minVisibility ||
        currentJoint.visibility < minVisibility ||
        after.visibility < minVisibility
      ) {
        continue;
      }

      const neighborDistance = Math.hypot(
        before.x - after.x,
        before.y - after.y,
      );
      const expectedX = (before.x + after.x) / 2;
      const expectedY = (before.y + after.y) / 2;
      const currentDistance = Math.hypot(
        currentJoint.x - expectedX,
        currentJoint.y - expectedY,
      );
      const outlierThreshold = Math.max(
        threshold * 1.5,
        neighborDistance + threshold,
      );

      if (currentDistance > outlierThreshold) {
        const replacement = {
          ...currentJoint,
          x: expectedX,
          y: expectedY,
          z: (before.z + after.z) / 2,
          visibility: Math.min(before.visibility, after.visibility),
        };
        const frameReplacements = replacements.get(frameIndex) ?? new Map();
        frameReplacements.set(jointIndex, replacement);
        replacements.set(frameIndex, frameReplacements);
      }
    }
  }

  return replacements;
}

export function applyPoseReplacements(
  landmarks: PosePoint[] | null,
  replacements: Map<number, PosePoint> | undefined,
): PosePoint[] | null {
  if (!landmarks || !replacements?.size) return landmarks;

  return landmarks.map(
    (landmark, index) => replacements.get(index) ?? landmark,
  );
}

export default async function detect(props: DetectProps): Promise<void> {
  const { videoRef, canvasRef, animationFrameIdRef } = props;
  const video = videoRef.current;
  const canvas = canvasRef.current;

  if (
    !video ||
    !canvas ||
    props.analysisFinalizedRef.current ||
    props.isAnalysisCancelled()
  ) {
    return;
  }

  const context = canvas.getContext("2d");
  if (!context) return;

  const scheduleNext = () => {
    animationFrameIdRef.current = requestAnimationFrame(() => {
      void detect(props);
    });
  };

  if (video.paused && !video.ended && video.currentTime < props.endTime) {
    scheduleNext();
    return;
  }

  const mediaTime = video.currentTime;
  const isFinalFrame = video.ended || mediaTime >= props.endTime;
  const yoloFrameIndex = Math.floor(mediaTime * YOLO_ANALYSIS_FPS);
  const isSeekingBackward = mediaTime < props.lastVideoTimeRef.current;
  const isRepeatedFrame =
    !isSeekingBackward &&
    (mediaTime <= props.lastVideoTimeRef.current ||
      (!isFinalFrame &&
        yoloFrameIndex ===
          Math.floor(props.lastVideoTimeRef.current * YOLO_ANALYSIS_FPS)));

  if (isRepeatedFrame && !isFinalFrame) {
    scheduleNext();
    return;
  }

  if (!isRepeatedFrame) {
    props.lastVideoTimeRef.current = mediaTime;
  }

  try {
    let landmarks: PosePoint[] | null;
    let poseFrameIndex: number | null = null;
    const poses = props.yoloPoseCacheRef.current;
    if (poses.has(yoloFrameIndex)) {
      landmarks = poses.get(yoloFrameIndex) ?? null;
      poseFrameIndex = yoloFrameIndex;
    } else if (poses.has(yoloFrameIndex - 1)) {
      landmarks = poses.get(yoloFrameIndex - 1) ?? null;
      poseFrameIndex = yoloFrameIndex - 1;
    } else if (poses.has(yoloFrameIndex + 1)) {
      landmarks = poses.get(yoloFrameIndex + 1) ?? null;
      poseFrameIndex = yoloFrameIndex + 1;
    } else if (props.fastAnalysis) {
      landmarks = await detectYolo26Pose(video);
      if (props.isAnalysisCancelled()) return;
      poseFrameIndex = yoloFrameIndex;
      poses.set(yoloFrameIndex, landmarks);
      if (landmarks) {
        updatePoseMeasurements(
          props,
          normalizeYoloLandmarks(landmarks, video),
        );
      }
    } else {
      landmarks = null;
    }

    drawPoseFrame(
      context,
      canvas,
      video,
      applyPoseReplacements(
        landmarks,
        poseFrameIndex === null
          ? undefined
          : props.poseReplacementCacheRef.current.get(poseFrameIndex),
      ),
    );
    if (isFinalFrame) {
      props.analysisFinalizedRef.current = true;
      cancelAnimationFrame(animationFrameIdRef.current);
      finalizePoseAnalysis(props);
      return;
    }
  } catch (error) {
    console.error("YOLO26s pose detection failed:", error);
    props.setErrorFeedback(
      "⚠️ YOLO26s pose detection failed. Check your connection and try again.",
    );
    cancelAnimationFrame(animationFrameIdRef.current);
    return;
  }

  scheduleNext();
}
