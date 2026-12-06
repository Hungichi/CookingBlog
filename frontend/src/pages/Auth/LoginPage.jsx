import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuChefHat } from 'react-icons/lu';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../../context/AuthContext';
import GoogleButton from '../../components/common/GoogleButton';

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError('');
    try {
      const user = await loginWithGoogle(credential);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
    }
  };

  // Mobile: nền trắng, ô nhập màu kem. Desktop: nền kem, ô nhập màu trắng
  const inputClass =
    'w-full rounded-lg border border-cream-dark bg-cream lg:bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary';

  return (
    <div className="flex min-h-screen font-body">
      {/* Left: form */}
      {/* <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-16 lg:w-1/2 lg:bg-cream"> */}
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-16 lg:w-1/2 lg:bg-cream lg:px-20">
        {/* <div className="mx-auto w-full max-w-[400px]"> */}
        <div className="mx-auto w-full max-w-[400px] lg:mx-0">
          <Link to="/" className="mb-10 flex items-center gap-2 lg:mb-14">
            <LuChefHat className="text-primary" size={26} />
            <span className="font-heading text-xl font-bold text-secondary">The Daily Plate</span>
          </Link>

          <h1 className="font-heading text-3xl font-bold text-secondary">Welcome Back</h1>
          <p className="mt-2 mb-8 text-sm text-gray-600">
            Sign in to continue sharing your culinary adventures
          </p>

          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-800">
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              autoComplete="email"
              required
              className={`${inputClass} mb-5`}
            />

            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-800">
              Password
            </label>
            <div className="relative mb-4">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>

            <div className="mb-6 flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-gray-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 accent-primary"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="font-medium text-primary hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="my-5 border-t border-cream-dark" />

          <GoogleButton onCredential={handleGoogle} />

          <p className="mt-6 text-sm text-gray-600">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      {/* Right: ảnh + trích dẫn (chỉ hiện từ màn hình lớn) */}
      <div
        className="relative hidden bg-secondary bg-cover bg-center lg:block lg:w-1/2"
        style={{ backgroundImage: "url('/images/login-chef.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-16 left-12 right-12 text-white">
          <p className="font-heading text-3xl font-bold leading-snug">
            &ldquo;Cooking is like love.
            <br />
            It should be entered into with
            <br />
            abandon or not at all.&rdquo;
          </p>
          <p className="mt-3 text-sm text-white/80">— Harriet Van Horne</p>
        </div>
      </div>
    </div>
  );
}   