// Kiểm tra nhanh frontend trước khi build: cú pháp JSX + import tương đối có tồn tại.
// Dùng @babel/parser (đi kèm Expo) nên không cần thêm dependency.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const targets = ['app', 'src'];
const exts = ['', '.js', '.jsx', '.json', '.ts', '.tsx'];
const extList = ['.js', '.jsx', '.json', '.ts', '.tsx'];

const walk = (dir) => {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else if (/\.(js|jsx)$/.test(entry)) out.push(full);
  }
  return out;
};

let parser;
try {
  // eslint-disable-next-line global-require, import/no-extraneous-dependencies
  parser = require('@babel/parser');
} catch {
  console.error('Thiếu @babel/parser. Chạy: npm install');
  process.exit(1);
}

const files = targets.flatMap((t) => walk(path.join(root, t)));
const problems = [];
const imports = [];

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  let ast;
  try {
    ast = parser.parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator', 'dynamicImport'],
    });
  } catch (error) {
    problems.push(`✗ ${rel}: ${error.message}`);
    continue;
  }
  for (const node of ast.program.body) {
    if (node.type !== 'ImportDeclaration') continue;
    const spec = node.source.value;
    if (spec.startsWith('.')) imports.push({ file, rel, spec });
  }
}

const resolveRelative = (file, spec) => {
  const base = path.resolve(path.dirname(file), spec);
  for (const ext of exts) {
    const candidate = base + ext;
    if (ext === '' && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      for (const e of extList) if (fs.existsSync(path.join(candidate, `index${e}`))) return true;
      continue;
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return true;
  }
  return false;
};

const missing = [];
for (const item of imports) {
  if (!resolveRelative(item.file, item.spec)) missing.push(`✗ ${item.rel}: không tìm thấy "${item.spec}"`);
}

// Kiểm tra gói ngoài có trong node_modules (bắt lỗi quên cài dependency)
const externals = new Set();
for (const item of imports) {
  if (!item.spec.startsWith('.')) externals.add(item.spec.split('/').slice(0, item.spec.startsWith('@') ? 2 : 1).join('/'));
}
const missingPkgs = [...externals].filter((name) => !fs.existsSync(path.join(root, 'node_modules', name)));

// JSON cấu hình phải hợp lệ
for (const json of ['app.json', 'package.json']) {
  try { JSON.parse(fs.readFileSync(path.join(root, json), 'utf8')); }
  catch (error) { problems.push(`✗ ${json}: ${error.message}`); }
}

// Deep link scheme phải khớp cấu hình app (linhung://poi/<id>)
try {
  const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  if (!app.expo || !app.expo.scheme) problems.push('✗ app.json: thiếu expo.scheme (deep link cần scheme)');
  const plugins = JSON.stringify(app.expo.plugins || []);
  if (!plugins.includes('expo-location')) problems.push('✗ app.json: thiếu plugin expo-location');
  if (!plugins.includes('expo-task-manager')) problems.push('✗ app.json: thiếu plugin expo-task-manager (theo dõi nền)');
} catch { /* đã báo ở trên */ }

const all = [...problems, ...missing, ...missingPkgs.map((p) => `✗ Thiếu gói trong node_modules: ${p}`)];
if (all.length) {
  all.forEach((line) => console.error(line));
  console.error(`\nKiểm tra thất bại: ${all.length} lỗi trên ${files.length} file.`);
  process.exit(1);
}
console.log(`Frontend OK: ${files.length} file JSX hợp lệ, ${imports.length} import tương đối đều tồn tại.`);
