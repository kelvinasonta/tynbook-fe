import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  CornerDownRight,
  FilePlus2,
  LayoutGrid,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  Mic,
  Minimize2,
  Paperclip,
  Send,
  Square,
  X,
} from 'lucide-react';
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/useAuth';
import { ApiError } from '@shared/api/api';
import { getSiteBrand, useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';
import {
  fetchCopilotSession,
  resetCopilotSession,
  sendCopilotAudio,
  sendCopilotDocument,
  sendCopilotMessage,
} from '../api';
import {
  CATEGORY_OPTIONS,
  DEFAULT_ASSISTANT_NAME,
  formatDurationSeconds,
  formatMessageTime,
  OPTION_TABS,
  resolveRouteContext,
} from '../constants';
import type {
  CopilotActionButton,
  CopilotFinancialMetrics,
  CopilotStructuredMeta,
  CopilotThreadPayload,
  CopilotViewMode,
  OptionCategory,
  QuickOptionItem,
} from '../types';

export type { CopilotViewMode };

interface CopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  businessName?: string | null;
}

function renderFormattedContent(raw: string, isUser: boolean): ReactNode {
  const lines = raw.split('\n');
  return lines.map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g);
    return (
      <Fragment key={lineIdx}>
        {lineIdx > 0 && <br />}
        {tokens.map((token, tokIdx) => {
          if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
            return (
              <strong key={tokIdx} className="font-semibold">
                {token.slice(2, -2)}
              </strong>
            );
          }
          if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
            return (
              <strong key={tokIdx} className="font-semibold">
                {token.slice(1, -1)}
              </strong>
            );
          }
          if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
            return (
              <code
                key={tokIdx}
                className={
                  isUser
                    ? 'rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white'
                    : 'rounded border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#0B5D38]'
                }
              >
                {token.slice(1, -1)}
              </code>
            );
          }
          return <Fragment key={tokIdx}>{token}</Fragment>;
        })}
      </Fragment>
    );
  });
}

