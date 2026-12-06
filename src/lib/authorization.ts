import type { AuthorizationChannel, AuthorizationRecord, AuthorizationStatus } from '../types';

export const EXPIRING_WINDOW_DAYS = 30;

export interface AuthorizationFilters {
  status: AuthorizationStatus | 'all';
  expiringOnly: boolean;
  channel: AuthorizationChannel | 'all';
}

export const DEFAULT_FILTERS: AuthorizationFilters = {
  status: 'all',
  expiringOnly: false,
  channel: 'all',
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** 到期日按当天 23:59:59 计算，返回值向下取整：今天到期为 0，明天为 1，昨天为 -1。 */
export function daysUntil(validTo: string, now: Date = new Date()): number {
  const end = new Date(`${validTo}T23:59:59`);
  return Math.floor((end.getTime() - now.getTime()) / DAY_MS);
}

/** 仅「已签署」且在 30 天内（含今天）到期的记录需要警示；已过期与草稿不算临期。 */
export function isExpiringSoon(
  record: Pick<AuthorizationRecord, 'status' | 'validTo'>,
  now: Date = new Date(),
  windowDays: number = EXPIRING_WINDOW_DAYS,
): boolean {
  if (record.status !== 'signed') return false;
  const days = daysUntil(record.validTo, now);
  return days >= 0 && days <= windowDays;
}

export function filterAuthorizations(
  rows: AuthorizationRecord[],
  filters: AuthorizationFilters,
  now: Date = new Date(),
): AuthorizationRecord[] {
  return rows.filter((row) => {
    if (filters.status !== 'all' && row.status !== filters.status) return false;
    if (filters.channel !== 'all' && !row.channels.includes(filters.channel)) return false;
    if (filters.expiringOnly && !isExpiringSoon(row, now)) return false;
    return true;
  });
}

export function publishedEpisodeCount(row: AuthorizationRecord): number {
  return row.episodes.filter((episode) => episode.published).length;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
