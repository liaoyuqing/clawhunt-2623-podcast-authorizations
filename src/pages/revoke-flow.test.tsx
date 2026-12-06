import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PodcastAuthorizations from './PodcastAuthorizations';
import { getSession } from '../mock/iam';
import { __mockCalls, __resetMock } from '../mock/api';
import type { Role } from '../types';

function renderPage(role: Role) {
  return render(<PodcastAuthorizations session={getSession(role)} />);
}

async function openFirstRecordDrawer() {
  await screen.findByText('沈知远');
  const buttons = screen.getAllByRole('button', { name: '查看详情' });
  await userEvent.click(buttons[0]);
}

describe('撤销授权：原因必填 + 二次确认（AC2）', () => {
  beforeEach(() => {
    __resetMock();
  });

  it('未填原因点击下一步不发请求，仅填原因也不发请求，二次确认后才调用撤销接口', async () => {
    const user = userEvent.setup();
    renderPage('podcast_editor');
    await openFirstRecordDrawer();

    await user.click(await screen.findByTestId('revoke-button'));

    // 第一步：原因弹窗，提示撤销后节目自动下架
    expect(await screen.findByText(/撤销后相关已发布节目会自动下架/)).toBeInTheDocument();

    await user.click(screen.getByTestId('revoke-next'));
    expect(await screen.findByTestId('revoke-reason-error')).toHaveTextContent('请填写撤销原因');
    expect(__mockCalls.revoke).toHaveLength(0);

    // 只填写原因、尚未二次确认，仍不能发请求
    await user.type(screen.getByPlaceholderText(/请填写撤销原因/), '嘉宾提出收回肖像使用范围');
    await user.click(screen.getByTestId('revoke-next'));
    expect(await screen.findByText(/确认撤销嘉宾「沈知远」的授权/)).toBeInTheDocument();
    expect(screen.getByText(/撤销原因：嘉宾提出收回肖像使用范围/)).toBeInTheDocument();
    expect(__mockCalls.revoke).toHaveLength(0);

    // 第二次确认后才真正发出撤销请求
    await user.click(screen.getByTestId('revoke-confirm'));
    await waitFor(() => expect(__mockCalls.revoke).toHaveLength(1));
    expect(__mockCalls.revoke[0]).toEqual({ id: 'auth-001', reason: '嘉宾提出收回肖像使用范围' });
  });

  it('二次确认弹窗点「返回修改」不会发请求', async () => {
    const user = userEvent.setup();
    renderPage('podcast_editor');
    await openFirstRecordDrawer();
    await user.click(await screen.findByTestId('revoke-button'));
    await user.type(await screen.findByPlaceholderText(/请填写撤销原因/), '授权范围与合规要求不一致');
    await user.click(screen.getByTestId('revoke-next'));
    await screen.findByText(/确认撤销嘉宾「沈知远」的授权/);
    await user.click(screen.getByRole('button', { name: '返回修改' }));
    expect(__mockCalls.revoke).toHaveLength(0);
    expect(await screen.findByTestId('revoke-next')).toBeInTheDocument();
  });

  it('撤销成功后状态变为已撤销，并记录原因', async () => {
    const user = userEvent.setup();
    renderPage('podcast_editor');
    await openFirstRecordDrawer();
    await user.click(await screen.findByTestId('revoke-button'));
    await user.type(await screen.findByPlaceholderText(/请填写撤销原因/), '嘉宾提出收回肖像使用范围');
    await user.click(screen.getByTestId('revoke-next'));
    await user.click(await screen.findByTestId('revoke-confirm'));
    await waitFor(() => expect(__mockCalls.revoke).toHaveLength(1));
    await waitFor(() => {
      const table = screen.getByTestId('authorization-table');
      const row = within(table).getByText('沈知远').closest('tr');
      expect(row).toHaveTextContent('已撤销');
    });
  });
});
