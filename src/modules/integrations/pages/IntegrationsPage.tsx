import {
  BellRing,
  Check,
  Copy,
  FileCheck2,
  Landmark,
  Plug,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '@shared/components/ModalDialog';
import { McpIntegrationModal } from '../components/McpIntegrationModal';
import { PageHeader } from '@shared/components/PageHeader';
import { PageLoader } from '@shared/components/PageLoader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { getSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business, OrganizationSummary } from '@shared/types';

type IntegrationCategory = 'all' | 'payments' | 'messaging' | 'compliance' | 'ai';
type ActiveModal =
  | 'paystack'
  | 'bachs'
  | 'flutterwave'
  | 'whatsapp'
  | 'termii'
  | 'channels'
  | 'einvoicing'
  | 'mcp'
  | null;

interface ChannelSettingsPayload {
  whatsapp_mode?: 'auto' | 'platform_default' | 'custom';
  has_whatsapp_credentials: boolean;
  has_whatsapp_app_secret?: boolean;
  has_termii_credentials: boolean;
  effective_whatsapp_source?: 'custom' | 'platform_default' | 'env' | 'unconfigured';
  effective_whatsapp_phone_number_id?: string | null;
  platform_whatsapp_available?: boolean;
  effective_termii_source?: 'custom' | 'platform_default' | 'env' | 'unconfigured';
  platform_termii_available?: boolean;
  whatsapp_phone_number_id: string | null;
  whatsapp_api_version: string;
  whatsapp_template_namespace: string | null;
  termii_sender_id: string | null;
  termii_channel: 'generic' | 'dnd' | 'whatsapp';
  notification_preferences?: {
    channels?: Record<string, boolean>;
    events?: Record<string, boolean>;
  };
}

interface VirtualAccountsResponse {
  virtual_accounts?: Array<{ id: number; account_number?: string; bank_name?: string }>;
}

const CATEGORIES: Array<{ id: IntegrationCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'payments', label: 'Payments' },
  { id: 'messaging', label: 'Messaging' },
  { id: 'compliance', label: 'Compliance & Banking' },
  { id: 'ai', label: 'AI & MCP' },
];

function IntegrationLogo({ id }: { id: string }) {
  switch (id) {
    case 'paystack':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="3" y="4" width="18" height="3" rx="1.2" fill="#00C3F7" />
          <rect x="3" y="9" width="14" height="3" rx="1.2" fill="#00C3F7" />
          <rect x="3" y="14" width="18" height="3" rx="1.2" fill="#011B33" />
          <rect x="3" y="19" width="9" height="3" rx="1.2" fill="#011B33" />
        </svg>
      );
    case 'bachs':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#0F1F17" />
          <path
            d="M8.5 7.5h4.2a2.6 2.6 0 0 1 0 5.2H8.5V7.5Zm0 5.2h4.7a2.6 2.6 0 0 1 0 5.2H8.5v-5.2Z"
            fill="#A3E635"
          />
        </svg>
      );
    case 'flutterwave':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M4.5 14.5C4.5 9.8 8.3 6 13 6c3.2 0 5.9 1.7 7.3 4.3-2.6-.9-5.6-.3-7.6 1.7-1.9 1.9-4.5 2.8-8.2 2.5Z"
            fill="#FB9129"
          />
          <path
            d="M4.5 16.5c2.9.6 5.9-.1 8.1-2.2 2.1-2 5-2.6 7.7-1.6-1.4 3.1-4.5 5.3-8.1 5.3-3.5 0-6.5-1.1-7.7-1.5Z"
            fill="#F5A623"
          />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.1 4.1 4.2-1.1A9.9 9.9 0 1 0 12 2Z"
            fill="#25D366"
          />
          <path
            d="M16.5 14.2c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1-.2.2-.6.7-.7.9-.1.1-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.3 0-.4.1-.6l.4-.5c.1-.2.1-.3.1-.4 0-.1-.5-1.2-.7-1.6-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9 0 1.1.8 2.2.9 2.4.1.1 1.6 2.5 3.9 3.5.6.2 1 .4 1.3.5.6.2 1.1.1 1.5.1.5-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.4-.3Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'termii':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#0B5D38" />
          <path d="M7 8h10v2.4h-3.7V17h-2.6v-6.6H7V8Z" fill="#FFFFFF" />
        </svg>
      );
    case 'channels':
      return <BellRing className="h-4.5 w-4.5 text-[#0B5D38]" />;
    case 'einvoicing':
      return <FileCheck2 className="h-4.5 w-4.5 text-[#0B5D38]" />;
    case 'mcp':
      return <ShieldCheck className="h-4.5 w-4.5 text-[#0B5D38]" />;
    default:
      return <Landmark className="h-4.5 w-4.5 text-[#0B5D38]" />;
  }
}

