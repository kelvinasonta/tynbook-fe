import { CheckCircle2, FileSpreadsheet, Loader2, Upload, Zap } from 'lucide-react';
import { useState } from 'react';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatNaira } from '@shared/utils/format';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';

interface ParsedCreditMatch {
  row_key: string;
  amount_kobo: number;
  sender_account_number: string | null;
  sender_name: string | null;
  reference: string | null;
  narration: string | null;
  paid_at: string;
  match: {
    invoice_id: string;
    invoice_number: string;
    customer_id: string | null;
    customer_name: string;
    customer_account_number: string | null;
    balance_kobo: number;
    score: number;
    confidence: 'high' | 'medium' | 'low';
    reasons: string[];
  } | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onApplied: (recordedCount: number) => void;
}

export function BankTransferAutoMatchModal({ open, onClose, onApplied }: Props) {
  const [alertsText, setAlertsText] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [credits, setCredits] = useState<ParsedCreditMatch[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [saveAccounts, setSaveAccounts] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile && !alertsText.trim()) return;
    setParsing(true);
    setError(null);

    try {
      const formData = new FormData();
      if (csvFile) formData.append('statement_csv', csvFile);
      if (alertsText.trim()) formData.append('alerts_text', alertsText.trim());

      const res = await apiFetch<{ credits: ParsedCreditMatch[]; matched_count: number }>(
        '/payments/auto-match/parse',
        { method: 'POST', body: formData }
      );

      setCredits(res.credits ?? []);
      const initialSelected: Record<string, boolean> = {};
      for (const c of res.credits ?? []) {
        if (c.match && c.match.confidence !== 'low') {
          initialSelected[c.row_key] = true;
        }
      }
      setSelectedKeys(initialSelected);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to parse bank credits.');
    } finally {
      setParsing(false);
    }
  };

  const handleApply = async () => {
    const matches = credits
      .filter((c) => c.match && selectedKeys[c.row_key])
      .map((c) => ({
        invoice_id: c.match!.invoice_id,
        amount_kobo: c.amount_kobo,
        sender_account_number: c.sender_account_number,
        sender_name: c.sender_name,
        reference: c.reference,
        narration: c.narration,
        paid_at: c.paid_at,
        save_account_to_customer: saveAccounts,
      }));

    if (matches.length === 0) return;

    setApplying(true);
    setError(null);
    try {
      const res = await apiFetch<{ recorded_count: number }>('/payments/auto-match/apply', {
        method: 'POST',
        body: JSON.stringify({ matches }),
      });
      onApplied(res.recorded_count);
      setCredits([]);
      setAlertsText('');
      setCsvFile(null);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to record matched payments.');
    } finally {
      setApplying(false);
    }
  };

  const selectedCount = credits.filter((c) => c.match && selectedKeys[c.row_key]).length;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      title="Auto-Match Bank Credits (No Bank API Required)"
      subtitle="Upload a bank statement CSV or paste SMS/email credit alerts to match transfers by sender account number, invoice reference, or exact balance."
    >
      <div className="space-y-4">
        <form onSubmit={(e) => void handleParse(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Bank Statement CSV (Optional)</label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] px-3 py-3 text-xs font-medium text-[#344054] transition hover:border-[#0B5D38] hover:bg-[#F4FBF7]">
                <Upload className="h-4 w-4 text-[#0B5D38]" />
                <span className="truncate">{csvFile ? csvFile.name : 'Choose .csv or .txt statement'}</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() =>
                  setAlertsText(
                    'Credit Alert: NGN 150,000.00 from 0123456789 ACME LOGISTICS Ref: INV-2026-0001\nCredit Alert: ₦75,500.00 from 2001122334 Zest Retail'
                  )
                }
                className={`${BTN_SECONDARY} w-full justify-center`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#0B5D38]" />
                Load Sample Alert Format
              </button>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Or Paste Bank Credit Alerts (one per line)</label>
            <textarea
              rows={3}
              value={alertsText}
              onChange={(e) => setAlertsText(e.target.value)}
              placeholder="e.g. Credit Alert: ₦150,000.00 from 0123456789 Dangote Logistics Ref: INV-2026-0014"
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsing || (!csvFile && !alertsText.trim())}
              className={BTN_PRIMARY}
            >
              {parsing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Matching...
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  Find Invoice Matches
                </>
              )}
            </button>
          </div>
        </form>

        {credits.length > 0 && (
          <div className="space-y-3 border-t border-[#EAECF0] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#101828]">
                Found {credits.length} credit(s) · {credits.filter((c) => c.match).length} matched
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={saveAccounts}
                  onChange={(e) => setSaveAccounts(e.target.checked)}
                  className="rounded border-[#D0D5DD] accent-[#0B5D38]"
                />
                Save sender account numbers to customer profiles for future auto-matching
              </label>
            </div>

            <div className="max-h-72 divide-y divide-[#EAECF0] overflow-y-auto rounded-xl border border-[#EAECF0]">
              {credits.map((c) => (
                <div key={c.row_key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      disabled={!c.match}
                      checked={Boolean(selectedKeys[c.row_key])}
                      onChange={(e) =>
                        setSelectedKeys((prev) => ({ ...prev, [c.row_key]: e.target.checked }))
                      }
                      className="mt-1 rounded border-[#D0D5DD] accent-[#0B5D38]"
                    />
                    <div>
                      <div className="font-semibold text-[#101828] tabular-nums">
                        {formatNaira(c.amount_kobo)}{' '}
                        {c.sender_account_number && (
                          <span className="ml-1 font-mono text-[11px] font-medium text-[#0B5D38]">
                            Acct {c.sender_account_number}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#667085]">
                        {c.sender_name || c.narration || 'Bank credit'}
                      </div>
                    </div>
                  </div>

                  {c.match ? (
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-[#067647]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {c.match.invoice_number} · {c.match.customer_name}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#667085]">
                        {c.match.reasons.join(' · ')} ({c.match.confidence})
                      </div>
                    </div>
                  ) : (
                    <span className="rounded-full bg-[#F2F4F7] px-2.5 py-0.5 text-[11px] text-[#667085]">
                      No open invoice match
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={applying || selectedCount === 0}
                onClick={() => void handleApply()}
                className={BTN_PRIMARY}
              >
                {applying ? 'Recording...' : `Confirm & Reconcile ${selectedCount} Match(es)`}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