export function CopilotFloatingLauncher({
  open,
  onOpen,
}: {
  open: boolean;
  onOpen: () => void;
}) {
  const brand = useSiteBrand();
  if (open) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${DEFAULT_ASSISTANT_NAME} AI assistant`}
      title={`Open ${DEFAULT_ASSISTANT_NAME} (⌘J)`}
      className="no-print fixed right-4 bottom-4 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#D0D5DD] bg-white py-2 pr-3.5 pl-2.5 text-xs font-semibold text-[#101828] shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2),0_4px_10px_-4px_rgba(16,24,40,0.08)] transition hover:-translate-y-0.5 hover:border-[#0B5D38]/45 hover:shadow-[0_16px_36px_-8px_rgba(11,93,56,0.24)] active:translate-y-0 sm:right-6 sm:bottom-6"
    >
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#EAECF0] bg-[#F9FAFB] p-1">
        <img src={brand.mark_url} alt="" className="h-full w-full object-contain" />
        <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
      </span>
      <span>{DEFAULT_ASSISTANT_NAME}</span>
      <kbd className="hidden rounded border border-[#EAECF0] bg-[#F9FAFB] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#667085] sm:inline">
        ⌘J
      </kbd>
    </button>
  );
}

export function CopilotDrawer({ open, onClose, businessName }: CopilotDrawerProps) {
  const brand = useSiteBrand();
  const location = useLocation();
  const { business } = useAuth();
  const [thread, setThread] = useState<CopilotThreadPayload | null>(null);
  const featureFlags = useFeatureFlags();
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<OptionCategory>('ask');
  const [showOptionsTray, setShowOptionsTray] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [supportsMic] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
  );
  const [viewMode, setViewMode] = useState<CopilotViewMode>(() => {
    try {
      return localStorage.getItem('tynbook_copilot_mode') === 'docked' ? 'docked' : 'floating';
    } catch {
      return 'floating';
    }
  });

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopMediaTracks = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchCopilotSession()
      .then((res) => {
        if (active) {
          setThread(res);
          setError(null);
          setLoadedOnce(true);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : `Unable to load ${DEFAULT_ASSISTANT_NAME} session.`);
          setLoadedOnce(true);
        }
      });
    return () => {
      active = false;
    };
  }, [open, businessName]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, thread?.messages.length, showOptionsTray]);

  if (!open) {
    return null;
  }

  const syncTextareaHeight = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  };

  const toggleViewMode = () => {
    const next: CopilotViewMode = viewMode === 'floating' ? 'docked' : 'floating';
    setViewMode(next);
    try {
      localStorage.setItem('tynbook_copilot_mode', next);
    } catch {
      // Ignore storage errors
    }
  };

  const sendPayload = async (payload: { text?: string; action_id?: string; action_label?: string }) => {
    setSending(true);
    setError(null);
    setShowOptionsTray(false);
    try {
      const res = await sendCopilotMessage({ ...payload, current_page: location.pathname });
      setThread(res.thread);
      if (payload.text) {
        setInput('');
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${DEFAULT_ASSISTANT_NAME} could not process your request.`);
    } finally {
      setSending(false);
    }
  };

  const sendAudioBlob = async (blob: Blob) => {
    setSending(true);
    setError(null);
    setShowOptionsTray(false);
    try {
      const res = await sendCopilotAudio(blob);
      setThread(res.thread);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Voice note could not be transcribed.');
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (sending || recording || !supportsMic) return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
        ? 'audio/ogg;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        const finalType = recorder.mimeType || 'audio/webm';
        stopMediaTracks();
        setRecording(false);
        setRecordingSeconds(0);
        if (chunks.length > 0) {
          const audioBlob = new Blob(chunks, { type: finalType });
          if (audioBlob.size > 0) {
            void sendAudioBlob(audioBlob);
          }
        }
      };

      recorder.start();
      setRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      stopMediaTracks();
      setRecording(false);
      setError('Microphone permission was denied. Allow microphone access in your browser to send voice notes.');
    }
  };

  const finishVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    audioChunksRef.current = [];
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    stopMediaTracks();
    setRecording(false);
    setRecordingSeconds(0);
  };

  const submitCurrentText = () => {
    const clean = input.trim();
    if (!clean || sending) return;
    void sendPayload({ text: clean });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentText();
  };

  const handleReset = async () => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await resetCopilotSession();
      setThread(res);
      setShowOptionsTray(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start a new chat.');
    } finally {
      setSending(false);
    }
  };

  const prefillComposer = (prompt: string) => {
    setInput(prompt);
    setShowOptionsTray(false);
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        syncTextareaHeight(textareaRef.current);
      }
    });
  };

  const handleOptionSelect = (opt: QuickOptionItem) => {
    if (opt.mode === 'prefill') {
      prefillComposer(opt.value);
      return;
    }
    if (opt.mode === 'send_action') {
      void sendPayload({ action_id: opt.value, action_label: opt.actionLabel ?? opt.title });
      return;
    }
    void sendPayload({ text: opt.value });
  };

  const messages = thread?.messages ?? [];
  const hasConversation = messages.length > 0;
  const activeWorkspaceName = thread?.business_name ?? businessName ?? 'Active Workspace';
  const assistantName = thread?.assistant_name?.trim() || DEFAULT_ASSISTANT_NAME;
  const isDocked = viewMode === 'docked';
  const routeCtx = resolveRouteContext(location.pathname);
  const showInitialSkeleton = !loadedOnce && thread === null;

  const permSet = new Set(thread?.permissions ?? []);
  const permsLoaded = Array.isArray(thread?.permissions);
  const hasModule = (key: string): boolean => {
    if (key in featureFlags && !featureFlags[key as keyof typeof featureFlags]) {
      return false;
    }
    if (Array.isArray(thread?.enabled_modules)) {
      return thread.enabled_modules.includes(key);
    }
    if (Array.isArray(business?.enabled_modules)) {
      return business.enabled_modules.includes(key);
    }
    return true;
  };

  const canCreateInvoices = hasModule('invoicing') && (!permsLoaded || permSet.has('invoices.create'));
  const canCreateQuotes = hasModule('invoicing') && (!permsLoaded || permSet.has('quotes.create'));
  const canViewInvoices = hasModule('invoicing') && (!permsLoaded || permSet.has('invoices.view'));
  const canViewQuotes = hasModule('invoicing') && (!permsLoaded || permSet.has('quotes.view'));
  const canCreateCustomers = hasModule('customers') && (!permsLoaded || permSet.has('customers.create'));
  const canViewCustomers = hasModule('customers') && (!permsLoaded || permSet.has('customers.view'));
  const canCreateExpenses = hasModule('finance') && (!permsLoaded || permSet.has('expenses.create'));
  const canViewPayments = hasModule('payments') && (!permsLoaded || permSet.has('payments.view'));
  const canViewFin =
    (hasModule('invoicing') || hasModule('payments')) &&
    (!permsLoaded || permSet.has('reports.view') || permSet.has('invoices.view') || permSet.has('payments.view'));

  const visibleTabs = OPTION_TABS.filter((tab) => {
    if (tab.id === 'collections') return canViewInvoices || canViewQuotes;
    if (tab.id === 'create') return canCreateInvoices || canCreateQuotes || canCreateCustomers || canCreateExpenses;
    return true;
  });

  const activeCategory: OptionCategory = visibleTabs.some((t) => t.id === category)
    ? category
    : (visibleTabs[0]?.id ?? 'ask');

  const visibleCategoryOptions = CATEGORY_OPTIONS[activeCategory].filter((opt) => {
    const t = opt.title.toLowerCase();
    if (t.includes('how much have i made') && !canViewFin) return false;
    if (t.includes('bank or paystack') && !hasModule('payments')) return false;
    if (t.includes('whatsapp') && !hasModule('notifications')) return false;
    if (t.includes('transfer proof') && !canViewPayments) return false;
    if ((t.includes('pending') || t.includes('overdue') || t.includes('paid')) && activeCategory === 'collections' && !canViewInvoices) return false;
    if (t.includes('quote') && activeCategory === 'collections' && !canViewQuotes) return false;
    if (t.includes('draft a customer invoice') && !canCreateInvoices) return false;
    if ((t.includes('quote') || t.includes('proforma')) && activeCategory === 'create' && !canCreateQuotes) return false;
    if (t.includes('new customer') && !canCreateCustomers) return false;
    if (t.includes('operating expense') && !canCreateExpenses) return false;
    return true;
  });

  const visibleRouteChips = routeCtx.chips.filter((chip) => {
    const v = chip.value.toLowerCase();
    if (chip.mode === 'prefill' && v.startsWith('invoice') && !canCreateInvoices) return false;
    if (chip.mode === 'prefill' && (v.startsWith('quote') || v.startsWith('proforma')) && !canCreateQuotes) return false;
    if ((v === 'pending' || v === 'overdue' || v === 'paid') && !canViewInvoices) return false;
    if (v === 'quotes' && !canViewQuotes) return false;
    if (v.includes('how much have i made') && !canViewFin) return false;
    if (v.includes('whatsapp') && !hasModule('notifications')) return false;
    if ((v.includes('paystack') || v.includes('transfer proof')) && !canViewPayments) return false;
    if (v.includes('how many customers') && !canViewCustomers) return false;
    return true;
  });

  const proactiveList = thread?.proactive_insights?.insights ?? [];

  const renderOptionsPicker = (compact = false) => (
    <div className={compact ? 'space-y-2.5' : 'space-y-3.5'}>
      {proactiveList.length > 0 && (
        <div className="rounded-xl border border-[#CDE7D8] bg-[#ECFDF3]/60 p-2.5">
          <div className="mb-1.5 flex items-center justify-between px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B5D38]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0B5D38]" />
              Needs Attention
            </span>
            <span className="text-[10px] font-medium text-[#0B5D38]">{proactiveList.length} live</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {proactiveList.slice(0, 3).map((ins) => (
              <button
                key={ins.id}
                type="button"
                disabled={sending}
                title={ins.detail}
                onClick={() => void sendPayload({ text: ins.action_prompt })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CDE7D8] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F1F17] transition hover:border-[#0B5D38] hover:text-[#0B5D38] disabled:opacity-50"
              >
                <span>{ins.title}</span>
                <ArrowUpRight className="h-3 w-3 text-[#0B5D38]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Contextual "On This Page" Smart Bar */}
      <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-2.5">
        <div className="mb-1.5 flex items-center justify-between px-0.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#344054]">
            <Compass className="h-3 w-3 text-[#0B5D38]" />
            On {routeCtx.pageLabel}
          </span>
          <span className="text-[10px] text-[#98A2B3]">Suggested</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {visibleRouteChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={sending}
              onClick={() => {
                if (chip.mode === 'prefill') {
                  prefillComposer(chip.value);
                } else {
                  void sendPayload({ text: chip.value });
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#101828] shadow-2xs transition hover:border-[#0B5D38]/45 hover:bg-[#F4FBF7] hover:text-[#0B5D38] disabled:opacity-50"
            >
              <span>{chip.label}</span>
              <ArrowUpRight className="h-3 w-3 text-[#667085]" />
            </button>
          ))}
        </div>
      </div>

      {/* Segmented Category Selector */}
      <div
        role="tablist"
        aria-label="Assistant topic categories"
        className={`grid gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1 ${
          visibleTabs.length === 4
            ? 'grid-cols-4'
            : visibleTabs.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-2'
        }`}
      >
        {visibleTabs.map((tab) => {
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tab.id)}
              className={`truncate rounded-md px-2 py-1.5 text-[11px] transition ${
                active
                  ? 'bg-white font-semibold text-[#101828] shadow-2xs'
                  : 'font-medium text-[#667085] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Category Options List */}
      <div className="space-y-1.5">
        {visibleCategoryOptions.map((opt) => (
          <button
            key={opt.title}
            type="button"
            disabled={sending}
            onClick={() => handleOptionSelect(opt)}
            className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2.5 text-left transition hover:border-[#0B5D38]/40 hover:bg-[#F9FAFB] disabled:opacity-50"
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#101828] group-hover:text-[#0B5D38]">
                {opt.title}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#667085]">{opt.subtitle}</div>
            </div>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F9FAFB] text-[#667085] transition group-hover:bg-[#EAF6EF] group-hover:text-[#0B5D38]">
              {opt.mode === 'prefill' ? (
                <FilePlus2 className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderFinancialSummaryCard = (metrics: CopilotFinancialMetrics) => {
    const rate = Math.min(100, Math.max(0, Math.round(metrics.collection_rate)));
    const hasOverdue = metrics.overdue_kobo > 0;

    return (
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white shadow-[0_4px_12px_-4px_rgba(16,24,40,0.06)]">
        <div className="grid grid-cols-2 divide-x divide-y divide-[#EAECF0]">
          <div className="p-3">
            <div className="text-[11px] font-medium text-[#667085]">Collected this month</div>
            <div className="mt-1 text-sm font-bold text-[#0B5D38] tabular-nums">
              {metrics.this_month_formatted}
            </div>
            <div className="mt-0.5 text-[10px] text-[#667085] tabular-nums">
              7d: {metrics.this_week_formatted}
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] font-medium text-[#667085]">Total collected</div>
            <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
              {metrics.all_time_formatted}
            </div>
            <div className="mt-0.5 text-[10px] text-[#667085] tabular-nums">
              {metrics.paid_count} settled invoice{metrics.paid_count === 1 ? '' : 's'}
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] font-medium text-[#667085]">Open receivables</div>
            <div className="mt-1 text-sm font-bold text-[#101828] tabular-nums">
              {metrics.receivables_formatted}
            </div>
            <div className="mt-0.5 text-[10px] text-[#667085] tabular-nums">
              {metrics.open_count} open invoice{metrics.open_count === 1 ? '' : 's'}
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] font-medium text-[#667085]">Overdue balance</div>
            <div
              className={`mt-1 text-sm font-bold tabular-nums ${
                hasOverdue ? 'text-[#B42318]' : 'text-[#101828]'
              }`}
            >
              {metrics.overdue_formatted}
            </div>
            <div className="mt-0.5 text-[10px] text-[#667085]">
              {hasOverdue ? 'Requires follow-up' : 'All accounts current'}
            </div>
          </div>
        </div>

        <div className="border-t border-[#EAECF0] bg-[#F9FAFB] px-3 py-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#475467]">Collection rate</span>
            <span className="font-semibold text-[#101828] tabular-nums">{rate}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
            <div
              className="h-full rounded-full bg-[#0B5D38]"
              style={{ width: `${rate}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderDraftReceiptCard = (meta: CopilotStructuredMeta, buttons: CopilotActionButton[]) => {
    const lines = meta.line_items ?? [];
    const docLabel = meta.doc_label || 'Invoice';

    return (
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white shadow-[0_4px_14px_-4px_rgba(16,24,40,0.08)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5">
          <div className="min-w-0">
            <span className="rounded border border-[#CDE7D8] bg-[#F4FBF7] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0B5D38]">
              Draft {docLabel}
            </span>
            <div className="mt-1 truncate text-xs font-bold text-[#101828]">
              {meta.customer_name || 'Customer'}
            </div>
          </div>
          {(meta.due_date_formatted || meta.due_date) && (
            <div className="shrink-0 text-right">
              <div className="text-[10px] text-[#667085]">Due date</div>
              <div className="text-[11px] font-semibold text-[#344054] tabular-nums">
                {meta.due_date_formatted || meta.due_date}
              </div>
            </div>
          )}
        </div>

        {lines.length > 0 && (
          <div className="divide-y divide-[#F2F4F7] px-3.5">
            {lines.map((item, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3 py-2 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-[#101828]">{item.description}</div>
                  <div className="text-[11px] text-[#667085] tabular-nums">
                    {item.quantity} × {item.unit_formatted}
                  </div>
                </div>
                <div className="shrink-0 font-semibold text-[#101828] tabular-nums">
                  {item.total_formatted}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1 border-t border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-xs">
          {meta.subtotal_formatted && (
            <div className="flex justify-between text-[11px] text-[#475467]">
              <span>Subtotal</span>
              <span className="tabular-nums">{meta.subtotal_formatted}</span>
            </div>
          )}
          {(meta.vat_kobo ?? 0) > 0 && meta.vat_formatted && (
            <div className="flex justify-between text-[11px] text-[#475467]">
              <span>VAT ({meta.vat_rate ?? 7.5}%)</span>
              <span className="tabular-nums">{meta.vat_formatted}</span>
            </div>
          )}
          {(meta.wht_kobo ?? 0) > 0 && meta.wht_formatted && (
            <div className="flex justify-between text-[11px] text-[#475467]">
              <span>WHT ({meta.wht_rate}%)</span>
              <span className="tabular-nums">-{meta.wht_formatted}</span>
            </div>
          )}
          {meta.net_payable_formatted && (
            <div className="flex justify-between border-t border-[#EAECF0] pt-1.5 text-xs font-bold text-[#101828]">
              <span>Net Payable</span>
              <span className="text-[#0B5D38] tabular-nums">{meta.net_payable_formatted}</span>
            </div>
          )}
        </div>

        {buttons.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#EAECF0] bg-white p-2.5">
            {buttons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={sending}
                onClick={() => void sendPayload({ action_id: btn.id, action_label: btn.title })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                  btn.id.includes('confirm_send')
                    ? 'flex-1 bg-[#0B5D38] text-white hover:bg-[#08472A]'
                    : btn.id.includes('cancel')
                      ? 'border border-[#D0D5DD] bg-white text-[#475467] hover:bg-[#F9FAFB]'
                      : 'border border-[#CDE7D8] bg-[#F4FBF7] text-[#0B5D38] hover:bg-[#EAF6EF]'
                }`}
              >
                {btn.title}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderLedgerListCard = (meta: CopilotStructuredMeta) => {
    const items = meta.items ?? [];
    if (items.length === 0) return null;

    const heading =
      meta.kind === 'overdue_list'
        ? 'Overdue Invoices'
        : meta.kind === 'quote_list'
          ? 'Open Quotes & Proformas'
          : 'Pending Invoices';

    return (
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white shadow-[0_4px_12px_-4px_rgba(16,24,40,0.06)]">
        <div className="flex items-center justify-between border-b border-[#EAECF0] bg-[#F9FAFB] px-3 py-2">
          <span className="text-[11px] font-semibold text-[#344054]">{heading}</span>
          {meta.total_due_formatted && (
            <span className="text-[11px] font-bold text-[#101828] tabular-nums">
              {meta.total_due_formatted}
            </span>
          )}
        </div>
        <div className="divide-y divide-[#EAECF0]">
          {items.map((row, idx) => (
            <div
              key={row.uuid ?? idx}
              className="flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-[#0B5D38]">
                    {row.invoice_number}
                  </span>
                  {typeof row.days_overdue === 'number' && row.days_overdue > 0 && (
                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 tabular-nums">
                      {row.days_overdue}d overdue
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#475467]">{row.customer}</div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="font-semibold text-[#101828] tabular-nums">
                  {row.amount_formatted}
                </span>
                {row.action_id && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      void sendPayload({
                        action_id: row.action_id,
                        action_label: `${row.action_label ?? 'Action'} ${row.invoice_number ?? ''}`.trim(),
                      })
                    }
                    className="rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-1 text-[11px] font-semibold text-[#0B5D38] transition hover:bg-[#EAF6EF] disabled:opacity-50"
                  >
                    {meta.kind === 'quote_list' ? 'Convert' : 'Nudge'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const containerClasses = isDocked
    ? 'no-print overscroll-contain fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-[480px] flex-col border-l border-[#EAECF0] bg-white shadow-[-16px_0_48px_-12px_rgba(16,24,40,0.16)] transition-[width,height,border-radius] duration-200 ease-out motion-reduce:transition-none'
    : 'no-print overscroll-contain fixed inset-x-3 bottom-3 z-50 flex h-[min(610px,calc(100vh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-[#D0D5DD] bg-white shadow-[0_24px_64px_-16px_rgba(16,24,40,0.22),0_4px_16px_-4px_rgba(16,24,40,0.08)] transition-[width,height,border-radius] duration-200 ease-out motion-reduce:transition-none sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[424px]';

  return (
    <div
      className={containerClasses}
      role="dialog"
      aria-modal="false"
      aria-label={`${assistantName} AI assistant`}
    >
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EAECF0] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-1.5 shadow-2xs">
            <img
              src={brand.mark_url}
              alt={getSiteBrand().site_name}
              className="h-full w-full object-contain"
            />
            <span
              className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
              title="Online"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[13px] font-bold tracking-tight text-[#101828]">
                {assistantName}
              </h2>
              <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B5D38]">
                AI
              </span>
            </div>
            <p className="truncate text-[11px] text-[#667085]">{activeWorkspaceName}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {hasConversation && (
            <button
              type="button"
              onClick={() => setShowOptionsTray((v) => !v)}
              title="Browse quick options"
              aria-label="Browse quick options"
              aria-pressed={showOptionsTray}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition ${
                showOptionsTray
                  ? 'border-[#0B5D38] bg-[#EAF6EF] text-[#0B5D38]'
                  : 'border-[#EAECF0] bg-[#F9FAFB] text-[#344054] hover:bg-[#F2F4F7] hover:text-[#101828]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Options</span>
            </button>
          )}

          {hasConversation && (
            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={sending}
              title="New chat"
              aria-label="New chat"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101828] disabled:opacity-40"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleViewMode}
            title={isDocked ? 'Zoom down to floating chat' : 'Expand to side panel'}
            aria-label={isDocked ? 'Zoom down to floating chat' : 'Expand to side panel'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101828]"
          >
            {isDocked ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Minimize chat (Esc)"
            aria-label={`Close ${assistantName}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#101828]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Conversation & Options Canvas */}
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain bg-white px-4 py-4">
        {showInitialSkeleton ? (
          <div className="space-y-4 py-2" aria-label="Loading conversation">
            <div className="flex items-start gap-2.5">
              <div className="h-6 w-6 shrink-0 animate-pulse rounded-lg bg-[#F2F4F7]" />
              <div className="flex-1 space-y-2 pt-0.5">
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="mt-2 h-24 w-full animate-pulse rounded-xl bg-[#F9FAFB]" />
              </div>
            </div>
          </div>
        ) : !hasConversation ? (
          <div className="space-y-3.5">
            <div className="px-0.5">
              <h3 className="text-sm font-semibold text-[#101828]">
                Hi, I&apos;m {assistantName}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
                Ask about revenue in {activeWorkspaceName}, jump to any setting, draft invoices, or reach support.
              </p>
            </div>

            {renderOptionsPicker(false)}
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, msgIndex) => {
              const isUser = msg.role === 'user';
              const isLatestMessage = msgIndex === messages.length - 1;
              const buttons = msg.structured_payload?.buttons ?? [];
              const listItems = msg.structured_payload?.list_items ?? [];
              const listTitle = msg.structured_payload?.list_title;
              const docMeta = msg.structured_payload?.structured_payload;
              const navLinks = docMeta?.nav_links ?? [];
              const followUps = docMeta?.follow_ups ?? [];
              const timestamp = formatMessageTime(msg.created_at);

              const hasFinancialCard =
                !isUser && docMeta?.kind === 'financial_summary' && Boolean(docMeta.metrics);
              const hasDraftReceiptCard =
                !isUser &&
                docMeta?.kind === 'draft_preview' &&
                Boolean(docMeta.net_payable_formatted || docMeta.line_items?.length);
              const hasLedgerCard =
                !isUser &&
                (docMeta?.kind === 'invoice_list' ||
                  docMeta?.kind === 'overdue_list' ||
                  docMeta?.kind === 'quote_list') &&
                Boolean(docMeta.items?.length);

              if (isUser) {
                return (
                  <div key={msg.id} className="group flex flex-col items-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#0B5D38] px-3.5 py-2 text-[13px] leading-relaxed text-white shadow-2xs tabular-nums">
                      {renderFormattedContent(msg.content, true)}
                    </div>
                    {/* Contextual Follow-Up Prompt Chips (latest assistant message only) */}
                    {!isUser && isLatestMessage && followUps.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {followUps.map((promptText) => (
                          <button
                            key={promptText}
                            type="button"
                            disabled={sending}
                            onClick={() => void sendPayload({ text: promptText })}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475467] transition hover:border-[#0B5D38] hover:bg-[#F4FBF7] hover:text-[#0B5D38] disabled:opacity-50"
                          >
                            <CornerDownRight className="h-3 w-3 text-[#0B5D38]" />
                            {promptText}
                          </button>
                        ))}
                      </div>
                    )}

                    {timestamp && (
                      <span className="mt-1 px-1 text-[10px] text-[#98A2B3] opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                        {timestamp}
                      </span>
                    )}
                  </div>
                );
              }

              return (
                <div key={msg.id} className="group flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1">
                    <img
                      src={brand.mark_url}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    {msg.channel === 'whatsapp' && (
                      <span className="inline-flex rounded bg-[#EAF6EF] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B5D38]">
                        Synced from WhatsApp
                      </span>
                    )}

                    {/* Prose — concise lead-in when a rich financial card renders below */}
                    {hasFinancialCard ? (
                      <div className="text-[13px] leading-relaxed text-[#344054]">
                        Revenue &amp; collections snapshot for{' '}
                        <strong className="font-semibold text-[#101828]">
                          {docMeta?.metrics?.workspace_name || activeWorkspaceName}
                        </strong>
                        :
                      </div>
                    ) : hasDraftReceiptCard ? (
                      <div className="text-[13px] leading-relaxed text-[#344054]">
                        Review this draft before confirming:
                      </div>
                    ) : hasLedgerCard ? null : (
                      <div className="text-[13px] leading-relaxed text-[#101828] tabular-nums">
                        {renderFormattedContent(msg.content, false)}
                      </div>
                    )}

                    {/* Native Financial KPI Card */}
                    {hasFinancialCard && docMeta?.metrics && renderFinancialSummaryCard(docMeta.metrics)}

                    {/* Native Mini-Invoice Receipt Card */}
                    {hasDraftReceiptCard && docMeta && renderDraftReceiptCard(docMeta, buttons)}

                    {/* Native Receivables / Quotes Ledger Card */}
                    {hasLedgerCard && docMeta && renderLedgerListCard(docMeta)}

                    {/* Created Document Pill */}
                    {docMeta?.document_uuid && docMeta?.app_url && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] px-3 py-2.5 text-xs text-[#0B5D38]">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          {docMeta.document_number}
                        </span>
                        <Link
                          to={docMeta.app_url}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
                        >
                          Open Document
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}

                    {/* Guided In-App Navigation Cards */}
                    {navLinks.length > 0 && (
                      <div className="space-y-1.5">
                        {navLinks.map((nav) => (
                          <Link
                            key={nav.url + nav.label}
                            to={nav.url}
                            className="group/nav flex items-center justify-between gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 transition hover:border-[#0B5D38]/40 hover:bg-[#F4FBF7]"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[#101828] group-hover/nav:text-[#0B5D38]">
                                {nav.label}
                              </div>
                              {nav.description && (
                                <div className="truncate text-[11px] text-[#667085]">
                                  {nav.description}
                                </div>
                              )}
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#667085] group-hover/nav:text-[#0B5D38]" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Interactive Selection List (hidden when Ledger Card already renders per-row actions) */}
                    {!hasLedgerCard && listItems.length > 0 && (
                      <div className="space-y-1.5 pt-0.5">
                        {listTitle && (
                          <div className="text-[11px] font-semibold text-[#667085]">
                            {listTitle}
                          </div>
                        )}
                        {listItems.map((row) => (
                          <button
                            key={row.id}
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              void sendPayload({ action_id: row.id, action_label: row.title })
                            }
                            className="group/row flex w-full items-center justify-between rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-left transition hover:border-[#0B5D38]/40 hover:bg-[#F4FBF7] disabled:opacity-50"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[#101828] group-hover/row:text-[#0B5D38]">
                                {row.title}
                              </div>
                              {row.description && (
                                <div className="truncate text-[11px] text-[#667085]">
                                  {row.description}
                                </div>
                              )}
                            </div>
                            <ChevronRight className="ml-2 h-3.5 w-3.5 shrink-0 text-[#98A2B3] group-hover/row:text-[#0B5D38]" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Reply Action Pills (when not already embedded inside DraftReceiptCard or LedgerCard) */}
                    {!hasDraftReceiptCard && !hasLedgerCard && buttons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {buttons.map((btn) => (
                          <button
                            key={btn.id}
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              void sendPayload({ action_id: btn.id, action_label: btn.title })
                            }
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              btn.id.includes('confirm_send')
                                ? 'bg-[#0B5D38] text-white hover:bg-[#08472A]'
                                : btn.id.includes('cancel')
                                  ? 'border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB]'
                                  : 'border border-[#EAECF0] bg-[#F9FAFB] text-[#101828] hover:border-[#CDE7D8] hover:bg-[#F4FBF7] hover:text-[#0B5D38]'
                            }`}
                          >
                            {btn.title}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Contextual Follow-Up Prompt Chips (latest assistant message only) */}
                    {!isUser && isLatestMessage && followUps.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {followUps.map((promptText) => (
                          <button
                            key={promptText}
                            type="button"
                            disabled={sending}
                            onClick={() => void sendPayload({ text: promptText })}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475467] transition hover:border-[#0B5D38] hover:bg-[#F4FBF7] hover:text-[#0B5D38] disabled:opacity-50"
                          >
                            <CornerDownRight className="h-3 w-3 text-[#0B5D38]" />
                            {promptText}
                          </button>
                        ))}
                      </div>
                    )}

                    {timestamp && (
                      <div className="text-[10px] text-[#98A2B3] opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                        {timestamp}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2.5">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1">
                  <img src={brand.mark_url} alt="" className="h-full w-full object-contain" />
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#667085]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0B5D38]" />
                  <span>{assistantName} is thinking...</span>
                </div>
              </div>
            )}

            {showOptionsTray && (
              <div className="rounded-xl border border-[#EAECF0] bg-white p-3 shadow-xs">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#101828]">Quick Options</span>
                  <button
                    type="button"
                    onClick={() => setShowOptionsTray(false)}
                    className="text-[11px] font-medium text-[#667085] hover:text-[#101828]"
                  >
                    Hide
                  </button>
                </div>
                {renderOptionsPicker(true)}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Multiline Auto-Expanding Composer + Voice Mic */}
      <footer className="relative shrink-0 border-t border-[#EAECF0] bg-white px-3.5 pt-2.5 pb-3">
        {!recording && input.startsWith('/') && (
          <div className="mb-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-1.5 shadow-xs">
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wide text-[#667085] uppercase">
              Quick Commands
            </div>
            {[
              ...(canCreateInvoices ? [{ cmd: '/invoice', desc: 'Draft an invoice from text', fill: 'Invoice ' }] : []),
              ...(canViewInvoices
                ? [
                    { cmd: '/debtors', desc: 'Who owes me the most?', send: 'Who owes me the most?' },
                    { cmd: '/overdue', desc: 'Show overdue invoices', send: 'overdue' },
                    { cmd: '/due', desc: 'Invoices due this week', send: 'What is due this week?' },
                  ]
                : []),
              ...(canViewFin ? [{ cmd: '/vat', desc: 'VAT & WHT summary this month', send: 'How much VAT this month?' }] : []),
              { cmd: '/support', desc: 'Escalate to human support', send: 'support' },
            ]
              .filter((item) => item.cmd.startsWith(input.trim().toLowerCase()))
              .map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => {
                    if (item.send) {
                      void sendPayload({ text: item.send });
                    } else if (item.fill) {
                      setInput(item.fill);
                      textareaRef.current?.focus();
                    }
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-white"
                >
                  <span className="font-mono font-semibold text-[#0B5D38]">{item.cmd}</span>
                  <span className="text-[11px] text-[#667085]">{item.desc}</span>
                </button>
              ))}
          </div>
        )}
        {recording ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-600" />
              <span>Recording voice note</span>
              <span className="font-mono tabular-nums">{formatDurationSeconds(recordingSeconds)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cancelVoiceRecording}
                className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344054] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={finishVoiceRecording}
                aria-label="Send voice note"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D38] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#08472A]"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Send
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#D0D5DD] bg-[#F9FAFB] px-3 pt-2 pb-1.5 transition focus-within:border-[#0B5D38] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0B5D38]/12"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                syncTextareaHeight(e.target);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitCurrentText();
                }
              }}
              placeholder="Ask anything — invoice, quote, pending, overdue..."
              disabled={sending}
              className="max-h-28 min-h-[24px] w-full resize-none bg-transparent text-sm leading-relaxed text-[#101828] placeholder:text-[#98A2B3] focus:outline-none sm:text-[13px]"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#98A2B3]">
                Enter to send · Shift+Enter for new line
              </span>

              <div className="flex items-center gap-1">
                {(canCreateInvoices || canCreateQuotes || canCreateExpenses) && (
                  <label
                    title="Snap / Upload LPO photo or PDF to draft invoice"
                    aria-label="Upload LPO photo or PDF"
                    className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#667085] transition hover:bg-[#EAECF0]/60 hover:text-[#101828] ${sending ? 'pointer-events-none opacity-40' : ''}`}
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="hidden"
                      disabled={sending}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setSending(true);
                        setError(null);
                        void sendCopilotDocument(file, location.pathname, input.trim() || undefined)
                          .then((res) => {
                            setThread(res.thread);
                            setInput('');
                          })
                          .catch((err) => {
                            setError(err instanceof ApiError ? err.message : 'Unable to process document.');
                          })
                          .finally(() => setSending(false));
                      }}
                    />
                  </label>
                )}

                {supportsMic && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void startVoiceRecording()}
                    title="Record voice note"
                    aria-label="Record voice note"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#667085] transition hover:bg-[#EAECF0]/60 hover:text-[#101828] disabled:opacity-40"
                  >
                    <Mic className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label={`Send message to ${assistantName}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B5D38] text-white transition hover:bg-[#08472A] disabled:cursor-not-allowed disabled:bg-[#EAECF0] disabled:text-[#98A2B3]"
                >
                  {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </form>
        )}
      </footer>
    </div>
  );
}
