import { useEffect, useRef, useState } from 'react';

export const MAX_COMMENT_LENGTH = 1000;

export default function CommentForm({
  initialValue = '',
  placeholder,
  submitLabel,
  label,
  compact = false,
  autoFocus = false,
  onSubmit,
  onCancel,
}) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textarea = useRef(null);

  useEffect(() => {
    if (!autoFocus || !textarea.current) return;
    const el = textarea.current;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [autoFocus]);

  const trimmed = value.trim();
  const canSubmit = Boolean(trimmed) && trimmed !== initialValue.trim() && !busy;

  const submit = async (e) => {
    e?.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      await onSubmit(trimmed);
      setValue('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send your comment. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e);
    if (e.key === 'Escape' && onCancel) onCancel();
  };

  return (
    <form onSubmit={submit} className="flex-1 min-w-0 flex flex-col gap-2">
      <textarea
        ref={textarea}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label || placeholder}
        maxLength={MAX_COMMENT_LENGTH}
        rows={compact ? 2 : 3}
        className={`w-full resize-y rounded-[10px] bg-[#F7F2E8] text-[#252525] placeholder:text-[#9B9490] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#A94F36]/30 ${
          compact ? 'px-3.5 py-2.5 text-[13px]' : 'px-4 py-3 text-sm'
        }`}
      />
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        {error && (
          <p role="alert" className="mr-auto text-xs text-[#C0392B]">
            {error}
          </p>
        )}
        {value.length > MAX_COMMENT_LENGTH - 100 && (
          <span className="mr-auto text-xs text-[#9B9490]">
            {value.length}/{MAX_COMMENT_LENGTH}
          </span>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-[13px] font-medium text-[#6B6560] px-3 py-2 hover:text-[#252525] transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={!canSubmit}
          className="bg-[#A94F36] text-white text-[13px] font-semibold px-5 py-2 rounded-full hover:bg-[#8F4029] disabled:opacity-50 transition-colors"
        >
          {busy ? 'Sending...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
