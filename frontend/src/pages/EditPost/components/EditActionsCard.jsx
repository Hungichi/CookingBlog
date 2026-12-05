import { FormCard } from '../../../components/post/form/FormControls';

// A hidden post keeps its status: only an admin can restore it.
export function getEditActions(status) {
  if (status === 'draft') return { primaryStatus: 'published', primary: 'Publish', secondary: 'Save Draft' };
  if (status === 'hidden') return { primaryStatus: 'hidden', primary: 'Update', secondary: null };
  return { primaryStatus: 'published', primary: 'Update', secondary: 'Unpublish (Save as Draft)' };
}

export default function EditActionsCard({ status, type, submitting, dirty, onSubmit, onDiscard }) {
  const noun = type === 'story' ? 'Story' : 'Recipe';
  const actions = getEditActions(status);

  return (
    <FormCard title="Update" className="lg:p-6 lg:gap-3" titleClassName="hidden lg:block">
      {status === 'hidden' && (
        <p className="text-xs text-[#6B6560] leading-relaxed">
          This post was hidden by an admin. You can still update it, but it stays hidden until an admin restores it.
        </p>
      )}
      <button
        type="button"
        disabled={!!submitting}
        onClick={() => onSubmit(actions.primaryStatus)}
        className="w-full py-3 rounded-[10px] bg-[#A94F36] text-white text-sm font-semibold hover:bg-[#8F4029] disabled:opacity-60 transition-colors"
      >
        {submitting === actions.primaryStatus ? 'Saving...' : `${actions.primary} ${noun}`}
      </button>
      {actions.secondary && (
        <button
          type="button"
          disabled={!!submitting}
          onClick={() => onSubmit('draft')}
          className="w-full py-3 rounded-[10px] border border-[#344B3B] text-[#344B3B] text-sm font-semibold hover:bg-[#344B3B]/5 disabled:opacity-60 transition-colors"
        >
          {submitting === 'draft' ? 'Saving...' : actions.secondary}
        </button>
      )}
      <button
        type="button"
        disabled={!dirty || !!submitting}
        onClick={onDiscard}
        className="w-full py-3 rounded-[10px] border border-[#E2DDD6] text-[#6B6560] text-sm font-medium hover:border-[#6B6560] disabled:opacity-50 disabled:pointer-events-none transition-colors"
      >
        Discard Changes
      </button>
    </FormCard>
  );
}
