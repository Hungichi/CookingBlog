import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiBookmark, FiArrowLeft } from 'react-icons/fi';
import api from '../../services/api';
import RecipeCard from '../../components/common/RecipeCard';

export default function SavedPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });

  const token = localStorage.getItem('token');

  const fetchSaved = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/posts/saved', { params: { page, limit: 12 } });
      setPosts(data.data);
      setPagination(data.pagination);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchSaved();
    else setLoading(false);
  }, [token]);

  if (!token) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center gap-4">
        <FiBookmark size={48} className="text-gray-300" />
        <p className="text-gray-500">Please log in to see your saved posts.</p>
        <Link to="/login" className="text-primary hover:underline text-sm font-medium">Log In</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-6xl mx-auto px-4 sm:px-12 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link to="/explore" className="text-gray-400 hover:text-gray-600 transition-colors">
            <FiArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <FiBookmark className="text-primary" size={24} />
              Saved Posts
            </h1>
            <p className="text-sm text-gray-500 mt-1">Your bookmarked recipes and stories</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl overflow-hidden shadow-sm animate-pulse">
                <div className="aspect-[4/3] bg-cream-dark" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-cream-dark rounded w-1/3" />
                  <div className="h-4 bg-cream-dark rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16">
            <FiBookmark size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No saved posts yet</p>
            <p className="text-gray-400 text-sm mt-1">Start exploring and save recipes you love!</p>
            <Link
              to="/explore"
              className="inline-block mt-6 px-6 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-medium rounded-lg transition-colors"
            >
              Explore Recipes
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {posts.map((post) => (
                <RecipeCard key={post._id} recipe={post} />
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-10">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => fetchSaved(p)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                      p === pagination.page
                        ? 'bg-primary text-white'
                        : 'bg-white text-gray-600 hover:bg-cream-dark'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
