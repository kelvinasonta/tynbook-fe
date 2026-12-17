import {
  LifeBuoy,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/useToast';
import { formatDate } from '../lib/format';
import type { PaginationMeta } from '../types';

type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

interface TicketUser {
  id: number;
  name: string;
  email: string;
}

interface TicketReply {
  id: number;
  support_ticket_id: number;
  user_id: number;
  is_admin_reply: boolean;
  message: string;
  created_at: string;
  user?: TicketUser | null;
}

interface SupportTicket {
  id: number;
  uuid?: string;
  ticket_number: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  last_reply_at: string | null;
  resolved_at: string | null;
  created_at: string;
  replies_count?: number;
  user?: TicketUser | null;
  assignee?: TicketUser | null;
  replies?: TicketReply[];
}

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: 'bg-sky-50 text-sky-700 border-sky-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
};

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  low: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
  normal: 'bg-sky-50 text-sky-700 border-sky-200',
  high: 'bg-amber-50 text-amber-700 border-amber-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { pushToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TicketPriority>('all');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // New Ticket Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [newPriority, setNewPriority] = useState<TicketPriority>('normal');
  const [newMessage, setNewMessage] = useState('');
  const [creating, setCreating] = useState(false);

  // Reply box
  const [replyMessage, setReplyMessage] = useState('');
  const [replying, setReplying] = useState(false);

  const searchId = useId();
  const statusFilterId = useId();
  const priorityFilterId = useId();
  const newSubjectId = useId();
  const newCategoryId = useId();
  const newPriorityId = useId();
  const newMessageId = useId();
  const replyInputId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '15');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      if (search.trim()) params.set('search', search.trim());

      apiFetch<{ tickets: SupportTicket[]; meta: PaginationMeta }>(
        `/support-tickets?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setTickets(res.tickets);
          setMeta(res.meta ?? null);
          setSelectedId((prev) => {
            if (prev && res.tickets.some((t) => t.id === prev)) return prev;
            return res.tickets[0]?.id ?? null;
          });
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof Error ? err.message : 'Unable to load support tickets.',
            severity: 'error',
          });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, statusFilter, priorityFilter, reloadTick, pushToast]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    apiFetch<{ ticket: SupportTicket }>(`/support-tickets/${selectedId}`)
      .then((res) => {
        if (active) setSelectedTicket(res.ticket);
      })
      .catch(() => {
        if (active) setSelectedTicket(null);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, reloadTick]);

  const refresh = () => setReloadTick((t) => t + 1);

  const handleSelectTicket = (ticketId: number) => {
    setSelectedId(ticketId);
    setLoadingDetail(true);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim()) {
      pushToast({ title: 'Subject and description message are required.', severity: 'error' });
      return;
    }

    setCreating(true);
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>('/support-tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: newSubject.trim(),
          category: newCategory,
          priority: newPriority,
          message: newMessage.trim(),
        }),
      });
      setShowCreateModal(false);
      setNewSubject('');
      setNewCategory('general');
      setNewPriority('normal');
      setNewMessage('');
      setSelectedId(res.ticket.id);
      setSelectedTicket(res.ticket);
      pushToast({
        title: `Support ticket ${res.ticket.ticket_number} submitted.`,
        severity: 'success',
      });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to create support ticket.',
        severity: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    setReplying(true);
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>(
        `/support-tickets/${selectedTicket.uuid ?? selectedTicket.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message: replyMessage.trim() }),
        }
      );
      setReplyMessage('');
      setSelectedTicket(res.ticket);
      pushToast({ title: `Reply sent on ${res.ticket.ticket_number}.`, severity: 'success' });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to send reply.',
        severity: 'error',
      });
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help & Support Desk"
        subtitle="Open tickets with the TynBook platform support team and track issue resolution."
        actions={
          <button
            type="button"
            onClick={() => {
              setShowCreateModal(true);
            }}
            className={BTN_PRIMARY}
          >
            <Plus className="h-4 w-4" /> New Support Ticket
          </button>
        }
      />

      {/* Filters */}
      <div className={`${CARD_CLASS} p-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={searchId} className={LABEL_CLASS}>
              Search Tickets
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={searchId}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Ticket #, subject, or category..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={statusFilterId} className={LABEL_CLASS}>
              Status
            </label>
            <select
              id={statusFilterId}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | TicketStatus);
                setPage(1);
              }}
              className={INPUT_CLASS}
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label htmlFor={priorityFilterId} className={LABEL_CLASS}>
              Priority
            </label>
            <select
              id={priorityFilterId}
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as 'all' | TicketPriority);
                setPage(1);
              }}
              className={INPUT_CLASS}
            >
              <option value="all">All priorities</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Two-Column Workspace: Ticket List + Thread Inspector */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: Tickets Table */}
        <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
          <div tabIndex={0} role="region" aria-label="Support tickets" className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-[#667085]">
                      Loading support tickets...
                    </td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        icon={LifeBuoy}
                        title="No support tickets found"
                        description="Need help with billing, tenancy, or integrations? Open a support ticket and our team will assist you."
                        action={
                          <button
                            type="button"
                            onClick={() => setShowCreateModal(true)}
                            className={BTN_PRIMARY}
                          >
                            <Plus className="h-4 w-4" /> New Ticket
                          </button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket) => {
                    const isSelected = selectedId === ticket.id;
                    return (
                      <tr
                        key={ticket.id}
                        onClick={() => handleSelectTicket(ticket.id)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-[#F9FAFB]' : 'hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold text-[#667085]">
                            {ticket.ticket_number}
                          </div>
                          <div className="font-semibold text-[#101828]">{ticket.subject}</div>
                          <div className="mt-0.5 text-xs text-[#667085] tabular-nums">
                            {ticket.replies_count ?? 0} message(s)
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-[#F9FAFB] px-2 py-0.5 text-xs font-medium capitalize text-[#4B5563]">
                            {ticket.category.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              PRIORITY_STYLES[ticket.priority] ?? PRIORITY_STYLES.normal
                            }`}
                          >
                            {ticket.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              STATUS_STYLES[ticket.status] ?? STATUS_STYLES.open
                            }`}
                          >
                            {ticket.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-[#667085] tabular-nums">
                          {formatDate(ticket.last_reply_at ?? ticket.created_at)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>

        {/* Right: Ticket Thread Panel */}
        <div className={`${CARD_CLASS} flex flex-col p-5`}>
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <LifeBuoy className="h-8 w-8 text-[#9CA3AF]" />
              <div className="mt-3 text-sm font-semibold text-[#101828]">
                Select a ticket to view conversation
              </div>
              <p className="mt-1 max-w-xs text-xs text-[#667085]">
                Click any ticket from the list or open a new support request to chat with Platform
                Support.
              </p>
            </div>
          ) : loadingDetail || !selectedTicket ? (
            <div className="py-14 text-center text-sm text-[#667085]">
              Loading ticket conversation...
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4">
              <div className="border-b border-[#EAECF0] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#667085]">
                    {selectedTicket.ticket_number}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        PRIORITY_STYLES[selectedTicket.priority] ?? PRIORITY_STYLES.normal
                      }`}
                    >
                      {selectedTicket.priority}
                    </span>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_STYLES[selectedTicket.status] ?? STATUS_STYLES.open
                      }`}
                    >
                      {selectedTicket.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
                <h2 className="mt-2 text-base font-bold text-[#101828]">
                  {selectedTicket.subject}
                </h2>
                <div className="mt-1 text-xs text-[#667085]">
                  Category: <span className="capitalize">{selectedTicket.category}</span> · Opened{' '}
                  <span className="tabular-nums">{formatDate(selectedTicket.created_at)}</span>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto pr-1">
                {(selectedTicket.replies ?? []).length === 0 ? (
                  <div className={`${SUBTLE_PANEL_CLASS} p-4 text-xs text-[#667085]`}>
                    No messages in this thread yet.
                  </div>
                ) : (
                  (selectedTicket.replies ?? []).map((rep) => (
                    <div
                      key={rep.id}
                      className={`rounded-xl border p-3.5 text-sm ${
                        rep.is_admin_reply
                          ? 'border-[#0B5D38]/20 bg-[#0B5D38] text-white'
                          : 'border-[#EAECF0] bg-[#F9FAFB] text-[#101828]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          {rep.is_admin_reply ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5 text-[#9FE624]" />
                              {rep.user?.name ?? 'Platform Super Admin'}
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-3.5 w-3.5 text-[#667085]" />
                              {rep.user?.name ?? 'Workspace Member'}
                            </>
                          )}
                        </span>
                        <span
                          className={`tabular-nums ${
                            rep.is_admin_reply ? 'text-white/70' : 'text-[#667085]'
                          }`}
                        >
                          {formatDate(rep.created_at)}
                        </span>
                      </div>
                      <p
                        className={`mt-2 whitespace-pre-line text-xs leading-relaxed ${
                          rep.is_admin_reply ? 'text-white/95' : 'text-[#374151]'
                        }`}
                      >
                        {rep.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="space-y-2.5 border-t border-[#EAECF0] pt-3">
                <label htmlFor={replyInputId} className={LABEL_CLASS}>
                  Reply to Support
                </label>
                <textarea
                  id={replyInputId}
                  rows={3}
                  required
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder={
                    selectedTicket.status === 'resolved' || selectedTicket.status === 'closed'
                      ? 'Sending a reply will reopen this ticket...'
                      : 'Write a message to Platform Support...'
                  }
                  className={INPUT_CLASS}
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={replying || !replyMessage.trim()}
                    className={BTN_PRIMARY}
                  >
                    <Send className="h-4 w-4" />
                    {replying ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Create Support Ticket Modal */}
      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="New Support Ticket"
        subtitle="Describe your issue and our platform support team will respond shortly."
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label htmlFor={newSubjectId} className={LABEL_CLASS}>
              Subject *
            </label>
            <input
              id={newSubjectId}
              type="text"
              required
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="e.g. Paystack webhook verification delay"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={newCategoryId} className={LABEL_CLASS}>
                Category
              </label>
              <select
                id={newCategoryId}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="general">General</option>
                <option value="billing">Billing &amp; Plan</option>
                <option value="payments">Payments &amp; Virtual Accounts</option>
                <option value="technical">Technical / Bug</option>
                <option value="compliance">Tax / E-Invoicing</option>
                <option value="account">Account &amp; Permissions</option>
              </select>
            </div>

            <div>
              <label htmlFor={newPriorityId} className={LABEL_CLASS}>
                Priority
              </label>
              <select
                id={newPriorityId}
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                className={INPUT_CLASS}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={newMessageId} className={LABEL_CLASS}>
              Message *
            </label>
            <textarea
              id={newMessageId}
              rows={4}
              required
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Include relevant invoice numbers, dates, or error details..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={creating} className={BTN_PRIMARY}>
              {creating ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
