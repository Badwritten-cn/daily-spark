#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const LOCAL_CONFIG_PATH = path.join(ROOT, 'daily-spark.config.local.json');

function loadConfig() {
  let fileCfg = {};
  if (fs.existsSync(LOCAL_CONFIG_PATH)) {
    fileCfg = JSON.parse(fs.readFileSync(LOCAL_CONFIG_PATH, 'utf-8'));
  }
  return {
    siteBaseUrl: (process.env.DAILY_SPARK_SITE_URL || fileCfg.siteBaseUrl || '').replace(/\/$/, ''),
    dingtalk: {
      mode: process.env.DINGTALK_MODE || fileCfg.dingtalk?.mode || '', // 'dws-dm' | 'dws-group' | 'webhook'
      target: process.env.DINGTALK_TARGET || fileCfg.dingtalk?.target || '',
      webhookUrl: process.env.DINGTALK_WEBHOOK_URL || fileCfg.dingtalk?.webhookUrl || '',
      webhookSecret: process.env.DINGTALK_WEBHOOK_SECRET || fileCfg.dingtalk?.webhookSecret || '',
    },
  };
}

function buildSuccessMessage(issue, siteBaseUrl) {
  const issueUrl = siteBaseUrl ? `${siteBaseUrl}/?issue=${issue.date}` : '';
  const lines = [
    `### ⚡ Daily Spark · 第 ${String(issue.issueNumber).padStart(3, '0')} 期已上线（${issue.date}）`,
    '',
    `> **今日定调**：${issue.headline}`,
    '',
    '---',
    '#### 🔥 今日 Top 3 强制落地（点击直达体验）',
  ];

  issue.top3Creations.forEach((c, idx) => {
    const playUrl = siteBaseUrl ? `${siteBaseUrl}/?issue=${issue.date}&play=${c.id}` : '';
    const titlePart = playUrl ? `[${c.title}](${playUrl})` : `**${c.title}**`;
    lines.push(`${idx + 1}. **【${c.archetypeLabel}】** ${titlePart}`);
    lines.push(`   - ${c.pitch}`);
  });

  lines.push('', '---', '#### 🌍 今日全球 Top 10 灵感速览');
  issue.top10.forEach((item) => {
    const mark = item.creationId ? ' 🔥' : '';
    lines.push(`${item.rank}. [${item.category}] ${item.title}${mark}`);
  });

  if (issueUrl) {
    lines.push('', `👉 **[打开 Daily Spark 完整展馆](${issueUrl})**`);
  }

  return lines.join('\n');
}

function buildErrorMessage(date, errorText) {
  return [
    `### ⚠️ Daily Spark 出刊异常告警（${date}）`,
    '',
    '今日无人值守造物流水线未完成公网发布，线上旧版不受影响。',
    '',
    `> **异常摘要**：${errorText}`,
  ].join('\n');
}

async function sendViaWebhook(webhookUrl, secret, title, markdownText) {
  let finalUrl = webhookUrl;
  if (secret) {
    const timestamp = Date.now();
    const stringToSign = `${timestamp}\n${secret}`;
    const sign = encodeURIComponent(
      crypto.createHmac('sha256', secret).update(stringToSign).digest('base64')
    );
    const sep = webhookUrl.includes('?') ? '&' : '?';
    finalUrl = `${webhookUrl}${sep}timestamp=${timestamp}&sign=${sign}`;
  }

  const res = await fetch(finalUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'markdown',
      markdown: { title, text: markdownText },
    }),
  });
  const body = await res.json();
  if (!res.ok || body.errcode !== 0) {
    throw new Error(`Webhook 发送失败: ${JSON.stringify(body)}`);
  }
  console.log('✅ 钉钉 Webhook 通知发送成功');
}

function sendViaDws(mode, target, markdownText) {
  const args =
    mode === 'dws-dm'
      ? ['chat', '+dm', '--to', target, '--content', markdownText, '--yes', '--format', 'json']
      : ['chat', '+send-to-group', '--group', target, '--content', markdownText, '--yes', '--format', 'json'];

  const out = execFileSync('dws', args, { encoding: 'utf-8' });
  const parsed = JSON.parse(out);
  if (parsed.error || parsed.ok === false || parsed.success === false) {
    throw new Error(`dws 发送返回异常: ${out.trim()}`);
  }
  console.log('✅ dws 钉钉消息发送并校验成功:', out.trim());
}

async function main() {
  const args = process.argv.slice(2);
  const date = args[0];
  const errorFlagIdx = args.indexOf('--error');
  const dryRun = args.includes('--dry-run');

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    console.error('用法: node scripts/notify-dingtalk.mjs <YYYY-MM-DD> [--dry-run] [--error "原因"]');
    process.exit(1);
  }

  const cfg = loadConfig();
  let title = `Daily Spark · ${date}`;
  let markdownText = '';

  if (errorFlagIdx !== -1) {
    const errMsg = args[errorFlagIdx + 1] || '未知错误';
    title = `Daily Spark 异常告警 · ${date}`;
    markdownText = buildErrorMessage(date, errMsg);
  } else {
    const issuePath = path.join(PUBLIC_DIR, 'issues', date, 'issue.json');
    if (!fs.existsSync(issuePath)) {
      console.error(`❌ 找不到 ${issuePath}`);
      process.exit(1);
    }
    const issue = JSON.parse(fs.readFileSync(issuePath, 'utf-8'));
    title = `Daily Spark 第 ${issue.issueNumber} 期 · ${date}`;
    markdownText = buildSuccessMessage(issue, cfg.siteBaseUrl);
  }

  if (dryRun || !cfg.dingtalk.mode) {
    console.log('--- 钉钉出刊速报预览 ---');
    console.log(markdownText);
    console.log('------------------------');
    if (!cfg.dingtalk.mode) {
      console.log(
        'ℹ️ 尚未配置钉钉发送目标。复制 daily-spark.config.example.json 为 daily-spark.config.local.json 并填入 mode/target 或 webhookUrl 即可启用自动推送。'
      );
    }
    return;
  }

  if (cfg.dingtalk.mode === 'webhook') {
    if (!cfg.dingtalk.webhookUrl) throw new Error('缺少 dingtalk.webhookUrl');
    await sendViaWebhook(cfg.dingtalk.webhookUrl, cfg.dingtalk.webhookSecret, title, markdownText);
  } else if (cfg.dingtalk.mode === 'dws-dm' || cfg.dingtalk.mode === 'dws-group') {
    if (!cfg.dingtalk.target) throw new Error('缺少 dingtalk.target（姓名或群名/群ID）');
    sendViaDws(cfg.dingtalk.mode, cfg.dingtalk.target, markdownText);
  } else {
    throw new Error(`不支持的 dingtalk.mode: ${cfg.dingtalk.mode}`);
  }
}

main().catch((err) => {
  console.error('❌ 钉钉通知失败:', err.message);
  process.exit(1);
});
