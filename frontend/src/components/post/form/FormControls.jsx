import { LuPlus, LuX } from 'react-icons/lu';

export const NO_SPINNER =
  '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

export function inputClass(hasError, extra = '') {
  const width = /(^|\s)(w-|flex-1)/.test(extra) ? '' : 'w-full';
  return `${width} bg-white lg:bg-[#F7F2E8] border rounded-[10px] text-sm text-[#252525] placeholder:text-[#9B9490] focus:outline-none focus:ring-2 focus:ring-[#A94F36]/20 transition-colors ${
    hasError ? 'border-[#C0392B] focus:border-[#C0392B]' : 'border-[#E2DDD6] focus:border-[#A94F36]'
  } ${extra}`;
}

export function FormCard({ title, children, className = '', titleClassName = '' }) {
  return (
    <section
      className={`flex flex-col gap-3 lg:gap-5 lg:bg-white lg:rounded-2xl lg:shadow-[0_2px_8px_rgba(0,0,0,0.04)] ${className}`}
    >
      {title && (
        <h2 className={`font-heading font-bold text-base lg:text-xl text-[#252525] ${titleClassName}`}>{title}</h2>
      )}
      {children}
    </section>
  );
}

export function Field({ label, htmlFor, error, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-[#252525]">
          {label}
        </label>
      )}
      {children}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ children }) {
  return (
    <p role="alert" className="text-xs text-[#C0392B]">
      {children}
    </p>
  );
}

export function AddButton({ onClick, children, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="self-start flex items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-2 lg:py-2.5 rounded-[10px] border border-[#A94F36] text-[#A94F36] text-xs lg:text-[13px] font-medium hover:bg-[#F0DDD8] disabled:opacity-40 disabled:pointer-events-none transition-colors"
    >
      <LuPlus className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
      {children}
    </button>
  );
}

export function RemoveButton({ onClick, label, disabled, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`shrink-0 text-[#9B9490] hover:text-[#C0392B] disabled:opacity-30 disabled:pointer-events-none transition-colors ${className}`}
    >
      <LuX className="w-4 h-4 lg:w-[18px] lg:h-[18px]" />
    </button>
  );
}
