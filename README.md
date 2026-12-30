# ⚡ Daily Spark · 每日全球灵感造物局

一个面向公网的「每日全球头脑风暴与强制落地展馆」——**不接入任何外部大模型 API**，由 Coding Agent 每天全自动完成：

1. **全球狩猎**：跨领域搜罗当日最有趣的 Top 10 内容；
2. **强制落地**：把前 3 名真正编码成可交互、可体验、可带走的独立成品（8 种标准形态 + 1 自由整活）；
3. **自动验收**：Playwright 无头 Chrome 逐个检查零报错、非白屏、自动截封面；
4. **公网发布**：`git push` 自动触发 GitHub Pages / Vercel / Cloudflare Pages 部署；
5. **钉钉速报**：通过本机 `dws` 钉钉 CLI 或 Webhook 自动把当日可玩链接推给你。

## 本地运行与验收

```bash
npm install
npm run dev                        # 启动本地展馆预览
npm run verify -- 2026-12-30       # 校验当日数据 + 无头 Chrome 验活 + 生成封面图
npm run build                      # 构建纯静态产物到 dist/
npm run notify -- 2026-12-30 --dry-run  # 预览钉钉出刊速报
```

## 启用钉钉自动通知

复制 `daily-spark.config.example.json` 为 `daily-spark.config.local.json`（已 gitignore，不提交到公网仓库）：

```json
{
  "siteBaseUrl": "https://你的公网域名",
  "dingtalk": {
    "mode": "dws-dm",
    "target": "你的钉钉姓名（或切换 mode 为 dws-group 填群名，或 webhook 填机器人 URL）"
  }
}
```

## 每日无人值守造物 SOP

给定时 Agent 的完整执行规范位于 `.agent/skills/daily-spark-run/SKILL.md`。
