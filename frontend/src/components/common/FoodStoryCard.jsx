import { Link } from 'react-router-dom';
import PostAuthor from './PostAuthor';
import { formatPostDate, getPostLink } from '../../utils/post';

const COVER_PLACEHOLDER = 'https://placehold.co/680x360/F0EBE3/B85C38?text=Story';

export default function FoodStoryCard({ story }) {
  const date = formatPostDate(story.createdAt);

  return (
    <Link
      to={getPostLink({ ...story, type: 'story' })}
      className="group font-['DM_Sans',sans-serif] bg-white rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.05)] hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="h-[180px] overflow-hidden">
        <img
          src={story.coverImage || COVER_PLACEHOLDER}
          alt={story.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      <div className="p-4 flex flex-col gap-2.5 flex-1">
        <span className="text-[11px] font-semibold tracking-[1.2px] text-[#A94F36]">FOOD STORY</span>
        <h3 className="font-heading font-bold text-lg leading-snug text-[#252525] line-clamp-2 group-hover:text-[#A94F36] transition-colors">
          {story.title}
        </h3>
        {story.description && (
          <p className="text-[13px] leading-normal text-[#6B6560] line-clamp-2">{story.description}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2">
          <PostAuthor author={story.author} avatarClassName="bg-[#A94F36]" />
          {date && <span className="text-xs text-[#9B9490] shrink-0">{date}</span>}
        </div>
      </div>
    </Link>
  );
}
