---
name: daily-spark-run
description: 每日全自动无人值守造物流水线：全球搜索最有趣的 Top 10 内容，将前 3 名真正编码落地为可体验的互动成品，自动验收、推送公网并发送钉钉出刊速报。
---

# Daily Spark 每日无人值守造物 SOP

每次定时任务触发（或用户指令「出今天这一期」）时，严格按以下 6 个阶段执行。**绝不调用外部大模型 API，完全由当前 Agent 亲自联网搜索、编码开发、验活与发布。**

---

## 第 0 步：幂等检查
1. 获取今日日期 `YYYY-MM-DD`（本地时区）。
2. 检查 `public/issues/YYYY-MM-DD/issue.json` 是否已存在，若已存在运行 `npm run verify -- YYYY-MM-DD`；若通过则直接结束（避免重复发刊）。
3. 读取 `public/issues/index.json`，确定下一期 `issueNumber`（最新期号 + 1），并读取最近 7 期 `issue.json` 中的标题与链接列表，建立**去重黑名单**。

---

## 第 1 步：全球广域狩猎（不限领域，只论有趣）
使用联网搜索（至少执行 4~6 组不同维度查询，覆盖中英文信源），从以下维度广收 20~30 条最新有趣内容：
- **开源整活 / 奇葩工具 / 独立开发**（GitHub Trending、Hacker News、Product Hunt）
- **前沿 AI / 机器人 / 奇葩硬件**
- **冷门科学 / 太空 / 生物 / 心理学新发现**
- **建筑 / 工业设计 / 互动艺术 / 创意广告**
- **全球社会切片 / 消费新物种 / 文化奇闻**

排除近 7 天已上榜主题，以及涉政、低俗、暴力、明显谣言内容。

---

## 第 2 步：评选 Top 10 并写入 `issue.json`
按「反常识度 + 趣味性 + 脑洞延展潜力」挑出 **Top 10**（严格 10 条），要求：
- 每条必须附**真实可访问的原始 `sourceUrl`** 与 `sourceName`，不编造链接；
- 每条写清 2~3 句精炼中文解读（为什么有趣），以及 1 句启发思考的 `sparkQuestion`；
- 写出当日总编一句话导语 `headline` 与简评 `editorNote`。

---

## 第 3 步：Top 3 强制落地（编码造出真成品）
从 Top 10 中选出最具玩味的 **3 条**（标为 rank 1~3 或最具延展性的 3 条，并在对应 Top 10 条目填上 `creationId`），依据《落地形态图谱》分别编码写入 `public/issues/YYYY-MM-DD/creations/01-<slug>/index.html`、`02-<slug>/index.html`、`03-<slug>/index.html`。

### 9 大落地形态
1. `playable-toy`（交互小玩具 / 迷你游戏）
2. `micro-tool`（即开即用微工具）
3. `simulator`（交互模拟器 / 实验室）
4. `visual-story`（视觉叙事 / 互动图解）
5. `product-mvp`（概念产品 MVP 样板）
6. `decision-sandbox`（思辨沙盘 / 互动选择剧）
7. `audio-visual`（声画实验 / 氛围发生器）
8. `action-kit`（现实行动套件）
9. `wildcard`（野生自由整活）

### 强制质量标准
- **多样性**：当天 3 个成品必须至少覆盖 **2~3 种不同形态**（推荐 3 种全不重样）。
- **真落地**：严禁写成静态文章摘要！必须具备真实可玩、可调参数、可生成导出、可听或可交互的完整体验。
- **自包含与零破损**：单文件 `index.html` 内联 CSS 与 JS，不依赖会跨域失败或需登录的外部接口，同时适配桌面与手机端。
- **高审美**：每个成品要有独立且贴合题材的视觉设计，打开第一屏就惊艳（该画面也会被自动截取为 `cover.png`）。

---

## 第 4 步：自动化验收与自愈
1. 更新 `public/issues/index.json`（将本期追加到 `issues` 顶部并更新 `latest`）。
2. 运行：
   ```bash
   npm run verify -- YYYY-MM-DD
   ```
   - 该命令会校验 Schema、用无头 Chrome 逐个打开 3 个成品检查 **0 console.error / 0 pageerror / 非白屏 / 有交互元素**，并自动截取 `cover.png`。
   - 若某成品报错，立即读报错原地修复（最多自动重试 2 轮）；若仍失败则降级为稳健互动图解形态重验，绝不带病上线。
3. 运行 `npm run build`（自动生成最新静态站点到 `docs/` 目录）并确认零构建错误。

---

## 第 5 步：推送公网上线
1. 若仓库已关联远端 `origin`：
   ```bash
   git pull --rebase origin main || true
   git add public/issues/YYYY-MM-DD public/issues/index.json docs
   git commit -m "issue: YYYY-MM-DD"
   git push origin main
   ```
2. 若推送失败，保留本地产物，执行第 6 步的异常告警通知并退出，绝不静默失败。

---

## 第 6 步：钉钉出刊速报
执行：
```bash
npm run notify -- YYYY-MM-DD
```
若前述步骤发生不可恢复异常，执行：
```bash
npm run notify -- YYYY-MM-DD --error "<具体异常摘要>"
```
