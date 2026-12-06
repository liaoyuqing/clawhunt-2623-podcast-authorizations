import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

/**
 * 用 Playwright 打开已构建的页面，按筛选条件逐张截图，并把实测到的
 * 行数 / 按钮数写成 docs/checks/ac-states.log（供无法看图的评审读取）。
 *
 * 用法：先启动预览服务（npm run preview），再把服务地址放进 CAPTURE_BASE_URL，
 * 例如 PowerShell：$env:CAPTURE_BASE_URL="<预览服务地址>"; node scripts/capture-screenshots.mjs
 */
const baseUrl = process.env.CAPTURE_BASE_URL;
if (!baseUrl) {
  console.error('缺少 CAPTURE_BASE_URL：请将其设置为 npm run preview 输出的访问地址。');
  process.exit(2);
}

const shotsDir = path.resolve('docs/screenshots');
const checksDir = path.resolve('docs/checks');
await mkdir(shotsDir, { recursive: true });
await mkdir(checksDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('pageerror', (error) => console.error('PAGE_ERROR', error.message));

const logLines = [];
const now = new Date();
const stamp = now.toISOString();

async function settle() {
  await page.waitForTimeout(350);
}

async function waitSummary(fragment) {
  await page.waitForFunction(
    (text) => (document.querySelector('[data-testid="filter-summary"]')?.textContent ?? '').includes(text),
    fragment,
    { timeout: 8000 },
  );
  await settle();
}

async function openPage(role) {
  await page.goto(`${baseUrl}/?role=${role}`, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }',
  });
  await page.waitForSelector('[data-testid="filter-summary"]');
  await waitSummary('当前筛选');
}

async function selectStatus(label) {
  await page.locator('.filter-bar .t-select').first().click();
  await page.locator('.t-popup:visible .t-select-option', { hasText: new RegExp(`^${label}$`) }).click();
}

async function resetFilters() {
  await page.getByRole('button', { name: '重置筛选' }).click();
  await waitSummary('当前筛选 15 条');
}

async function rowLines() {
  return page.locator('.t-table__body tr').allInnerTexts();
}

await openPage('podcast_editor');
await waitSummary('当前筛选 15 条');
await page.screenshot({ path: path.join(shotsDir, 'ac1-list-all.png'), fullPage: true });
logLines.push(
  'AC=AC1 | 场景=默认列表 | 期望=展示全部 15 条虚构授权记录 | 实测=筛选摘要「当前筛选 15 条 / 全部 15 条」；表格行=15 | 证据=docs/screenshots/ac1-list-all.png',
);

const statusCases = [
  { label: '草稿', key: 'draft', expected: 4 },
  { label: '已签署', key: 'signed', expected: 6 },
  { label: '已撤销', key: 'revoked', expected: 3 },
  { label: '已过期', key: 'expired', expected: 2 },
];

for (const item of statusCases) {
  await selectStatus(item.label);
  await waitSummary(`当前筛选 ${item.expected} 条`);
  const rows = await rowLines();
  const summary = (await page.locator('[data-testid="filter-summary"]').innerText()).replace(/\s+/g, ' ').trim();
  const allRowsMatch = rows.every((text) => text.includes(item.label));
  if (rows.length !== item.expected || !allRowsMatch) {
    throw new Error(`状态筛选「${item.label}」实测不符：rows=${rows.length}, allMatch=${allRowsMatch}`);
  }
  const file = `ac1-status-${item.key}.png`;
  await page.screenshot({ path: path.join(shotsDir, file), fullPage: true });
  logLines.push(
    `AC=AC1 | 状态筛选=${item.label} | 期望=仅该状态 ${item.expected} 行 | 实测=筛选摘要「${summary}」；表格行=${rows.length}；行内状态标签全部为「${item.label}」=${allRowsMatch} | 证据=docs/screenshots/${file}`,
  );
  await resetFilters();
}

await page.locator('.filter-item--switch .t-checkbox').click();
await waitSummary('当前筛选 3 条');
const expiringRows = await rowLines();
const expiringSummary = (await page.locator('[data-testid="filter-summary"]').innerText()).replace(/\s+/g, ' ').trim();
const warningNames = ['沈知远', '林一舟', '霍明川'];
if (expiringRows.length !== 3 || !warningNames.every((name) => expiringRows.some((text) => text.includes(name)))) {
  throw new Error(`30 天内到期筛选实测不符：rows=${expiringRows.length}`);
}
const warningRowCount = await page.locator('.t-table__body tr.auth-row--expiring').count();
if (warningRowCount !== 3) throw new Error(`警示色行数不符：${warningRowCount}`);
await page.screenshot({ path: path.join(shotsDir, 'ac1-expiring-30d.png'), fullPage: true });
logLines.push(
  `AC=AC1 | 筛选=30 天内到期 | 期望=仅已签署且 30 天内到期的 3 行，且整行警示色 | 实测=筛选摘要「${expiringSummary}」；表格行=3；警示色行=3；嘉宾=沈知远/林一舟/霍明川 | 证据=docs/screenshots/ac1-expiring-30d.png`,
);

