import { ClipRangeControls } from "./ClipRangeControls";
import { useEditVideoState } from "./useEditVideo";
import { VideoPreview } from "./VideoPreview";
import "./EditVideo.css";

interface Props {
  videoURL: string;
  setVideoURL: React.Dispatch<React.SetStateAction<string>>;
  recentVideoId: string | null;
}

function EditVideoHeader() {
  return (
    <>
      <h1 className="mb-3 mt-10 text-2xl font-bold sm:text-3xl">
        Edit your video
      </h1>
      <p className="mb-8 text-sm text-slate-300 sm:text-base">
        Drag the dotted edges around the preview to crop the video dimensions,
        and adjust the clip range below.
      </p>
    </>
  );
}

function EmptyVideoState({ onBack }: { onBack: () => void }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-6">
      <p className="text-slate-300">Choose a video before editing.</p>
      <button
        type="button"
        onClick={onBack}
        className="mt-4 rounded-xl border border-white/20 px-5 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
      >
        Back to videos
      </button>
    </div>
  );
}

function CropToolbar({
  hasCrop,
  isExporting,
  onResetCrop,
}: {
  hasCrop: boolean;
  isExporting: boolean;
  onResetCrop: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      {hasCrop && (
        <button
          type="button"
          disabled={isExporting}
          onClick={onResetCrop}
          className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset crop
        </button>
      )}
      <p className="text-xs text-slate-400">
        Drag any dotted edge inward or outward to adjust the crop.
      </p>
    </div>
  );
}

function EditActions({
  isExporting,
  duration,
  clipStart,
  clipEnd,
  hasEdits,
  onDiscard,
  onUseEdits,
}: {
  isExporting: boolean;
  duration: number;
  clipStart: number;
  clipEnd: number;
  hasEdits: boolean;
  onDiscard: () => void;
  onUseEdits: () => void;
}) {
  return (
    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
      <button
        type="button"
        disabled={isExporting}
        onClick={onDiscard}
        className="rounded-xl border border-red-400/40 bg-red-500/10 px-6 py-3 font-semibold text-red-200 transition hover:border-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Discard all changes
      </button>
      <button
        type="button"
        disabled={isExporting || !duration || clipEnd - clipStart < 0.1}
        onClick={onUseEdits}
        className="rounded-xl border border-emerald-300/50 bg-emerald-400 px-6 py-3 font-bold text-emerald-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isExporting
          ? "Creating edited video…"
          : hasEdits
            ? "Use edits"
            : "Use video"}
      </button>
    </div>
  );
}

export default function EditVideo({
  videoURL,
  setVideoURL,
  recentVideoId,
}: Props) {
  const {
    navigate,
    videoRef,
    duration,
    clipStart,
    clipEnd,
    crop,
    isExporting,
    errorMessage,
    hasCrop,
    hasEdits,
    resetCrop,
    setCrop,
    setErrorMessage,
    updateClipStart,
    updateClipEnd,
    handlePreviewPlay,
    handlePreviewSeeking,
    handlePreviewTimeUpdate,
    handleVideoMetadata,
    handleUseEdits,
  } = useEditVideoState(videoURL, setVideoURL, recentVideoId);

  return (
    <section className="w-full max-w-3xl px-4 pb-12 text-white sm:px-6">
      <EditVideoHeader />

      {videoURL ? (
        <>
          <VideoPreview
            videoRef={videoRef}
            videoURL={videoURL}
            isExporting={isExporting}
            crop={crop}
            onCropChange={setCrop}
            onPlay={handlePreviewPlay}
            onSeeking={handlePreviewSeeking}
            onTimeUpdate={handlePreviewTimeUpdate}
            onLoadedMetadata={handleVideoMetadata}
            onError={() =>
              setErrorMessage("The selected video could not be loaded.")
            }
          />

          <CropToolbar
            hasCrop={hasCrop}
            isExporting={isExporting}
            onResetCrop={resetCrop}
          />

          <ClipRangeControls
            duration={duration}
            clipStart={clipStart}
            clipEnd={clipEnd}
            isExporting={isExporting}
            onClipStartChange={updateClipStart}
            onClipEndChange={updateClipEnd}
          />

          {errorMessage && (
            <p role="alert" className="mt-4 text-sm text-red-300">
              {errorMessage}
            </p>
          )}

          <EditActions
            isExporting={isExporting}
            duration={duration}
            clipStart={clipStart}
            clipEnd={clipEnd}
            hasEdits={hasEdits}
            onDiscard={() => navigate("/form-home")}
            onUseEdits={() => void handleUseEdits()}
          />
        </>
      ) : (
        <EmptyVideoState onBack={() => navigate("/form-home")} />
      )}
    </section>
  );
}
