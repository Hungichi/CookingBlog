import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCamera } from 'react-icons/fi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import GoogleButton from '../../components/common/GoogleButton';

const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;
const CLOUD_NAME = 'db2tkeysb';
const UPLOAD_PRESET = 'ahsjhaad';

export default function EditProfilePage() {
  const { user, setUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const fileRef = useRef(null);
  const coverRef = useRef(null);
  const [hasPassword, setHasPassword] = useState(true);
  
  const [deletePw, setDeletePw] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) return;
    api
      .get('/users/me')
      .then((res) => {
        const d = res.data.data;
        setEmail(d.email);
        setHasPassword(d.hasPassword !== false);
        setForm({
          firstName: d.firstName || '',
          lastName: d.lastName || '',
          username: d.username || '',
          bio: d.bio || '',
          avatar: d.avatar || '',
          coverImage: d.coverImage || '',
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Cannot load your profile.'))
      .finally(() => setLoading(false));
  }, [isLoggedIn]);

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (loading) return <p className="py-24 text-center text-gray-500">Loading...</p>;
  if (!form) return <p className="py-24 text-center text-red-600">{error}</p>;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === 'avatar') setAvatarBroken(false);
    setSuccess('');
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please select an image file.');
    if (file.size > 5 * 1024 * 1024) return setError('Image must be under 5MB.');
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('upload_preset', UPLOAD_PRESET);
      fd.append('folder', 'cooking-blog/avatars');
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setForm((prev) => ({ ...prev, avatar: data.secure_url }));
      setAvatarBroken(false);
    } catch (err) {
      setError(err.message || 'Avatar upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please select an image file.');
    if (file.size > 10 * 1024 * 1024) return setError('Cover image must be under 10MB.');
    setError('');
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('upload_preset', UPLOAD_PRESET);
      fd.append('folder', 'cooking-blog/covers');
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setForm((prev) => ({ ...prev, coverImage: data.secure_url }));
    } catch (err) {
      setError(err.message || 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const validate = () => {
    if (!USERNAME_REGEX.test(form.username.trim()))
      return 'Username must be 3-30 characters: letters, numbers, _ and . only.';
    if (form.firstName.trim().length > 50 || form.lastName.trim().length > 50)
      return 'Names can be at most 50 characters.';
    if (form.bio.trim().length > 200) return 'Bio can be at most 200 characters.';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const msg = validate();
    if (msg) return setError(msg);
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await api.put('/users/me', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar.trim(),
        coverImage: form.coverImage.trim(),
      });
      const d = res.data.data;
      // Đồng bộ Navbar: cập nhật user trong context và localStorage
      const nextUser = { ...user, ...d };
      localStorage.setItem('user', JSON.stringify(nextUser));
      setUser(nextUser);
      setSuccess('Profile updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

const doDelete = async (payload) => {
  setDeleteError('');
  setDeleting(true);
  try {
      await api.delete('/users/me', { data: payload });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      navigate('/');
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Cannot delete the account. Please try again.');
    } finally {
      setDeleting(false);
  }
};

const handleDelete = (e) => {
  e.preventDefault();
  if (!deletePw) return setDeleteError('Please enter your password.');
  doDelete({ password: deletePw });
};

  const inputClass =
    'w-full rounded-lg border border-cream-dark bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-800';
  const initial = (form.firstName || form.username || '?').charAt(0).toUpperCase();
  const showImg = form.avatar.trim() && !avatarBroken;

  return (
    <div className="bg-cream font-body">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link
          to={`/profile/${user.id}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <FiArrowLeft size={16} /> Back to profile
        </Link>

        <h1 className="font-heading text-3xl font-bold text-secondary">Edit Profile</h1>
        <p className="mt-1 mb-8 text-sm text-gray-600">Update how you appear to the community.</p>

        <form onSubmit={handleSave} className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
          )}
          {success && (
            <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>
          )}

          {/* Avatar */}
          <div className="mb-6 flex items-center gap-4">
            <div className="relative">
              {showImg ? (
                <img
                  src={form.avatar.trim()}
                  alt="Avatar preview"
                  onError={() => setAvatarBroken(true)}
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary font-heading text-3xl font-bold text-white">
                  {initial}
                </span>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-md hover:bg-primary-dark disabled:opacity-60 transition-colors"
              >
                <FiCamera size={14} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </div>
            <div className="flex-1">
              <p className={labelClass}>Profile photo</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="text-sm font-medium text-primary hover:underline disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Upload new photo'}
              </button>
              {form.avatar && (
                <button
                  type="button"
                  onClick={() => { setForm((prev) => ({ ...prev, avatar: '' })); setAvatarBroken(false); }}
                  className="ml-3 text-sm text-red-500 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Cover Image */}
          <div className="mb-6">
            <p className={labelClass}>Cover photo</p>
            <div className="relative mt-1.5 overflow-hidden rounded-xl border border-cream-dark bg-cream">
              {form.coverImage ? (
                <img src={form.coverImage} alt="Cover preview" className="h-32 w-full object-cover sm:h-40" />
              ) : (
                <div className="flex h-32 items-center justify-center bg-secondary/10 sm:h-40">
                  <p className="text-sm text-gray-400">No cover image</p>
                </div>
              )}
              <div className="absolute bottom-2 right-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => coverRef.current?.click()}
                  disabled={uploadingCover}
                  className="flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-gray-700 shadow hover:bg-white disabled:opacity-60"
                >
                  <FiCamera size={13} />
                  {uploadingCover ? 'Uploading...' : 'Change cover'}
                </button>
                {form.coverImage && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, coverImage: '' }))}
                    className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-red-500 shadow hover:bg-white"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input ref={coverRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className={labelClass}>First Name</label>
              <input id="firstName" name="firstName" value={form.firstName} onChange={handleChange}
                maxLength={50} className={inputClass} />
            </div>
            <div>
              <label htmlFor="lastName" className={labelClass}>Last Name</label>
              <input id="lastName" name="lastName" value={form.lastName} onChange={handleChange}
                maxLength={50} className={inputClass} />
            </div>
          </div>

          <label htmlFor="username" className={labelClass}>Username</label>
          <input id="username" name="username" value={form.username} onChange={handleChange}
            maxLength={30} className={`${inputClass} mb-4`} />

          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" value={email} disabled
            className={`${inputClass} mb-4 cursor-not-allowed bg-cream text-gray-500`} />

          <label htmlFor="bio" className={labelClass}>Bio</label>
          <textarea id="bio" name="bio" value={form.bio} onChange={handleChange} rows={4} maxLength={200}
            placeholder="Tell people a bit about yourself" className={inputClass} />
          <p className="mt-1 mb-6 text-right text-xs text-gray-400">{form.bio.length}/200</p>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              to={`/profile/${user.id}`}
              className="rounded-lg border border-cream-dark px-6 py-3 text-center text-sm font-medium text-gray-700 hover:border-primary hover:text-primary"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Danger zone */}
        <div className="mt-8 rounded-2xl border border-red-200 bg-white p-6 sm:p-8">
          <h2 className="font-heading text-xl font-bold text-red-700">Delete account</h2>
          <p className="mt-1 text-sm text-gray-600">
            This permanently removes your account. This action cannot be undone.
          </p>
{!showDelete ? (
  <button
    type="button"
    onClick={() => setShowDelete(true)}
    className="mt-4 rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50"
  >
    Delete my account
  </button>
) : hasPassword ? (
  <form onSubmit={handleDelete} className="mt-4">
    {deleteError && (
      <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{deleteError}</p>
    )}
    <label htmlFor="deletePw" className={labelClass}>Enter your password to confirm</label>
    <input id="deletePw" type="password" value={deletePw}
      onChange={(e) => setDeletePw(e.target.value)} autoComplete="current-password"
      className={`${inputClass} mb-3`} />
    <div className="flex gap-3">
      <button
        type="submit"
        disabled={deleting}
        className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
      >
        {deleting ? 'Deleting...' : 'Permanently delete'}
      </button>
      <button
        type="button"
        onClick={() => { setShowDelete(false); setDeletePw(''); setDeleteError(''); }}
        className="rounded-lg border border-cream-dark px-5 py-2.5 text-sm font-medium text-gray-700"
      >
        Cancel
      </button>
    </div>
  </form>
) : (
  <div className="mt-4">
    {deleteError && (
      <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{deleteError}</p>
    )}
    <p className="mb-3 text-sm text-gray-600">
      Your account has no password. Confirm with the same Google account to delete it.
    </p>
    <GoogleButton onCredential={(c) => doDelete({ credential: c })} text="signin_with" />
    <button
      type="button"
      onClick={() => { setShowDelete(false); setDeleteError(''); }}
      className="mt-3 rounded-lg border border-cream-dark px-5 py-2.5 text-sm font-medium text-gray-700"
    >
      Cancel
    </button>
  </div>
)} 
        </div>
      </div>
    </div>
  );
}