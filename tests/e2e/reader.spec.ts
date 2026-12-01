import { test, expect } from '@playwright/test';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

test.beforeEach(async ({ page }) => { await page.goto('/'); await expect(page.getByRole('button', { name: 'Read Six words, then a picture', exact: true })).toBeVisible(); });

test('tap right and left through six words, leftover words, then an image', async ({ page }) => {
  await page.getByRole('button', { name: 'Read Six words, then a picture', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  const stage = await page.locator('.reading-stage').boundingBox();
  await page.mouse.click(stage!.x + stage!.width * .8, stage!.y + stage!.height * .5);
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toBeVisible();
  await page.getByRole('button', { name: 'View image', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('slider', { name: 'Zoom', exact: true }).fill('2');
  await page.getByRole('button', { name: 'Return to reading' }).click();
  await page.getByTestId('previous-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('previous-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  await expect(page.getByTestId('previous-zone')).toBeDisabled();
});

test('restores position after reload and changes chunk size without losing the image', async ({ page }) => {
  await page.getByRole('button', { name: 'Read Six words, then a picture', exact: true }).click();
  await page.getByTestId('next-zone').click();
  await page.getByRole('button', { name: 'Back to library' }).click();
  await page.waitForTimeout(250);
  await page.reload();
  await page.getByRole('button', { name: 'Read Six words, then a picture', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByRole('button', { name: 'Reading preferences' }).click();
  await page.getByRole('slider', { name: 'Words per tap', exact: true }).fill('3');
  await page.getByRole('button', { name: 'Back to reading', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toBeVisible();
});

test('pasted text keeps an attached image between chunks and persists offline', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByRole('tab', { name: 'Paste text' }).click();
  await page.getByLabel('Title (optional)').fill('My fox story');
  await page.getByLabel('Your text', { exact: true }).fill('the quick brown fox jumps over the lazy dog');
  // A real small PNG attachment, added after the last word.
  await page.locator('.attach-button input').setInputFiles({ name: 'fox.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64') });
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read My fox story', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toBeVisible();
  await page.getByTestId('next-zone').click();
  await expect(page.getByRole('heading', { name: 'One read. A little richer.' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to my library' }).click();
  await page.getByRole('button', { name: 'Finished', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Read My fox story', exact: true })).toBeVisible();
});

test('reading advances only on input, with no auto-read or navigation arrows', async ({ page }) => {
  await page.clock.install();
  await page.getByRole('button', { name: 'Read Six words, then a picture', exact: true }).click();
  await expect(page.getByRole('button', { name: /auto-read|previous step|next step/i })).toHaveCount(0);
  await expect(page.getByText('NOW READING', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Six words, then a picture', exact: true })).toHaveClass('sr-only');
  await expect(page.locator('.reading-stage svg')).toHaveCount(0);
  await page.keyboard.press('Space');
  await page.clock.fastForward(60000);
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.clock.fastForward(60000);
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  await page.getByTestId('next-zone').click();
  await page.getByTestId('next-zone').click();
  await page.clock.fastForward(60000);
  await expect(page.locator('.reading-figure img')).toBeVisible();
  await page.getByTestId('next-zone').click();
  await expect(page.getByRole('heading', { name: 'One read. A little richer.' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to last step' }).click();
  await expect(page.locator('.reading-figure img')).toBeVisible();
  await page.getByRole('button', { name: 'Reading preferences' }).click();
  await expect(page.getByText(/auto-read/i)).toHaveCount(0);
  await expect(page.getByRole('slider', { name: /words per minute/i })).toHaveCount(0);
});

test('version two preferences survive the removal of auto-read', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('origin-reader-settings', JSON.stringify({ words: 3, fontSize: 48, font: 'sans', theme: 'dark', wpm: 600 })));
  await page.reload();
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Words per tap', exact: true })).toHaveValue('3');
  await expect(page.getByRole('slider', { name: 'Text size', exact: true })).toHaveValue('48');
  await expect(page.getByRole('button', { name: 'Aa Clean sans', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Evening', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/auto-read/i)).toHaveCount(0);
  await page.getByRole('slider', { name: 'Words per tap', exact: true }).fill('4');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('origin-reader-settings')!))).toEqual({ words: 4, fontSize: 48, font: 'sans', theme: 'dark' });
});

test('phone, landscape and large text layouts fit; dark mode persists', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: 'test-results/origin-library.png', scale: 'css' });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Evening', exact: true }).click();
  await page.getByRole('slider', { name: 'Text size', exact: true }).fill('64');
  await page.getByRole('slider', { name: 'Words per tap', exact: true }).fill('12');
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Read The art of noticing', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  await page.setViewportSize({ width: 812, height: 375 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  for (const viewport of [{ width: 375, height: 667 }, { width: 430, height: 932 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 812, height: 375 }]) {
    await page.setViewportSize(viewport);
    // Let the resize observer fit the chunk before checking its final layout.
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expect.poll(() => page.locator('.reading-content').evaluate(container => {
      const words = container.querySelector('.reading-words')!;
      const css = getComputedStyle(container);
      return parseFloat(getComputedStyle(words).fontSize) > 24
        && words.scrollHeight <= container.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) + 1
        && words.scrollWidth <= container.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) + 1
        && document.documentElement.scrollHeight <= innerHeight + 1
        && document.documentElement.scrollWidth <= innerWidth;
    })).toBe(true);
  }
  await page.screenshot({ path: 'test-results/origin-dark-landscape.png', scale: 'css' });
  await page.getByTestId('next-zone').click();
  await page.getByRole('button', { name: 'Back to library' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('default six-word reading fills one phone screen without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByRole('button', { name: 'Read Six words, then a picture', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  expect((await page.locator('.reading-stage').boundingBox())!.height).toBeGreaterThan(667 * .8);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  await page.screenshot({ path: 'test-results/origin-six-words.png', scale: 'css' });
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  await page.screenshot({ path: 'test-results/origin-image.png', scale: 'css' });
});

test('PDF import preserves text, embedded image and following text order', async ({ page }) => {
  const pdf = await PDFDocument.create();
  const sheet = pdf.addPage([600, 800]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  sheet.drawText('the quick brown fox jumps over the lazy dog', { x: 40, y: 720, size: 16, font });
  const png = await pdf.embedPng(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'));
  sheet.drawImage(png, { x: 40, y: 450, width: 220, height: 160 });
  sheet.drawText('And then the story goes on.', { x: 40, y: 380, size: 16, font });
  const scan = pdf.addPage([600, 800]);
  scan.drawRectangle({ x: 80, y: 150, width: 400, height: 500, color: rgb(.2, .4, .3) });
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByLabel('Select documents and images').setInputFiles({ name: 'A fox in a PDF.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) });
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read A fox in a PDF', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('the quick brown fox jumps over');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('the lazy dog');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toHaveAttribute('alt', 'Image 1 on page 1');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('And then the story goes on.');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-figure img')).toHaveAttribute('alt', 'Page 2 of A fox in a PDF.pdf');
});

test('reading details toggle hides all counters and reveals the current PDF position', async ({ page }) => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const text of ['First page words.', 'Second page words.']) {
    pdf.addPage([600, 800]).drawText(text, { x: 40, y: 720, size: 16, font });
  }
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByLabel('Select documents and images').setInputFiles({ name: 'Toggle details.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) });
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read Toggle details', exact: true }).click();
  const details = page.locator('#reader-position');
  await expect(details).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show reading details' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Show reading details' }).click();
  await expect(details).toBeVisible();
  await expect(details).toContainText('Page 1');
  await expect(details).toContainText('0%');
  await expect(details.getByLabel('Step 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Hide reading details' }).press('Enter');
  await expect(details).toBeHidden();
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('Second page words.');
  await expect(details).toBeHidden();
  await page.getByRole('button', { name: 'Show reading details' }).press('Space');
  await expect(details.getByLabel('Step 2 of 2')).toBeVisible();
  await expect(details).toContainText('Page 2');
  await expect(details).toContainText('50%');
  for (const viewport of [{ width: 375, height: 667 }, { width: 812, height: 375 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.style.fontSize = '200%'; });
    await expect(details).toBeInViewport();
    const toggle = page.getByRole('button', { name: 'Hide reading details' });
    await expect(toggle).toBeInViewport();
    const bounds = (await toggle.boundingBox())!;
    expect(bounds.width).toBeGreaterThanOrEqual(48);
    expect(bounds.height).toBeGreaterThanOrEqual(48);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; document.documentElement.dataset.theme = 'light'; });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.screenshot({ path: 'test-results/origin-details-expanded.png', scale: 'css' });
  await page.getByRole('button', { name: 'Hide reading details' }).click();
  await page.screenshot({ path: 'test-results/origin-details-collapsed.png', scale: 'css' });
  await page.getByRole('button', { name: 'Show reading details' }).click();
  await page.getByRole('button', { name: 'Back to library' }).click();
  await page.getByRole('button', { name: 'Read Toggle details', exact: true }).click();
  await expect(details).toBeHidden();
  await expect(page.locator('.reading-words')).toHaveText('Second page words.');
});

test('whole code, inline code and equations keep their order and saved position', async ({ page }) => {
  const code = 'function add(a, b) {\n  // Keep $x$ and <tags> literal.\n  return a + b;\n}';
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByRole('tab', { name: 'Paste text' }).click();
  await page.getByLabel('Title (optional)').fill('Code and math');
  await page.getByLabel('Your text', { exact: true }).fill(`Before the code.\n\n\`\`\`js\n${code}\n\`\`\`\n\nAfter code $x^2 + y^2 = z^2$ $E=mc^2$ then \`a + b\` and the end.`);
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read Code and math', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('Before the code.');
  await page.getByTestId('next-zone').click();
  expect(await page.locator('.code-visual code').textContent()).toBe(code);
  await page.getByRole('button', { name: 'View code', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveClass(/dialog-fullscreen/);
  const touch = await page.context().newCDPSession(page);
  const surface = (await dialog.locator('.block-viewport').boundingBox())!;
  const cy = surface.y + surface.height / 2;
  const cx = surface.x + surface.width / 2;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx - 30, y: cy, id: 0 }, { x: cx + 30, y: cy, id: 1 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - 90, y: cy, id: 0 }, { x: cx + 90, y: cy, id: 1 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => +(await page.getByRole('slider', { name: 'Zoom', exact: true }).inputValue())).toBeGreaterThan(1.5);
  await touch.detach();
  await page.getByRole('slider', { name: 'Zoom', exact: true }).fill('4');
  await expect.poll(() => dialog.locator('.block-viewport').evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  const area = await dialog.locator('.block-viewport').boundingBox();
  await page.mouse.move(area!.x + area!.width * .8, area!.y + area!.height * .5);
  await page.mouse.down();
  await page.mouse.move(area!.x + area!.width * .2, area!.y + area!.height * .5, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => dialog.locator('.block-viewport').evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Fit', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Zoom', exact: true })).toHaveValue('1');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  expect(await page.locator('.code-visual code').textContent()).toBe(code);
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('After code');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual .katex')).toHaveCount(1);
  await expect(page.locator('.equation-visual annotation')).toHaveText('x^2 + y^2 = z^2');
  await page.getByRole('button', { name: 'View equation', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveClass(/dialog-fullscreen/);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual annotation')).toHaveText('E=mc^2');
  await page.getByRole('button', { name: 'Back to library' }).click();
  await expect(page.getByRole('button', { name: 'Read Code and math', exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Read Code and math', exact: true }).click();
  await expect(page.locator('.equation-visual annotation')).toHaveText('E=mc^2');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('then');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.code-visual code')).toHaveText('a + b');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('and the end.');
});

test('HTML and TXT recognize marked code and math without executing imported code', async ({ page }) => {
  for (const file of [
    { name: 'Structured HTML.html', mimeType: 'text/html', source: '<p>Before</p><pre><code class="language-python">if a &lt; b:\n  print("$x$")</code></pre><p>\\[\\frac{a}{b} = c\\]</p><p>After</p><script>window.importExecuted = true</script>' },
    { name: 'Structured TXT.txt', mimeType: 'text/plain', source: 'Before\n\n```python\nif a < b:\n  print("$x$")\n```\n\n\\[\\frac{a}{b} = c\\]\n\nAfter' },
  ]) {
    await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
    await page.getByLabel('Select documents and images').setInputFiles({ name: file.name, mimeType: file.mimeType, buffer: Buffer.from(file.source) });
    await page.getByRole('button', { name: 'Add to my library' }).click();
    await page.getByRole('button', { name: `Read ${file.name.replace(/\.[^.]+$/, '')}`, exact: true }).click();
    await expect(page.locator('.reading-words')).toHaveText('Before');
    await page.getByTestId('next-zone').click();
    expect(await page.locator('.code-visual code').textContent()).toBe('if a < b:\n  print("$x$")');
    await page.getByTestId('next-zone').click();
    await expect(page.locator('.equation-visual annotation')).toHaveText('\\frac{a}{b} = c');
    await page.getByTestId('next-zone').click();
    await expect(page.locator('.reading-words')).toHaveText('After');
    expect(await page.evaluate(() => 'importExecuted' in window)).toBe(false);
    await page.getByRole('button', { name: 'Back to library' }).click();
  }
});

test('long code and equations fit phone, tablet, landscape and large text with a usable full screen viewer', async ({ page }) => {
  const code = Array.from({ length: 40 }, (_, i) => `  console.log("Line ${i + 1}: keep this whole long line of code together");`).join('\n');
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByRole('tab', { name: 'Paste text' }).click();
  await page.getByLabel('Title (optional)').fill('Large blocks');
  await page.getByLabel('Your text', { exact: true }).fill(`\`\`\`js\n${code}\n\`\`\`\n\n$$\\frac{a_1 + a_2 + a_3 + a_4 + a_5 + a_6}{b_1 + b_2 + b_3 + b_4} = \\sqrt{x^2 + y^2}$$\n\n$$\\notARealCommand{x}$$`);
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read Large blocks', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; document.documentElement.dataset.theme = 'dark'; });
  for (const viewport of [{ width: 375, height: 667 }, { width: 812, height: 375 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.locator('.block-visual').evaluate(el => {
      const block = el.getBoundingClientRect(), stage = el.closest('.block-viewport')!.getBoundingClientRect();
      return block.left >= stage.left - 1 && block.right <= stage.right + 1 && block.top >= stage.top - 1 && block.bottom <= stage.bottom + 1;
    })).toBe(true);
    await page.getByRole('button', { name: 'View code', exact: true }).click();
    const dialog = await page.getByRole('dialog').boundingBox();
    expect(dialog!.width).toBe(viewport.width);
    expect(dialog!.height).toBe(viewport.height);
    await expect(page.getByRole('button', { name: 'Fit', exact: true })).toBeInViewport();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 667 });
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; document.documentElement.dataset.theme = 'light'; });
  await page.screenshot({ path: 'test-results/origin-whole-code.png', scale: 'css' });
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual .katex')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/origin-equation.png', scale: 'css' });
  await page.getByRole('button', { name: 'View equation', exact: true }).click();
  await page.getByRole('slider', { name: 'Zoom', exact: true }).fill('3');
  await page.screenshot({ path: 'test-results/origin-equation-zoom.png', scale: 'css' });
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-fallback')).toContainText('\\notARealCommand{x}');
  await page.getByTestId('next-zone').click();
  await expect(page.getByRole('heading', { name: 'One read. A little richer.' })).toBeVisible();
});

test('PDF code and equations retain their visual layout as separate zoomable steps', async ({ page }) => {
  const pdf = await PDFDocument.create();
  const sheet = pdf.addPage([600, 800]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  sheet.drawText('Before the code.', { x: 40, y: 740, size: 16, font });
  sheet.drawText('function add(a, b) {\n  return a + b;\n}', { x: 40, y: 680, size: 16, lineHeight: 22, font: mono });
  sheet.drawText('After code.', { x: 40, y: 560, size: 16, font });
  sheet.drawText('E = mc^2', { x: 220, y: 480, size: 24, font });
  sheet.drawText('a + b = c', { x: 220, y: 410, size: 24, font });
  sheet.drawText('After the equations.', { x: 40, y: 320, size: 16, font });
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByLabel('Select documents and images').setInputFiles({ name: 'Code equations.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) });
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read Code equations', exact: true }).click();
  await expect(page.locator('.reading-words')).toHaveText('Before the code.');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.code-visual img')).toBeVisible();
  await expect(page.locator('.code-visual img')).toHaveAttribute('alt', /function add\(a, b\) \{\n.*return a \+ b;/);
  await page.screenshot({ path: 'test-results/origin-pdf-code.png', scale: 'css' });
  await page.getByRole('button', { name: 'View code', exact: true }).click();
  await page.getByRole('slider', { name: 'Zoom', exact: true }).fill('2');
  await expect(page.getByRole('dialog').locator('.code-visual img')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('After code.');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual img')).toHaveAttribute('alt', 'E = mc^2');
  await page.screenshot({ path: 'test-results/origin-pdf-equation.png', scale: 'css' });
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual img')).toHaveAttribute('alt', 'a + b = c');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('After the equations.');
});

test('native MathML and HTML math scripts render safely with offline fonts', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  const source = '<math onclick="window.importExecuted=true"><mstyle><mfrac><mi>a</mi><mi>b</mi></mfrac><mo>=</mo><mi>c</mi></mstyle><annotation-xml encoding="application/xhtml+xml"><img src="bad" onerror="window.importExecuted=true"></annotation-xml></math><p>Between</p><script type="math/tex; mode=display">\\sqrt{x^2 + y^2}</script><p>After</p>';
  await page.getByRole('button', { name: 'Add a reading', exact: true }).click();
  await page.getByLabel('Select documents and images').setInputFiles({ name: 'Native math.html', mimeType: 'text/html', buffer: Buffer.from(source) });
  await page.getByRole('button', { name: 'Add to my library' }).click();
  await page.getByRole('button', { name: 'Read Native math', exact: true }).click();
  await expect(page.locator('.equation-visual math mfrac')).toHaveCount(1);
  await expect(page.locator('.equation-visual [onclick], .equation-visual img')).toHaveCount(0);
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.reading-words')).toHaveText('Between');
  await page.getByTestId('next-zone').click();
  await expect(page.locator('.equation-visual annotation')).toHaveText('\\sqrt{x^2 + y^2}');
  await expect.poll(() => page.evaluate(() => document.fonts.check('20px KaTeX_Main'))).toBe(true);
  expect(await page.evaluate(() => 'importExecuted' in window)).toBe(false);
});
