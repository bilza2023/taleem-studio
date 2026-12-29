import { json } from "@sveltejs/kit";
import { File } from "node:buffer";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { join, extname } from "node:path";
import { tmpdir } from "node:os";

import { request as dispatch } from "$lib/server/dispatcher.js";
import { guard, tokensFrom, errorResponse } from "$lib/server/http.js";
import { fail } from "$lib/server/access.js";
import { saveUpload, deleteUploaded } from "$lib/server/files/assetFiles.js";
import { encodeOpus, archiveRaw } from "$lib/server/files/audioFiles.js";

import * as image from "$lib/server/modules/image.js";
import * as audio from "$lib/server/modules/audio.js";

const MODULES = { image, audio };

function tagsFrom(form) {
  try {
    const v = JSON.parse(form.get("tags") || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

async function uploadVersion(request, form) {
  const module = form.get("module");
  const method = form.get("method");

  if (module !== "teacher.versions" || method !== "uploadVersion") {
    return json({ error: "Unsupported upload method." }, { status: 400 });
  }

  let data;

  try {
    data = JSON.parse(form.get("data") || "{}");
  } catch {
    return json({ error: "Invalid upload data." }, { status: 400 });
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return json({ error: "Invalid upload data." }, { status: 400 });
  }

  const files = form.getAll("file");
  const file = files[0];

  if (files.length !== 1 || typeof file?.arrayBuffer !== "function" || !file.size) {
    return json({ error: "A recording file is required." }, { status: 400 });
  }

  const tokens = tokensFrom(request);

  // Verify the assignment before processing audio.
  const assignment = await dispatch({
    module: "teacher.assignedAudios",
    method: "get",
    data: { deckId: data.deckId },
    ...tokens
  });

  if (!assignment) {
    return json({ error: "Audio assignment not found." }, { status: 403 });
  }

  const extension = extname(file.name).slice(1).toLowerCase();
  const rawExt = /^[a-z0-9]{1,8}$/.test(extension) ? extension : "webm";

  const directory = await mkdtemp(join(tmpdir(), "taleem-recording-"));
  const rawPath = join(directory, `recording.${rawExt}`);
  const opusPath = join(directory, "recording.opus");

  try {
    // Existing audio processing pipeline.
    await writeFile(rawPath, Buffer.from(await file.arrayBuffer()));
    encodeOpus(rawPath, opusPath);

    const processedFile = new File(
      [await readFile(opusPath)],
      "recording.opus",
      { type: "audio/ogg;codecs=opus" }
    );

    // Existing Version operation.
    const result = await dispatch({
      module,
      method,
      data: { ...data, file: processedFile },
      ...tokens
    });

    // Archive the original recording after successful Version creation.
    const archiveSlug = result?.slug ?? result?.version?.slug ?? data.deckId;

    if (typeof archiveSlug === "string" && /^[a-zA-Z0-9._-]+$/.test(archiveSlug)) {
      try {
        archiveRaw(rawPath, archiveSlug, rawExt);
      } catch (err) {
        console.error("Raw recording archive failed:", err);
      }
    }

    return json(result ?? null);

  } finally {
    await rm(directory, { recursive: true, force: true }).catch(console.error);
  }
}

export async function POST({ request }) {
  try {
    const form = await request.formData();

    // Version upload.
    if (form.has("module") || form.has("method")) {
      return await uploadVersion(request, form);
    }

    // Existing media upload.
    await guard(request, { access: "admin" });

    const type = form.get("type");
    if (!MODULES[type]) fail(400, "Upload type must be image or audio.");

    const slug = await saveUpload(type, form.get("file"));

    try {
      const row = await MODULES[type].create({
        slug,
        title: form.get("title") || slug,
        tags: tagsFrom(form)
      });

      return json(row, { status: 201 });
    } catch (err) {
      await deleteUploaded(type, slug);
      throw err;
    }

  } catch (err) {
    return errorResponse(err);
  }
}