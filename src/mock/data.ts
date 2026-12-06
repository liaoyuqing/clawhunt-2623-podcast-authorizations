import type { AuthorizationRecord, AuthorizationScope, EpisodeRef } from '../types';

export const MAX_AGREEMENT_BYTES = 10 * 1024 * 1024;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 以页面加载当天为基准生成相对日期，保证「30 天内到期」在任何运行日都有可演示数据。 */
function dayOffset(offset: number, base: Date = new Date()): string {
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isoOffset(offset: number, base: Date = new Date()): string {
  return new Date(base.getTime() + offset * 24 * 60 * 60 * 1000).toISOString();
}

interface SeedInput {
  id: string;
  guestName: string;
  company: string | null;
  scopes: AuthorizationScope[];
  channels: AuthorizationRecord['channels'];
  validFrom: number;
  validTo: number;
  status: AuthorizationRecord['status'];
  episodes: { title: string; published: boolean; autoUnpublished?: boolean }[];
  agreement: { fileName: string; sizeBytes: number } | null;
  revokedReason?: string;
  revokedDaysAgo?: number;
}

const SEEDS: SeedInput[] = [
  {
    id: 'auth-001',
    guestName: '沈知远',
    company: '星澜科技',
    scopes: ['voice', 'portrait', 'program'],
    channels: ['wechat_mini', 'official_site', 'podcast_app'],
    validFrom: -240,
    validTo: 9,
    status: 'signed',
    episodes: [
      { title: '第 41 期：产业资源如何变成可复用的连接', published: true },
      { title: '第 47 期：会员空间的第二增长曲线', published: true },
    ],
    agreement: { fileName: 'shen-zhiyuan-authorization.pdf', sizeBytes: 2_418_688 },
  },
  {
    id: 'auth-002',
    guestName: '林一舟',
    company: '云岫文化',
    scopes: ['voice', 'program'],
    channels: ['podcast_app', 'video_account'],
    validFrom: -300,
    validTo: 18,
    status: 'signed',
    episodes: [{ title: '第 33 期：内容品牌的长期主义', published: true }],
    agreement: { fileName: 'lin-yizhou-authorization.pdf', sizeBytes: 1_204_992 },
  },
  {
    id: 'auth-003',
    guestName: '霍明川',
    company: null,
    scopes: ['voice', 'portrait'],
    channels: ['wechat_mini'],
    validFrom: -150,
    validTo: 27,
    status: 'signed',
    episodes: [{ title: '第 52 期：独立顾问的获客路径（未发布）', published: false }],
    agreement: { fileName: 'huo-mingchuan-scan.jpg', sizeBytes: 3_845_120 },
  },
  {
    id: 'auth-004',
    guestName: '苏晚棠',
    company: '青禾咨询',
    scopes: ['voice', 'portrait', 'program'],
    channels: ['official_site', 'podcast_app', 'wechat_mini'],
    validFrom: -120,
    validTo: 120,
    status: 'signed',
    episodes: [
      { title: '第 28 期：组织变革中的中间层', published: true },
      { title: '第 36 期：顾问式销售的边界', published: true },
      { title: '第 44 期：从项目制到产品化', published: true },
    ],
    agreement: { fileName: 'su-wantang-authorization.pdf', sizeBytes: 5_662_720 },
  },
  {
    id: 'auth-005',
    guestName: '陈恪',
    company: '北辰智造',
    scopes: ['voice', 'program'],
    channels: ['podcast_app'],
    validFrom: -60,
    validTo: 240,
    status: 'signed',
    episodes: [{ title: '第 50 期：制造企业的数字化节奏', published: true }],
    agreement: { fileName: 'chen-ke-authorization.pdf', sizeBytes: 980_992 },
  },
  {
    id: 'auth-006',
    guestName: '顾亦宁',
    company: '澄海资本',
    scopes: ['voice'],
    channels: ['official_site', 'video_account'],
    validFrom: -30,
    validTo: 400,
    status: 'signed',
    episodes: [],
    agreement: null,
  },
  {
    id: 'auth-007',
    guestName: '罗沁',
    company: '木棉设计',
    scopes: ['voice', 'portrait'],
    channels: ['wechat_mini', 'official_site'],
    validFrom: -12,
    validTo: 6,
    status: 'draft',
    episodes: [],
    agreement: null,
  },
  {
    id: 'auth-008',
    guestName: '许砚',
    company: null,
    scopes: ['voice', 'portrait', 'program'],
    channels: ['podcast_app'],
    validFrom: -20,
    validTo: 60,
    status: 'draft',
    episodes: [],
    agreement: null,
  },
  {
    id: 'auth-009',
    guestName: '程一鸣',
    company: '合川物流',
    scopes: ['program'],
    channels: ['official_site'],
    validFrom: -90,
    validTo: 150,
    status: 'draft',
    episodes: [],
    agreement: null,
  },
  {
    id: 'auth-010',
    guestName: '唐隐',
    company: '远山教育',
    scopes: ['voice'],
    channels: ['wechat_mini', 'video_account', 'podcast_app'],
    validFrom: -45,
    validTo: 365,
    status: 'draft',
    episodes: [],
    agreement: null,
  },
  {
    id: 'auth-011',
    guestName: '白鹭',
    company: '拾光影像',
    scopes: ['voice', 'portrait', 'program'],
    channels: ['wechat_mini', 'official_site'],
    validFrom: -400,
    validTo: 200,
    status: 'revoked',
    episodes: [
      { title: '第 17 期：影像团队的交付管理', published: false, autoUnpublished: true },
      { title: '第 22 期：内容团队的编导分工', published: false, autoUnpublished: true },
    ],
    agreement: { fileName: 'bai-lu-authorization.pdf', sizeBytes: 2_002_944 },
    revokedReason: '嘉宾提出收回肖像使用范围，双方沟通后同意终止授权。',
    revokedDaysAgo: 8,
  },
  {
    id: 'auth-012',
    guestName: '江照',
    company: null,
    scopes: ['voice'],
    channels: ['podcast_app'],
    validFrom: -500,
    validTo: -3,
    status: 'revoked',
    episodes: [],
    agreement: { fileName: 'jiang-zhao-authorization.pdf', sizeBytes: 1_048_576 },
    revokedReason: '授权期限与内部合规要求不一致，提前撤销并重新签署。',
    revokedDaysAgo: 21,
  },
  {
    id: 'auth-013',
    guestName: '温言',
    company: '青禾咨询',
    scopes: ['voice', 'program'],
    channels: ['official_site', 'video_account'],
    validFrom: -200,
    validTo: 90,
    status: 'revoked',
    episodes: [{ title: '第 12 期：咨询项目的知识沉淀', published: false, autoUnpublished: true }],
    agreement: { fileName: 'wen-yan-authorization.pdf', sizeBytes: 3_102_720 },
    revokedReason: '栏目改版后不再使用该期素材，按流程撤销授权。',
    revokedDaysAgo: 34,
  },
  {
    id: 'auth-014',
    guestName: '邵川',
    company: '星澜科技',
    scopes: ['voice', 'program'],
    channels: ['wechat_mini', 'podcast_app'],
    validFrom: -380,
    validTo: -12,
    status: 'expired',
    episodes: [{ title: '第 08 期：企业服务的定价逻辑', published: false }],
    agreement: { fileName: 'shao-chuan-authorization.pdf', sizeBytes: 1_515_520 },
  },
  {
    id: 'auth-015',
    guestName: '叶蓁',
    company: '木棉设计',
    scopes: ['portrait'],
    channels: ['official_site'],
    validFrom: -460,
    validTo: -45,
    status: 'expired',
    episodes: [{ title: '第 05 期：设计团队的品牌方法', published: false }],
    agreement: { fileName: 'ye-zhen-scan.jpg', sizeBytes: 4_194_304 },
  },
];

export function seedAuthorizations(base: Date = new Date()): AuthorizationRecord[] {
  return SEEDS.map((seed) => {
    const episodes: EpisodeRef[] = seed.episodes.map((episode, index) => ({
      id: `${seed.id}-ep-${index + 1}`,
      title: episode.title,
      published: episode.published,
      publishedAt: episode.published ? dayOffset(-30 - index * 14, base) : null,
      autoUnpublished: episode.autoUnpublished,
    }));
    return {
      id: seed.id,
      guestName: seed.guestName,
      company: seed.company,
      scopes: [...seed.scopes],
      channels: [...seed.channels],
      validFrom: dayOffset(seed.validFrom, base),
      validTo: dayOffset(seed.validTo, base),
      status: seed.status,
      episodes,
      agreement: seed.agreement
        ? {
            fileName: seed.agreement.fileName,
            sizeBytes: seed.agreement.sizeBytes,
            mimeType: seed.agreement.fileName.endsWith('.jpg') ? 'image/jpeg' : 'application/pdf',
            uploadedAt: isoOffset(-25, base),
          }
        : null,
      revokedReason: seed.revokedReason ?? null,
      revokedAt: seed.revokedDaysAgo ? isoOffset(-seed.revokedDaysAgo, base) : null,
      updatedAt: isoOffset(-(seed.revokedDaysAgo ?? 3), base),
    };
  });
}
