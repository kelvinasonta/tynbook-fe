import { Compass, FileText, LifeBuoy, Wallet } from 'lucide-react';
import type { OptionCategory, QuickOptionItem, RouteContextSuggestion } from './types';

export const DEFAULT_ASSISTANT_NAME =
  (import.meta.env.VITE_AI_ASSISTANT_NAME as string | undefined)?.trim() || 'Judith';

export const OPTION_TABS: Array<{ id: OptionCategory; label: string; icon: typeof Compass }> = [
  { id: 'ask', label: 'Ask & Find', icon: Compass },
  { id: 'collections', label: 'Collections', icon: Wallet },
  { id: 'create', label: 'Create', icon: FileText },
  { id: 'support', label: 'Support', icon: LifeBuoy },
];

export const CATEGORY_OPTIONS: Record<OptionCategory, QuickOptionItem[]> = {
  ask: [
    {
      title: 'How much have I made?',
      subtitle: 'Live monthly, weekly & all-time collections card',
      mode: 'send_text',
      value: 'How much have I made?',
    },
    {
      title: 'Where do I add bank or Paystack?',
      subtitle: 'Jump to payout bank & payment gateways',
      mode: 'send_text',
      value: 'Where can I update my bank account or connect Paystack?',
    },
    {
      title: 'Set up WhatsApp reminders',
      subtitle: 'Connect WhatsApp & automated follow-ups',
      mode: 'send_text',
      value: 'How do I set up WhatsApp reminders?',
    },
    {
      title: 'Browse all workspace features',
      subtitle: 'Settings, team roles, tax, vault & more',
      mode: 'send_action',
      value: 'copilot:assist:navigation',
      actionLabel: 'Browse workspace guide',
    },
  ],
  collections: [
    {
      title: 'Pending Invoices',
      subtitle: 'Open balances & one-tap client reminders',
      mode: 'send_text',
      value: 'pending',
    },
    {
      title: 'Overdue Alerts',
      subtitle: 'Past-due accounts needing follow-up',
      mode: 'send_text',
      value: 'overdue',
    },
    {
      title: 'Paid This Week',
      subtitle: 'Confirmed inflows over the last 7 days',
      mode: 'send_text',
      value: 'paid',
    },
    {
      title: 'Open Quotes & Proformas',
      subtitle: 'Convert approved quotes into invoices',
      mode: 'send_text',
      value: 'quotes',
    },
  ],
  create: [
    {
      title: 'Draft a customer invoice',
      subtitle: 'Prefills an invoice prompt to customize',
      mode: 'prefill',
      value: 'Invoice Zenith Foods for 15 cartons of oil at 18,500, VAT 7.5%, due in 7 days',
    },
    {
      title: 'Prepare a quotation',
      subtitle: 'Prefills a client quote with pricing',
      mode: 'prefill',
      value: 'Quote Meridian Supplies 450,000 for Q1 logistics retainer',
    },
    {
      title: 'Issue a proforma invoice',
      subtitle: 'Prefills a proforma draft before delivery',
      mode: 'prefill',
      value: 'Proforma Acme Logistics 280,000 for fleet inspection',
    },
    {
      title: 'Add a new customer',
      subtitle: 'Create a client profile with email & phone',
      mode: 'prefill',
      value: 'Add customer ',
    },
    {
      title: 'Log an operating expense',
      subtitle: 'Record an expense with Confirm/Cancel preview',
      mode: 'prefill',
      value: 'Log expense ₦',
    },
  ],
  support: [
    {
      title: 'Talk to Human Support',
      subtitle: 'Open a direct thread with Support Desk',
      mode: 'send_action',
      value: 'copilot:assist:handoff',
      actionLabel: 'Talk to human support',
    },
    {
      title: 'Check pending transfer proofs',
      subtitle: 'See bank receipts waiting for approval',
      mode: 'send_text',
      value: 'Do I have any pending transfer proofs?',
    },
    {
      title: 'Link my WhatsApp',
      subtitle: 'Verify your phone with a 6-digit code',
      mode: 'send_text',
      value: 'Where do I link my personal WhatsApp number?',
    },
  ],
};

export function resolveRouteContext(pathname: string): RouteContextSuggestion {
  const seg = pathname.replace(/^\/org\/[^/]+/, '') || '/';

  if (seg.startsWith('/invoices')) {
    return {
      pageLabel: 'Invoices',
      chips: [
        {
          label: 'Draft new invoice',
          mode: 'prefill',
          value: 'Invoice Zenith Foods for 10 units at 25,000, VAT 7.5%, due in 7 days',
        },
        { label: 'Show overdue to nudge', mode: 'send_text', value: 'overdue' },
      ],
    };
  }
  if (seg.startsWith('/quotes') || seg.startsWith('/proformas')) {
    return {
      pageLabel: 'Quotes & Proformas',
      chips: [
        { label: 'Open quotes to convert', mode: 'send_text', value: 'quotes' },
        {
          label: 'Draft a quotation',
          mode: 'prefill',
          value: 'Quote Meridian Supplies 450,000 for Q1 retainer',
        },
      ],
    };
  }
  if (seg.startsWith('/chasers')) {
    return {
      pageLabel: 'Payment Chasers',
      chips: [
        { label: 'Overdue balances', mode: 'send_text', value: 'overdue' },
        {
          label: 'How Promises & Briefs work',
          mode: 'send_text',
          value: 'Where do I manage Promises to Pay and the morning brief?',
        },
      ],
    };
  }
  if (seg.startsWith('/payments') || seg.startsWith('/receipts')) {
    return {
      pageLabel: 'Payments',
      chips: [
        {
          label: 'Pending transfer proofs',
          mode: 'send_text',
          value: 'Do I have any pending transfer proofs?',
        },
        { label: 'Paid this week', mode: 'send_text', value: 'paid' },
      ],
    };
  }
  if (seg.startsWith('/integrations')) {
    return {
      pageLabel: 'Integrations',
      chips: [
        {
          label: 'Connect Paystack / Flutterwave',
          mode: 'send_text',
          value: 'How do I connect Paystack or Flutterwave?',
        },
        {
          label: 'Link my WhatsApp phone',
          mode: 'send_text',
          value: 'Where do I link my personal WhatsApp number?',
        },
      ],
    };
  }
  if (seg.startsWith('/customers') || seg.startsWith('/debtors')) {
    return {
      pageLabel: 'Customers',
      chips: [
        { label: 'Customer summary', mode: 'send_text', value: 'How many customers do I have?' },
        { label: 'Overdue accounts', mode: 'send_text', value: 'overdue' },
      ],
    };
  }
  if (seg.startsWith('/settings') || seg.startsWith('/templates')) {
    return {
      pageLabel: 'Settings & Branding',
      chips: [
        {
          label: 'Invoice template design',
          mode: 'send_text',
          value: 'Where can I customize my invoice template design?',
        },
        {
          label: 'Bank & VAT defaults',
          mode: 'send_text',
          value: 'Where do I update bank account and VAT rate?',
        },
      ],
    };
  }

  return {
    pageLabel: 'Dashboard',
    chips: [
      { label: 'Revenue snapshot', mode: 'send_text', value: 'How much have I made?' },
      { label: 'Pending invoices', mode: 'send_text', value: 'pending' },
    ],
  };
}

export function formatMessageTime(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDurationSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}
