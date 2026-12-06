import { describe, expect, it } from 'vitest';
import {
  daysUntil,
  DEFAULT_FILTERS,
  filterAuthorizations,
  isExpiringSoon,
  publishedEpisodeCount,
} from './authorization';
import type { AuthorizationRecord } from '../types';

function record(overrides: Partial<AuthorizationRecord>): AuthorizationRecord {
  return {
    id: 'x',
    guestName: '测试嘉宾',
    company: null,
    scopes: ['voice'],
    channels: ['podcast_app'],
    validFrom: '2026-01-01',
    validTo: '2026-12-31',
    status: 'signed',
    episodes: [],
    agreement: null,
    revokedReason: null,
    revokedAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const NOW = new Date(2026, 11, 6, 10, 0, 0);

describe('到期计算', () => {
  it('按自然日计算剩余天数，当天到期为 0', () => {
    expect(daysUntil('2026-12-06', NOW)).toBe(0);
    expect(daysUntil('2026-12-07', NOW)).toBe(1);
    expect(daysUntil('2026-12-05', NOW)).toBe(-1);
  });

  it('仅已签署且在 30 天内到期的记录需要警示', () => {
    expect(isExpiringSoon(record({ validTo: '2026-12-20', status: 'signed' }), NOW)).toBe(true);
    expect(isExpiringSoon(record({ validTo: '2027-01-05', status: 'signed' }), NOW)).toBe(true);
    expect(isExpiringSoon(record({ validTo: '2027-01-06', status: 'signed' }), NOW)).toBe(false);
    expect(isExpiringSoon(record({ validTo: '2026-12-01', status: 'signed' }), NOW)).toBe(false);
    expect(isExpiringSoon(record({ validTo: '2026-12-20', status: 'draft' }), NOW)).toBe(false);
    expect(isExpiringSoon(record({ validTo: '2026-12-20', status: 'revoked' }), NOW)).toBe(false);
  });
});

describe('列表筛选', () => {
  const rows = [
    record({ id: 'a', status: 'signed', validTo: '2026-12-20', channels: ['podcast_app'] }),
    record({ id: 'b', status: 'signed', validTo: '2027-06-01', channels: ['official_site'] }),
    record({ id: 'c', status: 'revoked', validTo: '2027-01-01', channels: ['podcast_app', 'official_site'] }),
    record({ id: 'd', status: 'expired', validTo: '2026-11-01', channels: ['wechat_mini'] }),
  ];

  it('状态筛选四态各自生效', () => {
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, status: 'signed' }, NOW).map((r) => r.id)).toEqual(['a', 'b']);
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, status: 'draft' }, NOW)).toEqual([]);
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, status: 'revoked' }, NOW).map((r) => r.id)).toEqual(['c']);
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, status: 'expired' }, NOW).map((r) => r.id)).toEqual(['d']);
  });

  it('30 天内到期筛选只保留已签署的临期记录', () => {
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, expiringOnly: true }, NOW).map((r) => r.id)).toEqual(['a']);
  });

  it('渠道筛选可与状态、临期组合', () => {
    expect(filterAuthorizations(rows, { ...DEFAULT_FILTERS, channel: 'podcast_app' }, NOW).map((r) => r.id)).toEqual([
      'a',
      'c',
    ]);
    expect(
      filterAuthorizations(rows, { status: 'signed', expiringOnly: true, channel: 'official_site' }, NOW),
    ).toEqual([]);
  });
});

describe('关联节目', () => {
  it('只统计已发布节目', () => {
    const row = record({
      episodes: [
        { id: 'e1', title: '已发布', published: true, publishedAt: '2026-01-01' },
        { id: 'e2', title: '未发布', published: false, publishedAt: null },
      ],
    });
    expect(publishedEpisodeCount(row)).toBe(1);
  });
});
