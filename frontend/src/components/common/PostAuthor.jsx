import { Link } from 'react-router-dom';

export default function PostAuthor({ author, avatarClassName = 'bg-[#344B3B]' }) {
  if (!author) return null;

  const name = author.username || 'Unknown';
  const profileId = author._id || author.id;

  const content = (
    <>
      {author.avatar ? (
        <img
          src={author.avatar}
          alt={name}
          className="w-6 h-6 rounded-full object-cover shrink-0"
        />
      ) : (
        <span
          className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-white text-[10px] font-semibold uppercase ${avatarClassName}`}
        >
          {name.charAt(0)}
        </span>
      )}
      <span className="text-[13px] text-[#6B6560] truncate group-hover/author:text-[#A94F36] transition-colors">{name}</span>
    </>
  );

  if (profileId) {
    return (
      <Link
        to={`/profile/${profileId}`}
        className="flex items-center gap-2 min-w-0 group/author"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </Link>
    );
  }

  return <div className="flex items-center gap-2 min-w-0">{content}</div>;
}
