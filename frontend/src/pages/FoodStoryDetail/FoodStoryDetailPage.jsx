import { useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { LuBookmark, LuHeart, LuPencil, LuShare2 } from 'react-icons/lu';
import PostPageStatus from '../../components/post/PostPageStatus';
import PostStatusNotice from '../../components/post/PostStatusNotice';
import StoryContent from '../../components/post/StoryContent';
import usePostDetail from '../../hooks/usePostDetail';
import { estimateReadingTime, formatPostDate, getEditLink, parseStoryContent } from '../../utils/post';

function Dot() {
  return <span aria-hidden="true">·</span>;
}

const storyActionClass = (active) =>
  `flex items-center gap-[5px] lg:gap-1.5 px-3.5 lg:px-[18px] py-2 lg:py-2.5 rounded-full border text-xs lg:text-[13px] font-medium transition-colors ${
    active
      ? 'border-[#A94F36] text-[#A94F36] bg-[#F0DDD8]'
      : 'border-[#E2DDD6] text-[#6B6560] hover:border-[#A94F36] hover:text-[#A94F36]'
  }`;

function StoryAction({ icon: Icon, active, onClick, label, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={label} className={storyActionClass(active)}>
      <Icon className="w-[15px] h-[15px] lg:w-4 lg:h-4" fill={active ? 'currentColor' : 'none'} />
      {children}
    </button>
  );
}

export default function FoodStoryDetailPage() {
  const { id } = useParams();
  const { post, isAuthor, status, retry, liked, likesCount, saved, shareLabel, like, save, share } = usePostDetail(id);

  const blocks = useMemo(() => parseStoryContent(post?.content), [post?.content]);
  const readingTime = useMemo(
    () => estimateReadingTime(blocks.filter((b) => b.type === 'paragraph').map((b) => b.text).join(' ')),
    [blocks]
  );

  if (status !== 'ready') return <PostPageStatus status={status} label="story" onRetry={retry} />;
  if (post.type === 'recipe') return <Navigate to={`/recipe/${post._id}`} replace />;

  const authorName = post.author?.username || 'Unknown';
  const authorId = post.author?._id || post.author;

  return (
    <div className="bg-[#F7F2E8] font-['DM_Sans',sans-serif]">
      <div className="max-w-[960px] mx-auto">
        <PostStatusNotice post={post} isAuthor={isAuthor} className="my-4" />
      </div>
      <div className="h-[240px] lg:h-[480px] bg-[#F0EBE3] overflow-hidden">
        {post.coverImage && <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />}
      </div>

      <article className="max-w-[960px] mx-auto px-4 lg:px-0 pt-5 pb-8 lg:pt-12 lg:pb-12 flex flex-col gap-4 lg:gap-6">
        <span className="self-center bg-[#F0DDD8] text-[#A94F36] text-[11px] lg:text-xs font-semibold px-3 lg:px-3.5 py-[5px] lg:py-1.5 rounded-full">
          FOOD STORY
        </span>

        <h1 className="font-heading font-bold text-[26px] lg:text-[42px] leading-[1.2] text-center text-[#252525]">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center justify-center gap-2 lg:gap-4 text-[13px] lg:text-sm text-[#9B9490]">
          <Link to={`/profile/${authorId}`} className="flex items-center gap-1.5 lg:gap-2 group/author">
            {post.author?.avatar ? (
              <img src={post.author.avatar} alt={authorName} className="w-7 h-7 lg:w-9 lg:h-9 rounded-full object-cover" />
            ) : (
              <span className="w-7 h-7 lg:w-9 lg:h-9 rounded-full bg-[#A94F36] text-white text-xs lg:text-[13px] font-semibold uppercase flex items-center justify-center">
                {authorName.charAt(0)}
              </span>
            )}
            <span className="font-semibold text-[#252525] group-hover/author:text-[#A94F36] transition-colors">{authorName}</span>
          </Link>
          <Dot />
          <span className="lg:hidden">{formatPostDate(post.createdAt)}</span>
          <span className="hidden lg:inline">{formatPostDate(post.createdAt, 'long')}</span>
          {readingTime && (
            <>
              <Dot />
              <span>{readingTime}</span>
            </>
          )}
        </div>

        <hr className="border-0 h-px bg-[#EDE8E1] lg:bg-[#E2DDD6]" />

        <StoryContent blocks={blocks} />

        <div className="flex flex-wrap justify-center lg:justify-start gap-2.5 lg:gap-5 pt-3 lg:py-4">
          <StoryAction icon={LuHeart} active={liked} onClick={like} label="Like story">
            Like ({likesCount})
          </StoryAction>
          <StoryAction icon={LuBookmark} active={saved} onClick={save} label="Save story">
            {saved ? 'Saved' : 'Save'}
          </StoryAction>
          <StoryAction icon={LuShare2} onClick={share} label="Share story">
            {shareLabel}
          </StoryAction>
          {isAuthor && (
            <Link to={getEditLink(post)} aria-label="Edit story" className={storyActionClass(false)}>
              <LuPencil className="w-[15px] h-[15px] lg:w-4 lg:h-4" />
              Edit
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
