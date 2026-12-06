import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PodcastAuthorizations from './PodcastAuthorizations';
import { getSession } from '../mock/iam';
import { __resetMock } from '../mock/api';
import type { Role } from '../types';

function renderPage(role: Role) {
  return render(<PodcastAuthorizations session={getSession(role)} />);
}

async function openDrawer() {
  await screen.findByText('沈知远');
  const buttons = screen.getAllByRole('button', { name: '查看详情' });
  await userEvent.click(buttons[0]);
  await screen.findByText('授权书扫描件');
}

describe('角色权限（AC3）', () => {
  beforeEach(() => {
    __resetMock();
  });

  it('podcast_viewer 看不到下载与撤销按钮', async () => {
    renderPage('podcast_viewer');
    await openDrawer();
    expect(screen.queryByTestId('download-button')).toBeNull();
    expect(screen.queryByTestId('revoke-button')).toBeNull();
    expect(screen.queryByTestId('edit-button')).toBeNull();
    expect(screen.queryByTestId('upload-button')).toBeNull();
    expect(
      screen.getByText('当前角色为只读角色，不展示下载授权书与撤销授权操作。'),
    ).toBeInTheDocument();
  });

  it('podcast_editor 可见下载、撤销与编辑入口', async () => {
    renderPage('podcast_editor');
    await openDrawer();
    expect(await screen.findByTestId('download-button')).toBeInTheDocument();
    expect(screen.getByTestId('revoke-button')).toBeInTheDocument();
    expect(screen.getByTestId('edit-button')).toBeInTheDocument();
  });

  it('podcast_admin 同样可见下载与撤销入口', async () => {
    renderPage('podcast_admin');
    await openDrawer();
    expect(await screen.findByTestId('download-button')).toBeInTheDocument();
    expect(screen.getByTestId('revoke-button')).toBeInTheDocument();
  });
});
