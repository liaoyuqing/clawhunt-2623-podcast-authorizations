export type AuthorizationStatus = 'draft' | 'signed' | 'revoked' | 'expired';

export type AuthorizationScope = 'voice' | 'portrait' | 'program';

export type AuthorizationChannel = 'wechat_mini' | 'official_site' | 'video_account' | 'podcast_app';

export type Role = 'podcast_admin' | 'podcast_editor' | 'podcast_viewer';

export interface EpisodeRef {
  id: string;
  title: string;
  published: boolean;
  publishedAt: string | null;
  /** 撤销授权时由平台自动下架的标记，用于详情抽屉说明 */
  autoUnpublished?: boolean;
}

export interface AgreementFile {
  fileName: string;
  sizeBytes: number;
  mimeType: 'application/pdf' | 'image/jpeg';
  uploadedAt: string;
}

export interface AuthorizationRecord {
  id: string;
  guestName: string;
  company: string | null;
  scopes: AuthorizationScope[];
  channels: AuthorizationChannel[];
  validFrom: string;
  validTo: string;
  status: AuthorizationStatus;
  episodes: EpisodeRef[];
  agreement: AgreementFile | null;
  revokedReason: string | null;
  revokedAt: string | null;
  updatedAt: string;
}

export interface SessionUser {
  name: string;
  role: Role;
  permissions: string[];
}

export const STATUS_LABEL: Record<AuthorizationStatus, string> = {
  draft: '草稿',
  signed: '已签署',
  revoked: '已撤销',
  expired: '已过期',
};

export const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as AuthorizationStatus[]).map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));

export const SCOPE_LABEL: Record<AuthorizationScope, string> = {
  voice: '声音',
  portrait: '肖像',
  program: '节目',
};

export const SCOPE_OPTIONS = (Object.keys(SCOPE_LABEL) as AuthorizationScope[]).map((value) => ({
  value,
  label: SCOPE_LABEL[value],
}));

export const CHANNEL_LABEL: Record<AuthorizationChannel, string> = {
  wechat_mini: '微信小程序',
  official_site: '官网',
  video_account: '视频号',
  podcast_app: '播客 App',
};

export const CHANNEL_OPTIONS = (Object.keys(CHANNEL_LABEL) as AuthorizationChannel[]).map((value) => ({
  value,
  label: CHANNEL_LABEL[value],
}));

export const ROLE_LABEL: Record<Role, string> = {
  podcast_admin: 'podcast_admin（管理员）',
  podcast_editor: 'podcast_editor（编辑）',
  podcast_viewer: 'podcast_viewer（只读）',
};
