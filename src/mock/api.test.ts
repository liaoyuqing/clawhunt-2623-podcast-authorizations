import { beforeEach, describe, expect, it } from 'vitest';
import {
  __mockCalls,
  __resetMock,
  listAuthorizations,
  requestSignedDownloadLink,
  revokeAuthorization,
  updateAuthorization,
  uploadAgreement,
} from './api';
import { DEFAULT_FILTERS } from '../lib/authorization';

function pdfFile(name: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type: 'application/pdf' });
}

describe('mock API', () => {
  beforeEach(() => {
    __resetMock();
  });

  it('按状态筛选返回对应记录', async () => {
    const rows = await listAuthorizations({ ...DEFAULT_FILTERS, status: 'expired' });
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.status === 'expired')).toBe(true);
  });

  it('拒绝非 PDF / JPG 的授权书', async () => {
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await expect(uploadAgreement('auth-001', file)).rejects.toThrow('仅支持 PDF 或 JPG');
    expect(__mockCalls.upload).toHaveLength(0);
  });

  it('拒绝超过 10MB 的授权书', async () => {
    const file = pdfFile('big.pdf', 10 * 1024 * 1024 + 1);
    await expect(uploadAgreement('auth-001', file)).rejects.toThrow('不能超过 10MB');
    expect(__mockCalls.upload).toHaveLength(0);
  });

  it('接受 10MB 以内的 PDF 并替换文件', async () => {
    const updated = await uploadAgreement('auth-001', pdfFile('new-scan.pdf', 1024));
    expect(updated.agreement?.fileName).toBe('new-scan.pdf');
    expect(__mockCalls.upload).toHaveLength(1);
  });

  it('撤销必须带原因，且撤销后已发布节目自动下架', async () => {
    await expect(revokeAuthorization('auth-001', '   ')).rejects.toThrow('撤销原因必填');
    const updated = await revokeAuthorization('auth-001', '嘉宾提出收回肖像使用范围');
    expect(updated.status).toBe('revoked');
    expect(updated.revokedReason).toBe('嘉宾提出收回肖像使用范围');
    expect(updated.episodes.every((episode) => !episode.published)).toBe(true);
    expect(updated.episodes.every((episode) => episode.autoUnpublished)).toBe(true);
  });

  it('保存范围与期限时校验日期顺序', async () => {
    await expect(
      updateAuthorization('auth-001', { validFrom: '2027-01-01', validTo: '2026-01-01' }),
    ).rejects.toThrow('生效日期不能晚于到期日期');
    const updated = await updateAuthorization('auth-001', { scopes: ['voice'], validTo: '2027-12-31' });
    expect(updated.scopes).toEqual(['voice']);
    expect(updated.validTo).toBe('2027-12-31');
  });

  it('生成带有效期的签名下载链接', async () => {
    const link = await requestSignedDownloadLink('auth-001');
    expect(link.url).toContain('https://files.example.com/authorizations/auth-001/');
    expect(link.url).toMatch(/expires=900/);
    expect(link.expiresInSeconds).toBe(900);
    expect(__mockCalls.download).toEqual(['auth-001']);
  });

  it('没有扫描件时下载报错', async () => {
    await expect(requestSignedDownloadLink('auth-006')).rejects.toThrow('尚未上传授权书');
  });
});
