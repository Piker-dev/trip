import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'snapshot');
fs.mkdirSync(OUT_DIR, { recursive: true });

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version || '1.0.6';

const INCLUDE_FILES = [
  '.gitignore',
  '.github/workflows/deploy.yml',
  'package.json',
  'index.html',
  'vite.config.ts',
  'tailwind.config.js',
  'tsconfig.json',
  'tsconfig.node.json',
  'postcss.config.js',
  'public/icon.svg',
  'public/favicon.svg',
  'scripts/generate-icons.mjs'
];

const INCLUDE_DIRS = ['src'];

function walk(dir, list = []) {
  const fullDir = path.join(ROOT, dir);
  if (!fs.existsSync(fullDir)) return list;
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walk(rel, list);
    } else if (/\.(ts|tsx|css|js|mjs|json|svg|yml)$/.test(entry.name)) {
      list.push(rel);
    }
  }
  return list;
}

const files = [
  ...INCLUDE_FILES.filter((f) => fs.existsSync(path.join(ROOT, f))),
  ...INCLUDE_DIRS.flatMap((d) => walk(d))
];

const snapshotMap = {};
for (const rel of files) {
  snapshotMap[rel] = fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

const script = `#!/usr/bin/env node
/*
 * snapshot-${version}.mjs — Полный снимок и офлайн-бэкап PWA «В дорогу» (v${version})
 * Сгенерировано автоматически: ${new Date().toISOString()}
 * Файлов в снимке: ${files.length}
 *
 * ИНСТРУКЦИЯ ДЛЯ ЧЕЛОВЕКА И LLM:
 * 1. Как контекст для LLM (Qwen / Gemini): прикрепите этот файл вместе с PROJECT_PASSPORT-${version}.md.
 * 2. ПРАВИЛО ДЛЯ LLM ПРИ ГЕНЕРАЦИИ ПАТЧЕЙ (update-1.0.X.mjs):
 *    Каждый новый скрипт обновления update-1.0.X.mjs ОБЯЗАН программно обновлять корневой файл
 *    PROJECT_PASSPORT.md (добавлять краткий список изменений новой версии в раздел «Журнал версий»
 *    и обновлять номер текущей версии), чтобы документация всегда оставалась актуальной перед запуском node snapshot.mjs.
 * 3. Как офлайн-бэкап с нуля: положите в пустую папку и выполните:
 *      node snapshot-${version}.mjs
 *      npm install
 *      npm run build
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FILES = ${JSON.stringify(snapshotMap, null, 2)};

const ROOT = process.cwd();
console.log('\\nРазвёртывание снимка PWA «В дорогу» v${version}...\\n');

let count = 0;
for (const [rel, content] of Object.entries(FILES)) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  count++;
  console.log('  + ' + rel);
}

const genIcons = path.join(ROOT, 'scripts', 'generate-icons.mjs');
if (fs.existsSync(genIcons)) {
  console.log('\\nГенерация PNG-иконок...');
  await import(pathToFileURL(genIcons).href);
}

console.log(\`\\n✓ Готово! Восстановлено файлов: \${count}. Дальше выполните: npm install && npm run build\\n\`);
`;

const outScript = path.join(OUT_DIR, `snapshot-${version}.mjs`);
fs.writeFileSync(outScript, script, 'utf8');

const masterPassport = path.join(ROOT, 'PROJECT_PASSPORT.md');
const outPassport = path.join(OUT_DIR, `PROJECT_PASSPORT-${version}.md`);

if (fs.existsSync(masterPassport)) {
  let md = fs.readFileSync(masterPassport, 'utf8');
  md = md
    .replace(/\*\*Текущая стабильная версия:\*\*\s*`[^`]+`/, `**Текущая стабильная версия:** \`${version}\``)
    .replace(/snapshot-\d+\.\d+\.\d+\.mjs/g, `snapshot-${version}.mjs`)
    .replace(/PROJECT_PASSPORT-\d+\.\d+\.\d+\.md/g, `PROJECT_PASSPORT-${version}.md`);
  fs.writeFileSync(outPassport, md, 'utf8');
  console.log(`✓ Паспорт сохранён: snapshot/PROJECT_PASSPORT-${version}.md`);
} else {
  console.log('! Файл PROJECT_PASSPORT.md в корне проекта не найден.');
}

console.log(`✓ Снимок-бэкап сохранён: snapshot/snapshot-${version}.mjs (${files.length} файлов)`);