export function IntegrationsPage() {
  const { business, role, hasPermission, organizations, setBusiness } = useAuth();
  const { pushToast } = useToast();
  const featureFlags = useFeatureFlags();
  const canManageOrg =
    role === 'owner' || hasPermission('settings.edit') || hasPermission('settings.manage');
  const canManageChannels =
    role === 'owner' || hasPermission('settings.manage') || hasPermission('integrations.manage');
  const isStarterPlan = !business?.plan || business.plan === 'starter';
  const isNgnBusiness = !business?.currency || business.currency.toUpperCase() === 'NGN';

  const [category, setCategory] = useState<IntegrationCategory>('all');
  const [search, setSearch] = useState('');
  const [channelSettings, setChannelSettings] = useState<ChannelSettingsPayload | null>(null);
  const [virtualAccountCount, setVirtualAccountCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Modal form states
  const [paystackForm, setPaystackForm] = useState({
    paystack_payment_link: '',
    paystack_public_key: '',
    paystack_secret_key: '',
    clear_paystack_secret_key: false,
    make_active: false,
  });
  const [bachsForm, setBachsForm] = useState({
    bachs_secret_key: '',
    bachs_webhook_secret: '',
    clear_bachs_secret_key: false,
    make_active: false,
  });
  const [flutterwaveForm, setFlutterwaveForm] = useState({
    flutterwave_public_key: '',
    flutterwave_secret_key: '',
    flutterwave_encryption_key: '',
    flutterwave_webhook_secret: '',
    clear_flutterwave_secret_key: false,
    make_active: false,
  });
  const [waForm, setWaForm] = useState({
    whatsapp_mode: 'auto' as 'auto' | 'platform_default' | 'custom',
    whatsapp_phone_number_id: '',
    whatsapp_api_version: 'v20.0',
    whatsapp_template_namespace: '',
    whatsapp_token: '',
    whatsapp_app_secret: '',
    clear_whatsapp_token: false,
    clear_whatsapp_app_secret: false,
  });
  const [waTestPhone, setWaTestPhone] = useState('');
  const [waTestSending, setWaTestSending] = useState(false);
  const [waTestFeedback, setWaTestFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [termiiForm, setTermiiForm] = useState({
    termii_sender_id: '',
    termii_channel: 'generic' as 'generic' | 'dnd' | 'whatsapp',
    termii_api_key: '',
    clear_termii_key: false,
  });
  const [channelsForm, setChannelsForm] = useState({
    email: true,
    whatsapp: true,
    sms: false,
  });
  const [einvoiceForm, setEinvoiceForm] = useState({
    einvoice_mode: 'readiness',
    einvoice_provider: 'nrs_mbs_app',
    einvoice_endpoint_url: '',
    einvoice_client_id: '',
    einvoice_api_secret: '',
  });

  useEffect(() => {
    let active = true;

    const loadChannels = apiFetch<{ settings: ChannelSettingsPayload }>('/chasers/settings')
      .then((res) => {
        if (!active) return;
        const s = res.settings;
        setChannelSettings(s);
        setWaForm({
          whatsapp_mode: s.whatsapp_mode ?? 'auto',
          whatsapp_phone_number_id: s.whatsapp_phone_number_id ?? '',
          whatsapp_api_version: s.whatsapp_api_version || 'v20.0',
          whatsapp_template_namespace: s.whatsapp_template_namespace ?? '',
          whatsapp_token: '',
          whatsapp_app_secret: '',
          clear_whatsapp_token: false,
          clear_whatsapp_app_secret: false,
        });
        setTermiiForm({
          termii_sender_id: s.termii_sender_id ?? '',
          termii_channel: s.termii_channel || 'generic',
          termii_api_key: '',
          clear_termii_key: false,
        });
        setChannelsForm({
          email: s.notification_preferences?.channels?.email ?? true,
          whatsapp: s.notification_preferences?.channels?.whatsapp ?? true,
          sms: s.notification_preferences?.channels?.sms ?? false,
        });
      })
      .catch(() => {
        // Ignore if user lacks channel read permission
      });

    const loadVirtualAccounts =
      featureFlags.finance && (hasPermission('expenses.view') || role === 'owner')
        ? apiFetch<VirtualAccountsResponse>('/finance/virtual-accounts')
            .then((res) => {
              if (!active) return;
              setVirtualAccountCount(res.virtual_accounts?.length ?? 0);
            })
            .catch(() => {
              if (active) setVirtualAccountCount(null);
            })
        : Promise.resolve();

    Promise.all([loadChannels, loadVirtualAccounts]).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [business?.uuid, featureFlags.finance, hasPermission, role]);

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/paystack`
      : '/api/webhooks/paystack';

  const bachsWebhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/bachs`
      : '/api/webhooks/bachs';

  const flutterwaveWebhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/flutterwave`
      : '/api/webhooks/flutterwave';

  const copyWebhook = async (urlToCopy: string = webhookUrl) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const openModal = useCallback((modal: ActiveModal) => {
    setError(null);
    setWaTestFeedback(null);
    if (modal === 'paystack') {
      setPaystackForm({
        paystack_payment_link: business?.paystack_payment_link ?? '',
        paystack_public_key: business?.paystack_public_key ?? '',
        paystack_secret_key: '',
        clear_paystack_secret_key: false,
        make_active: (business?.preferred_payment_gateway ?? 'paystack') === 'paystack',
      });
    } else if (modal === 'bachs') {
      setBachsForm({
        bachs_secret_key: '',
        bachs_webhook_secret: '',
        clear_bachs_secret_key: false,
        make_active: business?.preferred_payment_gateway === 'bachs',
      });
    } else if (modal === 'flutterwave') {
      setFlutterwaveForm({
        flutterwave_public_key: business?.flutterwave_public_key ?? '',
        flutterwave_secret_key: '',
        flutterwave_encryption_key: '',
        flutterwave_webhook_secret: '',
        clear_flutterwave_secret_key: false,
        make_active: business?.preferred_payment_gateway === 'flutterwave',
      });
    } else if (modal === 'einvoicing') {
      setEinvoiceForm({
        einvoice_mode: business?.einvoice_mode ?? 'readiness',
        einvoice_provider: business?.einvoice_provider ?? 'nrs_mbs_app',
        einvoice_endpoint_url: business?.einvoice_endpoint_url ?? '',
        einvoice_client_id: business?.einvoice_client_id ?? '',
        einvoice_api_secret: '',
      });
    }
    setActiveModal(modal);
  }, [business]);

  const saveOrganizationFields = async (patch: Record<string, unknown>, successMsg: string) => {
    if (!business) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ business: Business; organizations?: OrganizationSummary[] }>(
        `/organizations/${business.uuid}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: business.name,
            default_vat_rate: business.default_vat_rate ?? 7.5,
            default_wht_rate: business.default_wht_rate ?? 0,
            invoice_prefix: business.invoice_prefix ?? 'INV',
            ...patch,
          }),
        }
      );
      setBusiness(res.business, res.organizations ?? organizations);
      pushToast({ title: successMsg, severity: 'success' });
      setActiveModal(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to save integration settings.';
      setError(msg);
      pushToast({ title: msg, severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestWhatsApp = async () => {
    if (!waTestPhone.trim()) {
      setWaTestFeedback({ type: 'error', message: 'Enter a phone number with country code (e.g. +2348031234567).' });
      return;
    }
    setWaTestSending(true);
    setWaTestFeedback(null);
    try {
      const res = await apiFetch<{ message: string; wamid?: string; mode?: string }>('/integrations/whatsapp/test', {
        method: 'POST',
        body: JSON.stringify({ to_phone: waTestPhone.trim() }),
      });
      setWaTestFeedback({
        type: 'success',
        message: `${res.message} (${res.mode ?? 'whatsapp'}${res.wamid ? ` · ${res.wamid}` : ''})`,
      });
    } catch (err) {
      setWaTestFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Unable to send test WhatsApp message.',
      });
    } finally {
      setWaTestSending(false);
    }
  };

  const saveChannelSettings = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ settings: ChannelSettingsPayload }>('/chasers/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setChannelSettings(res.settings);
      pushToast({ title: successMsg, severity: 'success' });
      setActiveModal(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to update channel settings.';
      setError(msg);
      pushToast({ title: msg, severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const cards = useMemo(
    () => [
      {
        id: 'paystack',
        name: 'Paystack',
        category: 'payments' as const,
        description: 'Accept instant card, bank transfer & USSD payments on client invoices.',
        connected: Boolean(business?.has_paystack_credentials || business?.paystack_payment_link),
        enabled:
          Boolean(business?.has_paystack_credentials || business?.paystack_payment_link) &&
          (business?.preferred_payment_gateway ?? 'paystack') === 'paystack',
        statusLabel:
          business?.has_paystack_credentials || business?.paystack_payment_link
            ? (business?.preferred_payment_gateway ?? 'paystack') === 'paystack'
              ? 'Active'
              : 'Ready'
            : 'Not configured',
        action: () => {
          setShowAdvanced(false);
          openModal('paystack');
        },
        actionLabel: 'Update keys',
      },
      {
        id: 'bachs',
        name: 'Bachs',
        category: 'payments' as const,
        description: 'Accept local & global cards, NGN transfers, mobile money, and stablecoins.',
        connected: Boolean(business?.has_bachs_credentials),
        enabled:
          Boolean(business?.has_bachs_credentials) &&
          business?.preferred_payment_gateway === 'bachs',
        statusLabel: business?.has_bachs_credentials
          ? business?.preferred_payment_gateway === 'bachs'
            ? 'Active'
            : 'Ready'
          : 'Not configured',
        action: () => {
          setShowAdvanced(false);
          openModal('bachs');
        },
        actionLabel: 'Update keys',
      },
      {
        id: 'flutterwave',
        name: 'Flutterwave',
        category: 'payments' as const,
        description: 'Collect Naira & multi-currency card, bank transfer, USSD & mobile payments.',
        connected: Boolean(business?.has_flutterwave_credentials),
        enabled:
          Boolean(business?.has_flutterwave_credentials) &&
          business?.preferred_payment_gateway === 'flutterwave',
        statusLabel: business?.has_flutterwave_credentials
          ? business?.preferred_payment_gateway === 'flutterwave'
            ? 'Active'
            : 'Ready'
          : 'Not configured',
        action: () => {
          setShowAdvanced(false);
          openModal('flutterwave');
        },
        actionLabel: 'Update keys',
      },
      {
        id: 'whatsapp',
        name: 'WhatsApp Reminders',
        category: 'messaging' as const,
        description: 'Send invoice reminders, payment links, and receipts on WhatsApp.',
        connected: Boolean(
          channelSettings?.has_whatsapp_credentials ||
            (channelSettings?.effective_whatsapp_source &&
              channelSettings.effective_whatsapp_source !== 'unconfigured')
        ),
        enabled:
          Boolean(channelsForm.whatsapp) &&
          Boolean(
            channelSettings?.has_whatsapp_credentials ||
              (channelSettings?.effective_whatsapp_source &&
                channelSettings.effective_whatsapp_source !== 'unconfigured')
          ),
        statusLabel: !channelsForm.whatsapp
          ? 'Paused'
          : channelSettings?.effective_whatsapp_source === 'custom'
            ? 'Custom Active'
            : channelSettings?.effective_whatsapp_source === 'platform_default' ||
                channelSettings?.effective_whatsapp_source === 'env'
              ? 'Active'
              : isStarterPlan
                ? 'Growth+'
                : 'Not configured',
        action: () => {
          setShowAdvanced(false);
          openModal('whatsapp');
        },
        actionLabel: 'Update keys',
      },
      {
        id: 'termii',
        name: 'SMS Reminders (Termii)',
        category: 'messaging' as const,
        description: 'Send SMS payment reminders and alerts across Nigerian networks.',
        connected: Boolean(channelSettings?.has_termii_credentials),
        enabled: Boolean(channelsForm.sms) && Boolean(channelSettings?.has_termii_credentials),
        statusLabel: !channelsForm.sms
          ? 'Paused'
          : channelSettings?.has_termii_credentials
            ? 'Active'
            : isStarterPlan
              ? 'Growth+'
              : 'Not configured',
        action: () => {
          setShowAdvanced(false);
          openModal('termii');
        },
        actionLabel: 'Update keys',
      },
      {
        id: 'channels',
        name: 'Delivery Channels',
        category: 'messaging' as const,
        description: 'Control which outbound channels (Email, WhatsApp, SMS) are active for reminders.',
        connected: Boolean(channelsForm.email || channelsForm.whatsapp || channelsForm.sms),
        enabled: Boolean(channelsForm.email || channelsForm.whatsapp || channelsForm.sms),
        statusLabel:
          [
            channelsForm.email ? 'Email' : null,
            channelsForm.whatsapp ? 'WhatsApp' : null,
            channelsForm.sms ? 'SMS' : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Paused',
        action: () => openModal('channels'),
        actionLabel: 'Manage settings',
      },
      ...(isNgnBusiness
        ? [
            {
              id: 'einvoicing',
              name: 'Tax E-Invoicing (NRS / FIRS)',
              category: 'compliance' as const,
              description: 'Prepare invoices for Nigerian tax e-invoicing readiness and live submission.',
              connected: Boolean(business?.einvoice_mode && business.einvoice_mode !== 'disabled'),
              enabled: Boolean(business?.einvoice_mode && business.einvoice_mode !== 'disabled'),
              statusLabel:
                business?.einvoice_mode === 'production'
                  ? 'Live'
                  : business?.einvoice_mode === 'sandbox'
                    ? 'Test Mode'
                    : business?.einvoice_mode === 'disabled'
                      ? 'Off'
                      : 'Ready',
              action: () => {
                setShowAdvanced(false);
                openModal('einvoicing');
              },
              actionLabel: 'Update keys',
            },
          ]
        : []),
      ...(featureFlags.finance
        ? [
            {
              id: 'banking',
              name: 'Bank Accounts & Auto-Matching',
              category: 'compliance' as const,
              description: 'Dedicated bank account numbers for instant transfer matching.',
              connected: (virtualAccountCount ?? 0) > 0,
              enabled: (virtualAccountCount ?? 0) > 0,
              statusLabel:
                virtualAccountCount !== null
                  ? virtualAccountCount > 0
                    ? `${virtualAccountCount} account${virtualAccountCount === 1 ? '' : 's'}`
                    : 'Ready'
                  : 'Finance OS',
              to: orgPath(business?.uuid, '/finance'),
              actionLabel: 'Open Finance OS',
            },
          ]
        : []),
      ...(featureFlags.mcp !== false
        ? [
            {
              id: 'mcp',
              name: 'Model Context Protocol (MCP)',
              category: 'ai' as const,
              description:
                'Connect external AI assistants (Claude, ChatGPT, Cursor) to your workspace with zero-leak RBAC & token isolation.',
              connected: false,
              enabled: false,
              statusLabel: 'Pattern',
              action: () => {
                setShowAdvanced(false);
                openModal('mcp');
              },
              actionLabel: 'View MCP pattern',
            },
          ]
        : []),
    ],
    [business, channelSettings, channelsForm, featureFlags.finance, featureFlags.mcp, isNgnBusiness, isStarterPlan, openModal, virtualAccountCount]
  );

  const handleToggleIntegration = async (item: (typeof cards)[number]) => {
    if (togglingId || saving) return;

    if (item.id === 'banking') {
      if (item.to) window.location.assign(item.to);
      return;
    }

    if (item.id === 'mcp') {
      openModal('mcp');
      return;
    }

    if (item.id === 'paystack' || item.id === 'bachs' || item.id === 'flutterwave') {
      if (!item.connected) {
        item.action?.();
        return;
      }
      if (!canManageOrg) return;
      if (!item.enabled) {
        setTogglingId(item.id);
        await saveOrganizationFields(
          { preferred_payment_gateway: item.id },
          `${item.name} is now your active online checkout gateway.`,
        );
        setTogglingId(null);
      } else {
        const fallback = (['paystack', 'bachs', 'flutterwave'] as const).find(
          (g) =>
            g !== item.id &&
            ((g === 'paystack' && (business?.has_paystack_credentials || business?.paystack_payment_link)) ||
              (g === 'bachs' && business?.has_bachs_credentials) ||
              (g === 'flutterwave' && business?.has_flutterwave_credentials)),
        );
        if (fallback) {
          setTogglingId(item.id);
          await saveOrganizationFields(
            { preferred_payment_gateway: fallback },
            `Switched active checkout gateway to ${fallback}.`,
          );
          setTogglingId(null);
        } else {
          item.action?.();
        }
      }
      return;
    }

    if (item.id === 'whatsapp') {
      if (!canManageChannels) return;
      const next = !channelsForm.whatsapp;
      if (next && !item.connected) {
        item.action?.();
        return;
      }
      setTogglingId('whatsapp');
      const nextChannels = { ...channelsForm, whatsapp: next };
      setChannelsForm(nextChannels);
      await saveChannelSettings(
        { notification_preferences: { channels: nextChannels } },
        next ? 'WhatsApp reminders turned on.' : 'WhatsApp reminders turned off.',
      );
      setTogglingId(null);
      return;
    }

    if (item.id === 'termii') {
      if (!canManageChannels) return;
      const next = !channelsForm.sms;
      if (next && !item.connected) {
        item.action?.();
        return;
      }
      setTogglingId('termii');
      const nextChannels = { ...channelsForm, sms: next };
      setChannelsForm(nextChannels);
      await saveChannelSettings(
        { notification_preferences: { channels: nextChannels } },
        next ? 'SMS reminders turned on.' : 'SMS reminders turned off.',
      );
      setTogglingId(null);
      return;
    }

    if (item.id === 'channels') {
      if (!canManageChannels) return;
      const next = !item.enabled;
      setTogglingId('channels');
      const nextChannels = next
        ? { email: true, whatsapp: true, sms: channelsForm.sms }
        : { email: false, whatsapp: false, sms: false };
      setChannelsForm(nextChannels);
      await saveChannelSettings(
        { notification_preferences: { channels: nextChannels } },
        next ? 'Delivery channels enabled.' : 'All outbound reminder channels paused.',
      );
      setTogglingId(null);
      return;
    }

    if (item.id === 'einvoicing') {
      if (!canManageOrg) return;
      const nextMode = item.enabled ? 'disabled' : 'readiness';
      setTogglingId('einvoicing');
      await saveOrganizationFields(
        { einvoice_mode: nextMode },
        nextMode === 'disabled' ? 'Tax E-Invoicing turned off.' : 'Tax E-Invoicing readiness enabled.',
      );
      setTogglingId(null);
    }
  };

  const visibleCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.statusLabel.toLowerCase().includes(q)
      );
    });
  }, [cards, category, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        subtitle="Connect payment providers, messaging channels, and tax compliance tools"
      />

      {/* Quiet filter & search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((item) => {
            const active = category === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#0F1F17] text-white'
                    : 'border border-[#E5EAE7] bg-white text-[#52635A] hover:bg-[#F8FAF9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98A2B3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search integrations..."
            className={`${INPUT_CLASS} pl-8`}
          />
        </div>
      </div>

      {loading ? (
        <div className={CARD_CLASS}>
          <PageLoader label="Loading workspace integrations..." minHeightClass="min-h-[220px] py-14" />
        </div>
      ) : visibleCards.length === 0 ? (
        <div className={`${CARD_CLASS} py-14 text-center`}>
          <Plug className="motion-float mx-auto h-7 w-7 text-[#98A2B3]" />
          <p className="mt-2 text-sm font-medium text-[#0F1F17]">No matching integrations</p>
          <p className="mt-1 text-xs text-[#52635A]">Try clearing your search or switching category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((item) => {
            const busy = togglingId === item.id;

            return (
              <div
                key={item.id}
                className={`group motion-lift flex flex-col justify-between rounded-xl border bg-white p-5 transition ${
                  item.enabled
                    ? 'border-[#0B5D38] ring-1 ring-[#0B5D38]/10'
                    : 'border-[#E5EAE7] hover:border-[#CDE7D8]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5EAE7] bg-[#F8FAF9]">
                      <IntegrationLogo id={item.id} />
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.enabled}
                      aria-label={`Toggle ${item.name}`}
                      disabled={busy}
                      onClick={() => void handleToggleIntegration(item)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:opacity-50 ${
                        item.enabled ? 'bg-[#0B5D38]' : 'bg-[#E5EAE7]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200 ${
                          item.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-sm font-semibold text-[#0F1F17]">{item.name}</h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#52635A]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                  {item.to ? (
                    <Link
                      to={item.to}
                      className="text-xs font-medium text-[#0B5D38] hover:underline"
                    >
                      {item.actionLabel} →
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={item.action}
                      className="text-xs font-medium text-[#0B5D38] hover:underline"
                    >
                      {item.actionLabel} →
                    </button>
                  )}
                  <span
                    className={`text-[11px] font-medium ${
                      item.enabled ? 'text-[#0B5D38]' : 'text-[#52635A]'
                    }`}
                  >
                    {busy ? 'Updating...' : item.statusLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Paystack Modal */}
      <ModalDialog
        open={activeModal === 'paystack'}
        onClose={() => setActiveModal(null)}
        title="Connect Paystack"
        subtitle="Let clients pay your invoices online with card, bank transfer, or USSD"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>Paystack Payment Page / Link (Optional)</label>
            <input
              type="url"
              value={paystackForm.paystack_payment_link}
              onChange={(e) => setPaystackForm((p) => ({ ...p, paystack_payment_link: e.target.value }))}
              placeholder="https://paystack.com/pay/your-business"
              className={INPUT_CLASS}
              disabled={!canManageOrg}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Paystack Public Key (Optional)</label>
              <input
                type="text"
                value={paystackForm.paystack_public_key}
                onChange={(e) => setPaystackForm((p) => ({ ...p, paystack_public_key: e.target.value }))}
                placeholder="pk_live_... or pk_test_..."
                className={INPUT_CLASS}
                disabled={!canManageOrg}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                Paystack Secret Key{' '}
                {business?.has_paystack_credentials && (
                  <span className="font-normal text-[#0B5D38]">(Saved)</span>
                )}
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={paystackForm.paystack_secret_key}
                onChange={(e) => setPaystackForm((p) => ({ ...p, paystack_secret_key: e.target.value }))}
                placeholder={business?.has_paystack_credentials ? '•••• (leave blank to keep)' : 'sk_live_... or sk_test_...'}
                className={INPUT_CLASS}
                disabled={!canManageOrg || paystackForm.clear_paystack_secret_key}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#101828]">
            <input
              type="checkbox"
              checked={paystackForm.make_active}
              onChange={(e) => setPaystackForm((p) => ({ ...p, make_active: e.target.checked }))}
              disabled={!canManageOrg}
              className="rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Use Paystack as active &ldquo;Pay Online&rdquo; checkout gateway on client invoices
          </label>

          {business?.has_paystack_credentials && canManageOrg && (
            <label className="flex items-center gap-2 text-xs text-[#475467]">
              <input
                type="checkbox"
                checked={paystackForm.clear_paystack_secret_key}
                onChange={(e) =>
                  setPaystackForm((p) => ({
                    ...p,
                    clear_paystack_secret_key: e.target.checked,
                    paystack_secret_key: e.target.checked ? '' : p.paystack_secret_key,
                  }))
                }
              />
              Remove saved Paystack secret key
            </label>
          )}

          <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#344054]">Webhook URL</span>
              <button
                type="button"
                onClick={() => void copyWebhook(webhookUrl)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5D38] hover:underline"
              >
                {copiedWebhook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedWebhook ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-[#475467]">{webhookUrl}</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageOrg || saving}
              onClick={() =>
                saveOrganizationFields(
                  {
                    paystack_payment_link: paystackForm.paystack_payment_link.trim() || null,
                    paystack_public_key: paystackForm.paystack_public_key.trim() || null,
                    ...(paystackForm.make_active ? { preferred_payment_gateway: 'paystack' } : {}),
                    ...(paystackForm.paystack_secret_key.trim()
                      ? { paystack_secret_key: paystackForm.paystack_secret_key.trim() }
                      : {}),
                    ...(paystackForm.clear_paystack_secret_key ? { clear_paystack_secret_key: true } : {}),
                  },
                  'Paystack integration settings updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save Paystack'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Bachs Modal */}
      <ModalDialog
        open={activeModal === 'bachs'}
        onClose={() => setActiveModal(null)}
        title="Connect Bachs"
        subtitle="Accept local & global cards, bank transfers, mobile money, and stablecoins"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>
              Bachs Secret Key{' '}
              {business?.has_bachs_credentials && (
                <span className="font-normal text-[#0B5D38]">(Saved — leave blank to keep)</span>
              )}
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={bachsForm.bachs_secret_key}
              onChange={(e) => setBachsForm((p) => ({ ...p, bachs_secret_key: e.target.value }))}
              placeholder={business?.has_bachs_credentials ? '•••• (leave blank to keep)' : 'sk_live_... or sk_sandbox_...'}
              className={INPUT_CLASS}
              disabled={!canManageOrg || bachsForm.clear_bachs_secret_key}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Bachs Webhook Signing Secret (whsec_...)</label>
            <input
              type="password"
              autoComplete="new-password"
              value={bachsForm.bachs_webhook_secret}
              onChange={(e) => setBachsForm((p) => ({ ...p, bachs_webhook_secret: e.target.value }))}
              placeholder="whsec_... (used to verify X-Bachs-Signature)"
              className={INPUT_CLASS}
              disabled={!canManageOrg || bachsForm.clear_bachs_secret_key}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#101828]">
            <input
              type="checkbox"
              checked={bachsForm.make_active}
              onChange={(e) => setBachsForm((p) => ({ ...p, make_active: e.target.checked }))}
              disabled={!canManageOrg}
              className="rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Use Bachs as active &ldquo;Pay Online&rdquo; checkout gateway on client invoices
          </label>

          {business?.has_bachs_credentials && canManageOrg && (
            <label className="flex items-center gap-2 text-xs text-[#475467]">
              <input
                type="checkbox"
                checked={bachsForm.clear_bachs_secret_key}
                onChange={(e) =>
                  setBachsForm((p) => ({
                    ...p,
                    clear_bachs_secret_key: e.target.checked,
                    bachs_secret_key: e.target.checked ? '' : p.bachs_secret_key,
                    bachs_webhook_secret: e.target.checked ? '' : p.bachs_webhook_secret,
                  }))
                }
              />
              Remove saved Bachs credentials
            </label>
          )}

          <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#344054]">Bachs Webhook URL</span>
              <button
                type="button"
                onClick={() => void copyWebhook(bachsWebhookUrl)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5D38] hover:underline"
              >
                {copiedWebhook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedWebhook ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-[#475467]">{bachsWebhookUrl}</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageOrg || saving}
              onClick={() =>
                saveOrganizationFields(
                  {
                    ...(bachsForm.make_active ? { preferred_payment_gateway: 'bachs' } : {}),
                    ...(bachsForm.bachs_secret_key.trim()
                      ? { bachs_secret_key: bachsForm.bachs_secret_key.trim() }
                      : {}),
                    ...(bachsForm.bachs_webhook_secret.trim()
                      ? { bachs_webhook_secret: bachsForm.bachs_webhook_secret.trim() }
                      : {}),
                    ...(bachsForm.clear_bachs_secret_key ? { clear_bachs_secret_key: true } : {}),
                  },
                  'Bachs integration settings updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save Bachs'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Flutterwave Modal */}
      <ModalDialog
        open={activeModal === 'flutterwave'}
        onClose={() => setActiveModal(null)}
        title="Connect Flutterwave"
        subtitle="Accept cards, Naira transfers, USSD & mobile money via Flutterwave Checkout"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>Public Key</label>
            <input
              type="text"
              value={flutterwaveForm.flutterwave_public_key}
              onChange={(e) =>
                setFlutterwaveForm((p) => ({ ...p, flutterwave_public_key: e.target.value }))
              }
              placeholder="FLWPUBK_LIVE-..."
              className={INPUT_CLASS}
              disabled={!canManageOrg}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Secret Key{' '}
              {business?.has_flutterwave_credentials && (
                <span className="font-normal text-[#0B5D38]">(Saved — leave blank to keep)</span>
              )}
            </label>
            <input
              type="password"
              value={flutterwaveForm.flutterwave_secret_key}
              onChange={(e) =>
                setFlutterwaveForm((p) => ({ ...p, flutterwave_secret_key: e.target.value }))
              }
              placeholder="FLWSECK_LIVE-..."
              className={INPUT_CLASS}
              disabled={!canManageOrg || flutterwaveForm.clear_flutterwave_secret_key}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Encryption Key (Optional)</label>
              <input
                type="password"
                value={flutterwaveForm.flutterwave_encryption_key}
                onChange={(e) =>
                  setFlutterwaveForm((p) => ({ ...p, flutterwave_encryption_key: e.target.value }))
                }
                placeholder="FLWSECK_..."
                className={INPUT_CLASS}
                disabled={!canManageOrg || flutterwaveForm.clear_flutterwave_secret_key}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Webhook Secret Hash</label>
              <input
                type="password"
                value={flutterwaveForm.flutterwave_webhook_secret}
                onChange={(e) =>
                  setFlutterwaveForm((p) => ({ ...p, flutterwave_webhook_secret: e.target.value }))
                }
                placeholder="verif-hash secret"
                className={INPUT_CLASS}
                disabled={!canManageOrg || flutterwaveForm.clear_flutterwave_secret_key}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#101828]">
            <input
              type="checkbox"
              checked={flutterwaveForm.make_active}
              onChange={(e) => setFlutterwaveForm((p) => ({ ...p, make_active: e.target.checked }))}
              disabled={!canManageOrg}
              className="accent-[#0B5D38]"
            />
            Use Flutterwave as primary online checkout gateway for invoices
          </label>

          {business?.has_flutterwave_credentials && canManageOrg && (
            <label className="flex items-center gap-2 text-xs text-[#475467]">
              <input
                type="checkbox"
                checked={flutterwaveForm.clear_flutterwave_secret_key}
                onChange={(e) =>
                  setFlutterwaveForm((p) => ({ ...p, clear_flutterwave_secret_key: e.target.checked }))
                }
              />
              Remove stored Flutterwave keys
            </label>
          )}

          <div className={`${SUBTLE_PANEL_CLASS} p-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#101828]">Flutterwave Webhook URL</span>
              <button
                type="button"
                onClick={() => copyWebhook(flutterwaveWebhookUrl)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                {copiedWebhook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedWebhook ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-[#475467]">
              {flutterwaveWebhookUrl}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageOrg || saving}
              onClick={() =>
                saveOrganizationFields(
                  {
                    flutterwave_public_key: flutterwaveForm.flutterwave_public_key.trim() || null,
                    ...(flutterwaveForm.make_active ? { preferred_payment_gateway: 'flutterwave' } : {}),
                    ...(flutterwaveForm.flutterwave_secret_key.trim()
                      ? { flutterwave_secret_key: flutterwaveForm.flutterwave_secret_key.trim() }
                      : {}),
                    ...(flutterwaveForm.flutterwave_encryption_key.trim()
                      ? { flutterwave_encryption_key: flutterwaveForm.flutterwave_encryption_key.trim() }
                      : {}),
                    ...(flutterwaveForm.flutterwave_webhook_secret.trim()
                      ? { flutterwave_webhook_secret: flutterwaveForm.flutterwave_webhook_secret.trim() }
                      : {}),
                    ...(flutterwaveForm.clear_flutterwave_secret_key
                      ? { clear_flutterwave_secret_key: true }
                      : {}),
                  },
                  'Flutterwave integration settings updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save Flutterwave'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* WhatsApp Modal */}
      <ModalDialog
        open={activeModal === 'whatsapp'}
        onClose={() => setActiveModal(null)}
        title="Connect WhatsApp"
        subtitle="Send invoice payment reminders and receipts to clients on WhatsApp"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>WhatsApp Sender Mode</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={!canManageChannels}
                onClick={() => setWaForm((p) => ({ ...p, whatsapp_mode: 'platform_default' }))}
                className={`rounded-lg border p-3 text-left transition ${
                  waForm.whatsapp_mode === 'platform_default' ||
                  (waForm.whatsapp_mode === 'auto' && !channelSettings?.has_whatsapp_credentials)
                    ? 'border-[#0B5D38] bg-[#ECFDF3]'
                    : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="text-xs font-semibold text-[#101828]">{getSiteBrand().site_name} Platform Default</div>
                <div className="mt-0.5 text-[11px] text-[#667085]">
                  Zero setup — send via {getSiteBrand().site_name}&apos;s managed WhatsApp Cloud API.
                </div>
              </button>
              <button
                type="button"
                disabled={!canManageChannels}
                onClick={() => setWaForm((p) => ({ ...p, whatsapp_mode: 'custom' }))}
                className={`rounded-lg border p-3 text-left transition ${
                  waForm.whatsapp_mode === 'custom' ||
                  (waForm.whatsapp_mode === 'auto' && channelSettings?.has_whatsapp_credentials)
                    ? 'border-[#0B5D38] bg-[#ECFDF3]'
                    : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="text-xs font-semibold text-[#101828]">Bring Your Own Meta API</div>
                <div className="mt-0.5 text-[11px] text-[#667085]">
                  Use your own verified WhatsApp Business Phone ID &amp; token.
                </div>
              </button>
            </div>
          </div>

          {waForm.whatsapp_mode === 'platform_default' ||
          (waForm.whatsapp_mode === 'auto' && !channelSettings?.has_whatsapp_credentials) ? (
            <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3 text-xs text-[#475467]`}>
              <div className="font-semibold text-[#101828]">
                Managed Platform WhatsApp{' '}
                {channelSettings?.platform_whatsapp_available ? '· Active' : '· Awaiting Platform Setup'}
              </div>
              <div>
                Reminders and receipts will use {getSiteBrand().site_name}&apos;s default WhatsApp sender automatically. Save settings below, then send a test message to verify delivery.
              </div>
            </div>
          ) : (
            <>
              <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-3 text-xs text-[#475467]`}>
                <div className="font-semibold text-[#101828]">Quick setup</div>
                <div>1. Open Meta Business Manager → WhatsApp → API Setup.</div>
                <div>2. Copy your Phone Number ID and Permanent Access Token.</div>
                <div>3. Paste them below and save.</div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Phone Number ID</label>
                <input
                  type="text"
                  value={waForm.whatsapp_phone_number_id}
                  onChange={(e) => setWaForm((p) => ({ ...p, whatsapp_phone_number_id: e.target.value }))}
                  placeholder="e.g. 102938475610293"
                  className={INPUT_CLASS}
                  disabled={!canManageChannels}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Permanent Access Token{' '}
                  {channelSettings?.has_whatsapp_credentials && (
                    <span className="font-normal text-[#0B5D38]">(Saved — leave blank to keep)</span>
                  )}
                </label>
                <input
                  type="password"
                  value={waForm.whatsapp_token}
                  onChange={(e) => setWaForm((p) => ({ ...p, whatsapp_token: e.target.value }))}
                  placeholder="EAA..."
                  className={INPUT_CLASS}
                  disabled={!canManageChannels}
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-xs font-medium text-[#0B5D38] hover:underline"
              >
                {showAdvanced ? 'Hide advanced settings' : 'Show advanced settings'}
              </button>

              {showAdvanced && (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Graph API Version</label>
                    <input
                      type="text"
                      value={waForm.whatsapp_api_version}
                      onChange={(e) => setWaForm((p) => ({ ...p, whatsapp_api_version: e.target.value }))}
                      placeholder="v20.0"
                      className={INPUT_CLASS}
                      disabled={!canManageChannels}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Template Namespace</label>
                    <input
                      type="text"
                      value={waForm.whatsapp_template_namespace}
                      onChange={(e) =>
                        setWaForm((p) => ({ ...p, whatsapp_template_namespace: e.target.value }))
                      }
                      placeholder="Optional"
                      className={INPUT_CLASS}
                      disabled={!canManageChannels}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>
                      Meta App Secret (Optional HMAC){' '}
                      {channelSettings?.has_whatsapp_app_secret && (
                        <span className="font-normal text-[#0B5D38]">(Saved — leave blank to keep)</span>
                      )}
                    </label>
                    <input
                      type="password"
                      value={waForm.whatsapp_app_secret}
                      onChange={(e) =>
                        setWaForm((p) => ({ ...p, whatsapp_app_secret: e.target.value }))
                      }
                      placeholder="Meta App Secret for webhook verification"
                      className={INPUT_CLASS}
                      disabled={!canManageChannels}
                    />
                  </div>
                </div>
              )}

              {channelSettings?.has_whatsapp_credentials && canManageChannels && (
                <label className="flex items-center gap-2 text-xs text-[#475467]">
                  <input
                    type="checkbox"
                    checked={waForm.clear_whatsapp_token}
                    onChange={(e) =>
                      setWaForm((p) => ({ ...p, clear_whatsapp_token: e.target.checked }))
                    }
                  />
                  Remove stored WhatsApp access token
                </label>
              )}
            </>
          )}

          {/* Test WhatsApp Connection */}
          <div className={`${SUBTLE_PANEL_CLASS} space-y-2 p-3`}>
            <div className="text-xs font-semibold text-[#101828]">Test WhatsApp Delivery</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={waTestPhone}
                onChange={(e) => setWaTestPhone(e.target.value)}
                placeholder="+2348031234567"
                className={INPUT_CLASS}
                disabled={!canManageChannels || waTestSending}
              />
              <button
                type="button"
                disabled={!canManageChannels || waTestSending}
                onClick={handleSendTestWhatsApp}
                className={`${BTN_SECONDARY} shrink-0`}
              >
                {waTestSending ? 'Sending...' : 'Send Test'}
              </button>
            </div>
            {waTestFeedback && (
              <div
                className={`rounded px-2.5 py-1.5 text-[11px] ${
                  waTestFeedback.type === 'success'
                    ? 'bg-[#ECFDF3] text-[#067647]'
                    : 'bg-[#FEF2F2] text-[#B91C1C]'
                }`}
              >
                {waTestFeedback.message}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageChannels || saving}
              onClick={() =>
                saveChannelSettings(
                  {
                    whatsapp_mode: waForm.whatsapp_mode,
                    whatsapp_phone_number_id: waForm.whatsapp_phone_number_id.trim() || null,
                    whatsapp_api_version: waForm.whatsapp_api_version.trim() || 'v20.0',
                    whatsapp_template_namespace:
                      waForm.whatsapp_template_namespace.trim() || null,
                    ...(waForm.whatsapp_token.trim()
                      ? { whatsapp_token: waForm.whatsapp_token.trim() }
                      : {}),
                    ...(waForm.whatsapp_app_secret.trim()
                      ? { whatsapp_app_secret: waForm.whatsapp_app_secret.trim() }
                      : {}),
                    clear_whatsapp_token: waForm.clear_whatsapp_token,
                    clear_whatsapp_app_secret: waForm.clear_whatsapp_app_secret,
                  },
                  'WhatsApp Business settings updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save WhatsApp'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Termii SMS Modal */}
      <ModalDialog
        open={activeModal === 'termii'}
        onClose={() => setActiveModal(null)}
        title="Connect Termii SMS"
        subtitle="Send SMS payment reminders to clients across Nigerian networks"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Sender ID</label>
              <input
                type="text"
                value={termiiForm.termii_sender_id}
                onChange={(e) =>
                  setTermiiForm((p) => ({ ...p, termii_sender_id: e.target.value }))
                }
                placeholder={getSiteBrand().site_name}
                className={INPUT_CLASS}
                disabled={!canManageChannels}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Route Channel</label>
              <select
                value={termiiForm.termii_channel}
                onChange={(e) =>
                  setTermiiForm((p) => ({
                    ...p,
                    termii_channel: e.target.value as 'generic' | 'dnd' | 'whatsapp',
                  }))
                }
                className={INPUT_CLASS}
                disabled={!canManageChannels}
              >
                <option value="generic">Generic</option>
                <option value="dnd">DND (Transactional)</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Termii API Key{' '}
              {channelSettings?.has_termii_credentials && (
                <span className="font-normal text-[#0B5D38]">(Saved — leave blank to keep)</span>
              )}
            </label>
            <input
              type="password"
              value={termiiForm.termii_api_key}
              onChange={(e) => setTermiiForm((p) => ({ ...p, termii_api_key: e.target.value }))}
              placeholder="TL..."
              className={INPUT_CLASS}
              disabled={!canManageChannels}
            />
          </div>

          {channelSettings?.has_termii_credentials && canManageChannels && (
            <label className="flex items-center gap-2 text-xs text-[#475467]">
              <input
                type="checkbox"
                checked={termiiForm.clear_termii_key}
                onChange={(e) =>
                  setTermiiForm((p) => ({ ...p, clear_termii_key: e.target.checked }))
                }
              />
              Remove stored Termii API key
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageChannels || saving}
              onClick={() =>
                saveChannelSettings(
                  {
                    termii_sender_id: termiiForm.termii_sender_id.trim() || null,
                    termii_channel: termiiForm.termii_channel,
                    ...(termiiForm.termii_api_key.trim()
                      ? { termii_api_key: termiiForm.termii_api_key.trim() }
                      : {}),
                    clear_termii_key: termiiForm.clear_termii_key,
                  },
                  'Termii SMS settings updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save Termii'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Delivery Channels Modal */}
      <ModalDialog
        open={activeModal === 'channels'}
        onClose={() => setActiveModal(null)}
        title="Delivery Channels"
        subtitle="Enable or pause outbound customer communication channels"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="space-y-2.5">
            {[
              {
                key: 'email' as const,
                label: 'Email',
                hint: 'Send invoices, receipts, and reminders via email.',
              },
              {
                key: 'whatsapp' as const,
                label: 'WhatsApp',
                hint: 'Dispatch reminders through your connected WhatsApp Business account.',
              },
              {
                key: 'sms' as const,
                label: 'SMS (Termii)',
                hint: 'Send SMS alerts for overdue invoices and payment confirmations.',
              },
            ].map((ch) => (
              <label
                key={ch.key}
                className={`${SUBTLE_PANEL_CLASS} flex cursor-pointer items-center justify-between gap-3 p-3`}
              >
                <div>
                  <p className="text-sm font-medium text-[#101828]">{ch.label}</p>
                  <p className="text-xs text-[#667085]">{ch.hint}</p>
                </div>
                <input
                  type="checkbox"
                  checked={channelsForm[ch.key]}
                  disabled={!canManageChannels}
                  onChange={(e) =>
                    setChannelsForm((p) => ({ ...p, [ch.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0B5D38]"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canManageChannels || saving}
              onClick={() =>
                saveChannelSettings(
                  {
                    notification_preferences: {
                      channels: channelsForm,
                    },
                  },
                  'Delivery channels updated.'
                )
              }
              className={BTN_PRIMARY}
            >
              {saving ? 'Saving...' : 'Save Channels'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* NRS E-Invoicing Modal */}
      <ModalDialog
        open={activeModal === 'einvoicing'}
        onClose={() => setActiveModal(null)}
        title="Tax E-Invoicing (NRS / FIRS)"
        subtitle="Choose how your invoices are prepared for Nigerian tax compliance"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className={LABEL_CLASS}>Mode</label>
            <select
              value={einvoiceForm.einvoice_mode}
              onChange={(e) =>
                setEinvoiceForm((p) => ({ ...p, einvoice_mode: e.target.value }))
              }
              className={INPUT_CLASS}
              disabled={!canManageOrg}
            >
              <option value="disabled">Off</option>
              <option value="readiness">Ready (IRN &amp; QR Code)</option>
              <option value="sandbox">Test Mode (Sandbox)</option>
              <option value="production">Live (Production)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Client ID</label>
              <input
                type="text"
                value={einvoiceForm.einvoice_client_id}
                onChange={(e) =>
                  setEinvoiceForm((p) => ({ ...p, einvoice_client_id: e.target.value }))
                }
                placeholder="Optional"
                className={INPUT_CLASS}
                disabled={!canManageOrg}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>API Secret</label>
              <input
                type="password"
                value={einvoiceForm.einvoice_api_secret}
                onChange={(e) =>
                  setEinvoiceForm((p) => ({ ...p, einvoice_api_secret: e.target.value }))
                }
                placeholder="Leave blank to keep existing"
                className={INPUT_CLASS}
                disabled={!canManageOrg}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="text-xs font-medium text-[#0B5D38] hover:underline"
          >
            {showAdvanced ? 'Hide advanced settings' : 'Show advanced settings'}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Provider</label>
                <input
                  type="text"
                  value={einvoiceForm.einvoice_provider}
                  onChange={(e) =>
                    setEinvoiceForm((p) => ({ ...p, einvoice_provider: e.target.value }))
                  }
                  placeholder="nrs_mbs_app"
                  className={INPUT_CLASS}
                  disabled={!canManageOrg}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Endpoint URL</label>
                <input
                  type="url"
                  value={einvoiceForm.einvoice_endpoint_url}
                  onChange={(e) =>
                    setEinvoiceForm((p) => ({ ...p, einvoice_endpoint_url: e.target.value }))
                  }
                  placeholder="https://sandbox.einvoice.gov.ng/api"
                  className={INPUT_CLASS}
                  disabled={!canManageOrg}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Link to={orgPath(business?.uuid, '/reports')} className={BTN_MINT}>
              View Tax Reports
            </Link>
            <div className="flex gap-2">
              <button type="button" onClick={() => setActiveModal(null)} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button
                type="button"
                disabled={!canManageOrg || saving}
                onClick={() =>
                  saveOrganizationFields(
                    {
                      einvoice_mode: einvoiceForm.einvoice_mode,
                      einvoice_provider: einvoiceForm.einvoice_provider.trim() || null,
                      einvoice_endpoint_url: einvoiceForm.einvoice_endpoint_url.trim() || null,
                      einvoice_client_id: einvoiceForm.einvoice_client_id.trim() || null,
                      ...(einvoiceForm.einvoice_api_secret.trim()
                        ? { einvoice_api_secret: einvoiceForm.einvoice_api_secret.trim() }
                        : {}),
                    },
                    'NRS E-Invoicing settings updated.'
                  )
                }
                className={BTN_PRIMARY}
              >
                {saving ? 'Saving...' : 'Save E-Invoicing'}
              </button>
            </div>
          </div>
        </div>
      </ModalDialog>

      {featureFlags.mcp !== false && (
        <McpIntegrationModal
          open={activeModal === 'mcp'}
          onClose={() => setActiveModal(null)}
          workspaceUuid={business?.uuid}
          canManage={canManageOrg}
        />
      )}
    </div>
  );
}
