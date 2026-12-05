import { LuTrash2 } from 'react-icons/lu';
import { formatRelativeTime } from '../../../utils/post';

export const STATUS_STYLES = {
  published: { label: 'Published', dot: 'bg-[#388E3C]', badge: 'bg-[#E8F5E9] text-[#388E3C]' },
  draft: { label: 'Draft', dot: 'bg-[#C98A1B]', badge: 'bg-[#FDF3E1] text-[#A86F0E]' },
  hidden: { label: 'Hidden by admin', dot: 'bg-[#C0392B]', badge: 'bg-[#FDECEA] text-[#C0392B]' },
};

export function DeleteButton({ onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 border border-[#C0392B] text-[#C0392B] text-[13px] hover:bg-[#FDECEA] transition-colors ${className}`}
    >
      <LuTrash2 className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
      Delete Post
    </button>
  );
}

export default function EditHeader({ post, onDelete }) {
  const status = STATUS_STYLES[post.status] || STATUS_STYLES.published;
  const edited = formatRelativeTime(post.updatedAt);

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-2 min-w-0">
        <h1 className="font-heading font-bold text-2xl lg:text-[32px] text-[#252525]">Edit Post</h1>

        <p className="hidden lg:flex items-center gap-2 text-[13px] text-[#9B9490]">
          <span className={`w-2 h-2 rounded-full ${status.dot}`} aria-hidden="true" />
          {status.label}
          {edited && ` · Last edited ${edited}`}
        </p>

        <p className="flex lg:hidden items-center gap-2 text-[11px] text-[#9B9490]">
          <span className={`px-2.5 py-[3px] rounded-full font-semibold ${status.badge}`}>{status.label}</span>
          {edited && `Last edited ${edited}`}
        </p>
      </div>

      <DeleteButton onClick={onDelete} className="hidden lg:flex shrink-0 px-5 py-2.5 rounded-full font-medium" />
    </div>
  );
}
