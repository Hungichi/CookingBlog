import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiEdit2, FiArrowLeft, FiSettings } from 'react-icons/fi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const TABS = [
  { key: 'all', label: 'All Posts', mobile: false },
  { key: 'recipes', label: 'Recipes', mobile: true },
  { key: 'stories', label: 'Food Stories', mobile: true },
  { key: 'saved', label: 'Saved', mobile: true },
];

const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(n));

export default function ProfilePage() {
  const { id } = useParams();
  const { user: me, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get(`/users/${id}`)
      .then((res) => !cancelled && setProfile(res.data.data))
      .catch((err) => !cancelled && setError(err.response?.data?.message || 'Cannot load this profile.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, isLoggedIn]);

  const isOwn = isLoggedIn && me?.id === profile?.id;

  const toggleFollow = async () => {
    if (!isLoggedIn) return navigate('/login');
    setFollowLoading(true);
    try {
      const res = profile.isFollowing
        ? await api.delete(`/users/${profile.id}/follow`)
        : await api.post(`/users/${profile.id}/follow`);
      const { followersCount, isFollowing } = res.data.data;
      setProfile((p) => ({ ...p, followersCount, isFollowing }));
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) return <p className="py-24 text-center text-gray-500">Loading profile...</p>;
  if (!profile)
    return (
      <div className="py-24 text-center">
        <p className="mb-4 text-gray-600">{error || 'Profile not found.'}</p>
        <Link to="/" className="font-medium text-primary hover:underline">Back to Home</Link>
      </div>
    );

  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.username;
  const initial = fullName.charAt(0).toUpperCase();

  const actionButton = isOwn ? (
    <Link
      to="/profile/edit"
      className="inline-flex items-center justify-center gap-2 rounded-full border border-cream-dark bg-white px-4 py-1.5 text-xs font-medium text-gray-700 hover:border-primary hover:text-primary"
    >
      <FiEdit2 size={13} /> Edit Profile
    </Link>
  ) : (
    <button
      type="button"
      onClick={toggleFollow}
      disabled={followLoading}
      className={`rounded-full px-5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
        profile.isFollowing
          ? 'border border-cream-dark bg-white text-gray-700 hover:border-primary hover:text-primary'
          : 'bg-primary text-white hover:bg-primary-dark'
      }`}
    >
      {profile.isFollowing ? 'Following' : 'Follow'}
    </button>
  );

  const stats = [
    { label: 'Posts', value: profile.postCount ?? 0 },
    { label: 'Followers', value: profile.followersCount },
    { label: 'Following', value: profile.followingCount },
  ];

  return (
    <div className="bg-cream font-body">
      {/* Banner */}
      <div className="h-28 bg-secondary sm:h-32 md:h-36" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="-mt-12 flex flex-col items-center md:-mt-14 md:flex-row md:items-end md:gap-6">
          {/* Avatar */}
          {profile.avatar ? (
            <img src={profile.avatar} alt={profile.username}
              className="h-24 w-24 rounded-full border-4 border-cream object-cover md:h-28 md:w-28" />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-cream bg-secondary font-heading text-4xl font-bold text-white md:h-28 md:w-28">
              {initial}
            </span>
          )}

          {/* Name + bio */}
          <div className="mt-3 min-w-0 flex-1 text-center md:mb-2 md:mt-0 md:text-left">
            <h1 className="font-heading text-2xl font-bold text-secondary">{fullName}</h1>
            {profile.bio && <p className="mt-1 line-clamp-2 text-xs text-gray-600 sm:text-sm">{profile.bio}</p>}
          </div>

          {/* Stats + action (desktop) */}
          <div className="mt-4 flex items-center gap-8 md:mb-2 md:mt-0">
            <div className="flex gap-8">
              {stats.map((s) => (
                <div key={s.label} className="text-center">
                  <p className="text-base font-bold text-secondary">{fmt(s.value)}</p>
                  <p className="text-[11px] text-gray-500">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="hidden md:block">{actionButton}</div>
          </div>
        </div>

        {/* Action (mobile, full width) */}
        <div className="mt-4 md:hidden [&>*]:w-full">{actionButton}</div>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        {/* Tabs */}
        <div className="mt-8 flex gap-6 border-b border-cream-dark">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`-mb-px pb-3 text-sm font-medium transition-colors ${t.mobile ? '' : 'hidden md:block'} ${
                tab === t.key ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Nội dung tab: làm ở phần 2 */}
        <div className="py-10 text-center text-sm text-gray-500">Posts will appear here.</div>
      </div>
    </div>
  );
}