import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiClock, FiUsers, FiBarChart2, FiStar, FiBookmark } from 'react-icons/fi';
import PostAuthor from './PostAuthor';
import FoodStoryCard from './FoodStoryCard';
import { toggleSave } from '../../services/postService';
import {
  DIFFICULTY_LABELS,
  formatDuration,
  formatRating,
  getPostLink,
  getTotalTime,
} from '../../utils/post';

const COVER_PLACEHOLDER = 'https://placehold.co/680x400/F0EBE3/B85C38?text=Recipe';

function MetaItem({ icon: Icon, children }) {
  return (
    <span className="flex items-center gap-1 shrink-0">
      <Icon size={14} />
      {children}
    </span>
  );
}

function RatingStars({ value }) {
  const filled = Math.floor(value);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <FiStar
          key={i}
          size={14}
          className={i <= filled ? 'text-[#E8A838]' : 'text-[#D4CFC8]'}
          fill={i <= filled ? 'currentColor' : 'none'}
        />
      ))}
    </div>
  );
}

export default function RecipeCard({ recipe }) {
  if (recipe.type === 'story') return <FoodStoryCard story={recipe} />;

  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!localStorage.getItem('token')) return navigate('/login');
    if (busy) return;
    setBusy(true);
    try {
      const result = await toggleSave(recipe._id);
      setSaved(result);
    } catch { /* ignore */ }
    finally { setBusy(false); }
  };

  const time = formatDuration(getTotalTime(recipe));
  const difficulty = DIFFICULTY_LABELS[recipe.difficulty];
  const rating = formatRating(recipe);
  const categoryName = recipe.category?.name;

  return (
    <Link
      to={getPostLink(recipe)}
      className="group font-['DM_Sans',sans-serif] bg-white rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.05)] hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="relative h-[200px] overflow-hidden">
        <img
          src={recipe.coverImage || COVER_PLACEHOLDER}
          alt={recipe.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {categoryName && (
          <span className="absolute top-3 left-3 bg-white text-[#A94F36] text-xs font-medium px-3 py-1 rounded-full">
            {categoryName}
          </span>
        )}
        <button
          type="button"
          aria-label={saved ? 'Unsave recipe' : 'Save recipe'}
          className={`absolute top-3 right-3 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center transition-colors ${
            saved ? 'text-[#A94F36]' : 'text-[#252525] hover:text-[#A94F36]'
          }`}
          onClick={handleSave}
        >
          <FiBookmark size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-4 flex flex-col gap-2.5 flex-1">
        <h3 className="font-heading font-bold text-lg leading-snug text-[#252525] line-clamp-2 group-hover:text-[#A94F36] transition-colors">
          {recipe.title}
        </h3>

        {(time || recipe.servings || difficulty) && (
          <div className="flex items-center gap-4 text-xs text-[#9B9490]">
            {time && <MetaItem icon={FiClock}>{time}</MetaItem>}
            {recipe.servings > 0 && (
              <MetaItem icon={FiUsers}>
                {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
              </MetaItem>
            )}
            {difficulty && <MetaItem icon={FiBarChart2}>{difficulty}</MetaItem>}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-[#9B9490]">
          <RatingStars value={Number(recipe.ratingAvg) || 0} />
          <span>{rating ? `${rating} (${recipe.ratingCount})` : 'No ratings yet'}</span>
        </div>

        <div className="mt-auto">
          <PostAuthor author={recipe.author} avatarClassName="bg-[#344B3B]" />
        </div>
      </div>
    </Link>
  );
}
