import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';

interface McpTokenItem {
  id: number;
  name: string;
  abilities: string[];
  last_used_at?: string | null;
  expires_at?: string | null;
  created_at?: string | null;
}

type McpTokenLifetime = '7d' | '30d' | '90d' | '1y' | 'never';

interface McpIntegrationModalProps {
  open: boolean;
  onClose: () => void;
  workspaceUuid?: string;
  canManage: boolean;
}

export function McpIntegrationModal({
  open,
  onClose,
  workspaceUuid,
  canManage,
}: McpIntegrationModalProps) {
  const { pushToast } = useToast();
  const [tokens, setTokens] = useState<McpTokenItem[]>([]);
  const [label, setLabel] = useState('');
  const [scope, setScope] = useState<'read' | 'read_write'>('read');
  const [expiresIn, setExpiresIn] = useState<McpTokenLifetime>('90d');
  const [creating, setCreating] = useState(false);
  const [newPlainToken, setNewPlainToken] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  useEffect(() => {
    if (!open || !canManage) return;
    let active = true;
    apiFetch<{ tokens: McpTokenItem[] }>('/mcp/tokens')
      .then((res) => {
        if (active) setTokens(res.tokens ?? []);
      })
      .catch(() => {
        // Module may be disabled in backend
      });
    return () => {
      active = false;
    };
  }, [canManage, open]);

  const handleCreateToken = async (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ token: string; record: McpTokenItem }>('/mcp/tokens', {
        method: 'POST',
        body: JSON.stringify({ name: label.trim(), scope, expires_in: expiresIn }),
      });
      setNewPlainToken(res.token);
      setTokens((prev) => [res.record, ...prev]);
      setLabel('');
      pushToast({ title: 'Scoped MCP token generated', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to create MCP token',
        severity: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeToken = async (id: number) => {
    setRevokingId(id);
    try {
      await apiFetch(`/mcp/tokens/${id}`, { method: 'DELETE' });
      setTokens((prev) => prev.filter((t) => t.id !== id));
      pushToast({ title: 'MCP token revoked', severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to revoke token',
        severity: 'error',
      });
    } finally {
      setRevokingId(null);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
  const serverKey = (typeof document !== 'undefined' ? document.title.split('—')[0] : '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'workspace';
  const configSnippet = JSON.stringify(
    {
      mcpServers: {
        [serverKey]: {
          url: `${origin}/api/mcp`,
          headers: {
            Authorization: `Bearer ${newPlainToken ?? '<YOUR_SCOPED_MCP_TOKEN>'}`,
            'X-Organization-Id': workspaceUuid ?? '<WORKSPACE_UUID>',
          },
        },
      },
    },
    null,
    2,
  );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Model Context Protocol (MCP) — Zero-Leak Connection"
      subtitle="Connect Claude, ChatGPT, or Cursor to this workspace using isolated scoped tokens"
    >
      <div className="space-y-4 text-xs text-[#475467]">
        <div className="rounded-xl border border-[#CDE7D8] bg-[#ECFDF3] p-3.5 text-[#0B3B24]">
          <div className="font-semibold">Isolated &amp; Workspace-Bound</div>
          <p className="mt-1 leading-relaxed">
            AI clients do not need a team seat or global password. Each token is locked to{' '}
            <span className="font-mono">X-Organization-Id: {workspaceUuid ?? 'current'}</span> and
            enforces your <span className="font-mono">RoleService</span> permissions on every call.
          </p>
        </div>

        {canManage && (
          <form onSubmit={(e) => void handleCreateToken(e)} className={`${SUBTLE_PANEL_CLASS} space-y-3 p-3.5`}>
            <div className="flex items-center gap-1.5 font-semibold text-[#0F1F17]">
              <KeyRound className="h-3.5 w-3.5 text-[#0B5D38]" />
              Generate Scoped MCP Token
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Claude Desktop"
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'read' | 'read_write')}
                className={INPUT_CLASS}
              >
                <option value="read">Read-only (mcp:read)</option>
                <option value="read_write">Read &amp; Write</option>
              </select>
              <select
                aria-label="Token expiration"
                value={expiresIn}
                onChange={(e) => setExpiresIn(e.target.value as McpTokenLifetime)}
                className={INPUT_CLASS}
              >
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="90d">90 days (Recommended)</option>
                <option value="1y">1 year</option>
                <option value="never">Never expires</option>
              </select>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={creating} className={BTN_PRIMARY}>
                <Plus className="h-3.5 w-3.5" />
                {creating ? 'Generating...' : 'Generate Token'}
              </button>
            </div>
          </form>
        )}

        {newPlainToken && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
            <div className="font-semibold">Copy your new token now — it won&apos;t be shown again:</div>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-white/80 px-2.5 py-1.5 font-mono text-[11px]">
              <span className="truncate">{newPlainToken}</span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(newPlainToken);
                  pushToast({ title: 'Token copied', severity: 'success' });
                }}
                className="shrink-0 font-sans font-semibold text-[#0B5D38] hover:underline"
              >
                Copy
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-semibold text-[#0F1F17]">
              AI Client Config (Paste into Claude / Cursor / MCP Client)
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(configSnippet);
                pushToast({ title: 'MCP config JSON copied', severity: 'success' });
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0B5D38] hover:underline"
            >
              <Copy className="h-3 w-3" />
              Copy JSON
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-[#EAECF0] bg-[#0F1F17] p-3 font-mono text-[11px] text-[#ECFDF3]">
            {configSnippet}
          </pre>
        </div>

        {canManage && (
          <div className="space-y-2">
            <div className="font-semibold text-[#0F1F17]">
              Active Workspace MCP Tokens ({tokens.length})
            </div>
            {tokens.length === 0 ? (
              <div className="text-[11px] text-[#667085]">No MCP tokens created for this workspace yet.</div>
            ) : (
              <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#EAECF0]">
                {tokens.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#0F1F17]">{t.name}</div>
                      <div className="font-mono text-[10px] text-[#667085]">
                        {t.abilities.join(', ')} ·{' '}
                        {t.expires_at
                          ? `Expires ${new Date(t.expires_at).toLocaleDateString()}`
                          : 'Never expires'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={revokingId === t.id}
                      onClick={() => void handleRevokeToken(t.id)}
                      className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Close
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
