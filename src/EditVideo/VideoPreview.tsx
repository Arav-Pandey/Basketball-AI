import type { CSSProperties, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import type { VideoCrop } from "./videoExport";

const MIN_CROP_SIZE = 0.02;
type CropEdge = "top" | "right" | "bottom" | "left";

interface VideoPreviewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  videoURL: string;
  isExporting: boolean;
  crop: VideoCrop;
  onCropChange: (crop: VideoCrop) => void;
  onPlay: (video: HTMLVideoElement) => void;
  onSeeking: (video: HTMLVideoElement) => void;
  onTimeUpdate: (video: HTMLVideoElement) => void;
  onLoadedMetadata: (video: HTMLVideoElement) => void;
  onError: () => void;
}

export function VideoPreview({
  videoRef,
  videoURL,
  isExporting,
  crop,
  onCropChange,
  onPlay,
  onSeeking,
  onTimeUpdate,
  onLoadedMetadata,
  onError,
}: VideoPreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const mediaAreaRef = useRef<HTMLDivElement>(null);
  const resizeStart = useRef<{
    edge: CropEdge;
    crop: VideoCrop;
  } | null>(null);
  const [mediaBounds, setMediaBounds] = useState<CSSProperties>({});
  const [mediaReady, setMediaReady] = useState(false);

  const updateMediaBounds = (video: HTMLVideoElement) => {
    const preview = previewRef.current;
    if (!preview || !video.videoWidth || !video.videoHeight) {
      return;
    }

    const { width, height } = preview.getBoundingClientRect();
    const videoAspect = video.videoWidth / video.videoHeight;
    const previewAspect = width / height;
    const mediaWidth =
      videoAspect > previewAspect ? width : height * videoAspect;
    const mediaHeight =
      videoAspect > previewAspect ? width / videoAspect : height;

    setMediaBounds({
      left: `${((width - mediaWidth) / (2 * width)) * 100}%`,
      top: `${((height - mediaHeight) / (2 * height)) * 100}%`,
      width: `${(mediaWidth / width) * 100}%`,
      height: `${(mediaHeight / height) * 100}%`,
    });
    setMediaReady(true);
  };

  useEffect(() => {
    const preview = previewRef.current;
    const video = videoRef.current;
    if (!preview || !video) {
      return;
    }

    const resizeObserver = new ResizeObserver(() =>
      updateMediaBounds(video),
    );
    resizeObserver.observe(preview);
    return () => resizeObserver.disconnect();
  }, [videoRef]);

  const getCropPoint = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const bounds = mediaAreaRef.current?.getBoundingClientRect();
    if (!bounds) {
      return null;
    }

    return {
      x: Math.max(
        0,
        Math.min(1, (event.clientX - bounds.left) / bounds.width),
      ),
      y: Math.max(
        0,
        Math.min(1, (event.clientY - bounds.top) / bounds.height),
      ),
    };
  };

  const handleResizeStart = (
    event: React.PointerEvent<HTMLDivElement>,
    edge: CropEdge,
  ) => {
    if (isExporting) {
      return;
    }

    const point = getCropPoint(event);
    if (!point) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeStart.current = { edge, crop };
  };

  const handleResizeMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const drag = resizeStart.current;
    const point = getCropPoint(event);
    if (!drag || !point) {
      return;
    }

    const left = drag.crop.x;
    const right = drag.crop.x + drag.crop.width;
    const top = drag.crop.y;
    const bottom = drag.crop.y + drag.crop.height;
    let nextCrop = drag.crop;

    if (drag.edge === "left") {
      const nextLeft = Math.min(right - MIN_CROP_SIZE, point.x);
      nextCrop = {
        ...drag.crop,
        x: nextLeft,
        width: right - nextLeft,
      };
    } else if (drag.edge === "right") {
      nextCrop = {
        ...drag.crop,
        width: Math.max(MIN_CROP_SIZE, point.x - left),
      };
    } else if (drag.edge === "top") {
      const nextTop = Math.min(bottom - MIN_CROP_SIZE, point.y);
      nextCrop = {
        ...drag.crop,
        y: nextTop,
        height: bottom - nextTop,
      };
    } else {
      nextCrop = {
        ...drag.crop,
        height: Math.max(MIN_CROP_SIZE, point.y - top),
      };
    }

    onCropChange(nextCrop);
  };

  const handleResizeEnd = () => {
    resizeStart.current = null;
  };

  return (
    <div className="mx-auto aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950/80 p-2 shadow-xl sm:p-3">
      <div
        ref={previewRef}
        className="relative h-full w-full rounded-xl"
      >
        <video
          ref={videoRef}
          src={videoURL}
          controls={!isExporting}
          playsInline
          onPlay={(event) => onPlay(event.currentTarget)}
          onSeeking={(event) => onSeeking(event.currentTarget)}
          onTimeUpdate={(event) => onTimeUpdate(event.currentTarget)}
          onLoadedMetadata={(event) => {
            updateMediaBounds(event.currentTarget);
            onLoadedMetadata(event.currentTarget);
          }}
          onError={onError}
          className="h-full w-full rounded-xl object-contain"
        />
        {mediaReady && (
          <div
            ref={mediaAreaRef}
            className="video-crop-overlay absolute"
            style={mediaBounds}
          >
            <div
              className="video-crop-frame"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
              }}
            />
            <div
              className="crop-edge-hitbox crop-edge-top"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
              }}
              onPointerDown={(event) =>
                handleResizeStart(event, "top")
              }
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              aria-label="Drag top crop edge"
            />
            <div
              className="crop-edge-hitbox crop-edge-right"
              style={{
                left: `${(crop.x + crop.width) * 100}%`,
                top: `${crop.y * 100}%`,
                height: `${crop.height * 100}%`,
              }}
              onPointerDown={(event) =>
                handleResizeStart(event, "right")
              }
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              aria-label="Drag right crop edge"
            />
            <div
              className="crop-edge-hitbox crop-edge-bottom"
              style={{
                left: `${crop.x * 100}%`,
                top: `${(crop.y + crop.height) * 100}%`,
                width: `${crop.width * 100}%`,
              }}
              onPointerDown={(event) =>
                handleResizeStart(event, "bottom")
              }
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              aria-label="Drag bottom crop edge"
            />
            <div
              className="crop-edge-hitbox crop-edge-left"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                height: `${crop.height * 100}%`,
              }}
              onPointerDown={(event) =>
                handleResizeStart(event, "left")
              }
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              aria-label="Drag left crop edge"
            />
          </div>
        )}
      </div>
    </div>
  );
}
