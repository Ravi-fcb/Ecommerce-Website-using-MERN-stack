import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShoppingBag, ShieldCheck, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/formatters';

const LoginPage = ({ adminPortal = false }) => {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || (adminPortal ? '/admin' : '/');
  const isAdminLogin = adminPortal || redirectTo.startsWith('/admin');

  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [roleError, setRoleError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setRoleError('');
    try {
      const user = await login(form);
      if (isAdminLogin && user.role !== 'admin') {
        await logout();
        const msg = `Access denied: "${user.email}" is a customer account, not an administrator. Please sign in with your Admin credentials.`;
        setRoleError(msg);
        toast.error('Administrator account required.');
        return;
      }

      if (user.role === 'admin' && (isAdminLogin || redirectTo === '/')) {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm w-full max-w-md p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div
            className={`w-9 h-9 rounded-xl text-white flex items-center justify-center ${
              isAdminLogin ? 'bg-[#0F172A]' : 'bg-[#4F46E5]'
            }`}
          >
            {isAdminLogin ? (
              <ShieldCheck className="w-5 h-5 text-[#6366F1]" />
            ) : (
              <ShoppingBag className="w-5 h-5" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">
              {isAdminLogin ? 'NexCart Admin Portal' : 'Sign in to NexCart'}
            </h1>
            <p className="text-xs text-slate-500">
              {isAdminLogin
                ? 'Administrator credentials required to access the console'
                : 'Access your orders, wishlist, and checkout'}
            </p>
          </div>
        </div>

        {roleError && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{roleError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={isAdminLogin ? 'admin@nexcart.com' : 'you@example.com'}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Password
              </label>
              {!isAdminLogin && (
                <Link to="/forgot-password" className="text-xs font-medium text-[#4F46E5] hover:underline">
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            {submitting
              ? 'Signing in...'
              : isAdminLogin
              ? 'Sign In to Admin Console'
              : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {isAdminLogin ? (
          <p className="mt-6 text-center text-sm text-slate-500">
            Not an administrator?{' '}
            <Link to="/" className="font-semibold text-[#4F46E5] hover:underline">
              Return to Storefront
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-center text-sm text-slate-500">
            New to NexCart?{' '}
            <Link to="/register" className="font-semibold text-[#4F46E5] hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
