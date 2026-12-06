import type { AuthorizationRecord } from '../types';
import { filterAuthorizations, type AuthorizationFilters } from '../lib/authorization';
import { MAX_AGREEMENT_BYTES, seedAuthorizations } from './data';

/**
 * Mock API 层：页面只通过本模块取数，接入真实后端时按同名函数替换为 fetch 即可。
 * 对接点见 README「接口对接点」。
 */

export interface UpdateAuthorizationPatch {
  scopes?: AuthorizationRecord['scopes'];
  validFrom?: string;
  validTo?: string;
}

export interface SignedDownloadLink {
  url: string;
  expiresAt: string;
  expiresInSeconds: number;
}

export const __mockCalls = {
  list: [] as AuthorizationFilters[],
  revoke: [] as { id: string; reason: string }[],
  download: [] as string[],
  upload: [] as { id: string; fileName: string; sizeBytes: number }[],
  update: [] as { id: string; patch: UpdateAuthorizationPatch }[],
};

let store: AuthorizationRecord[] | null = null;

/** 首次取数时按传入的基准日生成数据，测试可注入固定日期，运行期即当天。 */
function ensureStore(now: Date = new Date()): AuthorizationRecord[] {
  if (!store) store = seedAuthorizations(now);
  return store;
}

const delay = (ms = 90) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function find(id: string): AuthorizationRecord {
  const record = ensureStore().find((item) => item.id === id);
  if (!record) throw new Error('授权记录不存在');
  return record;
}

/** 仅供测试与演示重置内存数据。 */
export function __resetMock(): void {
  store = null;
  __mockCalls.list.length = 0;
  __mockCalls.revoke.length = 0;
  __mockCalls.download.length = 0;
  __mockCalls.upload.length = 0;
  __mockCalls.update.length = 0;
}

export async function listAuthorizations(
  filters: AuthorizationFilters,
  now: Date = new Date(),
): Promise<AuthorizationRecord[]> {
  await delay();
  __mockCalls.list.push({ ...filters });
  return filterAuthorizations(ensureStore(now), filters, now).map((record) => ({ ...record }));
}

export async function getAuthorization(id: string): Promise<AuthorizationRecord> {
  await delay(40);
  return { ...find(id) };
}

export async function updateAuthorization(
  id: string,
  patch: UpdateAuthorizationPatch,
): Promise<AuthorizationRecord> {
  await delay();
  const record = find(id);
  const validFrom = patch.validFrom ?? record.validFrom;
  const validTo = patch.validTo ?? record.validTo;
  if (validFrom > validTo) throw new Error('生效日期不能晚于到期日期');
  if (patch.scopes && patch.scopes.length === 0) throw new Error('授权范围至少保留一项');
  __mockCalls.update.push({ id, patch: { ...patch } });
  Object.assign(record, {
    scopes: patch.scopes ? [...patch.scopes] : record.scopes,
    validFrom,
    validTo,
    updatedAt: new Date().toISOString(),
  });
  return { ...record };
}

function isAcceptedAgreement(file: File): boolean {
  const name = file.name.toLowerCase();
  const byExtension = name.endsWith('.pdf') || name.endsWith('.jpg') || name.endsWith('.jpeg');
  const byType = file.type === 'application/pdf' || file.type === 'image/jpeg';
  return byExtension || byType;
}

/**
 * 上传或替换授权书扫描件。真实实现应先向对象存储申请预签名上传地址，
 * 上传成功后再回写 agreement 元数据；这里只保存元数据并做同样的前端校验。
 */
export async function uploadAgreement(id: string, file: File): Promise<AuthorizationRecord> {
  if (!isAcceptedAgreement(file)) throw new Error('仅支持 PDF 或 JPG 格式的授权书扫描件');
  if (file.size > MAX_AGREEMENT_BYTES) throw new Error('授权书文件不能超过 10MB');
  await delay();
  const record = find(id);
  __mockCalls.upload.push({ id, fileName: file.name, sizeBytes: file.size });
  record.agreement = {
    fileName: file.name,
    sizeBytes: file.size,
    mimeType: file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : 'application/pdf',
    uploadedAt: new Date().toISOString(),
  };
  record.updatedAt = new Date().toISOString();
  return { ...record };
}

export async function revokeAuthorization(id: string, reason: string): Promise<AuthorizationRecord> {
  const trimmed = reason.trim();
  if (!trimmed) throw new Error('撤销原因必填');
  if (trimmed.length < 5) throw new Error('撤销原因至少 5 个字，便于后续审计');
  await delay();
  const record = find(id);
  if (record.status === 'revoked') throw new Error('该授权已撤销');
  __mockCalls.revoke.push({ id, reason: trimmed });
  record.status = 'revoked';
  record.revokedReason = trimmed;
  record.revokedAt = new Date().toISOString();
  record.updatedAt = record.revokedAt;
  record.episodes = record.episodes.map((episode) =>
    episode.published ? { ...episode, published: false, autoUnpublished: true } : episode,
  );
  return { ...record };
}

/** 签名下载链接：真实实现由后端签发有时效的对象存储地址。 */
export async function requestSignedDownloadLink(id: string): Promise<SignedDownloadLink> {
  await delay(60);
  const record = find(id);
  if (!record.agreement) throw new Error('该授权尚未上传授权书扫描件');
  __mockCalls.download.push(id);
  const expiresInSeconds = 900;
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();
  const token = `${record.id}-mock-signature`;
  const url = `https://files.example.com/authorizations/${id}/${encodeURIComponent(
    record.agreement.fileName,
  )}?expires=${expiresInSeconds}&sig=${token}`;
  return { url, expiresAt, expiresInSeconds };
}
