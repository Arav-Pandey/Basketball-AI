import { useRef, useState } from "react";
import { GiBasketballBall } from "react-icons/gi";
import sampleVideo from "../../../assets/Final_Shot.mp4";
import useHelper from "../../../utils/useHelper";
import RecordControls from "./RecordControls";
import {
  loadRecentVideo,
  readRecentVideos,
  removeRecentVideo as removeSavedRecentVideo,
  saveRecentVideo,
  type RecentVideo,
} from "./recentVideosStorage";

const MAX_RECENT_VIDEOS = 5;

interface Props {
  setVideoURL: React.Dispatch<React.SetStateAction<string>>;
  videoURL: string;
  onUsePreview: (videoURL: string) => void;
  setVideoFile?: React.Dispatch<React.SetStateAction<File | null>>;
  setRecentVideoId: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function Recorder({
  setVideoURL,
  videoURL,
  onUsePreview,
  setVideoFile,
  setRecentVideoId,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [recording, setRecording] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [loadingSample, setLoadingSample] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFileURL, setUploadedFileURL] = useState("");
  const [recentVideos, setRecentVideos] = useState(readRecentVideos);
  const recentVideosRef = useRef(recentVideos);
  const currentRecentVideoIdRef = useRef<string | null>(null);
  const [loadingRecentVideoId, setLoadingRecentVideoId] = useState<
    string | null
  >(null);

  const updateCurrentRecentVideoId = (id: string | null) => {
    currentRecentVideoIdRef.current = id;
    setRecentVideoId(id);
  };

  const removeRecentVideo = async (id: string) => {
    const nextVideos = recentVideosRef.current.filter(
      (video) => video.id !== id,
    );
    recentVideosRef.current = nextVideos;
    setRecentVideos(nextVideos);

    try {
      await removeSavedRecentVideo(id, nextVideos);
    } catch (error) {
      console.error("Unable to remove unavailable recent upload:", error);
    }
  };

  const rememberUpload = async (file: File) => {
    const video: RecentVideo = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      size: file.size,
      uploadedAt: Date.now(),
    };
    updateCurrentRecentVideoId(video.id);
    const nextVideos = [video, ...recentVideosRef.current].slice(
      0,
      MAX_RECENT_VIDEOS,
    );
    try {
      await saveRecentVideo(video, file, nextVideos);
      recentVideosRef.current = nextVideos;
      setRecentVideos(nextVideos);
    } catch (error) {
      console.error("Unable to save recent upload for later use:", error);
      if (currentRecentVideoIdRef.current === video.id) {
        updateCurrentRecentVideoId(null);
      }
      setUploadError(
        "This video is ready to use, but couldn't be saved for later.",
      );
    }
  };

  const handleSelectRecentVideo = async (video: RecentVideo) => {
    setUploadError("");
    updateCurrentRecentVideoId(null);
    setLoadingRecentVideoId(video.id);

    try {
      const blob = await loadRecentVideo(video.id);
      if (!blob) {
        setUploadError(
          "This saved video is unavailable. Upload it again to use it for analysis.",
        );
        await removeRecentVideo(video.id);
        return;
      }

      if (videoURL.startsWith("blob:")) {
        URL.revokeObjectURL(videoURL);
      }

      const file = new File([blob], video.name, {
        type: blob.type || "video/mp4",
        lastModified: video.uploadedAt,
      });
      const url = URL.createObjectURL(file);
      setVideoFile?.(file);
      setVideoURL(url);
      setUploadedFileName(file.name);
      setUploadedFileURL(url);
      updateCurrentRecentVideoId(video.id);
      onUsePreview(url);
    } catch (error) {
      console.error("Unable to load recent upload:", error);
      setUploadError("Couldn't load this saved video. Please try uploading it again.");
      await removeRecentVideo(video.id);
    } finally {
      setLoadingRecentVideoId(null);
    }
  };

  const clearPreview = () => {
    if (videoURL.startsWith("blob:")) {
      URL.revokeObjectURL(videoURL);
    }
    setVideoURL("");
    setVideoFile?.(null);
    updateCurrentRecentVideoId(null);
    setUploadedFileName("");
    setUploadedFileURL("");
    setUploadError("");
  };

