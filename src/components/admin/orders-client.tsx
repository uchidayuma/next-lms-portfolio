'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export type AdminOrder = {
  id: string;
  planId: string;
  planName: string | null;
  userId: string;
  userEmail: string | null;
  status: string;
  amountJpy: number;
  installments: number;
  createdAt: string;
  updatedAt: string;
};

type OrdersClientProps = {
  orders: AdminOrder[];
};

export default function OrdersClient({ orders }: OrdersClientProps) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'pending' | 'paid' | 'failed' | 'cancelled'>('all');
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== 'all' && order.status !== status) return false;
      if (!keyword) return true;
      return (
        order.id.toLowerCase().includes(keyword) ||
        (order.planName ?? '').toLowerCase().includes(keyword) ||
        (order.userEmail ?? '').toLowerCase().includes(keyword)
      );
    });
  }, [orders, search, status]);

  async function resendEmail(orderId: string) {
    setResendingId(orderId);
    setMessage(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/resend-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'メールの再送に失敗しました。');
      }
      setMessage('領収書メールを再送しました。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'メールの再送に失敗しました。');
    } finally {
      setResendingId(null);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-token bg-[var(--color-surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">注文一覧</h2>
          <p className="text-xs text-foreground/60">プラン購入履歴とステータスを確認できます。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="注文ID・プラン名・メール検索"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-56"
          />
          <Select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="all">全て</option>
            <option value="pending">未決済</option>
            <option value="paid">支払い済み</option>
            <option value="failed">失敗</option>
            <option value="cancelled">キャンセル</option>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--color-border)] text-sm">
          <thead className="bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)] text-xs uppercase tracking-wide text-foreground/60">
            <tr>
              <th className="px-4 py-3 text-left">注文ID</th>
              <th className="px-4 py-3 text-left">プラン</th>
              <th className="px-4 py-3 text-left">ユーザー</th>
              <th className="px-4 py-3 text-right">金額</th>
              <th className="px-4 py-3 text-center">分割</th>
              <th className="px-4 py-3 text-left">ステータス</th>
              <th className="px-4 py-3 text-left">作成日時</th>
              <th className="px-4 py-3 text-center">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {filtered.map((order) => (
              <tr key={order.id} className="text-sm">
                <td className="px-4 py-3 font-mono text-xs">{order.id}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{order.planName ?? '-'}</div>
                  <div className="text-[10px] text-foreground/60">{order.planId}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{order.userEmail ?? '-'}</div>
                  <div className="text-[10px] text-foreground/60">{order.userId}</div>
                </td>
                <td className="px-4 py-3 text-right text-foreground">
                  ¥{order.amountJpy.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-center">{order.installments}</td>
                <td className="px-4 py-3">
                  <span
                    className="rounded bg-black/5 px-2 py-0.5 text-[11px] uppercase tracking-wide text-foreground/70"
                    data-status={order.status}
                  >
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-foreground/70">
                  {new Date(order.createdAt).toLocaleString('ja-JP')}
                </td>
                <td className="px-4 py-3 text-center">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={resendingId === order.id}
                    onClick={() => resendEmail(order.id)}
                  >
                    {resendingId === order.id ? '再送中…' : 'メール再送'}
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-center text-sm text-foreground/60" colSpan={8}>
                  該当する注文がありません。
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {message ? <div className="text-sm text-foreground/70">{message}</div> : null}
    </section>
  );
}

