// Lint nhẹ: kiểm tra cú pháp toàn bộ file .js của backend + narration-service.
// Không cần ESLint để CI chạy nhanh; lỗi cú pháp/import hỏng đều bị chặn.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const targets = ['backend/src', 'backend/scripts', 'backend/test', 'narration-service/src'];

const walk = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.js') || entry.endsWith('.mjs')) out.push(full);
  }
  return out;
};

const files = targets.flatMap((t) => {
  const dir = path.join(root, t);
  try { return walk(dir); } catch { return []; }
});

let failed = 0;
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failed++;
    console.error(`✗ ${path.relative(root, file)}`);
    console.error(String(error.stderr || error.message).trim());
  }
}

if (failed) {
  console.error(`\nLint thất bại: ${failed}/${files.length} file lỗi cú pháp.`);
  process.exit(1);
}
console.log(`Lint OK: ${files.length} file JavaScript hợp lệ.`);
