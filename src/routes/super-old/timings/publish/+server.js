
// import { json, error } from "@sveltejs/kit";
// import { writeFileSync, existsSync, unlinkSync } from "fs";
// import { join } from "path";
// import { tmpdir } from "os";
// import { db } from "$lib/server/db.js";
// import { from } from "$lib/server/access.js";
// import { guard, errorResponse } from "$lib/server/http.js";
// import { AUDIO_DIR, encodeOpus, archiveRaw, fileSizeMb } from "$lib/server/files/audioFiles.js";

// const SLUG_RX = /^[a-zA-Z0-9._-]+$/;

// async function authorize(request, slug) {
//   if (!SLUG_RX.test(slug)) throw error(400, "Invalid slug");
//   await guard(request, { access: "teacher", course: from.library }, { slug });
//   const lesson = await db.library.findUnique({ where: { slug }, select: { type: true } });
//   if (!lesson) throw error(404, `No lesson "${slug}"`);
//   if (lesson.type !== "PLAYER") throw error(400, `"${slug}" is not a Player`);
// }

// export async function GET({ request, url }) {
//   const slug = url.searchParams.get("slug") ?? "";
//   try {
//     await authorize(request, slug);
//     return json({ exists: existsSync(join(AUDIO_DIR, `${slug}.opus`)), audio: `${slug}.opus` });
//   } catch (err) {
//     return errorResponse(err);
//   }
// }

// export async function POST({ request }) {
//   let form;
//   try {
//     form = await request.formData();
//   } catch {
//     return json({ error: "Expected multipart form data" }, { status: 400 });
//   }

//   const slug = String(form.get("slug") ?? "");
//   const file = form.get("audio");

//   try {
//     await authorize(request, slug);
//   } catch (err) {
//     return errorResponse(err);
//   }

//   if (!file || typeof file === "string" || !file.size) {
//     return json({ error: "No audio file received" }, { status: 400 });
//   }

//   const name = `${slug}.opus`;
//   const out = join(AUDIO_DIR, name);

//   if (existsSync(out)) {
//     return json({ error: `${name} already exists. Manage existing audio in the Audio Manager.` }, { status: 409 });
//   }

//   const tmp = join(tmpdir(), `${slug}-${Date.now()}.webm`);
//   try {
//     writeFileSync(tmp, Buffer.from(await file.arrayBuffer()));

//     if (existsSync(out)) {
//       return json({ error: `${name} already exists.` }, { status: 409 });
//     }

//     encodeOpus(tmp, out);
//     archiveRaw(tmp, slug);

//     const existing = await db.audio.findUnique({ where: { slug: name } });
//     if (!existing) await db.audio.create({ data: { slug: name, title: name } });

//     return json({ ok: true, audio: name, sizeMb: fileSizeMb(out), created: !existing });
//   } catch (err) {
//     console.error(err);
//     return json({ error: err.message }, { status: 500 });
//   } finally {
//     if (existsSync(tmp)) unlinkSync(tmp);
//   }
// }
