import { GiBasketballBall } from "react-icons/gi";
import {
  RiCameraSwitchLine,
  RiCheckLine,
  RiCloseLine,
  RiFilmLine,
  RiStopCircleFill,
} from "react-icons/ri";
import type { RecentVideo } from "./recentVideosStorage";

export interface RecordControlsProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  recording: boolean;
  isDragging: boolean;
  setIsDragging: (isDragging: boolean) => void;
  handleDrop: (event: React.DragEvent<HTMLDivElement>) => void;
  handleVideoFile: (file: File) => void;
  uploadedFileName: string | null;
  uploadedFileURL: string | null;
  videoURL: string | null;
  uploadError: string | null;
  toggleRecording: () => void;
  flipCamera: () => void;
  useSampleVideo: () => void;
  loadingSample: boolean;
  clearPreview: () => void;
  onUsePreview: (videoURL: string) => void;
  secondaryButtonClass: (disabled: boolean) => string;
  recentVideos: RecentVideo[];
  onSelectRecentVideo: (video: RecentVideo) => void;
  loadingRecentVideoId: string | null;
}

export default function RecordControls({
  fileInputRef,
  recording,
  isDragging,
  setIsDragging,
  handleDrop,
  handleVideoFile,
  uploadedFileName,
  uploadedFileURL,
  videoURL,
  uploadError,
  toggleRecording,
  flipCamera,
  useSampleVideo,
  loadingSample,
  clearPreview,
  onUsePreview,
  secondaryButtonClass,
  recentVideos,
  onSelectRecentVideo,
  loadingRecentVideoId,
}: RecordControlsProps) {
  return (
    <>
      <div className="space-y-1.5 text-left">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,.mp4,.mov,.webm,.m4v,.avi,.mkv"
          className="hidden"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) handleVideoFile(file);
            event.currentTarget.value = "";
          }}
        />

        <div
          role="button"
          tabIndex={recording ? -1 : 0}
          aria-label="Drag and drop a video file here, or click to choose a video"
          aria-disabled={recording}
          onClick={() => {
            if (!recording) fileInputRef.current?.click();
          }}
          onKeyDown={(event) => {
            if (!recording && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            if (!recording) setIsDragging(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            if (!recording) setIsDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`flex min-h-28 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-4 transition-colors sm:min-h-32 sm:py-5 ${
            recording
              ? "cursor-not-allowed border-zinc-700 bg-slate-950/40 opacity-60"
              : isDragging
                ? "cursor-pointer border-orange-300 bg-orange-500/15"
                : "cursor-pointer border-orange-500/40 bg-slate-950/50 hover:border-orange-400 hover:bg-orange-500/5"
          }`}
        >
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-orange-400/30 bg-orange-500/10 text-orange-300 sm:h-10 sm:w-10">
            <RiFilmLine size={20} />
          </div>
          <p className="text-sm font-bold text-white sm:text-base">
            {isDragging ? "Drop your video here" : "Drag and drop your video here"}
          </p>
          <p className="mt-0.5 text-xs text-slate-300">
            or{" "}
            <span className="font-semibold text-orange-300">
              click to browse
            </span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            MP4, MOV, WebM, M4V, AVI, MKV
          </p>
          {uploadedFileName && uploadedFileURL === videoURL && (
            <p className="mt-2 max-w-full break-all text-xs text-orange-200">
              Selected: {uploadedFileName}
            </p>
          )}
        </div>
        {uploadError && (
          <p role="alert" className="text-xs text-red-300">
            {uploadError}
          </p>
        )}
      </div>

      <aside
        aria-label="Recently uploaded videos"
        className="w-full rounded-2xl border border-orange-400/20 bg-slate-950/70 p-5 text-left shadow-[0_0_35px_rgba(249,115,22,0.06)]"
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-base font-bold text-white">Recent uploads</h2>
            <p className="mt-1 text-xs text-slate-400">Saved on this device</p>
          </div>
          <span className="rounded-full border border-orange-400/20 bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-200">
            {recentVideos.length} / 5
          </span>
        </div>

        {recentVideos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-sm text-slate-400">
            Uploaded videos will appear here.
          </p>
        ) : (
          <ol className="space-y-2">
            {recentVideos.map((video) => (
              <li key={video.id} className="min-w-0">
                <button
                  type="button"
                  disabled={loadingRecentVideoId !== null}
                  onClick={() => onSelectRecentVideo(video)}
                  className="flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-white/5 bg-white/3 p-3 text-left transition hover:border-orange-400/30 hover:bg-orange-500/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 disabled:cursor-wait disabled:opacity-60"
                >
                  <RiFilmLine
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-orange-300"
                    size={18}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-all text-sm font-medium text-slate-100">
                      {video.name}
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {new Date(video.uploadedAt).toLocaleString()} ·{" "}
                      {video.size < 1024 * 1024
                        ? `${Math.max(1, Math.round(video.size / 1024))} KB`
                        : `${(video.size / (1024 * 1024)).toFixed(1)} MB`}
                    </span>
                    <span className="mt-2 block text-xs font-semibold text-orange-300">
                      {loadingRecentVideoId === video.id
                        ? "Loading video..."
                        : "Click to use for analysis"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </aside>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={toggleRecording}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl px-8 py-4 text-sm font-semibold shadow-lg transition-all duration-300 active:scale-95 sm:w-72 sm:py-5 sm:text-base ${
              recording
                ? "bg-red-600 text-white shadow-red-500/30 hover:bg-red-700"
                : "bg-linear-to-r from-orange-500 via-amber-500 to-orange-600 text-white hover:scale-[1.03] hover:shadow-xl hover:shadow-orange-500/40"
            }`}
          >
            {recording ? (
              <>
                <RiStopCircleFill size={24} />
                Stop Recording
              </>
            ) : (
              <>
                <GiBasketballBall size={22} />
                Start Recording
              </>
            )}
          </button>

          <button
            onClick={flipCamera}
            disabled={recording}
            className={secondaryButtonClass(recording)}
          >
            <RiCameraSwitchLine size={24} />
            Flip Camera
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={useSampleVideo}
            disabled={recording || loadingSample}
            className={secondaryButtonClass(recording || loadingSample)}
          >
            <RiFilmLine
              size={24}
              className={loadingSample ? "animate-spin" : ""}
            />
            {loadingSample ? "Loading..." : "Use Sample Video"}
          </button>
        </div>
      </div>

      {videoURL && (
        <div className="space-y-3 border-t border-white/10 pt-4 sm:space-y-4 sm:pt-6">
          <div>
            <h2 className="mb-2 text-base font-bold text-white sm:mb-3 sm:text-xl">
              Video Preview
            </h2>
            <div className="relative mx-auto aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-white/10 bg-slate-950/80 p-2 shadow-xl sm:rounded-2xl sm:p-3">
              <video
                src={videoURL}
                controls
                playsInline
                className="h-full w-full rounded-lg object-contain sm:rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center sm:gap-3">
            <button
              onClick={clearPreview}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-6 py-3 text-xs font-semibold text-white transition hover:bg-red-500/20 active:scale-95 sm:w-auto sm:px-7 sm:py-3.5 sm:text-sm"
            >
              <RiCloseLine size={18} />
              Remove
            </button>

            <button
              onClick={() => onUsePreview(videoURL)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-green-500 to-emerald-500 px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-green-500/25 transition hover:scale-[1.01] hover:brightness-110 active:scale-95 sm:w-auto sm:px-7 sm:py-3.5 sm:text-sm"
            >
              <RiCheckLine size={18} />
              Use This Video
            </button>
          </div>
        </div>
      )}
    </>
  );
}