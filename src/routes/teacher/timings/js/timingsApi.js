import { send } from "$lib/send";
import { config } from "$lib/config.js";

const audios = (method, data = {}) =>
  send("teacher.assignedAudios", method, data);

const versions = (method, data = {}) =>
  send("teacher.versions", method, data);

const retimings = (method, data = {}) =>
  send("teacher.assignedRetimings", method, data);

function recordingFilename(blob) {
  const type = blob.type.toLowerCase();

  if (type.includes("ogg")) return "recording.ogg";
  if (type.includes("mp4")) return "recording.m4a";
  if (type.includes("wav")) return "recording.wav";
  if (type.includes("mpeg")) return "recording.mp3";

  return "recording.webm";
}

async function uploadVersion({ deckId, title, blob, timings = null }) {
  if (!blob?.size) throw new Error("No recording available.");

  const form = new FormData();

  form.append("module", "teacher.versions");
  form.append("method", "uploadVersion");

  form.append("data", JSON.stringify({
    deckId,
    title: title?.trim() || "Audio Recording",
    timings
  }));

  form.append("file", blob, recordingFilename(blob));

  const headers = {};

  const adminToken = localStorage.getItem("taleem-admin-token");
  const userToken = localStorage.getItem("taleem-token");

  if (adminToken) headers["X-Admin-Token"] = adminToken;
  if (userToken) headers["X-User-Token"] = userToken;

  const base = (config.basePath ?? "").replace(/\/$/, "");

  const response = await fetch(`${base}/api/upload`, {
    method: "POST",
    headers,
    body: form
  });

  const result = await response.json();

  if (!response.ok)
    throw new Error(result?.error || "Version upload failed.");

  return result;
}

export const TimingsApi = {
  getAssignedAudio: deckId => audios("get", { deckId }),

  getVersions: deckId => audios("getVersions", { deckId }),

  getTimingShell: deckId => versions("getTimingShell", { deckId }),

  getVersion: audioId => versions("get", { audioId }),

  getAssignedRetimings: () => retimings("list"),

  getAssignedRetiming: audioId => retimings("get", { audioId }),

  saveTimings: (audioId, timings) =>
    retimings("saveTimings", { audioId, timings }),

  previewVersion: audioId =>
    versions("previewVersion", { audioId }),

  uploadVersion
};

export async function loadAudioStudio(deckId) {
  const [item, recordings, assignments, timingResult] = await Promise.all([
    TimingsApi.getAssignedAudio(deckId),
    TimingsApi.getVersions(deckId),
    TimingsApi.getAssignedRetimings(),

    TimingsApi.getTimingShell(deckId)
      .then(value => ({ value, error:"" }))
      .catch(err => ({ value:null, error:err.message }))
  ]);

  if (!item) throw new Error("Audio assignment unavailable.");

  return {
    item,

    versions: (recordings ?? []).map(version => ({
      ...version,
      isPrimary:version.slug === item.primaryAudioSlug
    })),

    retimingIds: (assignments ?? []).map(version => version.slug),

    template: timingResult.value,
    templateError: timingResult.error
  };
}

export async function loadRetimingStudio(audioId) {
  const version = await TimingsApi.getAssignedRetiming(audioId);

  if (!version?.library)
    throw new Error("Retiming assignment unavailable.");

  let template = version.timings ?? null;
  let templateError = "";

  if (!template) {
    try {
      template = await TimingsApi.getTimingShell(version.librarySlug);
    } catch (err) {
      templateError = err.message;
    }
  }

  return {
    item:version.library,
    versions:[version],
    retimingIds:[version.slug],
    template,
    templateError
  };
}