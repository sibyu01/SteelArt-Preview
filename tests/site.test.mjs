import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

test('home and admin load page-owned stylesheets', async () => {
  const home = await readFile('index.html', 'utf8');
  const admin = await readFile('admin.html', 'utf8');
  assert.match(home, /src\/pages\/home\/home\.css/);
  assert.match(admin, /src\/pages\/admin\/admin\.css/);
});
test('shared tokens and architecture standard exist', async () => {
  await access('src/shared/tokens.css');
  await access('ARCHITECTURE.md');
});
test('product configuration retains key product-specific options', async () => {
  const app = await readFile('app.js', 'utf8');
  assert.match(app, /isimli-tesbih/);
  assert.match(app, /tassel|püskül/i);
  assert.match(app, /goz-bileklik/);
  assert.match(app, /fotografli-yuvarlak-kolye/);
});
test('admin controller is separate from storefront controller', async () => {
  await access('admin.js');
  await access('app.js');
  assert.notEqual(await readFile('admin.js', 'utf8'), await readFile('app.js', 'utf8'));
});
