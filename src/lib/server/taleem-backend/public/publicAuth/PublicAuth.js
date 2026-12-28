import db from "../../../db.js";
import { fail } from "../../../system/fail.js";
import {
  hashPassword, checkPassword, makeUserToken, makeAdminToken
} from "../../../system/auth.js";

const str = value => typeof value === "string" ? value.trim() : "";
const profile = { id: true, email: true, name: true, createdAt: true };

export const PublicAuth = {
  async register(input = {}) {
    const email = str(input.email);
    const password = input.password;
    const name = str(input.name) || null;

    if (!email || !email.includes("@")) fail(400, "A valid email is required.");
    if (typeof password !== "string" || password.length < 6)
      fail(400, "Password must be at least 6 characters.");

    try {
      return await db.user.create({
        data: { email, password: await hashPassword(password), name },
        select: profile
      });
    } catch (err) {
      if (err.code === "P2002") fail(409, "Email already registered.");
      throw err;
    }
  },

  async login(input = {}) {
    const email = str(input.email);
    const password = input.password;

    if (!email || typeof password !== "string" || !password)
      fail(400, "Email and password are required.");

    const user = await db.user.findUnique({ where: { email } });

    if (!user || !(await checkPassword(password, user.password)))
      fail(401, "Invalid email or password.");

    return makeUserToken(user);
  },

  async adminLogin(input = {}) {
    const email = str(input.email);
    const password = input.password;

    if (!email || typeof password !== "string" || !password)
      fail(400, "Email and password are required.");

    const admin = await db.admin.findUnique({ where: { email } });

    if (!admin || !admin.isActive || !(await checkPassword(password, admin.password)))
      fail(401, "Invalid email or password.");

    return makeAdminToken(admin);
  }
};