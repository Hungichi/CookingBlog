import { useCallback, useEffect, useState } from 'react';
import { addComment, deleteComment, getComments, updateComment } from '../services/postService';

// Comments are two levels deep: top-level comments, each with its own list of replies.
function mapComment(list, id, update) {
  return list.map((comment) => {
    if (comment._id === id) return update(comment);
    if (!comment.replies?.length) return comment;
    return { ...comment, replies: comment.replies.map((reply) => (reply._id === id ? update(reply) : reply)) };
  });
}

export default function useComments(postId, initialCount = 0) {
  const [comments, setComments] = useState([]);
  const [status, setStatus] = useState('loading');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [count, setCount] = useState(initialCount);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setCount(initialCount);
  }, [postId, initialCount]);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    getComments(postId, 1, { signal: controller.signal })
      .then(({ comments: list, pagination }) => {
        setComments(list);
        setPage(1);
        setPages(pagination?.pages || 1);
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, [postId, reloadKey]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const { comments: list, pagination } = await getComments(postId, page + 1);
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c._id));
        return [...prev, ...list.filter((c) => !seen.has(c._id))];
      });
      setPage(page + 1);
      setPages(pagination?.pages || page + 1);
    } catch {
      /* keep what is already shown */
    } finally {
      setLoadingMore(false);
    }
  }, [postId, page]);

  const add = useCallback(
    async (content, parentId) => {
      const created = await addComment(postId, content, parentId);
      setComments((prev) =>
        parentId
          ? prev.map((c) => (c._id === parentId ? { ...c, replies: [...(c.replies || []), created] } : c))
          : [{ ...created, replies: [] }, ...prev]
      );
      setCount((n) => n + 1);
    },
    [postId]
  );

  const edit = useCallback(async (commentId, content) => {
    const updated = await updateComment(commentId, content);
    setComments((prev) => mapComment(prev, commentId, (c) => ({ ...c, content: updated.content, updatedAt: updated.updatedAt })));
  }, []);

  const remove = useCallback(async (comment) => {
    await deleteComment(comment._id);
    if (comment.parent) {
      setComments((prev) =>
        prev.map((c) => ({ ...c, replies: (c.replies || []).filter((r) => r._id !== comment._id) }))
      );
      setCount((n) => Math.max(0, n - 1));
    } else {
      setComments((prev) => prev.filter((c) => c._id !== comment._id));
      setCount((n) => Math.max(0, n - 1 - (comment.replies?.length || 0)));
    }
  }, []);

  return {
    comments,
    status,
    count,
    hasMore: page < pages,
    loadingMore,
    loadMore,
    retry: () => setReloadKey((k) => k + 1),
    add,
    edit,
    remove,
  };
}
