#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const VALID_ARCHETYPES = new Set([
  'playable-toy',
  'micro-tool',
  'simulator',
  'visual-story',
  'product-mvp',
  'decision-sandbox',
  'audio-visual',
  'action-kit',
  'wildcard',
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safePath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        if (reqPath === '/favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function main() {
  const targetDate = process.argv[2];
  if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    console.error('用法: node scripts/verify-issue.mjs <YYYY-MM-DD>');
    process.exit(1);
  }

  const errors = [];
  const issueDir = path.join(PUBLIC_DIR, 'issues', targetDate);
  const issueJsonPath = path.join(issueDir, 'issue.json');
  const indexJsonPath = path.join(PUBLIC_DIR, 'issues', 'index.json');

  if (!fs.existsSync(issueJsonPath)) {
    console.error(`❌ 缺少文件: ${issueJsonPath}`);
    process.exit(1);
  }

  let issue;
  try {
    issue = JSON.parse(fs.readFileSync(issueJsonPath, 'utf-8'));
  } catch (err) {
    console.error(`❌ issue.json 解析失败: ${err.message}`);
    process.exit(1);
  }

  // 1. Schema validation
  if (issue.date !== targetDate) errors.push(`issue.date (${issue.date}) 与目录日期 (${targetDate}) 不一致`);
  if (!issue.headline || !issue.editorNote) errors.push('缺少 headline 或 editorNote');
  if (!Array.isArray(issue.top10) || issue.top10.length !== 10) {
    errors.push(`top10 必须正好为 10 条（当前: ${issue.top10?.length ?? 0}）`);
  } else {
    issue.top10.forEach((item, i) => {
      if (item.rank !== i + 1) errors.push(`top10[${i}] rank 应为 ${i + 1}`);
      for (const field of ['title', 'category', 'region', 'summary', 'sparkQuestion', 'sourceName', 'sourceUrl']) {
        if (!item[field] || typeof item[field] !== 'string') {
          errors.push(`top10 #${i + 1} 缺少字段 ${field}`);
        }
      }
      if (item.sourceUrl && !/^https?:\/\//.test(item.sourceUrl)) {
        errors.push(`top10 #${i + 1} sourceUrl 非法: ${item.sourceUrl}`);
      }
    });
  }

  if (!Array.isArray(issue.top3Creations) || issue.top3Creations.length !== 3) {
    errors.push(`top3Creations 必须正好为 3 个（当前: ${issue.top3Creations?.length ?? 0}）`);
  } else {
    const archetypes = new Set();
    issue.top3Creations.forEach((c, i) => {
      if (!VALID_ARCHETYPES.has(c.archetype)) {
        errors.push(`top3Creations[${i}] archetype 无效: ${c.archetype}`);
      }
      archetypes.add(c.archetype);
      const htmlDiskPath = path.join(PUBLIC_DIR, c.entryPath.replace(/^\//, ''));
      if (!fs.existsSync(htmlDiskPath)) {
        errors.push(`top3Creations[${i}] 入口文件不存在: ${htmlDiskPath}`);
      }
    });
    if (archetypes.size < 2) {
      errors.push('Top 3 落地形态过于单一，当天至少应包含 2 种以上不同形态');
    }
  }

  if (!fs.existsSync(indexJsonPath)) {
    errors.push('缺少 public/issues/index.json');
  } else {
    try {
      const idx = JSON.parse(fs.readFileSync(indexJsonPath, 'utf-8'));
      if (!Array.isArray(idx.issues) || !idx.issues.some((e) => e.date === targetDate)) {
        errors.push(`index.json 未包含 ${targetDate}`);
      }
    } catch (err) {
      errors.push(`index.json 解析失败: ${err.message}`);
    }
  }

  if (errors.length > 0) {
    console.error('❌ Schema 校验未通过:');
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  console.log(`✅ Schema 校验通过 (${targetDate}: Top 10 + Top 3)`);

  // 2. Headless browser runtime verification + cover capture
  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    console.error('❌ 未找到本地 Chrome/Chromium 浏览器，无法进行无头验活。请设置 CHROME_PATH。');
    process.exit(1);
  }

  const { server, port } = await startStaticServer(PUBLIC_DIR);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  const runtimeFailures = [];

  try {
    for (const creation of issue.top3Creations) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const consoleErrors = [];
      const pageErrors = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      const url = `http://127.0.0.1:${port}${creation.entryPath}`;
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(800);

        const health = await page.evaluate(() => {
          const textLen = (document.body?.innerText || '').trim().length;
          const canvasCount = document.querySelectorAll('canvas').length;
          const svgCount = document.querySelectorAll('svg').length;
          const interactiveCount = document.querySelectorAll('button, input, select, textarea, a, canvas').length;
          return { textLen, canvasCount, svgCount, interactiveCount };
        });

        const isBlank = health.textLen < 15 && health.canvasCount === 0 && health.svgCount === 0;
        if (isBlank) {
          runtimeFailures.push(`${creation.id}: 页面疑似白屏 (${JSON.stringify(health)})`);
        }
        if (health.interactiveCount === 0) {
          runtimeFailures.push(`${creation.id}: 未检测到任何交互元素，不符合“真落地”要求`);
        }
        if (consoleErrors.length > 0) {
          runtimeFailures.push(`${creation.id}: console.error -> ${consoleErrors.join(' | ')}`);
        }
        if (pageErrors.length > 0) {
          runtimeFailures.push(`${creation.id}: pageerror -> ${pageErrors.join(' | ')}`);
        }

        // Capture cover screenshot
        const coverDiskPath = path.join(PUBLIC_DIR, creation.coverPath.replace(/^\//, ''));
        fs.mkdirSync(path.dirname(coverDiskPath), { recursive: true });
        await page.screenshot({ path: coverDiskPath, type: 'png' });
        console.log(
          `✅ 成品验活通过 [${creation.id}] (text=${health.textLen}, interactive=${health.interactiveCount}, canvas=${health.canvasCount}) → 封面已生成`
        );
      } catch (err) {
        runtimeFailures.push(`${creation.id}: 打开失败 (${err.message})`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (runtimeFailures.length > 0) {
    console.error('❌ 成品运行验收失败:');
    runtimeFailures.forEach((f) => console.error(`  - ${f}`));
    process.exit(1);
  }

  console.log(`\n🎉 ${targetDate} 期全部验收通过！`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
