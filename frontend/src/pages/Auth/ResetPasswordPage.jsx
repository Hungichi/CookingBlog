import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LuChefHat } from 'react-icons/lu';
import { FiLock, FiEye, FiEyeOff, FiCheckCircle, FiArrowLeft } from 'react-icons/fi';
import api from '../../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Giữ token trong state, rồi xóa khỏi thanh địa chỉ để không lưu vào history
  const [token] = useState(() => searchParams.get('token') || '');
  useEffect(() => {
    if (searchParams.has('token')) {
      navigate('/reset-password', { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6 || password.length > 72) {
      return setError('Password must be 6-72 characters.');
    }
    if (password !== confirm) {
      return setError('Passwords do not match.');
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-cream-dark bg-cream px-4 py-3 pr-11 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary lg:bg-white';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-800';

  let content;
  if (!token) {
    content = (
      <>
        <h1 className="font-heading text-3xl font-bold text-secondary">Invalid link</h1>
        <p className="mt-2 mb-6 text-sm text-gray-600">
          This reset link is missing or has already been opened in this tab. Please open the link
          from your email again, or request a new one.
        </p>
        <Link
          to="/forgot-password"
          className="inline-block rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Request a new link
        </Link>
      </>
    );
  } else if (done) {
    content = (
      <>
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <FiCheckCircle className="text-primary" size={28} />
        </div>
        <h1 className="font-heading text-3xl font-bold text-secondary">Password updated</h1>
        <p className="mt-2 mb-6 text-sm text-gray-600">
          Your password has been reset. Please sign in with your new password.
        </p>
        <Link
          to="/login"
          className="inline-block w-full rounded-lg bg-primary py-3 text-center text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Go to Sign In
        </Link>
      </>
    );
  } else {
    content = (
      <>
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <FiLock className="text-primary" size={26} />
        </div>
        <h1 className="font-heading text-3xl font-bold text-secondary">Reset Password</h1>
        <p className="mt-2 mb-6 text-sm text-gray-600">Choose a new password for your account.</p>

        {error && (
          <div role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}{' '}
            {/(invalid|expired|không hợp lệ|hết hạn)/i.test(error) && (
              <Link to="/forgot-password" className="font-medium underline">
                Request a new link
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="password" className={labelClass}>New Password</label>
          <div className="relative mb-4">
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a new password"
              autoComplete="new-password"
              required
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
            >
              {showPw ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>

          <label htmlFor="confirm" className={labelClass}>Confirm Password</label>
          <div className="relative mb-5">
            <input
              id="confirm"
              type={showConfirm ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm your new password"
              autoComplete="new-password"
              required
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
            >
              {showConfirm ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </>
    );
  }

  return (
    <div className="flex min-h-screen font-body">
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-16 lg:w-1/2 lg:bg-cream lg:px-20">
        <div className="mx-auto w-full max-w-[400px] lg:mx-0">
          <Link to="/" className="mb-8 flex items-center gap-2">
            <LuChefHat className="text-primary" size={26} />
            <span className="font-heading text-xl font-bold text-secondary">The Daily Plate</span>
          </Link>

          {content}

          {!done && (
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <FiArrowLeft size={16} />
              Back to Sign In
            </Link>
          )}
        </div>
      </div>

      <div
        className="hidden bg-secondary bg-cover bg-center lg:block lg:w-1/2"
        style={{ backgroundImage: "url('/images/forgot-herbs.png')" }}
      />
    </div>
  );
}   