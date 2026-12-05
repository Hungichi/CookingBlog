import { useState } from 'react';
import { Link } from 'react-router-dom';

const PLACEHOLDER = 'https://placehold.co/80x80/F0EBE3/B85C38?text=U';

export default function CreatorCard({ creator }) {
  const [broken, setBroken] = useState(false);
  if (!creator) return null;

  const id = creator._id || creator.id;
  const name =
    [creator.firstName, creator.lastName].filter(Boolean).join(' ') || creator.username;
  const posts = creator.postCount ?? 0;

  return (
    <Link
      to={`/profile/${id}`}
      className="group flex flex-col items-center text-center p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow"
    >
      <img
        src={!broken && creator.avatar ? creator.avatar : PLACEHOLDER}
        alt={name}
        onError={() => setBroken(true)}
        className="w-16 h-16 rounded-full object-cover mb-3"
      />
      <h4 className="text-sm font-semibold text-gray-900 group-hover:text-primary transition-colors line-clamp-1">
        {name}
      </h4>
      <p className="text-xs text-gray-500 mt-1 line-clamp-1">{creator.bio || 'Food enthusiast'}</p>
      <div className="mt-2 flex items-center gap-3 text-xs">
        <span className="text-primary font-medium">
          {posts} {posts === 1 ? 'recipe' : 'recipes'}
        </span>
        {creator.followersCount !== undefined && (
          <span className="text-gray-500">{creator.followersCount} followers</span>
        )}
      </div>
    </Link>
  );
}