  const handleVideoFile = (file: File) => {
    setUploadError("");

    const isVideo =
      file.type.startsWith("video/") ||
      /\.(mp4|mov|webm|m4v|avi|mkv|ogv)$/i.test(file.name);

    if (!isVideo) {
      setUploadError("Please choose a video file, such as MP4, MOV, or WebM.");
      return;
    }

    if (recording) {
      setUploadError("Stop recording before uploading a video.");
      return;
    }

    if (videoURL.startsWith("blob:")) {
      URL.revokeObjectURL(videoURL);
    }

    const url = URL.createObjectURL(file);
    setVideoFile?.(file);
    setVideoURL(url);
    setUploadedFileName(file.name);
    setUploadedFileURL(url);
    updateCurrentRecentVideoId(null);
    void rememberUpload(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (recording) return;

    const file = event.dataTransfer.files?.[0];
    if (file) handleVideoFile(file);
  };

  useHelper({
    setVideoURL,
    setVideoFile,
    streamRef,
    videoRef,
    facingMode,
    setRecording,
    chunksRef,
    mediaRecorderRef,
  });

  const toggleRecording = () => {
    if (!mediaRecorderRef.current) return;

    if (!recording) {
      updateCurrentRecentVideoId(null);
      mediaRecorderRef.current.start();
      setRecording(true);
    } else {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const flipCamera = async () => {
    if (recording) {
      alert("Stop recording before flipping the camera");
      return;
    }
    const newMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(newMode);
  };

  const useSampleVideo = async () => {
    if (recording) return;
    setLoadingSample(true);
    setUploadError("");

    try {
      const response = await fetch(sampleVideo);
      if (!response.ok) throw new Error("Sample video request failed");

      const blob = await response.blob();
      const file = new File([blob], "sample-shot.mp4", {
        type: blob.type || "video/mp4",
      });

      if (videoURL.startsWith("blob:")) {
        URL.revokeObjectURL(videoURL);
      }

      const url = URL.createObjectURL(file);
      setVideoFile?.(file);
      setVideoURL(url);
      setUploadedFileName(file.name);
      setUploadedFileURL(url);
      updateCurrentRecentVideoId(null);
    } catch (error) {
      console.error("Failed to load sample video:", error);
      alert("Couldn't load the sample video. Please try again.");
    } finally {
      setLoadingSample(false);
    }
  };

  const secondaryButtonClass = (disabled: boolean) =>
    `w-full sm:w-72 inline-flex items-center justify-center gap-3 rounded-2xl border px-8 py-4 sm:py-5 text-sm sm:text-base font-semibold transition-all duration-300 active:scale-95 ${
      disabled
        ? "border-zinc-700 bg-zinc-800 text-zinc-500 cursor-not-allowed"
        : "border-orange-500/40 bg-linear-to-r from-zinc-900 to-zinc-800 text-orange-300 hover:border-orange-400 hover:bg-orange-500/10 hover:text-orange-200 cursor-pointer"
    }`;

  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center px-3 py-8 text-center text-white sm:px-6 sm:py-10">
      <div className="relative w-full max-w-3xl">
        <div className="pointer-events-none absolute -right-12 top-0 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl sm:-right-24 sm:h-64 sm:w-64" />
        <div className="relative space-y-5 sm:space-y-7">
          <div className="space-y-2 border-b border-orange-400/20 pb-5 text-center sm:space-y-3 sm:pb-7">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-orange-300 sm:text-xs">
              <GiBasketballBall className="text-orange-400" size={16} />
              <span>Shot Workspace</span>
              <span className="text-orange-500/60">/</span>
              <span className="text-slate-400">Capture</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              Record or Upload Your Shot
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
              Record a shot with your camera, or drag and drop an existing video
              below. Keep your full body visible from a front angle for the best
              form analysis.
            </p>
          </div>

          <div className="relative mx-auto max-w-xl overflow-hidden rounded-xl border border-orange-300/20 bg-slate-950/80 p-2 shadow-[0_0_40px_rgba(249,115,22,0.08)] sm:rounded-2xl sm:p-3">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg sm:rounded-xl"
            />
            {recording && (
              <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-red-500/90 px-2.5 py-1 shadow-lg shadow-red-500/30 sm:right-3 sm:top-3 sm:px-3 sm:py-1.5">
                <span className="relative flex h-2 w-2 sm:h-2 sm:w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-200 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-100" />
                </span>
                <span className="font-mono text-[10px] font-bold tracking-wider text-white sm:text-xs">
                  REC
                </span>
              </div>
            )}
          </div>

          <RecordControls
            fileInputRef={fileInputRef}
            recording={recording}
            isDragging={isDragging}
            setIsDragging={setIsDragging}
            handleDrop={handleDrop}
            handleVideoFile={handleVideoFile}
            uploadedFileName={uploadedFileName}
            uploadedFileURL={uploadedFileURL}
            videoURL={videoURL}
            uploadError={uploadError}
            toggleRecording={toggleRecording}
            flipCamera={flipCamera}
            useSampleVideo={useSampleVideo}
            loadingSample={loadingSample}
            clearPreview={clearPreview}
            onUsePreview={onUsePreview}
            secondaryButtonClass={secondaryButtonClass}
            recentVideos={recentVideos}
            onSelectRecentVideo={handleSelectRecentVideo}
            loadingRecentVideoId={loadingRecentVideoId}
          />
        </div>
      </div>
    </div>
  );
}
