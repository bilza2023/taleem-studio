
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SERVER = 'taleem';
const REMOTE = '/root/taleem-server';
const BACKUP = path.resolve(__dirname, '../bk-up');

const folders = ['prisma', 'content'];

fs.mkdirSync(BACKUP, { recursive: true });

console.log('\n================================');
console.log('       TALEEM SERVER BACKUP');
console.log('================================');

for (const folder of folders) {
  const source = `${SERVER}:${REMOTE}/${folder}/`;
  const destination = path.join(BACKUP, folder) + '/';

  fs.mkdirSync(destination, { recursive: true });

  console.log(`\nBacking up ${folder}...`);

  const result = spawnSync('rsync', [
    '-avz',
    '--partial',
    '--human-readable',
    '--progress',
    source,
    destination
  ], { stdio: 'inherit' });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`Backup failed: ${folder}`);
    process.exit(result.status || 1);
  }

  console.log(`${folder} completed.`);
}

console.log('\n================================');
console.log('       BACKUP COMPLETED!');
console.log(`       ${BACKUP}`);
console.log('================================\n');
