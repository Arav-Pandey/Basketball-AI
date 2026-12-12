function seekTo(video: HTMLVideoElement, time: number) {
  const alreadyAtTime = Math.abs(video.currentTime - time) <= 0.001;
  if (alreadyAtTime && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("error", onError);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onLoadedData = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("The video could not seek to the selected start time."));
    };

    video.addEventListener("error", onError, { once: true });
    if (alreadyAtTime) {
      video.addEventListener("loadeddata", onLoadedData, { once: true });
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        onLoadedData();
      }
    } else {
      video.addEventListener("seeked", onSeeked, { once: true });
      video.currentTime = time;
    }
  });
}

export interface VideoCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export async function createEditedVideo(
  video: HTMLVideoElement,
  start: number,
  end: number,
  crop: VideoCrop,
): Promise<Blob> {
  video.pause();
  await seekTo(video, start);

  if (
    !("captureStream" in video) ||
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
  ) {
    throw new Error("Video editing is not supported by this browser.");
  }

  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const sourceX = Math.max(0, Math.min(1, crop.x)) * sourceWidth;
  const sourceY = Math.max(0, Math.min(1, crop.y)) * sourceHeight;
  const sourceCropWidth =
    Math.max(0, Math.min(1, crop.x + crop.width)) * sourceWidth - sourceX;
  const sourceCropHeight =
    Math.max(0, Math.min(1, crop.y + crop.height)) * sourceHeight - sourceY;
  if (sourceCropWidth < 2 || sourceCropHeight < 2) {
    throw new Error("The selected crop is too small to export.");
  }

  const outputWidth = Math.max(2, Math.floor(sourceCropWidth / 2) * 2);
  const outputHeight = Math.max(2, Math.floor(sourceCropHeight / 2) * 2);
  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("A canvas could not be created to crop the video.");
  }

  const drawCroppedFrame = () => {
    context.drawImage(
      video,
      sourceX,
      sourceY,
      sourceCropWidth,
      sourceCropHeight,
      0,
      0,
      outputWidth,
      outputHeight,
    );
  };
  drawCroppedFrame();

  const captureStream = video.captureStream as () => MediaStream;
  const sourceStream = captureStream.call(video);
  let canvasStream: MediaStream;
  try {
    canvasStream = canvas.captureStream(30);
  } catch (error) {
    sourceStream.getTracks().forEach((track) => track.stop());
    throw error;
  }
  const stream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...sourceStream.getAudioTracks(),
  ]);
  const mimeType = [
    "video/mp4;codecs=avc1.42E01E",
    "video/webm;codecs=vp8",
    "video/webm;codecs=vp9",
    "video/webm",
  ].find(
    (type) =>
      MediaRecorder.isTypeSupported(type) && video.canPlayType(type) !== "",
  );

  if (!mimeType) {
    stream.getTracks().forEach((track) => track.stop());
    sourceStream.getTracks().forEach((track) => track.stop());
    throw new Error("This browser cannot create a playable edited video.");
  }

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    sourceStream.getTracks().forEach((track) => track.stop());
    throw error;
  }

  const chunks: Blob[] = [];
  return new Promise<Blob>((resolve, reject) => {
    let settled = false;
    let endCheckFrame: number | null = null;
    let drawFrame: number | null = null;
    const cleanup = () => {
      video.removeEventListener("playing", startRecording);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("ended", stopRecording);
      video.removeEventListener("error", onVideoError);
      if (endCheckFrame !== null) {
        cancelAnimationFrame(endCheckFrame);
      }
      if (drawFrame !== null) {
        cancelAnimationFrame(drawFrame);
      }
      stream.getTracks().forEach((track) => track.stop());
      sourceStream.getTracks().forEach((track) => track.stop());
    };
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      video.pause();
      if (recorder.state !== "inactive") recorder.stop();
      cleanup();
      reject(error);
    };
    const stopRecording = () => {
      video.pause();
      if (recorder.state !== "inactive") recorder.stop();
    };
    const checkClipEnd = () => {
      if (video.currentTime >= end) {
        stopRecording();
      } else {
        endCheckFrame = requestAnimationFrame(checkClipEnd);
      }
    };
    const renderFrame = () => {
      if (recorder.state === "recording") drawCroppedFrame();
      if (recorder.state === "recording") {
        drawFrame = requestAnimationFrame(renderFrame);
      }
    };
    const onTimeUpdate = () => {
      if (video.currentTime >= end) stopRecording();
    };
    const onVideoError = () => {
      fail(new Error("The video could not be read while exporting."));
    };
    const startRecording = () => {
      try {
        recorder.start();
        drawFrame = requestAnimationFrame(renderFrame);
        checkClipEnd();
      } catch (error) {
        fail(
          error instanceof Error
            ? error
            : new Error("The edited video could not be started."),
        );
      }
    };

    video.addEventListener("playing", startRecording, { once: true });
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("ended", stopRecording, { once: true });
    video.addEventListener("error", onVideoError, { once: true });
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    });
    recorder.addEventListener(
      "error",
      () => {
        fail(new Error("The edited video could not be recorded."));
      },
      { once: true },
    );
    recorder.addEventListener(
      "stop",
      () => {
        if (settled) return;
        settled = true;
        cleanup();
        if (chunks.length === 0) {
          reject(new Error("The selected video section could not be exported."));
          return;
        }
        resolve(new Blob(chunks, { type: recorder.mimeType || "video/webm" }));
      },
      { once: true },
    );

    try {
      void video.play().catch(() => {
        fail(new Error("Playback failed while creating the edited video."));
      });
    } catch (error) {
      fail(
        error instanceof Error
          ? error
          : new Error("The edited video could not be started."),
      );
    }
  });
}
