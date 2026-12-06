import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getLikeStatus, getPost, getSaveStatus, toggleLike, toggleSave } from '../services/postService';
import { useAuth } from '../context/AuthContext';

// Custom hook: fetches a single post and provides like/save/share actions
export default function usePostDetail(id) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('loading');
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [shareLabel, setShareLabel] = useState('Share');
  const [reloadKey, setReloadKey] = useState(0);
  const busy = useRef(false);

  // Fetch post data when id changes; abort on unmount
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    if (!location.hash) window.scrollTo(0, 0);

    getPost(id, { signal: controller.signal })
      .then((data) => {
        setPost(data);
        setLikesCount(data.likesCount || 0);
        setLiked(false);
        setSaved(false);
        setStatus('ready');
        document.title = `${data.title} | The Daily Plate`;
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const code = err.response?.status;
        setStatus(code === 404 || code === 400 ? 'not-found' : 'error');
      });

    return () => controller.abort();
  }, [id, reloadKey]);

  // Scroll to anchor (e.g. #comments) after post loads
  useEffect(() => {
    if (status !== 'ready' || !location.hash) return;
    const tryScroll = (attempts = 0) => {
      const el = document.getElementById(location.hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('bg-primary/5');
        setTimeout(() => el.classList.remove('bg-primary/5'), 3000);
      } else if (attempts < 10) {
        setTimeout(() => tryScroll(attempts + 1), 300);
      }
    };
    tryScroll();
  }, [status, location.hash]);

  // Once post is loaded and user is logged in, fetch their like/save status
  useEffect(() => {
    if (status !== 'ready' || !post || !localStorage.getItem('token')) return;
    getLikeStatus(post._id).then(setLiked).catch(() => {});
    getSaveStatus(post._id).then(setSaved).catch(() => {});
  }, [status, post]);

  // Redirect to /login if not authenticated; returns true if redirected
  const requireLogin = useCallback(() => {
    if (localStorage.getItem('token')) return false;
    navigate('/login', { state: { from: location.pathname } });
    return true;
  }, [navigate, location.pathname]);

  // Guard: requires login + prevents duplicate calls while one is in-flight
  const runOnce = async (action) => {
    if (requireLogin() || busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch {
      /* keep current state */
    } finally {
      busy.current = false;
    }
  };

  // Toggle like: calls API then syncs liked state and count from server
  const like = () =>
    runOnce(async () => {
      const result = await toggleLike(post._id);
      setLiked(result.liked);
      setLikesCount(Math.max(0, result.likesCount));
    });

  // Toggle save/bookmark: calls API then updates saved state
  const save = () => runOnce(async () => setSaved(await toggleSave(post._id)));

  // Share: uses native share API on mobile, or copies URL to clipboard
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, url });
      } catch {
        /* user cancelled */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareLabel('Copied!');
      setTimeout(() => setShareLabel('Share'), 2000);
    } catch {
      setShareLabel('Share');
    }
  };

  const authorId = post?.author?._id || post?.author;
  const isAuthor = Boolean(user?.id && authorId) && String(authorId) === String(user.id);

  return {
    post,
    isAuthor,
    status,
    retry: () => setReloadKey((k) => k + 1),
    requireLogin,
    liked,
    likesCount,
    saved,
    shareLabel,
    like,
    save,
    share,
  };
}
