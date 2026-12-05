import { Link } from 'react-router-dom';
import { LuTimer } from 'react-icons/lu';
import { formatDuration, formatRating, getPostLink, getTotalTime } from '../../../utils/post';

const CARD = 'bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col';

function RelatedItem({ recipe }) {
  const time = formatDuration(getTotalTime(recipe));
  const rating = formatRating(recipe);

  return (
    <Link to={getPostLink(recipe)} className="group flex items-center gap-3">
      <img
        src={recipe.coverImage}
        alt={recipe.title}
        loading="lazy"
        className="w-[72px] h-[72px] rounded-[10px] object-cover shrink-0 bg-[#F0EBE3]"
      />
      <div className="min-w-0 flex flex-col gap-1">
        <span className="text-sm font-semibold text-[#252525] line-clamp-2 group-hover:text-[#A94F36] transition-colors">
          {recipe.title}
        </span>
        <span className="flex items-center gap-2 text-xs text-[#9B9490]">
          {time && (
            <span className="flex items-center gap-2">
              <LuTimer size={12} />
              {time}
            </span>
          )}
          {time && rating && <span>·</span>}
          {rating && <span>★ {rating}</span>}
        </span>
      </div>
    </Link>
  );
}

export default function RecipeSidebar({ tags = [], related = [] }) {
  if (!tags.length && !related.length) return null;

  return (
    <aside className="flex flex-col gap-6 px-4 lg:px-0">
      {tags.length > 0 && (
        <section className={`${CARD} gap-3`}>
          <h2 className="font-heading font-bold text-xl text-[#252525]">Tags</h2>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span key={tag} className="bg-[#F7F2E8] text-[#6B6560] text-xs px-3 py-1.5 rounded-full capitalize">
                {tag}
              </span>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className={`${CARD} gap-4`}>
          <h2 className="font-heading font-bold text-xl text-[#252525]">Related Recipes</h2>
          {related.map((recipe) => (
            <RelatedItem key={recipe._id} recipe={recipe} />
          ))}
        </section>
      )}
    </aside>
  );
}
