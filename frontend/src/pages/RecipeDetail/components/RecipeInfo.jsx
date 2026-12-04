import { LuTimer, LuFlame, LuUsers, LuSignal, LuHeart, LuBookmark, LuShare2, LuStar } from 'react-icons/lu';
import {
  DIFFICULTY_LABELS,
  formatDuration,
  formatPostDate,
  formatRating,
  formatShortDuration,
} from '../../../utils/post';

const SHORT_DIFFICULTY = { easy: 'Easy', medium: 'Med', hard: 'Hard' };

function MetaBox({ icon: Icon, label, shortLabel, value, shortValue }) {
  return (
    <div className="bg-white rounded-[10px] p-2.5 lg:p-3.5 flex flex-col items-center gap-1 lg:gap-1.5 text-center">
      <Icon className="text-[#A94F36] w-4 h-4 lg:w-5 lg:h-5" />
      <span className="hidden lg:block text-[11px] text-[#9B9490]">{label}</span>
      <span className="text-[13px] lg:text-sm font-semibold lg:font-bold text-[#252525]">
        <span className="lg:hidden">{shortValue}</span>
        <span className="hidden lg:inline">{value}</span>
      </span>
      <span className="lg:hidden text-[10px] text-[#9B9490]">{shortLabel}</span>
    </div>
  );
}

function ActionButton({ icon: Icon, active, onClick, children, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={`flex-1 lg:flex-none flex items-center justify-center gap-1.5 lg:gap-2 py-2.5 lg:py-3 lg:px-6 rounded-[10px] lg:rounded-full border text-[13px] lg:text-sm font-medium transition-colors ${
        active
          ? 'border-[#A94F36] text-[#A94F36] bg-[#F0DDD8]'
          : 'border-[#E2DDD6] text-[#6B6560] hover:border-[#A94F36] hover:text-[#A94F36]'
      }`}
    >
      <Icon className="w-4 h-4 lg:w-[18px] lg:h-[18px]" fill={active ? 'currentColor' : 'none'} />
      {children}
    </button>
  );
}

export default function RecipeInfo({ post, liked, likesCount, saved, shareLabel, onLike, onSave, onShare }) {
  const author = post.author || {};
  const authorName = author.username || 'Unknown';
  const rating = formatRating(post);
  const filledStars = Math.floor(Number(post.ratingAvg) || 0);
  const date = formatPostDate(post.createdAt);

  return (
    <div className="flex flex-col gap-3 lg:gap-5 px-4 py-5 lg:p-0">
      {post.category?.name && (
        <span className="self-start bg-[#F0DDD8] text-[#A94F36] text-[11px] lg:text-xs font-medium px-3 py-1 rounded-full">
          {post.category.name}
        </span>
      )}

      <h1 className="font-heading font-bold text-[26px] lg:text-4xl leading-[1.2] text-[#252525]">{post.title}</h1>

      {post.description && (
        <p className="hidden lg:block text-[15px] leading-[1.6] text-[#6B6560]">{post.description}</p>
      )}

      <div className="flex items-center gap-2 lg:gap-3">
        {author.avatar ? (
          <img src={author.avatar} alt={authorName} className="w-8 h-8 lg:w-11 lg:h-11 rounded-full object-cover" />
        ) : (
          <span className="w-8 h-8 lg:w-11 lg:h-11 rounded-full bg-[#344B3B] text-white text-xs lg:text-base font-semibold uppercase flex items-center justify-center">
            {authorName.charAt(0)}
          </span>
        )}
        <div className="flex items-center gap-2 lg:flex-col lg:items-start lg:gap-0.5">
          <span className="text-sm lg:text-[15px] font-medium lg:font-semibold text-[#252525]">{authorName}</span>
          {date && (
            <span className="text-[13px] lg:text-xs text-[#9B9490]">
              <span className="lg:hidden">· {date}</span>
              <span className="hidden lg:inline">Posted {date}</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 lg:gap-4">
        <div className="flex gap-0.5 lg:gap-[3px]">
          {[1, 2, 3, 4, 5].map((i) => (
            <LuStar
              key={i}
              className={`w-4 h-4 lg:w-5 lg:h-5 ${i <= filledStars ? 'text-[#E8A838]' : 'text-[#D4CFC8]'}`}
              fill={i <= filledStars ? 'currentColor' : 'none'}
            />
          ))}
        </div>
        {rating ? (
          <>
            <span className="text-sm lg:text-[15px] font-semibold lg:font-bold text-[#252525]">{rating}</span>
            <span className="text-[13px] lg:text-sm text-[#9B9490]">
              ({post.ratingCount} {post.ratingCount === 1 ? 'review' : 'reviews'})
            </span>
          </>
        ) : (
          <span className="text-[13px] lg:text-sm text-[#9B9490]">No ratings yet</span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 lg:gap-3">
        <MetaBox icon={LuTimer} label="Prep Time" shortLabel="Prep" value={formatDuration(post.prepTime) || '0 min'} shortValue={formatShortDuration(post.prepTime)} />
        <MetaBox icon={LuFlame} label="Cook Time" shortLabel="Cook" value={formatDuration(post.cookTime) || '0 min'} shortValue={formatShortDuration(post.cookTime)} />
        <MetaBox icon={LuUsers} label="Servings" shortLabel="Serves" value={post.servings} shortValue={post.servings} />
        <MetaBox
          icon={LuSignal}
          label="Difficulty"
          shortLabel="Level"
          value={DIFFICULTY_LABELS[post.difficulty]}
          shortValue={SHORT_DIFFICULTY[post.difficulty]}
        />
      </div>

      <div className="flex gap-3">
        <ActionButton icon={LuHeart} active={liked} onClick={onLike} label="Like recipe">
          <span className="lg:hidden">{likesCount}</span>
          <span className="hidden lg:inline">Like ({likesCount})</span>
        </ActionButton>
        <ActionButton icon={LuBookmark} active={saved} onClick={onSave} label="Save recipe">
          {saved ? 'Saved' : 'Save'}
        </ActionButton>
        <ActionButton icon={LuShare2} onClick={onShare} label="Share recipe">
          {shareLabel}
        </ActionButton>
      </div>
    </div>
  );
}
