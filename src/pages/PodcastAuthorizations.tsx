import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Dialog, MessagePlugin, Select, Table, Tag } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import AuthorizationDrawer from '../components/AuthorizationDrawer';
import RevokeAuthorizationDialog from '../components/RevokeAuthorizationDialog';
import {
  DEFAULT_FILTERS,
  daysUntil,
  isExpiringSoon,
  type AuthorizationFilters,
} from '../lib/authorization';
import {
  listAuthorizations,
  requestSignedDownloadLink,
  revokeAuthorization,
  type SignedDownloadLink,
} from '../mock/api';
import { CHANNEL_LABEL, CHANNEL_OPTIONS, SCOPE_LABEL, STATUS_LABEL, STATUS_OPTIONS, type AuthorizationRecord, type AuthorizationStatus, type SessionUser } from '../types';

const STATUS_THEME: Record<AuthorizationRecord['status'], 'default' | 'success' | 'danger' | 'warning'> = {
  draft: 'default',
  signed: 'success',
  revoked: 'danger',
  expired: 'warning',
};

interface Props {
  session: SessionUser;
  /** 可注入的固定基准时间（测试用）；缺省取当前时刻。 */
  now?: Date;
}

export default function PodcastAuthorizations({ session, now }: Props) {
  const baseNow = useMemo(() => now ?? new Date(), [now]);
  const [filters, setFilters] = useState<AuthorizationFilters>(DEFAULT_FILTERS);
  const [records, setRecords] = useState<AuthorizationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AuthorizationRecord | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<AuthorizationRecord | null>(null);
  const [link, setLink] = useState<SignedDownloadLink | null>(null);
  const [linkVisible, setLinkVisible] = useState(false);

  const refresh = useCallback(
    async (next: AuthorizationFilters = filters) => {
      setLoading(true);
      try {
        const rows = await listAuthorizations(next, baseNow);
        setRecords(rows);
      } finally {
        setLoading(false);
      }
    },
    [filters, baseNow],
  );

  useEffect(() => {
    void refresh(filters);
  }, [filters, refresh]);

  useEffect(() => {
    void listAuthorizations(DEFAULT_FILTERS, baseNow).then((rows) => setTotal(rows.length));
  }, [baseNow]);

  const openDetail = useCallback((record: AuthorizationRecord) => {
    setDetail(record);
    setDetailVisible(true);
  }, []);

  const handleUpdated = useCallback((updated: AuthorizationRecord) => {
    setDetail(updated);
    setRecords((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
  }, []);

  const handleDownload = useCallback(async (record: AuthorizationRecord) => {
    try {
      const signed = await requestSignedDownloadLink(record.id);
      setLink(signed);
      setLinkVisible(true);
    } catch (error) {
      MessagePlugin.error((error as Error).message);
    }
  }, []);

  const handleConfirmRevoke = useCallback(
    async (reason: string) => {
      if (!revokeTarget) return;
      const updated = await revokeAuthorization(revokeTarget.id, reason);
      setRevokeTarget(null);
      setDetail(updated);
      setDetailVisible(false);
      await refresh();
      MessagePlugin.success('授权已撤销，相关已发布节目已自动下架');
    },
    [revokeTarget, refresh],
  );

  const columns = useMemo<PrimaryTableCol<AuthorizationRecord>[]>(() => {
    return [
      {
        colKey: 'guestName',
        title: '嘉宾显示名',
        width: 150,
        cell: ({ row }) => (
          <div className="guest-cell">
            <span className="guest-cell__name">{row.guestName}</span>
            <span className="guest-cell__meta">更新于 {row.updatedAt.slice(0, 10)}</span>
          </div>
        ),
      },
      {
        colKey: 'company',
        title: '所属企业',
        width: 130,
        cell: ({ row }) => (row.company ? row.company : <span className="muted">—（个人嘉宾）</span>),
      },
      {
        colKey: 'scopes',
        title: '授权范围',
        width: 200,
        cell: ({ row }) => (
          <div className="tag-row">
            {row.scopes.map((scope) => (
              <Tag key={scope} variant="outline" theme="primary">
                {SCOPE_LABEL[scope]}
              </Tag>
            ))}
          </div>
        ),
      },
      {
        colKey: 'channels',
        title: '使用渠道',
        width: 190,
        cell: ({ row }) => (
          <div className="tag-row">
            {row.channels.map((channel) => (
              <Tag key={channel} variant="light" theme="default">
                {CHANNEL_LABEL[channel]}
              </Tag>
            ))}
          </div>
        ),
      },
      {
        colKey: 'validTo',
        title: '有效期',
        width: 230,
        cell: ({ row }) => {
          const soon = isExpiringSoon(row, baseNow);
          const days = daysUntil(row.validTo, baseNow);
          return (
            <div className="validity-cell">
              <span>
                {row.validFrom} ~ {row.validTo}
              </span>
              {soon ? (
                <span className="validity-cell__warning">警示：剩余 {days} 天到期</span>
              ) : null}
            </div>
          );
        },
      },
      {
        colKey: 'status',
        title: '状态',
        width: 100,
        cell: ({ row }) => (
          <Tag theme={STATUS_THEME[row.status]} variant="light">
            {STATUS_LABEL[row.status]}
          </Tag>
        ),
      },
      {
        colKey: 'episodes',
        title: '关联节目数',
        width: 110,
        align: 'center',
        cell: ({ row }) => (
          <span className="episode-count">{row.episodes.length}</span>
        ),
      },
      {
        colKey: 'actions',
        title: '操作',
        width: 100,
        fixed: 'right',
        cell: ({ row }) => (
          <Button variant="text" theme="primary" onClick={() => openDetail(row)}>
            查看详情
          </Button>
        ),
      },
    ];
  }, [openDetail, baseNow]);

  const visibleCount = records.length;

  return (
    <main className="page">
      <section className="filter-bar" aria-label="筛选条件">
        <div className="filter-item">
          <span className="filter-label">状态</span>
          <Select
            value={filters.status}
            options={[{ value: 'all', label: '全部状态' }, ...STATUS_OPTIONS]}
            onChange={(value) =>
              setFilters((prev) => ({ ...prev, status: value as AuthorizationStatus | 'all' }))
            }
            style={{ width: 150 }}
          />
        </div>
        <div className="filter-item filter-item--switch">
          <Checkbox
            checked={filters.expiringOnly}
            onChange={(checked) => setFilters((prev) => ({ ...prev, expiringOnly: checked }))}
          >
            30 天内到期
          </Checkbox>
        </div>
        <div className="filter-item">
          <span className="filter-label">使用渠道</span>
          <Select
            value={filters.channel}
            options={[{ value: 'all', label: '全部渠道' }, ...CHANNEL_OPTIONS]}
            onChange={(value) =>
              setFilters((prev) => ({ ...prev, channel: value as AuthorizationFilters['channel'] }))
            }
            style={{ width: 160 }}
          />
        </div>
        <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>
          重置筛选
        </Button>
        <div className="filter-summary" data-testid="filter-summary">
          当前筛选 <strong>{visibleCount}</strong> 条 / 全部 <strong>{total}</strong> 条
          {filters.expiringOnly ? <span className="filter-summary__hint">（仅已签署且 30 天内到期）</span> : null}
        </div>
      </section>

      <section className="table-card" data-testid="authorization-table">
        <Table
          rowKey="id"
          data={records}
          columns={columns}
          loading={loading}
          hover
          stripe
          rowClassName={(params) => (isExpiringSoon(params.row, baseNow) ? 'auth-row--expiring' : '')}
          onRowClick={({ row }) => openDetail(row)}
          empty="没有符合筛选条件的授权记录"
        />
      </section>

      <AuthorizationDrawer
        visible={detailVisible}
        record={detail}
        session={session}
        onClose={() => setDetailVisible(false)}
        onUpdated={handleUpdated}
        onDownload={handleDownload}
        onRequestRevoke={(record) => setRevokeTarget(record)}
      />

      <RevokeAuthorizationDialog
        visible={revokeTarget !== null}
        record={revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirmed={handleConfirmRevoke}
      />

      <Dialog
        visible={linkVisible}
        header="签名下载链接"
        footer={
          <Button theme="primary" onClick={() => setLinkVisible(false)}>
            知道了
          </Button>
        }
        onClose={() => setLinkVisible(false)}
        width="560px"
      >
        {link ? (
          <div className="signed-link">
            <p>链接 {Math.round(link.expiresInSeconds / 60)} 分钟内有效，过期后请重新生成。</p>
            <code className="signed-link__url">{link.url}</code>
            <p className="muted">有效至 {new Date(link.expiresAt).toLocaleString('zh-CN')}</p>
          </div>
        ) : null}
      </Dialog>
    </main>
  );
}
