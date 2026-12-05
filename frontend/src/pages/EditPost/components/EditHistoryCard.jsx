import { formatDateTime } from '../../../utils/post';

const MIN_EDIT_GAP = 60 * 1000;

export default function EditHistoryCard({ post }) {
  const entries = [{ action: 'Created', date: post.createdAt }];
  if (new Date(post.updatedAt) - new Date(post.createdAt) > MIN_EDIT_GAP) {
    entries.push({ action: 'Last updated', date: post.updatedAt });
  }

  return (
    <section className="hidden lg:flex flex-col gap-3 bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <h2 className="font-heading font-bold text-base text-[#252525]">Edit History</h2>
      <ol className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.action} className="flex flex-col gap-0.5 pb-2 border-b border-[#EDE8E1] last:border-0 last:pb-0">
            <span className="text-[13px] font-medium text-[#252525]">{entry.action}</span>
            <time dateTime={entry.date} className="text-[11px] text-[#9B9490]">
              {formatDateTime(entry.date)}
            </time>
          </li>
        ))}
      </ol>
    </section>
  );
}