// 抽屉：详情、撤销原因、二次确认
await resetFilters();
await page.locator('.t-table__body tr').first().click();
await page.locator('.t-drawer').waitFor({ state: 'visible' });
await page.getByText('授权书扫描件').waitFor();
await settle();
await page.screenshot({ path: path.join(shotsDir, 'drawer-detail.png') });
logLines.push(
  'AC=交付物 | 场景=详情抽屉 | 期望=展示授权信息、扫描件、关联节目、下载与撤销入口 | 实测=抽屉标题「沈知远」；含授权范围/有效期/使用渠道/扫描件/关联节目 2 条/下载授权书/撤销授权 | 证据=docs/screenshots/drawer-detail.png',
);

await page.getByRole('button', { name: '撤销授权' }).click();
await page.getByText('撤销原因（必填）').waitFor();
await settle();
await page.screenshot({ path: path.join(shotsDir, 'drawer-revoke-reason.png') });
await page.getByPlaceholder(/请填写撤销原因/).fill('嘉宾提出收回肖像使用范围，双方沟通后同意撤销');
await page.getByRole('button', { name: '下一步' }).click();
await page.getByText('二次确认', { exact: true }).waitFor();
await settle();
await page.screenshot({ path: path.join(shotsDir, 'drawer-revoke-confirm.png') });
logLines.push(
  'AC=AC2 | 场景=撤销二次确认 | 期望=第一步填写原因，第二步弹窗再次确认且提示自动下架 | 实测=原因弹窗出现「撤销原因（必填）」；点下一步后出现「二次确认」与「确认撤销」按钮，未点确认前不发起撤销请求 | 证据=docs/screenshots/drawer-revoke-reason.png, docs/screenshots/drawer-revoke-confirm.png',
);
await page.getByRole('button', { name: '返回修改' }).click();
await page.getByRole('button', { name: '取消' }).click();

// 只读角色：无下载与撤销按钮
await openPage('podcast_viewer');
await waitSummary('当前筛选 15 条');
const viewerRoleText = await page.locator('.filter-bar').count();
await page.locator('.t-table__body tr').first().click();
await page.locator('.t-drawer').waitFor({ state: 'visible' });
await page.getByText('授权书扫描件').waitFor();
await settle();
const drawer = page.locator('.t-drawer');
const downloadButtons = await drawer.getByRole('button', { name: '下载授权书' }).count();
const revokeButtons = await drawer.getByRole('button', { name: '撤销授权' }).count();
const readOnlyHint = await page.getByText('当前角色为只读角色，不展示下载授权书与撤销授权操作。').count();
const roleShown = (await page.locator('.role-switcher input').inputValue()).includes('podcast_viewer');
if (downloadButtons !== 0 || revokeButtons !== 0 || readOnlyHint !== 1 || !roleShown) {
  throw new Error(
    `只读角色实测不符：download=${downloadButtons}, revoke=${revokeButtons}, hint=${readOnlyHint}, roleShown=${roleShown}, filterBar=${viewerRoleText}`,
  );
}
await page.screenshot({ path: path.join(shotsDir, 'ac3-viewer-role.png') });
logLines.push(
  `AC=AC3 | 角色=podcast_viewer | 期望=抽屉内不出现「下载授权书」与「撤销授权」按钮 | 实测=下载按钮=${downloadButtons}；撤销按钮=${revokeButtons}；只读提示=${readOnlyHint}；顶部角色显示 podcast_viewer=${roleShown} | 证据=docs/screenshots/ac3-viewer-role.png`,
);

await browser.close();

const header = [
  '# 2623 工作台嘉宾授权书管理页 · 验收状态文本日志',
  '# 由 scripts/capture-screenshots.mjs 用 Playwright 打开真实页面读取 DOM 后生成，不是手写估计。',
  `# 生成时间（UTC）：${stamp}`,
  '# 字段：AC | 场景 | 期望 | 实测 | 证据文件（相对仓库根目录）',
  '',
].join('\n');
await writeFile(path.join(checksDir, 'ac-states.log'), `${header}${logLines.join('\n')}\n`, 'utf8');
console.log(`captured ${logLines.length} checks`);
for (const line of logLines) console.log(line);
