import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { apiFetch } from '@shared/api/api';
import { getSiteBrand, useSiteBrand } from '@shared/utils/brand';
import { formatDate, formatDateTime } from '@shared/utils/format';
import type { PaginationMeta } from '@shared/types';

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

const STATUS_META: Record<TicketStatus, { label: string; badge: string }> = {
  open: { label: 'Open', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  in_progress: { label: 'In Progress', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  resolved: { label: 'Resolved', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  closed: { label: 'Closed', badge: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]' },
};

const PRIORITY_META: Record<TicketPriority, { label: string; badge: string }> = {
  low: { label: 'Low', badge: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]' },
  normal: { label: 'Normal', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  high: { label: 'High', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  urgent: { label: 'Urgent', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const CATEGORY_LABELS: Record<string, string> = {
  general: 'General Help',
  billing: 'Billing & Plan',
  payments: 'Payments & Payouts',
  technical: 'Technical Issue',
  compliance: 'Tax & Invoices',
  account: 'Team & Access',
};

const QUICK_TOPICS = [
  {
    category: 'payments',
    title: 'Payments & Bank Payouts',
    description: 'Help with bank transfers, virtual accounts, or card settlements.',
    suggestedSubject: 'Help with payments or bank payouts',
    icon: CreditCard,
  },
  {
    category: 'compliance',
    title: 'Invoices, Quotes & Tax',
    description: 'Questions about VAT, WHT, templates, or sending invoices.',
    suggestedSubject: 'Question about invoices or tax settings',
    icon: FileText,
  },
  {
    category: 'billing',
    title: 'Billing & Plan Changes',
    description: 'Upgrades, renewals, receipts, or workspace limits.',
    suggestedSubject: 'Help with my workspace plan or billing',
    icon: HelpCircle,
  },
  {
    category: 'account',
    title: 'Team & Account Access',
    description: 'Inviting team members, roles, or login security.',
    suggestedSubject: 'Help with team access or account settings',
    icon: Users,
  },
] as const;

export function SupportTicketsPage() {
  const brand = useSiteBrand();
  const { pushToast } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TicketPriority>('all');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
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
  const threadEndRef = useRef<HTMLDivElement>(null);

  const searchId = useId();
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
      params.set('per_page', '10');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      if (search.trim()) params.set('search', search.trim());

      apiFetch<{ tickets: SupportTicket[]; meta: PaginationMeta }>(
        `/support-tickets?${params.toString()}`,
      )
        .then((res) => {
          if (!active) return;
          setTickets(res.tickets);
          setMeta(res.meta ?? null);
          setSelectedKey((prev) =>
            prev && res.tickets.some((t) => String(t.uuid ?? t.id) === prev) ? prev : null,
          );
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof Error ? err.message : 'Unable to load support requests.',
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
    if (!selectedKey) {
      return;
    }
    let active = true;
    apiFetch<{ ticket: SupportTicket }>(`/support-tickets/${selectedKey}`)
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
  }, [selectedKey, reloadTick]);

  const activeTicket = selectedKey ? selectedTicket : null;

  const counts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    for (const t of tickets) {
      if (t.status === 'open') open += 1;
      else if (t.status === 'in_progress') inProgress += 1;
      else if (t.status === 'resolved' || t.status === 'closed') resolved += 1;
    }
    return { open, inProgress, resolved };
  }, [tickets]);

  const refresh = () => setReloadTick((t) => t + 1);

  const openNewTicketModal = (category = 'general', subject = '') => {
    setNewCategory(category);
    setNewSubject(subject);
    setNewPriority('normal');
    setNewMessage('');
    setShowCreateModal(true);
  };

  const handleSelectTicket = (ticket: SupportTicket) => {
    const key = String(ticket.uuid ?? ticket.id);
    if (key !== selectedKey) {
      setLoadingDetail(true);
      setSelectedKey(key);
    }
  };

  const handleCloseThread = () => {
    setSelectedKey(null);
    setLoadingDetail(false);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim()) {
      pushToast({ title: 'Please enter a subject and describe how we can help.', severity: 'error' });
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
      setSelectedKey(String(res.ticket.uuid ?? res.ticket.id));
      setSelectedTicket(res.ticket);
      pushToast({
        title: `Request ${res.ticket.ticket_number} sent to ${getSiteBrand().site_name} Support.`,
        severity: 'success',
      });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to submit support request.',
        severity: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const submitReply = async () => {
    if (!selectedTicket || !replyMessage.trim() || replying) return;

    setReplying(true);
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>(
        `/support-tickets/${selectedTicket.uuid ?? selectedTicket.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message: replyMessage.trim() }),
        },
      );
      setReplyMessage('');
      setSelectedTicket(res.ticket);
      pushToast({ title: `Reply sent on ${res.ticket.ticket_number}.`, severity: 'success' });
      refresh();
      setTimeout(() => threadEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to send reply.',
        severity: 'error',
      });
    } finally {
      setReplying(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReply();
  };

  const isDefaultEmpty =
    !loading &&
    tickets.length === 0 &&
    statusFilter === 'all' &&
    priorityFilter === 'all' &&
    search.trim() === '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Desk"
        subtitle={`Get help from the ${brand.site_name} team, ask questions, and follow up on your requests.`}
        actions={
          <button
            type="button"
            onClick={() => openNewTicketModal()}
            className={BTN_PRIMARY}
          >
            <Plus className="h-4 w-4" /> Contact Support
          </button>
        }
      />

      {selectedKey ? (
        <div className={`${CARD_CLASS} flex min-h-[540px] flex-col p-5 sm:p-6`}>
          {loadingDetail || !activeTicket ? (
            <div className="flex flex-1 items-center justify-center py-14 text-sm text-[#667085]">
              Loading conversation...
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4">
              {/* Thread Header */}
              <div className="border-b border-[#EAECF0] pb-4">
                <button
                  type="button"
                  onClick={handleCloseThread}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to support requests
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#667085]">
                      {activeTicket.ticket_number}
                    </span>
                    <span className="rounded-md bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                      {CATEGORY_LABELS[activeTicket.category] ?? activeTicket.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        (PRIORITY_META[activeTicket.priority] ?? PRIORITY_META.normal).badge
                      }`}
                    >
                      {(PRIORITY_META[activeTicket.priority] ?? PRIORITY_META.normal).label} Priority
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        (STATUS_META[activeTicket.status] ?? STATUS_META.open).badge
                      }`}
                    >
                      {activeTicket.status === 'resolved' && <CheckCircle2 className="h-3 w-3" />}
                      {(STATUS_META[activeTicket.status] ?? STATUS_META.open).label}
                    </span>
                  </div>
                </div>

                <h2 className="mt-2 text-base font-bold text-[#101828]">
                  {activeTicket.subject}
                </h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Opened on <span className="tabular-nums">{formatDateTime(activeTicket.created_at)}</span>
                </p>
              </div>

              {/* Messages */}
              <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto pr-1">
                {(activeTicket.replies ?? []).length === 0 ? (
                  <div className={`${SUBTLE_PANEL_CLASS} p-4 text-xs text-[#667085]`}>
                    No messages in this conversation yet.
                  </div>
                ) : (
                  (activeTicket.replies ?? []).map((rep) => (
                    <div
                      key={rep.id}
                      className={`flex ${rep.is_admin_reply ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl border px-4 py-3 text-sm ${
                          rep.is_admin_reply
                            ? 'border-[#EAECF0] bg-[#F9FAFB] text-[#101828]'
                            : 'border-[#0B5D38] bg-[#0B5D38] text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            {rep.is_admin_reply ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D38]" />
                                {rep.user?.name ? `${rep.user.name} · ${brand.site_name} Support` : `${brand.site_name} Support`}
                              </>
                            ) : (
                              <>
                                <MessageSquare className="h-3.5 w-3.5 text-[#A3E635]" />
                                {rep.user?.name ?? 'You'}
                              </>
                            )}
                          </span>
                          <span
                            className={`tabular-nums ${
                              rep.is_admin_reply ? 'text-[#667085]' : 'text-white/75'
                            }`}
                          >
                            {formatDateTime(rep.created_at)}
                          </span>
                        </div>
                        <p
                          className={`mt-2 whitespace-pre-line text-xs leading-relaxed ${
                            rep.is_admin_reply ? 'text-[#344054]' : 'text-white/95'
                          }`}
                        >
                          {rep.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Reply Box */}
              <form onSubmit={handleSendReply} className="space-y-2.5 border-t border-[#EAECF0] pt-3">
                <label htmlFor={replyInputId} className={LABEL_CLASS}>
                  Write a reply
                </label>
                <textarea
                  id={replyInputId}
                  rows={3}
                  required
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void submitReply();
                    }
                  }}
                  placeholder={
                    activeTicket.status === 'resolved' || activeTicket.status === 'closed'
                      ? 'Sending a reply will reopen this conversation...'
                      : `Write a message to ${brand.site_name} Support...`
                  }
                  className={INPUT_CLASS}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#98A2B3]">
                    Tip: Press Cmd/Ctrl + Enter to send
                  </span>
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
      ) : isDefaultEmpty ? (
        <div className="space-y-6">
          <div className={`${CARD_CLASS} p-6`}>
            <EmptyState
              icon={LifeBuoy}
              title="How can we help you today?"
              description={`You haven't opened any support requests yet. Pick a topic below or start a conversation with ${brand.site_name} Support.`}
              action={
                <button
                  type="button"
                  onClick={() => openNewTicketModal()}
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" /> Contact Support
                </button>
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {QUICK_TOPICS.map(({ category, title, description, suggestedSubject, icon: Icon }) => (
              <button
                key={category}
                type="button"
                onClick={() => openNewTicketModal(category, suggestedSubject)}
                className={`${CARD_CLASS} group flex items-start gap-3 p-4 text-left transition hover:border-[#0B5D38]/40 hover:bg-[#F9FAFB]`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF6EF] text-[#0B5D38]">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#101828] group-hover:text-[#0B5D38]">
                    {title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#667085]">{description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Status Summary & Filters */}
          <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-3 p-4`}>
            <div
              className="inline-flex flex-wrap gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1"
              role="tablist"
              aria-label="Filter requests by status"
            >
              {(
                [
                  { id: 'all', label: `All (${meta?.total ?? tickets.length})` },
                  { id: 'open', label: `Open (${counts.open})` },
                  { id: 'in_progress', label: `In Progress (${counts.inProgress})` },
                  { id: 'resolved', label: `Resolved (${counts.resolved})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.id}
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    statusFilter === tab.id
                      ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <label htmlFor={searchId} className="sr-only">
                  Search requests
                </label>
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
                <input
                  id={searchId}
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by subject or number..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="w-36">
                <label htmlFor={priorityFilterId} className="sr-only">
                  Filter by priority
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

          {/* Full-width Support Requests List */}
          <div className={`${CARD_CLASS} overflow-hidden`}>
            {loading ? (
              <div className="px-4 py-12 text-center text-sm text-[#667085]">
                Loading your support requests...
              </div>
            ) : tickets.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No matching support requests"
                description="Try clearing your search or status filter to see all your conversations."
              />
            ) : (
              <div className="divide-y divide-[#EAECF0]">
                {tickets.map((ticket) => {
                  const key = String(ticket.uuid ?? ticket.id);
                  const statusInfo = STATUS_META[ticket.status] ?? STATUS_META.open;
                  const priorityInfo = PRIORITY_META[ticket.priority] ?? PRIORITY_META.normal;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectTicket(ticket)}
                      className="flex w-full flex-col gap-2 bg-white px-5 py-4 text-left transition hover:bg-[#F9FAFB] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#667085]">
                            {ticket.ticket_number}
                          </span>
                          <span className="rounded-md bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                            {CATEGORY_LABELS[ticket.category] ?? ticket.category.replace(/_/g, ' ')}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityInfo.badge}`}
                          >
                            {priorityInfo.label}
                          </span>
                        </div>
                        <div className="truncate text-sm font-semibold text-[#101828]">
                          {ticket.subject}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 text-xs text-[#667085]">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {ticket.replies_count ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDate(ticket.last_reply_at ?? ticket.created_at)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badge}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Create Support Ticket Modal */}
      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title={`Contact ${brand.site_name} Support`}
        subtitle="Tell us what you need help with and we will get back to you by email and right here."
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label htmlFor={newSubjectId} className={LABEL_CLASS}>
              What do you need help with? *
            </label>
            <input
              id={newSubjectId}
              type="text"
              required
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="e.g. Need help setting up bank payouts or sending an invoice"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={newCategoryId} className={LABEL_CLASS}>
                Topic
              </label>
              <select
                id={newCategoryId}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="general">General Help</option>
                <option value="billing">Billing &amp; Plan</option>
                <option value="payments">Payments &amp; Payouts</option>
                <option value="compliance">Tax &amp; Invoices</option>
                <option value="account">Team &amp; Access</option>
                <option value="technical">Technical Issue</option>
              </select>
            </div>

            <div>
              <label htmlFor={newPriorityId} className={LABEL_CLASS}>
                Urgency
              </label>
              <select
                id={newPriorityId}
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                className={INPUT_CLASS}
              >
                <option value="low">Low — general question</option>
                <option value="normal">Normal — standard help</option>
                <option value="high">High — blocking my work</option>
                <option value="urgent">Urgent — payment or outage</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={newMessageId} className={LABEL_CLASS}>
              Details *
            </label>
            <textarea
              id={newMessageId}
              rows={4}
              required
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Share any invoice number, date, or what happened so we can help faster..."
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
              {creating ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
