#!/usr/bin/env node
// 运行环境：Node >= 22.18（内置 TypeScript 类型剥离，本机 Node 26 实测）。
// 22.6–22.17 需追加 --experimental-strip-types；Node 18/20 不支持本脚本直接导入 .ts。
// 页面与 vitest 测试不受此限制（Vite 负责编译）。
//
// 确定性离线复现：固定基准日 2026-12-06，验证「30 天内到期」不依赖运行当天。
// 运行：node scripts/check-expiring.mjs
import assert from 'node:assert/strict';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(
    `需要 Node >= 22.18（内置 TypeScript 类型剥离），当前为 ${process.versions.node}。` +
      '22.6–22.17 请追加 --experimental-strip-types；Node 18/20 不支持本脚本，但 npm test 与页面仍可运行。',
  );
  process.exit(1);
}

// 版本检查之后再动态导入 .ts 模块，避免旧版本 Node 直接抛语法错误。
const { seedAuthorizations } = await import('../src/mock/data.ts');
const { DEFAULT_FILTERS, filterAuthorizations, isExpiringSoon } = await import('../src/lib/authorization.ts');

const base = new Date('2026-12-06T00:00:00+08:00');
const rows = seedAuthorizations(base);
const expiring = rows.filter((row) => isExpiringSoon(row, base));
const filtered = filterAuthorizations(rows, { ...DEFAULT_FILTERS, expiringOnly: true }, base);

console.log('基准日: 2026-12-06（Asia/Shanghai，固定写死，与运行当天无关）');
console.log('总数: ' + rows.length);
console.log('临期条数: ' + expiring.length);
console.log('临期姓名: ' + expiring.map((row) => row.guestName).join('、'));
console.log('筛选器（expiringOnly=true）返回: ' + filtered.length + ' 条，姓名与上一致=' + (filtered.map((row) => row.guestName).join('、') === expiring.map((row) => row.guestName).join('、')));

assert.equal(rows.length, 15, 'seed 记录总数应为 15');
assert.equal(expiring.length, 3, '固定基准日下临期记录应为 3 条');
assert.equal(filtered.length, 3, 'expiringOnly 筛选应返回 3 条');
console.log('断言通过: 总数=15，临期=3');
