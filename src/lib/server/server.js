import { json } from "@sveltejs/kit";
import { request as dispatch } from "./dispatcher.js";
import { tokensFrom, errorResponse } from "./http.js";
import { fail } from "./system/fail.js";

const uploadRoutes = new Set([
  "super.media.uploadImage",
  "teacher.versions.uploadVersion",
  "teacher.assignedAudios.createVersion"
]);

async function readRequest(request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    try {
      return await request.json();
    } catch {
      fail(400, "Invalid JSON request.");
    }
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    fail(400, "Invalid multipart request.");
  }

  const module = form.get("module");
  const method = form.get("method");
  const route = `${module}.${method}`;

  if (!uploadRoutes.has(route))
    fail(400, "This method does not accept file uploads.");

  let data;
  try {
    data = JSON.parse(form.get("data") ?? "{}");
  } catch {
    fail(400, "Invalid upload data.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data))
    fail(400, "Upload data must be an object.");

  const files = form.getAll("file");
  const file = files[0];

  if (files.length !== 1 || typeof file?.arrayBuffer !== "function")
    fail(400, "Exactly one file is required.");

  if (route === "teacher.assignedAudios.createVersion") {
    data = { ...data, audio: { ...data.audio, file } };
  } else {
    data = { ...data, file };
  }

  return { module, method, data };
}

export async function POST({ request }) {
  try {
    const payload = await readRequest(request);

    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      fail(400, "Invalid request.");

    const { module, method, data } = payload;

    const result = await dispatch({
      module, method, data,
      ...tokensFrom(request)
    });

    return json(result ?? null);
  } catch (err) {
    return errorResponse(err);
  }
}
