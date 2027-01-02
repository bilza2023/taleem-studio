import { json } from '@sveltejs/kit';
import { request as dispatch } from './dispatcher.js';
import { tokensFrom, errorResponse } from './http.js';
import { fail } from './access.js';

const uploadFields = {
  uploadAudio: 'audioBytes',
  uploadImage: 'imageBytes',
  updateImage: 'imageBytes'
};

async function readRequest(request) {
  const contentType = request.headers.get('content-type') ?? '';

  if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
    try {
      return await request.json();
    } catch {
      fail(400, 'Invalid JSON request');
    }
  }

  const form = await request.formData();
  const module = form.get('module');
  const method = form.get('method');

  if (!['teacher.workspace', 'super.workspace'].includes(module) ||
      !Object.hasOwn(uploadFields, method))
    fail(400, 'File upload not supported');

  let data;

  try {
    data = JSON.parse(form.get('data') ?? '{}');
  } catch {
    fail(400, 'Invalid upload data');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data))
    fail(400, 'Invalid input');

  const files = form.getAll('file');
  const file = files[0];

  if (files.length !== 1 || typeof file?.arrayBuffer !== 'function')
    fail(400, 'Exactly one file is required');

  data[uploadFields[method]] = new Uint8Array(await file.arrayBuffer());

  return { module, method, data };
}

export async function POST({ request }) {
  try {
    const payload = await readRequest(request);

    if (!payload || typeof payload !== 'object' || Array.isArray(payload))
      fail(400, 'Invalid request');

    const result = await dispatch({
      ...payload,
      ...tokensFrom(request)
    });

    return json(result ?? null);
  } catch (err) {
    return errorResponse(err);
  }
}