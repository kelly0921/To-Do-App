const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const tools = process.env.TODO_TEST_TOOLS;
if (!tools) throw new Error('Set TODO_TEST_TOOLS to the temporary test-tools directory.');
const { chromium, expect } = require(path.join(tools, 'node_modules/@playwright/test'));
const root = path.resolve(__dirname, '..');
const bootstrapRoot = path.join(tools, 'node_modules/bootstrap/dist');
const faRoot = path.join(tools, 'node_modules/@fortawesome/fontawesome-free');
const css = fs.readFileSync(path.join(bootstrapRoot, 'css/bootstrap.min.css'));
const js = fs.readFileSync(path.join(bootstrapRoot, 'js/bootstrap.bundle.min.js'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const bytes of [css, js]) {
  const sri = 'sha384-' + crypto.createHash('sha384').update(bytes).digest('base64');
  assert.ok(html.includes(sri), 'Test Bootstrap bytes must match the original integrity attribute');
}
async function main() {
  const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  let browser;
  try {
    let ready = false;
    for (let n = 0; n < 50; n++) {
      try { ready = (await fetch('http://127.0.0.1:4173')).ok; } catch {}
      if (ready) break;
      await delay(100);
    }
    assert.ok(ready);
    browser = await chromium.launch();
    const context = await browser.newContext();
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === 'http://127.0.0.1:4173') return route.continue();
      if (url.href === 'https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css')
        return route.fulfill({ contentType: 'text/css', body: css });
      if (url.href === 'https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/js/bootstrap.bundle.min.js')
        return route.fulfill({ contentType: 'application/javascript', body: js });
      const prefix = '/ajax/libs/font-awesome/5.15.4/';
      if (url.origin === 'https://cdnjs.cloudflare.com' && url.pathname.startsWith(prefix)) {
        const file = path.resolve(faRoot, url.pathname.slice(prefix.length));
        if (file.startsWith(faRoot + path.sep) && fs.existsSync(file))
          return route.fulfill({ path: file, ...(file.endsWith('.css') ? { contentType: 'text/css' } : {}) });
      }
      return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    const original = { text: 'Existing sample', date: '2027-01-01', description: 'Keep this record', extra: 'preserve' };
    await page.evaluate(record => localStorage.setItem('data', JSON.stringify([record])), original);
    await page.reload({ waitUntil: 'networkidle' });
    const cards = page.locator('#tasks > div');
    await expect(cards).toHaveCount(1);
    await cards.getByRole('button', { name: 'Edit task' }).click();
    await expect(page.locator('#textInput')).toHaveValue(original.text);
    await page.locator('#textInput').fill('Unsaved change');
    await page.locator('.modal-footer').getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('#form')).toBeHidden();
    await page.reload({ waitUntil: 'networkidle' });
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('data'))), [original]);
    await cards.getByRole('button', { name: 'Edit task' }).click();
    await page.locator('#textInput').fill('Saved edit');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('#form')).toBeHidden();
    await expect(cards).toHaveCount(1);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('data'))), [{ ...original, text: 'Saved edit' }]);
    await page.locator('#addNew').click();
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('#msg')).toHaveText('Task cannot be blank');
    const literal = '<b>Literal sample</b>';
    await page.locator('#textInput').fill(literal);
    await page.locator('#textarea').fill('<img src=x onerror="window.unwanted=true">');
    await page.getByRole('button', { name: 'Add', exact: true }).dblclick();
    await expect(page.locator('#form')).toBeHidden();
    await expect(cards).toHaveCount(2);
    await expect(cards.last().locator('.fw-bold')).toHaveText(literal);
    await expect(page.locator('#tasks b, #tasks img')).toHaveCount(0);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(cards).toHaveCount(2);
    await cards.last().getByRole('button', { name: 'Delete task' }).click();
    await expect(cards).toHaveCount(1);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(cards).toHaveCount(1);
    const malformed = '{unreadable original';
    await page.evaluate(value => localStorage.setItem('data', value), malformed);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#addNew').click();
    await page.locator('#textInput').fill('Must not overwrite');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('#msg')).toContainText('Saved tasks could not be read');
    assert.equal(await page.evaluate(() => localStorage.getItem('data')), malformed);
    assert.deepEqual(errors, []);
    console.log('PASS: existing-record retention, cancel, edit, double-click add, blank rejection, literal text, reload, delete and unreadable-storage preservation.');
    await context.close();
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
