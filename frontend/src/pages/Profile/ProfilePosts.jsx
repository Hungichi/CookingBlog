import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import RecipeCard from '../../components/common/RecipeCard';

const LIMIT = 12;
const TYPE_BY_TAB = { recipes: 'recipe', stories: 'story' };

export default function ProfilePosts({ authorId, tab }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(
    async (p) => {
      setLoading(true);
      setError('');
      try {
        const res =
          tab === 'saved'
            ? await api.get('/saved-posts', { params: { page: p, limit: LIMIT } })
            : await api.get('/posts', {
                params: { author: authorId, page: p, limit: LIMIT, type: TYPE_BY_TAB[tab] },
              });
        setItems((prev) => (p === 1 ? res.data.data : [...prev, ...res.data.data]));
        setPage(p);
        setPages(res.data.pagination?.pages || 1);
      } catch (err) {
        setError(err.response?.data?.message || 'Cannot load posts.');
      } finally {
        setLoading(false);
      }
    },
    [authorId, tab]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  if (error) return <p className="py-10 text-center text-sm text-red-600">{error}</p>;
  if (!loading && items.length === 0)
    return <p className="py-10 text-center text-sm text-gray-500">Nothing here yet.</p>;

  return (
    <div className="py-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {items.map((p) => (
          <RecipeCard key={p._id} recipe={p} />
        ))}
      </div>
      {loading && <p className="mt-6 text-center text-sm text-gray-500">Loading...</p>}
      {!loading && page < pages && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => load(page + 1)}
            className="rounded-full border border-cream-dark bg-white px-6 py-2 text-sm font-medium text-gray-700 hover:border-primary hover:text-primary"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}