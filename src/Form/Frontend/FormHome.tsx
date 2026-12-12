import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Brain from "../../assets/Brain.png";
import DeepBrain from "../../assets/DeepBrain.png";
import Recorder from "./Record/Record";

const MODE_SELECTION_STORAGE_KEY = "hoopcorrector.modeSelectionDismissed";

interface Props {
  setVideoURL: React.Dispatch<React.SetStateAction<string>>;
  videoURL: string;
  setRecentVideoId: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function FormHome({
  setVideoURL,
  videoURL,
  setRecentVideoId,
}: Props) {
  const [showModeSelection, setShowModeSelection] = useState(
    () => window.sessionStorage.getItem(MODE_SELECTION_STORAGE_KEY) !== "true",
  );
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "auto", // or "smooth"
    });
  }, []);

  const handleUsePreview = (selectedVideoURL: string) => {
    setVideoURL(selectedVideoURL);
    navigate("/edit");
  };

  const dismissModeSelection = () => {
    window.sessionStorage.setItem(MODE_SELECTION_STORAGE_KEY, "true");
    setShowModeSelection(false);
  };

  return (
    <div className="w-full">
      {showModeSelection && (
        <div
          id="choice-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 text-white backdrop-blur-sm sm:p-6"
        >
          <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-orange-400/20 bg-slate-950/95 p-6 shadow-[0_40px_120px_rgba(0,0,0,0.45)] sm:rounded-4xl sm:p-8">
            <div className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-orange-500/20 to-transparent sm:h-24" />
            <div className="absolute right-4 top-4 h-16 w-16 rounded-full bg-orange-500/10 blur-3xl sm:right-6 sm:top-6 sm:h-24 sm:w-24" />
            <div className="absolute bottom-4 left-4 h-16 w-16 rounded-full bg-orange-500/10 blur-3xl sm:bottom-6 sm:left-6 sm:h-20 sm:w-20" />

            <div className="relative space-y-4 text-center sm:space-y-5">
              <div className="mx-auto inline-flex rounded-full border border-orange-300/30 bg-orange-500/10 px-3 py-1 text-xs uppercase tracking-[0.32em] text-orange-200 sm:px-4 sm:py-2">
                Select mode
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Deeper review or Live feedback?
              </h2>
            </div>

            <div className="relative mt-6 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4">
              <button
                id="form-btn"
                className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-linear-to-br from-orange-500/15 via-slate-900/80 to-slate-950/95 p-4 text-left shadow-xl transition hover:-translate-y-1 hover:border-orange-400/40 active:scale-95 sm:rounded-[1.75rem] sm:p-6"
                onClick={dismissModeSelection}
              >
                <div className="absolute inset-y-0 left-0 w-1 bg-orange-400/80" />
                <div className="relative flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-500/20 sm:h-20 sm:w-20 sm:rounded-3xl">
                    <img
                      src={DeepBrain}
                      alt="Deeper"
                      className="h-12 w-12 object-contain sm:h-16 sm:w-16"
                    />
                  </div>
                  <div className="w-full">
                    <p className="text-base font-semibold text-white sm:text-xl">
                      Deeper review
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-300 sm:mt-2 sm:text-sm sm:leading-6">
                      Record your session and get a full breakdown of body
                      mechanics and release.
                    </p>
                  </div>
                </div>
              </button>

              <button
                id="live-btn"
                className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-linear-to-br from-slate-950/95 via-orange-500/10 to-slate-900/85 p-4 text-left shadow-xl transition hover:-translate-y-1 hover:border-orange-400/40 active:scale-95 sm:rounded-[1.75rem] sm:p-6"
                onClick={() => {
                  dismissModeSelection();
                  navigate("/form-live");
                }}
              >
                <div className="absolute inset-y-0 left-0 w-1 bg-orange-400/80" />
                <div className="relative flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-500/20 sm:h-20 sm:w-20 sm:rounded-3xl">
                    <img
                      src={Brain}
                      alt="Live"
                      className="h-12 w-12 object-contain sm:h-16 sm:w-16"
                    />
                  </div>
                  <div className="w-full">
                    <p className="text-base font-semibold text-white sm:text-xl">
                      Live feedback
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-300 sm:mt-2 sm:text-sm sm:leading-6">
                      Coach your shot instantly as you film—perfect for quick
                      on-court improvements.
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="px-4 sm:px-6">
        <Recorder
          setVideoURL={setVideoURL}
          videoURL={videoURL}
          onUsePreview={handleUsePreview}
          setRecentVideoId={setRecentVideoId}
        />
      </div>
    </div>
  );
}
