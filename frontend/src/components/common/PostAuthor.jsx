export default function PostAuthor({ author, avatarClassName = 'bg-[#344B3B]' }) {
  if (!author) return null;

  const name = author.username || 'Unknown';

  return (
    <div className="flex items-center gap-2 min-w-0">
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
      <span className="text-[13px] text-[#6B6560] truncate">{name}</span>
    </div>
  );
}
