

// src/lib/server/models/student/account.js
// Student account and identity operations.

import { db } from "../../db.js";
import { fail,hashPassword, checkPassword, makeUserToken } from "../../system";


function clean(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

// Register student
export async function register(input) {
  const email = str(input.email);
  const password = typeof input.password === "string" ? input.password : "";
  const name = str(input.name) || null;

  if (!email || !email.includes("@")) fail(400, "A valid email is required.");
  if (password.length < 6) fail(400, "Password must be at least 6 characters.");

  try {
    const user = await db.user.create({
      data: { email, password: await hashPassword(password), name }
    });
    return clean(user);
  } catch (err) {
    if (err.code === "P2002") fail(409, "This email is already registered.");
    throw err;
  }
}

// Student login
export async function login(input) {
  const email = str(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || !password) fail(400, "Email and password are required.");

  const user = await db.user.findUnique({ where: { email } });
  const ok = user ? await checkPassword(password, user.password) : false;

  if (!ok) fail(401, "Invalid email or password.");

  return makeUserToken(user);
}

// Current student account
export async function me(input, ctx) {
  return ctx.user;
}
