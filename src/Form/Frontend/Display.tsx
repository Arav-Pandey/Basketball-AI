import "./Display.css";
import HandOverlay from "../../HandOverlay";
import { AlertTriangle, ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import AnalysisVideoPlayer from "./AnalysisVideoPlayer";
import FeedbackTable from "./FeedbackTable";
import Compare from "../Backend/Compare";
import OverallScoreHeader from "../Backend/OverallScoreHeader";
import { EmojiGuide, handleRetake, type DisplayProps } from "./DisplayHelpers";
import { useNavigate } from "react-router-dom";

function AnalysisErrorToast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return createPortal(
    <div
      className="pointer-events-none fixed left-1/2 top-4 z-[10000] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 lg:top-20"
      role="alert"
      aria-live="assertive"
    >
      <div className="pointer-events-auto flex w-full items-start gap-4 rounded-xl border border-rose-500/40 bg-rose-950/95 p-4 shadow-[0_0_0_1px_rgba(244,63,94,0.12),0_12px_30px_rgba(244,63,94,0.35)] backdrop-blur-xl sm:rounded-2xl sm:p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 sm:h-12 sm:w-12 sm:rounded-xl">
          <AlertTriangle className="h-5 w-5 text-rose-400 sm:h-6 sm:w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="mb-1 text-sm font-semibold text-rose-300 sm:text-base">
            Something went wrong
          </h3>
          <p className="text-sm leading-relaxed text-rose-200/90 sm:text-base">
            {message}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error message"
          className="shrink-0 rounded-lg p-2 text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}

export default function Display({
  videoRef,
  canvasRef,
  rewatchFeedback,
  rerunAnalysis,
  retake,
  prevMeasurements,
  hasPreviousMeasurements,
  feetFeedback,
  flareFeedback,
  similarityFeedback,
  errorFeedback,
  flareScore,
  similarity,
  setDominantHand,
  bendFeedback,
  bendScore,
  kneeFeedback,
  kneeFlareFeedback,
  feetDistanceScore,
  kneeDistanceScore,
  kneeFlareScore,
  overallScore,
  isAnalyzing,
  isAnalysisPaused,
  onToggleAnalysisPause,
  isAnalysisComplete,
  onDismissError,
  fastAnalysis,
  onToggleFastAnalysis,
  analysisProgress,
  downloadingResource,
  onCareerClick,
}: DisplayProps) {
  const navigate = useNavigate();
  const [showComparison, setShowComparison] = useState(false);
  const showAnalysisResults = isAnalysisComplete && !isAnalyzing;

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, []);

  return (
    <div className="flex w-full flex-col items-center px-4 py-6 sm:px-6 sm:py-8">
      {errorFeedback && (
        <AnalysisErrorToast
          message={errorFeedback}
          onDismiss={onDismissError}
        />
      )}

      <HandOverlay setDominantHand={setDominantHand} />

      {showAnalysisResults && (
        <OverallScoreHeader
          bendScore={bendScore}
          flareScore={flareScore}
          kneeFlareScore={kneeFlareScore}
          feetDistanceScore={feetDistanceScore}
          kneeDistanceScore={kneeDistanceScore}
        />
      )}

      <AnalysisVideoPlayer
        videoRef={videoRef}
        canvasRef={canvasRef}
        isAnalyzing={isAnalyzing}
        isAnalysisPaused={isAnalysisPaused}
        onToggleAnalysisPause={onToggleAnalysisPause}
        fastAnalysis={fastAnalysis}
        onToggleFastAnalysis={onToggleFastAnalysis}
        analysisProgress={analysisProgress}
        downloadingResource={downloadingResource}
        hasPreviousMeasurements={hasPreviousMeasurements}
        onShowComparison={() => setShowComparison(true)}
        rewatchFeedback={rewatchFeedback}
        rerunAnalysis={rerunAnalysis}
        isAnalysisComplete={isAnalysisComplete}
        onRetake={() => handleRetake(isAnalyzing, navigate, retake)}
      />

      {showAnalysisResults && (
        <div className="mx-auto mb-5 mt-8 w-full max-w-5xl sm:mt-12">
          <div className="rounded-3xl border border-orange-500/25 bg-zinc-950/80 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-5">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={onCareerClick}
                className="inline-flex items-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm font-bold text-orange-200 transition hover:border-orange-400/50 hover:bg-orange-500/15 hover:text-white active:scale-95"
              >
                View Career
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[14px] font-black uppercase tracking-[0.25em] text-orange-200">
                  Scoring Guide
                </span>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <EmojiGuide
                    emoji="😫"
                    meaning="0-40 Poor"
                    color="0 85% 55%"
                  />
                  <EmojiGuide
                    emoji="😐"
                    meaning="41-64 Mediocre"
                    color="45 85% 55%"
                  />
                  <EmojiGuide
                    emoji="😊"
                    meaning="65-84 Above Average"
                    color="80 85% 55%"
                  />
                  <EmojiGuide
                    emoji="🤩"
                    meaning="85-100 Excellent"
                    color="145 85% 55%"
                  />
                </div>
              </div>
            </div>

            <FeedbackTable
              feetFeedback={feetFeedback}
              flareFeedback={flareFeedback}
              similarityFeedback={similarityFeedback}
              flareScore={flareScore}
              similarity={similarity}
              bendFeedback={bendFeedback}
              bendScore={bendScore}
              feetDistanceScore={feetDistanceScore}
              kneeDistanceScore={kneeDistanceScore}
              kneeFeedback={kneeFeedback}
              kneeFlareFeedback={kneeFlareFeedback}
              kneeFlareScore={kneeFlareScore}
            />
          </div>
        </div>
      )}

      {showComparison && (
        <Compare
          prevMeasurements={prevMeasurements}
          overallScore={overallScore}
          feetDistanceScore={feetDistanceScore}
          kneeDistanceScore={kneeDistanceScore}
          flareScore={flareScore}
          kneeFlareScore={kneeFlareScore}
          kneeBendScore={bendScore}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}
