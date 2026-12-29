import { extname, join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";

import { encodeOpus } from "./audioFiles.js";

const supported = [".mp3", ".wav", ".opus", ".ogg"];
const convert = [".webm", ".m4a", ".mp4"];

export async function prepareVersionAudio(file) {
  const extension = extname(file.name).toLowerCase();

  if (!supported.includes(extension) && !convert.includes(extension))
    throw new Error("Unsupported Audio format");

  const buffer = Buffer.from(await file.arrayBuffer());

  if (!buffer.length) throw new Error("Empty Audio file");

  if (supported.includes(extension))
    return { buffer, extension };

  const directory = await mkdtemp(join(tmpdir(), "taleem-recording-"));
  const input = join(directory, `recording${extension}`);
  const output = join(directory, "recording.opus");

  try {
    await writeFile(input, buffer);

    encodeOpus(input, output);

    return {
      buffer:await readFile(output),
      extension:".opus"
    };

  } finally {
    await rm(directory, { recursive:true, force:true });
  }
}