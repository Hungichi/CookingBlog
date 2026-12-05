import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busyLabel,
  danger = false,
  busy = false,
  error,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [busy, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 font-['DM_Sans',sans-serif]"
      onClick={() => !busy && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-2xl p-6 flex flex-col gap-3 shadow-xl"
      >
        <h2 id="confirm-title" className="font-heading font-bold text-lg text-[#252525]">
          {title}
        </h2>
        <p id="confirm-message" className="text-sm text-[#6B6560] leading-relaxed">
          {message}
        </p>
        {error && (
          <p role="alert" className="text-xs text-[#C0392B]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-[10px] border border-[#E2DDD6] text-sm font-medium text-[#6B6560] hover:border-[#6B6560] disabled:opacity-60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2.5 rounded-[10px] text-sm font-semibold text-white disabled:opacity-60 transition-colors ${
              danger ? 'bg-[#C0392B] hover:bg-[#A93226]' : 'bg-[#A94F36] hover:bg-[#8F4029]'
            }`}
          >
            {busy ? busyLabel || confirmLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
