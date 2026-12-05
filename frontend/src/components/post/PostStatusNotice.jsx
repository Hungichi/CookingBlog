import { Link } from 'react-router-dom';
import { LuEyeOff } from 'react-icons/lu';
import { getEditLink } from '../../utils/post';

const MESSAGES = {
  draft: (noun) => `This ${noun} is a draft. Only you can see it until you publish it.`,
  hidden: (noun) => `This ${noun} was hidden by an admin and is not visible to other readers.`,
};

export default function PostStatusNotice({ post, isAuthor, className = '' }) {
  const message = MESSAGES[post.status];
  if (!message) return null;
  const noun = post.type === 'story' ? 'story' : 'recipe';

  return (
    <div
      role="status"
      className={`mx-4 lg:mx-0 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-[#E2DDD6] bg-white px-4 py-3 text-[13px] text-[#6B6560] font-['DM_Sans',sans-serif] ${className}`}
    >
      <LuEyeOff className="w-4 h-4 text-[#A94F36] shrink-0" />
      <span className="flex-1 min-w-0">{message(noun)}</span>
      {isAuthor && post.status === 'draft' && (
        <Link to={getEditLink(post)} className="font-semibold text-[#A94F36] hover:underline">
          Edit &amp; publish
        </Link>
      )}
    </div>
  );
}
