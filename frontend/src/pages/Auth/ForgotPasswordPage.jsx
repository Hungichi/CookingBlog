import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuChefHat } from 'react-icons/lu';
import { FiKey, FiArrowLeft } from 'react-icons/fi';
import api from '../../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen font-body">
      {/* Left: form */}
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-16 lg:w-1/2 lg:bg-cream lg:px-20">
        <div className="mx-auto w-full max-w-[400px] lg:mx-0">
          <Link to="/" className="mb-8 flex items-center gap-2">
            <LuChefHat className="text-primary" size={26} />
            <span className="font-heading text-xl font-bold text-secondary">The Daily Plate</span>
          </Link>

          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <FiKey className="text-primary" size={26} />
          </div>

          {sent ? (
            <>
              <h1 className="font-heading text-3xl font-bold text-secondary">Check your email</h1>
              <p className="mt-2 mb-6 text-sm text-gray-600">
                If an account exists for <span className="font-medium">{email.trim()}</span>, we
                have sent a link to reset your password. The link expires in 15 minutes.
              </p>
            </>
          ) : (
            <>
              <h1 className="font-heading text-3xl font-bold text-secondary">Forgot Password?</h1>
              <p className="mt-2 mb-6 text-sm text-gray-600">
                No worries! Enter your email and we&apos;ll send you a reset link.
              </p>

              {error && (
                <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <form onSubmit={handleSubmit}>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  autoComplete="email"
                  required
                  className="mb-4 w-full rounded-lg border border-cream-dark bg-cream px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary lg:bg-white"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            </>
          )}

          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <FiArrowLeft size={16} />
            Back to Sign In
          </Link>
        </div>
      </div>

      {/* Right: ảnh (chỉ hiện từ màn hình lớn) */}
      <div
        className="hidden bg-secondary bg-cover bg-center lg:block lg:w-1/2"
        style={{ backgroundImage: "url('/images/forgot-herbs.png')" }}
      />
    </div>
  );
}