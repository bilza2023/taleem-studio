import { db } from '../src/lib/server/db.js';
import { hashPassword } from '../src/lib/server/auth.js';

const email = '';
const password = '';

const admin = await db.admin.create({
  data: {
    email,
    password: await hashPassword(password),
    accountType: 'SUPER'
  }
});

console.log('Super created:', admin.email);
await db.$disconnect();