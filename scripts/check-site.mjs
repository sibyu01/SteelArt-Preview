import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawnSync } from 'node:child_process';

const required = [
  'index.html', 'admin.html', 'app.js', 'admin.js', 'site.css',
  'src/pages/home/home.css', 'src/pages/catalog/catalog.css', 'src/pages/admin/admin.css',
  'src/shared/tokens.css', 'src/data/products.js', 'src/services/cart.js', 'src/README.md', 'ARCHITECTURE.md'
];
const failures = [];
for (const file of required) {
  try { await access(file, constants.R_OK); }
  catch { failures.push(`Eksik zorunlu dosya: ${file}`); }
}
for (const file of ['app.js', 'admin.js', 'preview-data.js', 'src/data/products.js', 'src/services/cart.js']) {
  try {
    await access(file, constants.R_OK);
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) failures.push(`JavaScript sözdizimi hatası: ${file}\n${result.stderr}`);
  } catch (error) {
    if (file === 'preview-data.js' || file === 'data.js') continue;
    failures.push(`JavaScript kontrol edilemedi: ${file} (${error.message})`);
  }
}
const htmlFiles = ['index.html', 'admin.html'];
for (const file of htmlFiles) {
  let html = '';
  try { html = await readFile(file, 'utf8'); } catch { continue; }
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1])
    .filter(x => x.startsWith('/SteelArt-Preview/') && /\.[a-z0-9]+(?:[?#].*)?$/i.test(x));
  for (const ref of refs) {
    const local = ref.replace(/^\/SteelArt-Preview\//, '').split(/[?#]/)[0];
    try { await access(local, constants.R_OK); }
    catch { failures.push(`${file} içinde karşılığı olmayan yerel dosya: ${ref}`); }
  }
}
const home = await readFile('index.html', 'utf8').catch(() => '');
const admin = await readFile('admin.html', 'utf8').catch(() => '');
if (!home.includes('/src/pages/home/home.css')) failures.push('Ana sayfa kendi CSS dosyasını yüklemiyor.');
if (!home.includes('/src/pages/catalog/catalog.css')) failures.push('Katalog sayfası kendi CSS dosyasını yüklemiyor.');
if (!admin.includes('/src/pages/admin/admin.css')) failures.push('Admin kendi CSS dosyasını yüklemiyor.');
if (!home.includes('<main>') || !home.includes('home-hero')) failures.push('Ana sayfa ana içerik/hero sözleşmesi eksik.');
if (!admin.includes('admin.js')) failures.push('Admin kontrol betiği bağlanmamış.');

if (failures.length) {
  console.error('\nSTEELART KONTROL BAŞARISIZ\n' + failures.map(x => '✗ ' + x).join('\n'));
  process.exit(1);
}
console.log('STEELART KONTROL BAŞARILI: dosyalar, yerel bağlantılar, sayfa girişleri ve JS sözdizimi doğrulandı.');
