import { useState } from 'react';
import { LuStar } from 'react-icons/lu';

const STARS = [1, 2, 3, 4, 5];
const STAR_CLASS = 'w-4 h-4 lg:w-5 lg:h-5';

function Star({ filled }) {
  return (
    <LuStar
      className={`${STAR_CLASS} ${filled ? 'text-[#E8A838]' : 'text-[#D4CFC8]'}`}
      fill={filled ? 'currentColor' : 'none'}
    />
  );
}

// Shows the average rating. When onRate is given, the stars also let the reader rate the post.
export default function RatingStars({ avg = 0, count = 0, mine = 0, onRate }) {
  const [hover, setHover] = useState(0);
  const filledStars = hover || Math.floor(Number(avg) || 0);

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 lg:gap-x-4 gap-y-1">
      {onRate ? (
        <div role="group" aria-label="Rate this recipe" className="flex gap-0.5 lg:gap-[3px]" onMouseLeave={() => setHover(0)}>
          {STARS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onRate(value)}
              onMouseEnter={() => setHover(value)}
              onFocus={() => setHover(value)}
              onBlur={() => setHover(0)}
              aria-label={`Rate ${value} ${value === 1 ? 'star' : 'stars'}`}
              aria-pressed={mine === value}
              title={`Rate ${value} ${value === 1 ? 'star' : 'stars'}`}
              className="rounded-sm transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A94F36]"
            >
              <Star filled={value <= filledStars} />
            </button>
          ))}
        </div>
      ) : (
        <div className="flex gap-0.5 lg:gap-[3px]">
          {STARS.map((value) => (
            <Star key={value} filled={value <= filledStars} />
          ))}
        </div>
      )}

      {count ? (
        <>
          <span className="text-sm lg:text-[15px] font-semibold lg:font-bold text-[#252525]">
            {Number(avg || 0).toFixed(1)}
          </span>
          <span className="text-[13px] lg:text-sm text-[#9B9490]">
            ({count} {count === 1 ? 'review' : 'reviews'})
          </span>
        </>
      ) : (
        <span className="text-[13px] lg:text-sm text-[#9B9490]">No ratings yet</span>
      )}

      {mine > 0 && <span className="text-[13px] lg:text-sm text-[#A94F36]">· You rated {mine}</span>}
    </div>
  );
}
