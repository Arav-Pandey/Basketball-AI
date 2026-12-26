import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { handleRewatch, handleSeek, togglePause } from "./DisplayHelpers";
import type { YoloDownloadResource } from "../Backend/yolo26Pose";

function AnalysisSpeedToggle({
  fastAnalysis,
  onToggle,
}: {
  fastAnalysis: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="mb-3 flex flex-col gap-3 rounded-xl border border-orange-500/25 bg-zinc-950/80 p-3 text-left sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <div>
        <p className="text-sm font-bold text-orange-200">Analysis mode</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {fastAnalysis
            ? "Detailed mode scans at a higher frame rate and filters isolated pose errors."
            : "Fast mode scans at a lower frame rate and skips the outlier filter. It may be less accurate."}{" "}
          Switching modes restarts analysis.
        </p>
      </div>
      <button
        type="button"
        aria-pressed={fastAnalysis}
        onClick={onToggle}
        className="shrink-0 rounded-lg border border-orange-400/40 bg-orange-500/10 px-4 py-2 text-sm font-semibold text-orange-100 transition hover:border-orange-300 hover:bg-orange-500/20"
      >
        {fastAnalysis ? "Use detailed analysis" : "Speed up analysis"}
      </button>
    </div>
  );
}

function formatTime(time: number): string {
  if (!Number.isFinite(time)) return "0:00";

  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function VideoSlider({
  currentTime,
  duration,
  progressPercent,
  handleSeek,
}: {
  currentTime: number;
  duration: number;
  progressPercent: number;
  handleSeek: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="mt-2 w-full">
      <div className="flex items-center gap-2">
        <span className="w-10 shrink-0 text-right text-xs font-medium tabular-nums text-zinc-400">
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.01"
          value={currentTime}
          onChange={handleSeek}
          disabled={!duration}
          aria-label="Video timeline"
          className="video-timeline w-full"
          style={
            {
              "--progress": `${progressPercent}%`,
            } as React.CSSProperties
          }
        />
        <span className="w-10 shrink-0 text-xs font-medium tabular-nums text-zinc-400">
          {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isAnalyzing: boolean;
  isAnalysisPaused: boolean;
  onToggleAnalysisPause: () => void;
  fastAnalysis: boolean;
  onToggleFastAnalysis: () => void;
  analysisProgress: number;
  downloadingResource: YoloDownloadResource | null;
  hasPreviousMeasurements: boolean;
  onShowComparison: () => void;
  rewatchFeedback: () => void;
  rerunAnalysis: () => void;
  isAnalysisComplete: boolean;
  onRetake: () => void;
}

export default function AnalysisVideoPlayer({
  videoRef,
  canvasRef,
  isAnalyzing,
  isAnalysisPaused,
  onToggleAnalysisPause,
  fastAnalysis,
  onToggleFastAnalysis,
  analysisProgress,
  downloadingResource,
  hasPreviousMeasurements,
  onShowComparison,
  rewatchFeedback,
  rerunAnalysis,
  isAnalysisComplete,
  onRetake,
}: Props) {
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateCurrentTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);
    const markPlaying = () => setIsVideoPaused(false);
    const markPaused = () => setIsVideoPaused(true);

    video.addEventListener("timeupdate", updateCurrentTime);
    video.addEventListener("loadedmetadata", updateDuration);
    video.addEventListener("durationchange", updateDuration);
    video.addEventListener("play", markPlaying);
    video.addEventListener("pause", markPaused);

    if (Number.isFinite(video.duration)) {
      setDuration(video.duration);
    }
    setCurrentTime(video.currentTime);

    return () => {
      video.removeEventListener("timeupdate", updateCurrentTime);
      video.removeEventListener("loadedmetadata", updateDuration);
      video.removeEventListener("durationchange", updateDuration);
      video.removeEventListener("play", markPlaying);
      video.removeEventListener("pause", markPaused);
    };
  }, [videoRef]);

  const progressPercent =
    duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;
  const isPaused = isAnalyzing ? isAnalysisPaused : isVideoPaused;

  return (
    <div className="grid w-full max-w-6xl grid-cols-2 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,4fr)_minmax(0,1fr)] sm:gap-6">
      <div className="col-start-1 row-start-2 min-w-0 justify-self-stretch sm:col-auto sm:row-auto sm:justify-self-end">
        <button
          type="button"
          onClick={() =>
            isAnalyzing
              ? onToggleAnalysisPause()
              : togglePause(videoRef, false, setIsVideoPaused)
          }
          aria-label={
            isAnalyzing
              ? isAnalysisPaused
                ? "Resume analysis"
                : "Pause analysis"
              : isVideoPaused
                ? "Resume video"
                : "Pause video"
          }
          aria-pressed={isPaused}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-600 bg-zinc-800 px-2 py-3 text-xs font-semibold text-white shadow-lg transition hover:bg-zinc-700 hover:brightness-110 active:scale-95 sm:w-auto sm:px-5 sm:py-4 sm:text-base"
        >
          {isPaused ? <Play size={18} /> : <Pause size={18} />}
          <span className="hidden sm:inline">
            {isPaused ? "Resume" : "Pause"}
          </span>
        </button>
        {hasPreviousMeasurements && (
          <button
            onClick={onShowComparison}
            className="mt-2 w-full cursor-pointer rounded-xl border-2 border-orange-500 bg-zinc-900 px-2 py-2 text-xs font-bold tracking-wide text-orange-500 shadow-md shadow-orange-500/10 transition hover:scale-[1.02] hover:bg-orange-500 hover:text-zinc-950 hover:shadow-orange-500/30 active:scale-95 sm:mt-10 sm:w-auto sm:px-4 sm:py-2 sm:text-base"
          >
            Show Comparison
          </button>
        )}
      </div>

      <div className="relative col-span-2 row-start-1 w-full min-w-0 sm:col-span-1 sm:col-start-2 sm:row-auto">
        <AnalysisSpeedToggle
          fastAnalysis={fastAnalysis}
          onToggle={onToggleFastAnalysis}
        />
        <div className="relative w-full overflow-hidden rounded-xl bg-black shadow-xl ring-1 ring-orange-500/20 sm:rounded-2xl">
          <div className="aspect-video w-full">
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-contain"
            />
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {isAnalyzing && (
              <div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-slate-950/95 px-6 text-center"
                role="status"
                aria-live="polite"
              >
                {!isAnalysisPaused && (
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-300/25 border-t-orange-300" />
                )}
                <div>
                  <p className="text-xl font-bold text-white">
                    {isAnalysisPaused
                      ? "Analysis paused"
                      : downloadingResource === "runtime"
                        ? "Downloading ONNX Runtime"
                        : downloadingResource === "model"
                          ? "Downloading YOLO26s-Pose model"
                          : "Loading analysis"}
                  </p>
                  <p className="mt-1 text-sm text-slate-300">
                    {isAnalysisPaused
                      ? "Resume to continue pose analysis."
                      : downloadingResource
                        ? "This download is cached for future visits."
                        : fastAnalysis
                          ? "Scanning video with faster pose sampling"
                          : "Preparing pose data before playback"}
                  </p>
                </div>
                {!downloadingResource && (
                  <div className="w-full max-w-xs">
                    <div
                      className="h-2 overflow-hidden rounded-full bg-white/10"
                      role="progressbar"
                      aria-label="Analysis progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(analysisProgress * 100)}
                    >
                      <div
                        className="h-full rounded-full bg-orange-400 transition-[width] duration-150"
                        style={{ width: `${analysisProgress * 100}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {Math.round(analysisProgress * 100)}%
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <VideoSlider
          currentTime={currentTime}
          duration={duration}
          progressPercent={progressPercent}
          handleSeek={(event) =>
            handleSeek(event, videoRef, isAnalyzing, setCurrentTime)
          }
        />
      </div>

      <div className="col-start-2 row-start-2 flex min-w-0 flex-col items-center gap-2 justify-self-stretch sm:col-auto sm:row-auto sm:gap-3 sm:justify-self-start">
        {isAnalysisComplete && (
          <button
            type="button"
            onClick={rerunAnalysis}
            disabled={isAnalyzing}
            className="w-full cursor-pointer rounded-xl border border-orange-400/50 bg-zinc-950/70 px-2 py-3 text-xs font-semibold text-orange-100 shadow-lg transition hover:border-orange-300 hover:bg-orange-500/15 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-4 sm:text-base"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Rerun Analysis</span>
              <span className="sm:hidden">Rerun</span>
            </span>
          </button>
        )}

        <button
          onClick={() =>
            handleRewatch(
              isAnalyzing,
              setIsVideoPaused,
              rewatchFeedback,
              setCurrentTime,
            )
          }
          disabled={isAnalyzing}
          className="w-full cursor-pointer rounded-xl bg-linear-to-r from-orange-500 to-amber-400 px-2 py-3 text-xs font-semibold text-slate-950 shadow-lg shadow-orange-500/25 transition hover:scale-[1.02] hover:brightness-110 active:scale-95 sm:w-auto sm:px-5 sm:py-4 sm:text-base"
        >
          <span className="hidden sm:inline">Rewatch Feedback</span>
          <span className="sm:hidden">Rewatch</span>
        </button>

        <button
          onClick={onRetake}
          disabled={isAnalyzing}
          className="mt-0 w-full cursor-pointer rounded-xl border-2 border-orange-500 bg-zinc-900 px-2 py-2 text-xs font-bold tracking-wide text-orange-500 shadow-md shadow-orange-500/10 transition hover:scale-[1.02] hover:bg-orange-500 hover:text-zinc-950 hover:shadow-orange-500/30 active:scale-95 sm:mt-10 sm:w-auto sm:px-5 sm:py-2 sm:text-base"
        >
          Retake
        </button>
      </div>
    </div>
  );
}