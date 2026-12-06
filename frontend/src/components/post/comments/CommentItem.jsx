import { useState } from 'react';
import { Link } from 'react-router-dom';
import CommentForm from './CommentForm';
import { formatRelativeTime } from '../../../utils/post';
import api from '../../../services/api';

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
  const [mode, setMode] = useState(null); // 'reply' | 'edit' | 'confirm-delete' | 'report'
  const [deleteError, setDeleteError] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState(''); // '' | 'sending' | 'sent' | 'duplicate' | error string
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

  const handleReport = async () => {
    if (!reportReason.trim()) return;
    setReportStatus('sending');
    try {
      await api.post('/reports', { targetType: 'Comment', targetId: comment._id, reason: reportReason.trim() });
      setReportStatus('sent');
    } catch (err) {
      if (err.response?.status === 409) {
        setReportStatus('duplicate');
      } else {
        setReportStatus(err.response?.data?.message || 'Failed to submit report.');
      }
    }
  };

  // Replies stay one level deep: replying to a reply adds to the same thread and mentions its author.
  const replyTarget = rootId || comment._id;
  const replyPrefix = isReply && author.username ? `@${author.username} ` : '';

  return (
    <article id={`comment-${comment._id}`} className={`flex ${isReply ? 'gap-2.5 pt-3' : 'gap-3'}`}>
      <Link to={`/profile/${author._id}`} className="shrink-0">
        <Avatar user={author} size={isReply ? 'sm' : 'md'} />
      </Link>
      <div className={`flex-1 min-w-0 flex flex-col ${isReply ? 'gap-1.5' : 'gap-2'}`}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Link to={`/profile/${author._id}`} className={`font-semibold text-[#252525] hover:text-[#A94F36] transition-colors ${isReply ? 'text-[13px]' : 'text-sm'}`}>
            {author.username || 'Unknown'}
          </Link>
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
        ) : mode === 'report' ? (
          <div className="flex flex-col gap-2 text-xs">
            {reportStatus === 'sent' ? (
              <span className="text-green-600">Report submitted. Thank you!</span>
            ) : reportStatus === 'duplicate' ? (
              <span className="text-amber-600">You have already reported this comment.</span>
            ) : (
              <>
                <span className="text-[#252525]">Why are you reporting this comment?</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Enter reason..."
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 focus:border-primary focus:outline-none"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleReport()}
                  />
                  <TextButton danger onClick={handleReport}>
                    {reportStatus === 'sending' ? 'Sending...' : 'Submit'}
                  </TextButton>
                  <TextButton onClick={() => { setMode(null); setReportReason(''); setReportStatus(''); }}>Cancel</TextButton>
                </div>
                {reportStatus && reportStatus !== 'sending' && (
                  <span className="text-[#C0392B]">{reportStatus}</span>
                )}
              </>
            )}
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
              {!isOwner && currentUserId && (
                <TextButton danger onClick={() => { setMode('report'); setReportReason(''); setReportStatus(''); }}>
                  Report
                </TextButton>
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
