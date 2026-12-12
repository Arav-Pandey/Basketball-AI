import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateRecentVideoBlob } from "../Form/Frontend/Record/recentVideosStorage";
import { createEditedVideo, type VideoCrop } from "./videoExport";

export const MIN_CLIP_LENGTH = 0.1;

export const FULL_CROP: VideoCrop = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
};

export function useEditVideoState(
  videoURL: string,
  setVideoURL: React.Dispatch<React.SetStateAction<string>>,
  recentVideoId: string | null,
) {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [clipStart, setClipStart] = useState(0);
  const [clipEnd, setClipEnd] = useState(0);
  const [crop, setCrop] = useState<VideoCrop>(FULL_CROP);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const hasCrop =
    crop.x > 0 ||
    crop.y > 0 ||
    crop.width < 1 ||
    crop.height < 1;
  const hasEdits =
    clipStart !== 0 ||
    clipEnd !== duration ||
    hasCrop;

  const resetCrop = () => {
    setCrop(FULL_CROP);
  };

  const seekPreviewTo = (time: number) => {
    const video = videoRef.current;
    if (!video || !duration || isExporting) {
      return;
    }

    video.pause();
    video.currentTime = time;
  };

  const updateClipStart = (value: number) => {
    const nextStart = Math.min(
      value,
      Math.max(0, clipEnd - MIN_CLIP_LENGTH),
    );
    setClipStart(nextStart);
    seekPreviewTo(nextStart);
  };

  const updateClipEnd = (value: number) => {
    const nextEnd = Math.max(
      value,
      clipStart + MIN_CLIP_LENGTH,
    );
    setClipEnd(nextEnd);
    seekPreviewTo(Math.max(clipStart, nextEnd - 0.03));
  };

  const handlePreviewPlay = (video: HTMLVideoElement) => {
    if (video.currentTime < clipStart || video.currentTime >= clipEnd) {
      video.currentTime = clipStart;
    }
  };

  const handlePreviewSeeking = (video: HTMLVideoElement) => {
    if (!duration || isExporting) {
      return;
    }

    if (video.currentTime < clipStart) {
      video.currentTime = clipStart;
    } else if (video.currentTime >= clipEnd) {
      video.currentTime = Math.max(clipStart, clipEnd - 0.03);
    }
  };

  const handlePreviewTimeUpdate = (video: HTMLVideoElement) => {
    if (!isExporting && video.currentTime >= clipEnd) {
      video.pause();
    }
  };

  const handleVideoMetadata = (video: HTMLVideoElement) => {
    const loadedDuration = video.duration;
    if (!Number.isFinite(loadedDuration) || loadedDuration <= 0) {
      setErrorMessage("This video has no usable duration.");
      return;
    }

    setDuration(loadedDuration);
    setClipStart(0);
    setClipEnd(loadedDuration);
    setErrorMessage("");
  };

  const handleUseEdits = async () => {
    const video = videoRef.current;
    if (
      !video ||
      !duration ||
      clipEnd - clipStart < MIN_CLIP_LENGTH
    ) {
      return;
    }

    if (!hasEdits) {
      navigate("/form");
      return;
    }

    setErrorMessage("");
    setIsExporting(true);

    let failureMessage = "Could not create the edited video.";
    try {
      const sourceURL = videoURL.split("#", 1)[0];
      const editedBlob = await createEditedVideo(
        video,
        clipStart,
        clipEnd,
        crop,
      );
      if (recentVideoId) {
        failureMessage = "Could not save the edited video to Recent Videos.";
        await updateRecentVideoBlob(recentVideoId, editedBlob);
      }
      const editedURL = URL.createObjectURL(editedBlob);
      setVideoURL(editedURL);
      if (sourceURL.startsWith("blob:")) {
        URL.revokeObjectURL(sourceURL);
      }
      navigate("/form");
    } catch (error) {
      console.error("Could not apply the video edits.", error);
      setErrorMessage(
        error instanceof Error
          ? `${failureMessage} ${error.message}`
          : `${failureMessage} Please try again.`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  return {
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
  };
}
