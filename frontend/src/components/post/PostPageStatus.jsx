import { Link } from 'react-router-dom';

const WRAPPER = "bg-[#F7F2E8] font-['DM_Sans',sans-serif]";
const BUTTON = 'mt-2 bg-[#A94F36] text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-[#8F4029] transition-colors';

export default function PostPageStatus({ status, label = 'post', onRetry, backTo }) {
  if (status === 'loading') {
    return (
      <div className={`${WRAPPER} py-32 flex flex-col items-center gap-3`} role="status">
        <div className="w-10 h-10 rounded-full border-[3px] border-[#E2DDD6] border-t-[#A94F36] animate-spin" />
        <p className="text-sm text-[#6B6560]">Loading {label}...</p>
      </div>
    );
  }

  if (status === 'forbidden') {
    return (
      <div className={WRAPPER}>
        <div className="max-w-md mx-auto px-4 py-24 flex flex-col items-center gap-3 text-center">
          <h1 className="font-heading font-bold text-2xl text-[#252525]">You can&apos;t edit this {label}</h1>
          <p className="text-sm text-[#6B6560]">Only the author can make changes to this {label}.</p>
          <Link to={backTo || '/explore'} className={BUTTON}>
            {backTo ? `Back to ${label}` : 'Explore more'}
          </Link>
        </div>
      </div>
    );
  }

  const notFound = status === 'not-found';
  const title = notFound ? `${label.charAt(0).toUpperCase()}${label.slice(1)} not found` : 'Something went wrong';
  const message = notFound
    ? `This ${label} may have been removed or the link is incorrect.`
    : `We couldn't load this ${label}. Please try again.`;

  return (
    <div className={WRAPPER}>
      <div className="max-w-md mx-auto px-4 py-24 flex flex-col items-center gap-3 text-center">
        <h1 className="font-heading font-bold text-2xl text-[#252525]">{title}</h1>
        <p className="text-sm text-[#6B6560]">{message}</p>
        {notFound ? (
          <Link to="/explore" className={BUTTON}>
            Explore more
          </Link>
        ) : (
          <button type="button" onClick={onRetry} className={BUTTON}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
