import 'dotenv/config';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { db } from './db.js';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET is not set');

// Tokens
export const signToken = payload => jwt.sign(payload, secret, { expiresIn: '180d' });
export const verifyToken = token => jwt.verify(token, secret);

export const makeAdminToken = admin => signToken({ email: admin.email, type: 'admin' });
export const makeUserToken = user => signToken({ id: user.id, type: 'user' });

// Passwords
export const hashPassword = plain => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

// Sign in: Super and Teacher
export async function adminLogin({ email, password } = {}) {
  if (typeof email !== 'string' || typeof password !== 'string')
    throw Object.assign(new Error('Invalid credentials'), { status: 400 });

  const admin = await db.admin.findUnique({
    where: { email: email.trim() }
  });

  if (!admin?.isActive ||
      !['SUPER', 'TEACHER'].includes(admin.accountType) ||
      !(await checkPassword(password, admin.password)))
    throw Object.assign(new Error('Invalid email or password'), { status: 401 });

  return makeAdminToken(admin);
}