import { PublicAuth } from "./publicAuth/PublicAuth.js";
import { PublicSyllabus } from "./publicSyllabus/PublicSyllabus.js";
import { PublicLibrary } from "./publicLibrary/PublicLibrary.js";
import { PublicMedia } from "./publicMedia/PublicMedia.js";

export const Public = {
  Auth: PublicAuth,
  Syllabus: PublicSyllabus,
  Library: PublicLibrary,
  Media: PublicMedia
};