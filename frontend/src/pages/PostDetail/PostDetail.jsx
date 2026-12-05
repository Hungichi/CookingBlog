import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FiHeart, FiBookmark, FiClock, FiUsers, FiStar,
  FiMessageSquare, FiShare2, FiArrowLeft, FiSend, FiEdit2, FiTrash2,
} from 'react-icons/fi';
import { LuChefHat, LuSignal } from 'react-icons/lu';
import api from '../../services/api';

const DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DIFF_COLOR = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-red-100 text-red-700',
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function CommentItem({ comment, onReply, onEdit, onDelete, currentUserId }) {
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);

  const isOwner = currentUserId && comment.author?._id === currentUserId;

  const handleReply = () => {
    if (!replyText.trim()) return;
    onReply(comment._id, replyText.trim());
    setReplyText('');
    setShowReplyInput(false);
  };

  const handleEdit = () => {
    if (!editText.trim()) return;
    onEdit(comment._id, editText.trim());
    setEditing(false);
  };

  return (
    <div className="group">
      <div className="flex gap-3">
        <img
          src={comment.author?.avatar || 'https://placehold.co/36x36/F0EBE3/B85C38?text=U'}
          alt=""
          className="w-9 h-9 rounded-full object-cover shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-900">{comment.author?.username}</span>
            <span className="text-xs text-gray-400">{timeAgo(comment.createdAt)}</span>
          </div>

          {editing ? (
            <div className="mt-1 flex gap-2">
              <input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button onClick={handleEdit} className="text-xs text-primary font-medium">Save</button>
              <button onClick={() => setEditing(false)} className="text-xs text-gray-400">Cancel</button>
            </div>
          ) : (
            <p className="text-sm text-gray-700 mt-0.5">{comment.content}</p>
          )}

          <div className="flex items-center gap-3 mt-1.5">
            <button
              onClick={() => setShowReplyInput(!showReplyInput)}
              className="text-xs text-gray-400 hover:text-primary transition-colors"
            >
              Reply
            </button>
            {isOwner && (
              <>
                <button
                  onClick={() => { setEditing(true); setEditText(comment.content); }}
                  className="text-xs text-gray-400 hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
                >
                  <FiEdit2 size={12} />
                </button>
                <button
                  onClick={() => onDelete(comment._id)}
                  className="text-xs text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <FiTrash2 size={12} />
                </button>
              </>
            )}
          </div>

          {showReplyInput && (
            <div className="flex gap-2 mt-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20"
                onKeyDown={(e) => e.key === 'Enter' && handleReply()}
              />
              <button onClick={handleReply} className="text-primary hover:text-primary-dark">
                <FiSend size={16} />
              </button>
            </div>
          )}

          {comment.replies?.length > 0 && (
            <div className="mt-3 pl-4 border-l-2 border-cream-dark space-y-3">
              {comment.replies.map((reply) => (
                <CommentItem
                  key={reply._id}
                  comment={reply}
                  onReply={onReply}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  currentUserId={currentUserId}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PostDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  const token = localStorage.getItem('token');
  const currentUserId = token ? JSON.parse(atob(token.split('.')[1])).id : null;

  const fetchPost = useCallback(async () => {
    try {
      const { data } = await api.get(`/posts/${id}`);
      setPost(data.data);
    } catch {
      setPost(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchComments = useCallback(async () => {
    try {
      const { data } = await api.get(`/posts/${id}/comments`);
      setComments(data.data);
    } catch { /* empty */ }
  }, [id]);

  const fetchStatus = useCallback(async () => {
    if (!token) return;
    try {
      const [likeRes, saveRes, rateRes] = await Promise.all([
        api.get(`/posts/${id}/like`),
        api.get(`/posts/${id}/save`),
        api.get(`/posts/${id}/rate`),
      ]);
      setLiked(likeRes.data.liked);
      setSaved(saveRes.data.saved);
      setUserRating(rateRes.data.data?.value || 0);
    } catch { /* empty */ }
  }, [id, token]);

  useEffect(() => {
    fetchPost();
    fetchComments();
    fetchStatus();
  }, [fetchPost, fetchComments, fetchStatus]);

  const handleLike = async () => {
    if (!token) return;
    try {
      const { data } = await api.post(`/posts/${id}/like`);
      setLiked(data.liked);
      setPost((p) => p && { ...p, likesCount: data.likesCount });
    } catch { /* empty */ }
  };

  const handleSave = async () => {
    if (!token) return;
    try {
      const { data } = await api.post(`/posts/${id}/save`);
      setSaved(data.saved);
    } catch { /* empty */ }
  };

  const handleRate = async (value) => {
    if (!token) return;
    try {
      const { data } = await api.post(`/posts/${id}/rate`, { value });
      setUserRating(value);
      setPost((p) => p && { ...p, ratingAvg: data.data.ratingAvg, ratingCount: data.data.ratingCount });
    } catch { /* empty */ }
  };

  const handleComment = async () => {
    if (!token || !newComment.trim()) return;
    try {
      await api.post(`/posts/${id}/comments`, { content: newComment.trim() });
      setNewComment('');
      fetchComments();
      setPost((p) => p && { ...p, commentsCount: (p.commentsCount || 0) + 1 });
    } catch { /* empty */ }
  };

  const handleReply = async (parentId, content) => {
    if (!token) return;
    try {
      await api.post(`/posts/${id}/comments`, { content, parentId });
      fetchComments();
      setPost((p) => p && { ...p, commentsCount: (p.commentsCount || 0) + 1 });
    } catch { /* empty */ }
  };

  const handleEditComment = async (commentId, content) => {
    try {
      await api.put(`/posts/comments/${commentId}`, { content });
      fetchComments();
    } catch { /* empty */ }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/posts/comments/${commentId}`);
      fetchComments();
      setPost((p) => p && { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) - 1) });
    } catch { /* empty */ }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center gap-4">
        <p className="text-gray-500 text-lg">Post not found</p>
        <Link to="/explore" className="text-primary hover:underline text-sm">Back to Explore</Link>
      </div>
    );
  }

  const isRecipe = post.type === 'recipe';

  return (
    <div className="min-h-screen bg-cream">
      {/* Cover Image */}
      <div className="relative h-[360px] sm:h-[420px]">
        <img
          src={post.coverImage || 'https://placehold.co/1200x420/F0EBE3/B85C38?text=Recipe'}
          alt={post.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        <Link
          to="/explore"
          className="absolute top-6 left-6 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors"
        >
          <FiArrowLeft size={20} />
        </Link>

        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="max-w-4xl mx-auto">
            {post.category && (
              <span className="inline-block px-3 py-1 bg-primary/80 text-white text-xs font-medium rounded-full mb-3">
                {post.category.name}
              </span>
            )}
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white leading-tight">
              {post.title}
            </h1>
            {post.description && (
              <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl">{post.description}</p>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8">
        {/* Author + Actions Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 pb-6 border-b border-cream-dark">
          <div className="flex items-center gap-3">
            <img
              src={post.author?.avatar || 'https://placehold.co/44x44/F0EBE3/B85C38?text=U'}
              alt=""
              className="w-11 h-11 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-semibold text-gray-900">{post.author?.username}</p>
              <p className="text-xs text-gray-400">{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                liked
                  ? 'border-red-200 bg-red-50 text-red-500'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <FiHeart size={16} fill={liked ? 'currentColor' : 'none'} />
              <span>{post.likesCount || 0}</span>
            </button>
            <button
              onClick={handleSave}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                saved
                  ? 'border-primary/30 bg-primary/5 text-primary'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <FiBookmark size={16} fill={saved ? 'currentColor' : 'none'} />
              Save
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <FiShare2 size={16} />
              Share
            </button>
          </div>
        </div>

        {/* Recipe Meta */}
        {isRecipe && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-b border-cream-dark">
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
              <FiClock className="text-primary" size={20} />
              <div>
                <p className="text-xs text-gray-400">Total Time</p>
                <p className="text-sm font-semibold text-gray-900">{(post.prepTime || 0) + (post.cookTime || 0)} min</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
              <FiUsers className="text-primary" size={20} />
              <div>
                <p className="text-xs text-gray-400">Servings</p>
                <p className="text-sm font-semibold text-gray-900">{post.servings}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
              <LuSignal className="text-primary" size={20} />
              <div>
                <p className="text-xs text-gray-400">Difficulty</p>
                <p className="text-sm font-semibold text-gray-900">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs ${DIFF_COLOR[post.difficulty] || ''}`}>
                    {DIFF_LABEL[post.difficulty] || post.difficulty}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
              <FiStar className="text-primary" size={20} />
              <div>
                <p className="text-xs text-gray-400">Rating</p>
                <p className="text-sm font-semibold text-gray-900">
                  {post.ratingAvg?.toFixed(1) || '0.0'} ({post.ratingCount || 0})
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Ingredients */}
        {isRecipe && post.ingredients?.length > 0 && (
          <div className="py-6 border-b border-cream-dark">
            <h2 className="font-heading text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <LuChefHat size={20} className="text-primary" />
              Ingredients
            </h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {post.ingredients.map((ing, i) => (
                <li key={i} className="flex items-center gap-3 p-3 bg-white rounded-lg text-sm">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <span className="text-gray-700">
                    {ing.quantity && <strong className="text-gray-900">{ing.quantity} {ing.unit}</strong>}
                    {ing.quantity ? ' ' : ''}{ing.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Steps */}
        {isRecipe && post.steps?.length > 0 && (
          <div className="py-6 border-b border-cream-dark">
            <h2 className="font-heading text-xl font-bold text-gray-900 mb-4">Instructions</h2>
            <ol className="space-y-4">
              {post.steps.map((step) => (
                <li key={step.order} className="flex gap-4">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {step.order}
                  </span>
                  <div className="flex-1 pt-1">
                    <p className="text-sm text-gray-700 leading-relaxed">{step.content}</p>
                    {step.image && (
                      <img src={step.image} alt="" className="mt-3 rounded-lg max-h-48 object-cover" />
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Story Content */}
        {!isRecipe && post.content && (
          <div className="py-6 border-b border-cream-dark">
            <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap">
              {post.content}
            </div>
          </div>
        )}

        {/* Rating Section */}
        {token && (
          <div className="py-6 border-b border-cream-dark">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Rate this {isRecipe ? 'recipe' : 'story'}</h3>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleRate(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <FiStar
                    size={24}
                    className={`transition-colors ${
                      star <= (hoverRating || userRating)
                        ? 'text-amber-400'
                        : 'text-gray-300'
                    }`}
                    fill={star <= (hoverRating || userRating) ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
              {userRating > 0 && (
                <span className="ml-2 text-xs text-gray-400">Your rating: {userRating}/5</span>
              )}
            </div>
          </div>
        )}

        {/* Comments Section */}
        <div className="py-6">
          <h2 className="font-heading text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <FiMessageSquare size={20} className="text-primary" />
            Comments ({post.commentsCount || 0})
          </h2>

          {token && (
            <div className="flex gap-3 mb-6">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
                onKeyDown={(e) => e.key === 'Enter' && handleComment()}
              />
              <button
                onClick={handleComment}
                disabled={!newComment.trim()}
                className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                Post
              </button>
            </div>
          )}

          {!token && (
            <p className="text-sm text-gray-400 mb-6">
              <Link to="/login" className="text-primary hover:underline">Log in</Link> to leave a comment.
            </p>
          )}

          <div className="space-y-5">
            {comments.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">No comments yet. Be the first to share your thoughts!</p>
            ) : (
              comments.map((comment) => (
                <CommentItem
                  key={comment._id}
                  comment={comment}
                  onReply={handleReply}
                  onEdit={handleEditComment}
                  onDelete={handleDeleteComment}
                  currentUserId={currentUserId}
                />
              ))
            )}
          </div>
        </div>

        {/* Tags */}
        {post.tags?.length > 0 && (
          <div className="py-6 border-t border-cream-dark">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <Link
                  key={t}
                  to={`/explore?tag=${t}`}
                  className="px-3 py-1.5 bg-cream-dark text-gray-600 text-xs font-medium rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  #{t}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
