import { Link, useLocation } from 'react-router-dom';
import CommentForm from './CommentForm';
import CommentItem, { Avatar } from './CommentItem';
import useComments from '../../../hooks/useComments';
import { useAuth } from '../../../context/AuthContext';

export default function CommentsCard({ postId, initialCount = 0, noun = 'recipe' }) {
  const location = useLocation();
  const { user, isLoggedIn } = useAuth();
  const { comments, status, count, hasMore, loadingMore, loadMore, retry, add, edit, remove } = useComments(
    postId,
    initialCount
  );
  const onReply = isLoggedIn ? (content, parentId) => add(content, parentId) : null;

  return (
    <section
      aria-labelledby="comments-title"
      className="px-4 py-5 lg:p-7 lg:bg-white lg:rounded-2xl lg:shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col gap-4 lg:gap-5"
    >
      <h2 id="comments-title" className="font-heading font-bold text-[22px] lg:text-2xl text-[#252525]">
        Comments ({count})
      </h2>

      {isLoggedIn ? (
        <div className="flex gap-3">
          <Avatar user={user} />
          <CommentForm
            placeholder={`Share your thoughts on this ${noun}...`}
            label="Write a comment"
            submitLabel="Post Comment"
            onSubmit={(content) => add(content)}
          />
        </div>
      ) : (
        <p className="rounded-[10px] bg-[#F7F2E8] px-4 py-3 text-sm text-[#6B6560]">
          <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-[#A94F36] hover:underline">
            Log in
          </Link>{' '}
          to share your thoughts on this {noun}.
        </p>
      )}

      <hr className="border-[#EDE8E1]" />

      {status === 'loading' && <p className="text-sm text-[#9B9490]">Loading comments...</p>}
      {status === 'error' && (
        <p className="text-sm text-[#6B6560]">
          Couldn&apos;t load comments.{' '}
          <button type="button" onClick={retry} className="font-semibold text-[#A94F36] hover:underline">
            Try again
          </button>
        </p>
      )}
      {status === 'ready' && comments.length === 0 && (
        <p className="text-sm text-[#9B9490]">No comments yet. Be the first to share your thoughts.</p>
      )}

      {comments.length > 0 && (
        <div className="flex flex-col gap-5 lg:gap-6">
          {comments.map((comment) => (
            <CommentItem
              key={comment._id}
              comment={comment}
              currentUserId={user?.id}
              onReply={onReply}
              onEdit={edit}
              onDelete={remove}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="self-center border border-[#E2DDD6] text-[#6B6560] text-[13px] font-medium px-5 py-2 rounded-full hover:border-[#A94F36] hover:text-[#A94F36] disabled:opacity-60 transition-colors"
        >
          {loadingMore ? 'Loading...' : 'Load more comments'}
        </button>
      )}
    </section>
  );
}
