import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PodcastAuthorizations from './PodcastAuthorizations';
import { getSession } from '../mock/iam';
import { __mockCalls, __resetMock } from '../mock/api';

const FIXED_NOW = new Date('2026-12-06T10:00:00+08:00');

describe('列表筛选与警示色（AC1）', () => {
  beforeEach(() => {
    __resetMock();
  });

  it('默认展示全部 15 条', async () => {
    render(<PodcastAuthorizations session={getSession('podcast_editor')} />);
    await waitFor(() =>
      expect(screen.getByTestId('filter-summary')).toHaveTextContent('当前筛选 15 条 / 全部 15 条'),
    );
    expect(__mockCalls.list[__mockCalls.list.length - 1]).toEqual({
      status: 'all',
      expiringOnly: false,
      channel: 'all',
    });
  });

  it('勾选「30 天内到期」后只剩 3 条已签署记录', async () => {
    const user = userEvent.setup();
    render(<PodcastAuthorizations session={getSession('podcast_editor')} />);
    await screen.findByText('沈知远');
    await user.click(screen.getByLabelText('30 天内到期'));
    await waitFor(() =>
      expect(screen.getByTestId('filter-summary')).toHaveTextContent('当前筛选 3 条 / 全部 15 条'),
    );
    expect(screen.getByText('沈知远')).toBeInTheDocument();
    expect(screen.getByText('林一舟')).toBeInTheDocument();
    expect(screen.getByText('霍明川')).toBeInTheDocument();
    expect(screen.queryByText('苏晚棠')).toBeNull();
  });

  it('注入固定基准时间 2026-12-06 后临期仍为 3 条（不依赖运行当天）', async () => {
    const user = userEvent.setup();
    render(<PodcastAuthorizations session={getSession('podcast_editor')} now={FIXED_NOW} />);
    await screen.findByText('沈知远');
    await user.click(screen.getByLabelText('30 天内到期'));
    await waitFor(() =>
      expect(screen.getByTestId('filter-summary')).toHaveTextContent('当前筛选 3 条 / 全部 15 条'),
    );
    expect(screen.getByText('沈知远')).toBeInTheDocument();
    expect(screen.getByText('林一舟')).toBeInTheDocument();
    expect(screen.getByText('霍明川')).toBeInTheDocument();
    expect(screen.queryByText('苏晚棠')).toBeNull();
    const expiringRows = screen.getAllByText(/警示：剩余 \d+ 天到期/);
    expect(expiringRows).toHaveLength(3);
    expect(screen.getByText(/警示：剩余 9 天到期/)).toBeInTheDocument();
    expect(screen.getByText('沈知远').closest('tr')).toHaveClass('auth-row--expiring');
  });

  it('30 天内到期的行带警示样式，非临期行不带', async () => {
    render(<PodcastAuthorizations session={getSession('podcast_editor')} />);
    await screen.findByText('沈知远');
    expect(screen.getByText('沈知远').closest('tr')).toHaveClass('auth-row--expiring');
    expect(screen.getByText(/警示：剩余 9 天到期/)).toBeInTheDocument();
    expect(screen.getByText('苏晚棠').closest('tr')).not.toHaveClass('auth-row--expiring');
  });
});
