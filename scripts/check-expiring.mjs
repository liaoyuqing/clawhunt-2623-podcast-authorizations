#!/usr/bin/env node
// 确定性离线复现：固定基准日 2026-12-06，验证「30 天内到期」不依赖运行当天。
// 运行：node scripts/check-expiring.mjs
import assert from 'node:assert/strict';
import { seedAuthorizations } from '../src/mock/data.ts';
import { DEFAULT_FILTERS, filterAuthorizations, isExpiringSoon } from '../src/lib/authorization.ts';

const BASE_ISO = '2026-12-06T00:00:00+08:00';
const base = new Date(BASE_ISO);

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