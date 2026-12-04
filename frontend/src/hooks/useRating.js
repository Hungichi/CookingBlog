import { useEffect, useRef, useState } from 'react';
import { getMyRating, ratePost } from '../services/postService';

// Average rating of a post plus the current reader's own rating.
export default function useRating(post, requireLogin) {
  const [summary, setSummary] = useState({ avg: 0, count: 0 });
  const [mine, setMine] = useState(0);
  const busy = useRef(false);

  useEffect(() => {
    if (!post) return undefined;
    setSummary({ avg: post.ratingAvg || 0, count: post.ratingCount || 0 });
    setMine(0);
    if (!localStorage.getItem('token')) return undefined;

    let active = true;
    getMyRating(post._id)
      .then((value) => active && setMine(value))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [post]);

  const rate = async (value) => {
    if (requireLogin() || busy.current || value === mine) return;
    busy.current = true;
    const previous = mine;
    setMine(value);
    try {
      const result = await ratePost(post._id, value);
      setSummary({ avg: result.ratingAvg, count: result.ratingCount });
    } catch {
      setMine(previous);
    } finally {
      busy.current = false;
    }
  };

  return { avg: summary.avg, count: summary.count, mine, rate };
}
