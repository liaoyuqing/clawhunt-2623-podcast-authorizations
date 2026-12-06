import { useMemo, useState } from 'react';
import { Select } from 'tdesign-react';
import PodcastAuthorizations from './pages/PodcastAuthorizations';
import { getSession, isRole, ROLES } from './mock/iam';
import { ROLE_LABEL, type Role } from './types';

interface AppProps {
  /** 测试与截图可指定初始角色；默认读取地址栏 role 参数，再退回编辑角色。 */
  initialRole?: Role;
}

function readRoleFromLocation(): Role | null {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('role');
  return isRole(value) ? value : null;
}

export default function App({ initialRole }: AppProps) {
  const [role, setRole] = useState<Role>(() => initialRole ?? readRoleFromLocation() ?? 'podcast_editor');
  const session = useMemo(() => getSession(role), [role]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <div className="app-brand">会员空间平台 · 工作台</div>
          <h1 className="app-title">播客栏目 / 嘉宾授权书管理</h1>
        </div>
        <div className="role-switcher">
          <span className="role-switcher__label">当前角色（模拟 S2-IAM）</span>
          <Select
            value={role}
            options={ROLES.map((item) => ({ value: item, label: ROLE_LABEL[item] }))}
            onChange={(value) => {
              if (isRole(value as string)) setRole(value as Role);
            }}
            style={{ width: 260 }}
          />
          <span className="role-switcher__user">{session.name}</span>
        </div>
      </header>
      <PodcastAuthorizations session={session} />
    </div>
  );
}
