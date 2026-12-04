import { useState } from 'react';
import CommentForm from './CommentForm';
import { formatRelativeTime } from '../../../utils/post';

const AVATAR_COLORS = ['#A94F36', '#344B3B'];
const EDIT_GRACE_MS = 60 * 1000;

function avatarColor(name = '') {
  const sum = [...name].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export function Avatar({ user, size = 'md' }) {
  const name = user?.username || '?';
  const box = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-[13px]';
  if (user?.avatar) {
    return <img src={user.avatar} alt="" className={`${box} rounded-full object-cover shrink-0`} />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: avatarColor(name) }}
      className={`${box} rounded-full shrink-0 flex items-center justify-center font-semibold uppercase text-white`}
    >
      {name.charAt(0)}
    </span>
  );
}

function TextButton({ onClick, danger, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs font-medium transition-colors ${
        danger ? 'text-[#9B9490] hover:text-[#C0392B]' : 'text-[#A94F36] hover:text-[#8F4029]'
      }`}
    >
      {children}
    </button>
  );
}

export default function CommentItem({ comment, rootId, currentUserId, onReply, onEdit, onDelete }) {
  const [mode, setMode] = useState(null); // 'reply' | 'edit' | 'confirm-delete'
  const [deleteError, setDeleteError] = useState('');
  const isReply = Boolean(rootId);
  const author = comment.author || {};
  const isOwner = Boolean(currentUserId) && String(author._id) === String(currentUserId);
  const edited = new Date(comment.updatedAt) - new Date(comment.createdAt) > EDIT_GRACE_MS;

  const handleDelete = async () => {
    setDeleteError('');
    try {
      await onDelete(comment);
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Could not delete this comment.');
    }
  };

  // Replies stay one level deep: replying to a reply adds to the same thread and mentions its author.
  const replyTarget = rootId || comment._id;
  const replyPrefix = isReply && author.username ? `@${author.username} ` : '';

  return (
    <article className={`flex ${isReply ? 'gap-2.5 pt-3' : 'gap-3'}`}>
      <Avatar user={author} size={isReply ? 'sm' : 'md'} />
      <div className={`flex-1 min-w-0 flex flex-col ${isReply ? 'gap-1.5' : 'gap-2'}`}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={`font-semibold text-[#252525] ${isReply ? 'text-[13px]' : 'text-sm'}`}>
            {author.username || 'Unknown'}
          </span>
          <time dateTime={comment.createdAt} className={`text-[#9B9490] ${isReply ? 'text-[11px]' : 'text-xs'}`}>
            {formatRelativeTime(comment.createdAt)}
            {edited && ' · edited'}
          </time>
        </div>

        {mode === 'edit' ? (
          <CommentForm
            compact
            autoFocus
            initialValue={comment.content}
            label="Edit comment"
            submitLabel="Save"
            onSubmit={async (content) => {
              await onEdit(comment._id, content);
              setMode(null);
            }}
            onCancel={() => setMode(null)}
          />
        ) : (
          <p className={`text-[#6B6560] leading-relaxed whitespace-pre-line break-words ${isReply ? 'text-[13px]' : 'text-sm'}`}>
            {comment.content}
          </p>
        )}

        {mode === 'confirm-delete' ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-[#252525]">Delete this comment{comment.replies?.length ? ' and its replies' : ''}?</span>
            <TextButton danger onClick={handleDelete}>
              Delete
            </TextButton>
            <TextButton onClick={() => setMode(null)}>Cancel</TextButton>
            {deleteError && <span className="text-[#C0392B]">{deleteError}</span>}
          </div>
        ) : (
          mode !== 'edit' && (
            <div className="flex items-center gap-4">
              {onReply && <TextButton onClick={() => setMode(mode === 'reply' ? null : 'reply')}>Reply</TextButton>}
              {isOwner && (
                <>
                  <TextButton onClick={() => setMode('edit')}>Edit</TextButton>
                  <TextButton danger onClick={() => setMode('confirm-delete')}>
                    Delete
                  </TextButton>
                </>
              )}
            </div>
          )
        )}

        {mode === 'reply' && (
          <div className="pt-1">
            <CommentForm
              compact
              autoFocus
              initialValue={replyPrefix}
              placeholder="Write a reply..."
              label={`Reply to ${author.username || 'comment'}`}
              submitLabel="Reply"
              onSubmit={async (content) => {
                await onReply(content, replyTarget);
                setMode(null);
              }}
              onCancel={() => setMode(null)}
            />
          </div>
        )}

        {comment.replies?.length > 0 && (
          <div>
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply._id}
                comment={reply}
                rootId={comment._id}
                currentUserId={currentUserId}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
