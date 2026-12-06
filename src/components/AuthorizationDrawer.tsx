import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Drawer, MessagePlugin, Tag, Upload } from 'tdesign-react';
import { hasPermission } from '../mock/iam';
import { updateAuthorization, uploadAgreement } from '../mock/api';
import { assertAgreementFile } from '../lib/agreement';
import { publishedEpisodeCount } from '../lib/authorization';
import {
  CHANNEL_LABEL,
  SCOPE_LABEL,
  SCOPE_OPTIONS,
  STATUS_LABEL,
  type AuthorizationRecord,
  type AuthorizationScope,
  type SessionUser,
} from '../types';

interface Props {
  visible: boolean;
  record: AuthorizationRecord | null;
  session: SessionUser;
  onClose: () => void;
  onUpdated: (record: AuthorizationRecord) => void;
  onDownload: (record: AuthorizationRecord) => void;
  onRequestRevoke: (record: AuthorizationRecord) => void;
}

const STATUS_THEME: Record<AuthorizationRecord['status'], 'default' | 'success' | 'danger' | 'warning'> = {
  draft: 'default',
  signed: 'success',
  revoked: 'danger',
  expired: 'warning',
};

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export default function AuthorizationDrawer({
  visible,
  record,
  session,
  onClose,
  onUpdated,
  onDownload,
  onRequestRevoke,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [scopes, setScopes] = useState<AuthorizationScope[]>([]);
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const canDownload = hasPermission(session, 'podcast.authorization.download');
  const canEdit = hasPermission(session, 'podcast.authorization.edit');
  const canRevoke = hasPermission(session, 'podcast.authorization.revoke');

  useEffect(() => {
    if (!record) return;
    setEditing(false);
    setScopes(record.scopes);
    setValidFrom(record.validFrom);
    setValidTo(record.validTo);
  }, [record]);

  const publishedCount = useMemo(() => (record ? publishedEpisodeCount(record) : 0), [record]);

  if (!record) return null;

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      await assertAgreementFile(file);
      const updated = await uploadAgreement(record.id, file);
      onUpdated(updated);
      MessagePlugin.success('授权书扫描件已更新');
    } catch (error) {
      MessagePlugin.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateAuthorization(record.id, { scopes, validFrom, validTo });
      onUpdated(updated);
      setEditing(false);
      MessagePlugin.success('授权范围与期限已保存');
    } catch (error) {
      MessagePlugin.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const footer = (
    <div className="drawer-footer">
      <div>
        {canRevoke && record.status === 'signed' ? (
          <Button
            data-testid="revoke-button"
            theme="danger"
            variant="outline"
            onClick={() => onRequestRevoke(record)}
          >
            撤销授权
          </Button>
        ) : null}
      </div>
      <div className="drawer-footer__right">
        <Button onClick={onClose}>关闭</Button>
        {canEdit && !editing ? (
          <Button data-testid="edit-button" theme="primary" variant="outline" onClick={() => setEditing(true)}>
            编辑范围与期限
          </Button>
        ) : null}
        {canEdit && editing ? (
          <>
            <Button onClick={() => setEditing(false)}>取消编辑</Button>
            <Button data-testid="save-button" theme="primary" loading={saving} onClick={() => void handleSave()}>
              保存
            </Button>
          </>
        ) : null}
        {canDownload ? (
          <Button data-testid="download-button" theme="primary" onClick={() => onDownload(record)}>
            下载授权书
          </Button>
        ) : null}
      </div>
    </div>
  );

  return (
    <Drawer
      visible={visible}
      size="640px"
      header={
        <div className="drawer-header">
          <span className="drawer-header__name">{record.guestName}</span>
          <Tag theme={STATUS_THEME[record.status]} variant="light">
            {STATUS_LABEL[record.status]}
          </Tag>
          <span className="drawer-header__company">{record.company ?? '个人嘉宾'}</span>
        </div>
      }
      footer={footer}
      onClose={onClose}
    >
      <div className="drawer-body">
        {!canDownload && !canRevoke ? (
          <Alert
            theme="info"
            message="当前角色为只读角色，不展示下载授权书与撤销授权操作。"
            className="drawer-alert"
          />
        ) : null}

        <section className="drawer-section">
          <h3 className="drawer-section__title">授权信息</h3>
          <div className="drawer-field">
            <span className="drawer-field__label">授权范围</span>
            <div className="drawer-field__value">
              {editing ? (
                <Checkbox.Group
                  value={scopes}
                  options={SCOPE_OPTIONS}
                  onChange={(value) => setScopes(value as AuthorizationScope[])}
                />
              ) : (
                <div className="tag-row">
                  {record.scopes.map((scope) => (
                    <Tag key={scope} variant="outline" theme="primary">
                      {SCOPE_LABEL[scope]}
                    </Tag>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="drawer-field">
            <span className="drawer-field__label">有效期</span>
            <div className="drawer-field__value">
              {editing ? (
                <div className="date-range">
                  <DatePicker
                    value={validFrom}
                    format="YYYY-MM-DD"
                    placeholder="生效日期"
                    onChange={(value) => setValidFrom(String(value))}
                  />
                  <span className="date-range__sep">至</span>
                  <DatePicker
                    value={validTo}
                    format="YYYY-MM-DD"
                    placeholder="到期日期"
                    onChange={(value) => setValidTo(String(value))}
                  />
                </div>
              ) : (
                <span>
                  {record.validFrom} ~ {record.validTo}
                </span>
              )}
            </div>
          </div>
          <div className="drawer-field">
            <span className="drawer-field__label">使用渠道</span>
            <div className="drawer-field__value tag-row">
              {record.channels.map((channel) => (
                <Tag key={channel} variant="light" theme="default">
                  {CHANNEL_LABEL[channel]}
                </Tag>
              ))}
            </div>
          </div>
          <div className="drawer-field">
            <span className="drawer-field__label">关联节目数</span>
            <div className="drawer-field__value">
              {record.episodes.length} 个（已发布 {publishedCount} 个）
            </div>
          </div>
          {record.status === 'revoked' ? (
            <Alert
              theme="error"
              className="drawer-alert"
              message={`已于 ${record.revokedAt ? record.revokedAt.slice(0, 10) : ''} 撤销：${
                record.revokedReason ?? ''
              }`}
            />
          ) : null}
        </section>

        <section className="drawer-section">
          <h3 className="drawer-section__title">授权书扫描件</h3>
          {record.agreement ? (
            <div className="agreement">
              <div>
                <div className="agreement__name">{record.agreement.fileName}</div>
                <div className="muted">
                  {record.agreement.mimeType === 'application/pdf' ? 'PDF' : 'JPG'} ·{' '}
                  {formatBytes(record.agreement.sizeBytes)} · 上传于 {record.agreement.uploadedAt.slice(0, 10)}
                </div>
              </div>
              {canEdit ? (
                <Upload
                  theme="custom"
                  accept=".pdf,.jpg,.jpeg"
                  beforeUpload={(file) => {
                    const raw = file.raw as File | undefined;
                    if (raw) void handleUpload(raw);
                    return false;
                  }}
                >
                  <Button data-testid="upload-button" variant="outline" loading={uploading}>
                    替换扫描件
                  </Button>
                </Upload>
              ) : null}
            </div>
          ) : (
            <div className="agreement agreement--empty">
              <span className="muted">尚未上传授权书扫描件（支持 PDF / JPG，≤10MB）</span>
              {canEdit ? (
                <Upload
                  theme="custom"
                  accept=".pdf,.jpg,.jpeg"
                  beforeUpload={(file) => {
                    const raw = file.raw as File | undefined;
                    if (raw) void handleUpload(raw);
                    return false;
                  }}
                >
                  <Button data-testid="upload-button" theme="primary" loading={uploading}>
                    上传扫描件
                  </Button>
                </Upload>
              ) : null}
            </div>
          )}
        </section>

        <section className="drawer-section">
          <h3 className="drawer-section__title">关联节目</h3>
          {record.episodes.length === 0 ? (
            <p className="muted">暂无关联节目。</p>
          ) : (
            <ul className="episode-list">
              {record.episodes.map((episode) => (
                <li key={episode.id} className="episode-list__item">
                  <span>{episode.title}</span>
                  {episode.autoUnpublished ? (
                    <Tag size="small" theme="warning" variant="light">
                      撤销后自动下架
                    </Tag>
                  ) : episode.published ? (
                    <Tag size="small" theme="success" variant="light">
                      已发布
                    </Tag>
                  ) : (
                    <Tag size="small" theme="default" variant="light">
                      未发布
                    </Tag>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {record.status !== 'signed' ? (
          <p className="muted drawer-note">仅「已签署」状态的授权可以撤销；当前状态：{STATUS_LABEL[record.status]}。</p>
        ) : null}
      </div>
    </Drawer>
  );
}
