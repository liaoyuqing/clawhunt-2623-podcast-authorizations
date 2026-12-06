import type { Role, SessionUser } from '../types';

/**
 * S2-IAM 接口桩：真实环境下由登录态返回角色与权限点。
 * 这里按角色内置权限点，页面只依赖权限点，不依赖角色名。
 */
const ROLE_PERMISSIONS: Record<Role, string[]> = {
  podcast_admin: [
    'podcast.authorization.read',
    'podcast.authorization.download',
    'podcast.authorization.edit',
    'podcast.authorization.revoke',
  ],
  podcast_editor: [
    'podcast.authorization.read',
    'podcast.authorization.download',
    'podcast.authorization.edit',
    'podcast.authorization.revoke',
  ],
  podcast_viewer: ['podcast.authorization.read'],
};

const USER_NAMES: Record<Role, string> = {
  podcast_admin: '栏目管理员（模拟）',
  podcast_editor: '栏目编辑（模拟）',
  podcast_viewer: '栏目访客（模拟）',
};

export const ROLES: Role[] = ['podcast_admin', 'podcast_editor', 'podcast_viewer'];

export function isRole(value: string | null | undefined): value is Role {
  return value === 'podcast_admin' || value === 'podcast_editor' || value === 'podcast_viewer';
}

export function getSession(roleParam?: string | null): SessionUser {
  const role: Role = isRole(roleParam) ? roleParam : 'podcast_editor';
  return {
    name: USER_NAMES[role],
    role,
    permissions: ROLE_PERMISSIONS[role],
  };
}

export function hasPermission(session: SessionUser, permission: string): boolean {
  return session.permissions.includes(permission);
}
