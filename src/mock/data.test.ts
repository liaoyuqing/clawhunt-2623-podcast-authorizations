import { describe, expect, it } from 'vitest';
import { seedAuthorizations } from './data';
import { filterAuthorizations, DEFAULT_FILTERS } from '../lib/authorization';

const BASE = new Date(2026, 11, 6, 10, 0, 0);
const rows = seedAuthorizations(BASE);

describe('mock 数据', () => {
  it('共 15 条虚构授权记录', () => {
    expect(rows).toHaveLength(15);
  });

  it('覆盖 draft / signed / revoked / expired 四种状态', () => {
    const statuses = new Set(rows.map((row) => row.status));
    expect([...statuses].sort()).toEqual(['draft', 'expired', 'revoked', 'signed']);
    expect(rows.filter((row) => row.status === 'draft')).toHaveLength(4);
    expect(rows.filter((row) => row.status === 'signed')).toHaveLength(6);
    expect(rows.filter((row) => row.status === 'revoked')).toHaveLength(3);
    expect(rows.filter((row) => row.status === 'expired')).toHaveLength(2);
  });

  it('30 天内到期的已签署记录恰好 3 条', () => {
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, expiringOnly: true }, BASE)).toHaveLength(3);
  });

  it('包含所属企业为空的嘉宾与三种授权范围标签', () => {
    expect(rows.some((row) => row.company === null)).toBe(true);
    const scopes = new Set(rows.flatMap((row) => row.scopes));
    expect([...scopes].sort()).toEqual(['portrait', 'program', 'voice']);
  });

  it('已撤销记录带撤销原因，且其已发布节目自动下架', () => {
    const revoked = rows.filter((row) => row.status === 'revoked');
    expect(revoked.every((row) => Boolean(row.revokedReason))).toBe(true);
    expect(revoked.every((row) => row.episodes.every((episode) => !episode.published))).toBe(true);
    expect(revoked.some((row) => row.episodes.some((episode) => episode.autoUnpublished))).toBe(true);
  });
});
