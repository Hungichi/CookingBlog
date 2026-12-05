import { useEffect } from 'react';
import { LuX } from 'react-icons/lu';
import RecipeGallery from '../../../pages/RecipeDetail/components/RecipeGallery';
import RecipeInfo from '../../../pages/RecipeDetail/components/RecipeInfo';
import IngredientsCard from '../../../pages/RecipeDetail/components/IngredientsCard';
import InstructionsCard from '../../../pages/RecipeDetail/components/InstructionsCard';
import StoryContent from '../StoryContent';
import { estimateReadingTime, formatPostDate, parseStoryContent } from '../../../utils/post';

const noop = () => {};

function StoryPreview({ post }) {
  const blocks = parseStoryContent(post.content);
  const readingTime = estimateReadingTime(blocks.filter((b) => b.type === 'paragraph').map((b) => b.text).join(' '));

  return (
    <>
      <div className="h-[240px] lg:h-[360px] bg-[#F0EBE3] overflow-hidden">
        {post.coverImage && <img src={post.coverImage} alt="" className="w-full h-full object-cover" />}
      </div>
      <article className="max-w-[960px] mx-auto px-4 lg:px-12 py-8 flex flex-col gap-4 lg:gap-6">
        <span className="self-center bg-[#F0DDD8] text-[#A94F36] text-xs font-semibold px-3.5 py-1.5 rounded-full">
          FOOD STORY
        </span>
        <h1 className="font-heading font-bold text-[26px] lg:text-[42px] leading-[1.2] text-center text-[#252525]">
          {post.title || 'Untitled story'}
        </h1>
        <p className="text-center text-sm text-[#9B9490]">
          {formatPostDate(post.createdAt, 'long')}
          {readingTime && ` · ${readingTime}`}
        </p>
        <hr className="border-0 h-px bg-[#E2DDD6]" />
        <StoryContent blocks={blocks} />
      </article>
    </>
  );
}

function RecipePreview({ post }) {
  const images = [post.coverImage, ...(post.images || [])].filter(Boolean);
  return (
    <div className="lg:p-8 flex flex-col gap-2 lg:gap-8">
      <div className="grid lg:grid-cols-[minmax(0,680fr)_minmax(0,632fr)] lg:gap-8">
        <RecipeGallery images={images} title={post.title} />
        <RecipeInfo post={post} liked={false} likesCount={0} saved={false} shareLabel="Share" onLike={noop} onSave={noop} onShare={noop} />
      </div>
      <IngredientsCard ingredients={post.ingredients} baseServings={post.servings} />
      <InstructionsCard steps={post.steps} />
    </div>
  );
}

export default function PostPreview({ post, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-stretch lg:items-center justify-center lg:p-8" role="dialog" aria-modal="true" aria-label="Post preview">
      <div className="relative w-full max-w-[1376px] max-h-full overflow-y-auto bg-[#F7F2E8] lg:rounded-2xl font-['DM_Sans',sans-serif]">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 lg:px-8 py-3 bg-white border-b border-[#EDE8E1]">
          <span className="text-sm font-semibold text-[#252525]">Preview</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B6560] hover:bg-[#F7F2E8]"
          >
            <LuX size={18} />
          </button>
        </div>
        {post.type === 'story' ? <StoryPreview post={post} /> : <RecipePreview post={post} />}
      </div>
    </div>
  );
}
