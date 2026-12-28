import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, el: HTMLDialogElement) => {
    const rect = el.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        const el = dialogRef.current;
        pressedOutsideRef.current = el ? isOutsideDialog(e, el) : false;
      }}
      onPointerUp={(e) => {
        const el = dialogRef.current;
        if (el && pressedOutsideRef.current && isOutsideDialog(e, el)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className={`m-auto w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] ${maxWidthClass} rounded-2xl border border-[#EAECF0] bg-white p-0 text-[#101828] shadow-2xl`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#EAECF0] px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <h1 id={titleId} className="text-base font-bold text-[#101828]">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-xs text-[#667085]">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="shrink-0 rounded-lg p-1.5 text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[82dvh] lg:max-h-[86dvh] overscroll-contain overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
    </dialog>
  );
}
