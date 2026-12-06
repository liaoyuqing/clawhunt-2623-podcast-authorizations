import { useEffect, useState } from 'react';
import { Alert, Button, Dialog, MessagePlugin, Textarea } from 'tdesign-react';
import { publishedEpisodeCount } from '../lib/authorization';
import type { AuthorizationRecord } from '../types';

interface Props {
  visible: boolean;
  record: AuthorizationRecord | null;
  onClose: () => void;
  onConfirmed: (reason: string) => Promise<void>;
}

/**
 * 撤销授权分两步：填写原因 → 二次确认。
 * 只有第二步点「确认撤销」才会调用 onConfirmed（进而发出撤销请求）。
 */
export default function RevokeAuthorizationDialog({ visible, record, onClose, onConfirmed }: Props) {
  const [step, setStep] = useState<'reason' | 'confirm'>('reason');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setStep('reason');
      setReason('');
      setError('');
      setSubmitting(false);
    }
  }, [visible]);

  if (!record) return null;

  const publishedCount = publishedEpisodeCount(record);

  const handleNext = () => {
    if (!reason.trim()) {
      setError('请填写撤销原因');
      return;
    }
    setError('');
    setStep('confirm');
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirmed(reason.trim());
    } catch (err) {
      MessagePlugin.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible && step === 'reason'}
        header="撤销授权"
        width="560px"
        onClose={onClose}
        footer={
          <div className="dialog-footer">
            <Button onClick={onClose}>取消</Button>
            <Button data-testid="revoke-next" theme="primary" onClick={handleNext}>
              下一步
            </Button>
          </div>
        }
      >
        <Alert
          theme="warning"
          className="drawer-alert"
          message="撤销后相关已发布节目会自动下架。撤销后需要重新签署授权才能恢复使用，请谨慎操作。"
        />
        <div className="revoke-field">
          <label className="revoke-field__label">撤销原因（必填）</label>
          <Textarea
            value={reason}
            placeholder="请填写撤销原因，例如：嘉宾提出收回肖像使用范围"
            maxlength={200}
            onChange={(value) => {
              setReason(value);
              if (error) setError('');
            }}
          />
          {error ? (
            <div className="revoke-field__error" data-testid="revoke-reason-error">
              {error}
            </div>
          ) : (
            <div className="revoke-field__hint">原因将写入授权变更日志，用于后续审计。</div>
          )}
        </div>
      </Dialog>

      <Dialog
        visible={visible && step === 'confirm'}
        header="二次确认"
        width="520px"
        onClose={() => setStep('reason')}
        footer={
          <div className="dialog-footer">
            <Button onClick={() => setStep('reason')}>返回修改</Button>
            <Button
              data-testid="revoke-confirm"
              theme="danger"
              loading={submitting}
              onClick={() => void handleConfirm()}
            >
              确认撤销
            </Button>
          </div>
        }
      >
        <p className="revoke-confirm__text">
          确认撤销嘉宾「{record.guestName}」的授权？
        </p>
        <Alert
          theme="error"
          message={`撤销后相关已发布节目会自动下架。该嘉宾当前关联已发布节目 ${publishedCount} 个，撤销后将自动下架。此操作不可恢复。`}
        />
        <p className="revoke-confirm__reason">撤销原因：{reason.trim()}</p>
      </Dialog>
    </>
  );
}
