export interface RecentVideo {
  id: string;
  name: string;
  size: number;
  uploadedAt: number;
}

interface StoredVideoLike {
  size: number;
  type: string;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

const RECENT_VIDEOS_STORAGE_KEY = "hoopcorrector.recentUploads";
const RECENT_VIDEOS_DATABASE = "hoopcorrector-recent-uploads";
const RECENT_VIDEOS_STORE = "videos";
const recentVideoCache = new Map<string, Blob>();

function isStoredVideoLike(value: unknown): value is StoredVideoLike {
  if (typeof value !== "object" || value === null) return false;

  const video = value as Record<string, unknown>;
  return (
    typeof video.size === "number" &&
    Number.isFinite(video.size) &&
    typeof video.type === "string" &&
    typeof video.arrayBuffer === "function"
  );
}

function isRecentVideo(value: unknown): value is RecentVideo {
  if (typeof value !== "object" || value === null) return false;

  const video = value as Record<string, unknown>;
  return (
    typeof video.id === "string" &&
    typeof video.name === "string" &&
    typeof video.size === "number" &&
    Number.isFinite(video.size) &&
    typeof video.uploadedAt === "number" &&
    Number.isFinite(video.uploadedAt)
  );
}

export function readRecentVideos(): RecentVideo[] {
  try {
    const savedVideos = window.localStorage.getItem(RECENT_VIDEOS_STORAGE_KEY);
    if (!savedVideos) return [];

    const parsed: unknown = JSON.parse(savedVideos);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isRecentVideo).slice(0, 5);
  } catch (error) {
    console.error("Unable to read recent uploads from localStorage:", error);
    return [];
  }
}

function openRecentVideosDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.reject(new Error("IndexedDB is unavailable."));
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(RECENT_VIDEOS_DATABASE, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(RECENT_VIDEOS_STORE)) {
        database.createObjectStore(RECENT_VIDEOS_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Unable to open video storage."));
    request.onblocked = () =>
      reject(new Error("Video storage is blocked by another tab."));
  });
}

async function requestPersistentStorage(): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return;

  try {
    const isPersistent = await navigator.storage.persist();
    if (!isPersistent) {
      console.warn(
        "The browser may clear recent-upload data when storage is under pressure.",
      );
    }
  } catch (error) {
    console.warn("Unable to request persistent storage for recent uploads:", error);
  }
}

export async function saveRecentVideo(
  video: RecentVideo,
  file: File,
  recentVideos: RecentVideo[],
): Promise<void> {
  const savedVideo = file.slice(0, file.size, file.type);
  await requestPersistentStorage();
  const database = await openRecentVideosDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      RECENT_VIDEOS_STORE,
      "readwrite",
    );
    const store = transaction.objectStore(RECENT_VIDEOS_STORE);
    store.put(savedVideo, video.id);

    const savedKeys = store.getAllKeys();
    savedKeys.onsuccess = () => {
      const retainedIds = new Set(recentVideos.map((item) => item.id));
      for (const key of savedKeys.result) {
        if (typeof key === "string" && !retainedIds.has(key)) {
          store.delete(key);
        }
      }
    };

    transaction.oncomplete = () => {
      database.close();
      try {
        window.localStorage.setItem(
          RECENT_VIDEOS_STORAGE_KEY,
          JSON.stringify(recentVideos),
        );
        recentVideoCache.set(video.id, file);
        const retainedIds = new Set(recentVideos.map((item) => item.id));
        for (const id of recentVideoCache.keys()) {
          if (!retainedIds.has(id)) recentVideoCache.delete(id);
        }
        resolve();
      } catch (error) {
        reject(error);
      }
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Unable to save video data."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Saving video data was aborted."));
    };
  });
}

export async function updateRecentVideoBlob(
  id: string,
  blob: Blob,
): Promise<void> {
  const recentVideos = readRecentVideos();
  const recentVideo = recentVideos.find((video) => video.id === id);
  if (!recentVideo) {
    throw new Error("The edited video is no longer in recent uploads.");
  }

  const updatedVideos = recentVideos.map((video) =>
    video.id === id ? { ...video, size: blob.size } : video,
  );
  const database = await openRecentVideosDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      RECENT_VIDEOS_STORE,
      "readwrite",
    );
    transaction.objectStore(RECENT_VIDEOS_STORE).put(blob, id);
    transaction.oncomplete = () => {
      database.close();
      recentVideoCache.set(id, blob);
      try {
        window.localStorage.setItem(
          RECENT_VIDEOS_STORAGE_KEY,
          JSON.stringify(updatedVideos),
        );
        resolve();
      } catch (error) {
        reject(error);
      }
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Unable to save edited video."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Saving the edited video was aborted."));
    };
  });
}

export async function loadRecentVideo(id: string): Promise<Blob | null> {
  const cachedVideo = recentVideoCache.get(id);
  if (cachedVideo) return cachedVideo;

  const database = await openRecentVideosDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      RECENT_VIDEOS_STORE,
      "readonly",
    );
    const request = transaction.objectStore(RECENT_VIDEOS_STORE).get(id);
    let savedVideo: unknown;

    request.onsuccess = () => {
      savedVideo = request.result;
    };
    transaction.oncomplete = () => {
      database.close();
      if (savedVideo instanceof Blob) {
        resolve(savedVideo);
        return;
      }
      if (isStoredVideoLike(savedVideo)) {
        const video = savedVideo;
        void video
          .arrayBuffer()
          .then((buffer) => resolve(new Blob([buffer], { type: video.type })))
          .catch(reject);
        return;
      }
      resolve(null);
    };
    request.onerror = () => {
      database.close();
      reject(request.error ?? new Error("Unable to load saved video."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Loading saved video was aborted."));
    };
  });
}

export async function removeRecentVideo(
  id: string,
  recentVideos: RecentVideo[],
): Promise<void> {
  window.localStorage.setItem(
    RECENT_VIDEOS_STORAGE_KEY,
    JSON.stringify(recentVideos),
  );
  recentVideoCache.delete(id);

  const database = await openRecentVideosDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      RECENT_VIDEOS_STORE,
      "readwrite",
    );
    transaction.objectStore(RECENT_VIDEOS_STORE).delete(id);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Unable to remove saved video."));
    };
    transaction.onabort = () => {
      database.close();
      reject(
        transaction.error ?? new Error("Removing saved video was aborted."),
      );
    };
  });
}
