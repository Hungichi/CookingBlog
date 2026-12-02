import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuChefHat } from 'react-icons/lu';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [agree, setAgree] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) return 'Please enter your first and last name.';
    if (!USERNAME_REGEX.test(form.username.trim()))
      return 'Username must be 3-30 characters: letters, numbers, _ and . only.';
    if (form.password.length < 6 || form.password.length > 72)
      return 'Password must be 6-72 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    if (!agree) return 'Please agree to the Terms of Service and Privacy Policy.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const msg = validate();
    if (msg) return setError(msg);
    setError('');
    setLoading(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-cream-dark bg-cream lg:bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-800';

  return (
    <div className="flex min-h-screen font-body">
      {/* Left: form */}
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-16 lg:w-1/2 lg:bg-cream lg:px-20">
        <div className="mx-auto w-full max-w-[420px] lg:mx-0">
          <Link to="/" className="mb-8 flex items-center gap-2">
            <LuChefHat className="text-primary" size={26} />
            <span className="font-heading text-xl font-bold text-secondary">The Daily Plate</span>
          </Link>

          <h1 className="font-heading text-3xl font-bold text-secondary">Join the Community</h1>
          <p className="mt-2 mb-6 text-sm text-gray-600">
            Create your account and start sharing recipes
          </p>

          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4 grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className={labelClass}>First Name</label>
                <input id="firstName" name="firstName" value={form.firstName} onChange={handleChange}
                  placeholder="John" maxLength={50} autoComplete="given-name" required className={inputClass} />
              </div>
              <div>
                <label htmlFor="lastName" className={labelClass}>Last Name</label>
                <input id="lastName" name="lastName" value={form.lastName} onChange={handleChange}
                  placeholder="Doe" maxLength={50} autoComplete="family-name" required className={inputClass} />
              </div>
            </div>

            <label htmlFor="username" className={labelClass}>Username</label>
            <input id="username" name="username" value={form.username} onChange={handleChange}
              placeholder="Choose a username" maxLength={30} autoComplete="username" required
              className={`${inputClass} mb-4`} />

            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" name="email" value={form.email} onChange={handleChange}
              placeholder="your@email.com" autoComplete="email" required className={`${inputClass} mb-4`} />

            <label htmlFor="password" className={labelClass}>Password</label>
            <div className="relative mb-4">
              <input id="password" type={showPw ? 'text' : 'password'} name="password" value={form.password}
                onChange={handleChange} placeholder="Create a password" autoComplete="new-password" required
                className={`${inputClass} pr-11`} />
              <button type="button" onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary">
                {showPw ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>

            <label htmlFor="confirmPassword" className={labelClass}>Confirm Password</label>
            <div className="relative mb-4">
              <input id="confirmPassword" type={showConfirm ? 'text' : 'password'} name="confirmPassword"
                value={form.confirmPassword} onChange={handleChange} placeholder="Confirm your password"
                autoComplete="new-password" required className={`${inputClass} pr-11`} />
              <button type="button" onClick={() => setShowConfirm((s) => !s)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary">
                {showConfirm ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>

            <label className="mb-6 flex cursor-pointer items-start gap-2 text-sm text-gray-600">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-primary" />
              <span>
                I agree to the{' '}
                <a href="#" className="text-primary hover:underline">Terms of Service</a> and{' '}
                <a href="#" className="text-primary hover:underline">Privacy Policy</a>
              </span>
            </label>

            <button type="submit" disabled={loading}
              className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
          </p>
        </div>
      </div>

      {/* Right: ảnh (chỉ hiện từ màn hình lớn) */}
      <div
        className="hidden bg-secondary bg-cover bg-center lg:block lg:w-1/2"
        style={{ backgroundImage: "url('/images/register-spices.png')" }}
      />
    </div>
  );
}