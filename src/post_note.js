const p = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);

function getArg(name, fallback = '') {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

function expandHome(inputPath) {
  if (!inputPath) return inputPath;
  if (inputPath.startsWith('~/')) return path.join(process.env.HOME || '', inputPath.slice(2));
  return inputPath;
}

const shouldPublish = args.includes('--publish');
const imagePath = expandHome(getArg('image', 'assets/xhs_default.png'));
const cookiePath = expandHome(getArg('cookie', '~/.xhs_cookies'));
const chromiumPath = getArg('chromium', '/usr/bin/chromium');
const title = getArg('title', '普通图文自动化测试').slice(0, 20);
const content = getArg('content', '这是一条普通图文笔记的自动化联调内容。').slice(0, 900);

if (!fs.existsSync(imagePath)) {
  console.error(`ERR=IMAGE_NOT_FOUND:${imagePath}`);
  process.exit(1);
}
if (!fs.existsSync(cookiePath)) {
  console.error(`ERR=COOKIE_NOT_FOUND:${cookiePath}`);
  process.exit(1);
}
if (!fs.existsSync(chromiumPath)) {
  console.error(`ERR=CHROMIUM_NOT_FOUND:${chromiumPath}`);
  process.exit(1);
}

const cookieRaw = fs.readFileSync(cookiePath, 'utf8').trim();

function parseCookies(str) {
  return str.split('; ').map((pair) => {
    const idx = pair.indexOf('=');
    const key = pair.substring(0, idx);
    const value = pair.substring(idx + 1);
    return {
      name: key,
      value,
      domain: '.xiaohongshu.com',
      path: '/',
      httpOnly: key === 'web_session' || key === 'id_token',
      secure: true,
      sameSite: 'None'
    };
  });
}

async function clickSpanByText(page, text) {
  return page.evaluate((targetText) => {
    const node = Array.from(document.querySelectorAll('span')).find(
      (el) => (el.textContent || '').trim() === targetText
    );
    if (!node) return false;
    node.click();
    return true;
  }, text);
}

async function clickButtonByText(page, text) {
  return page.evaluate((targetText) => {
    const node = Array.from(document.querySelectorAll('button')).find(
      (el) => (el.textContent || '').trim() === targetText && !el.disabled
    );
    if (!node) return false;
    node.click();
    return true;
  }, text);
}

(async () => {
  const browser = await p.launch({
    executablePath: chromiumPath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--single-process',
      '--no-zygote',
      '--disable-gpu',
      '--disable-extensions',
      '--js-flags=--max-old-space-size=192'
    ]
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    );
    await page.setCookie(...parseCookies(cookieRaw));

    await page.goto('https://www.xiaohongshu.com', {
      waitUntil: 'domcontentloaded',
      timeout: 25000
    });
    await sleep(2000);

    await page
      .goto('https://creator.xiaohongshu.com/publish/publish?source=official', {
        waitUntil: 'networkidle2',
        timeout: 50000
      })
      .catch(() => {});
    await sleep(3000);

    if (page.url().includes('login')) {
      throw new Error('AUTH_FAIL: cookie invalid or expired');
    }

    const switched = await clickSpanByText(page, '上传图文');
    if (!switched) throw new Error('TAB_SWITCH_FAIL: cannot find "上传图文"');
    await sleep(3000);

    const fileInput = await page.$(
      'input[type="file"][accept*=".jpg"], input[type="file"][accept*=".png"], input[type="file"]'
    );
    if (!fileInput) throw new Error('NO_IMAGE_INPUT');
    await fileInput.uploadFile(imagePath);
    await sleep(7000);

    const titleInput = await page.$('input[placeholder*="填写标题"], input.d-text');
    if (!titleInput) throw new Error('NO_TITLE_INPUT');
    await titleInput.click({ clickCount: 3 });
    await page.keyboard.type(title, { delay: 8 });
    await sleep(500);

    const titleValue = await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="填写标题"], input.d-text');
      return input ? input.value || '' : '';
    });
    if (!titleValue || titleValue.length < 2) throw new Error('TITLE_NOT_FILLED');

    const editor = await page.$(
      '.tiptap.ProseMirror[contenteditable="true"], .tiptap.ProseMirror, div[role="textbox"]'
    );
    if (!editor) throw new Error('NO_CONTENT_EDITOR');
    await editor.click();
    await page.keyboard.type(content, { delay: 2 });
    await sleep(800);

    const editorLen = await page.evaluate(() => {
      const node = document.querySelector(
        '.tiptap.ProseMirror[contenteditable="true"], .tiptap.ProseMirror, div[role="textbox"]'
      );
      return node ? (node.innerText || '').trim().length : 0;
    });
    if (editorLen < Math.min(8, content.length)) throw new Error('CONTENT_NOT_FILLED');

    console.log(`TITLE_OK=${titleValue.slice(0, 30)}`);
    console.log(`CONTENT_LEN=${editorLen}`);

    if (!shouldPublish) {
      await page.screenshot({ path: '/tmp/xhs_normal_ready.png' });
      console.log('DRY_RUN_OK');
      console.log(`URL=${page.url()}`);
      return;
    }

    const clicked = await clickButtonByText(page, '发布');
    if (!clicked) throw new Error('NO_PUBLISH_BUTTON');

    await sleep(12000);

    const result = await page.evaluate(() => {
      const body = (document.body?.innerText || '').replace(/\s+/g, ' ');
      return {
        url: location.href,
        success:
          body.includes('发布成功') ||
          body.includes('审核') ||
          body.includes('提交成功') ||
          location.href.includes('published=true')
      };
    });

    await page.screenshot({ path: '/tmp/xhs_normal_done.png' });
    console.log(`PUBLISH=${String(result.success)}`);
    console.log(`URL=${result.url}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(`ERR=${error.message}`);
  process.exit(1);
});
