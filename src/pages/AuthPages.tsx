import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogIn,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import { authApi, formatAuthError } from '../lib/api/authApi';
import type { OAuthProviders } from '../lib/api/types';

function mapOAuthQueryError(params: URLSearchParams): string {
  const code = params.get('error') ?? params.get('oauth_error') ?? '';
  if (!code) return '';
  const normalized = code.toLowerCase();
  if (normalized === 'access_denied' || normalized === 'cancelled') {
    return 'External sign-in was cancelled.';
  }
  if (normalized === 'provider_unavailable') {
    return 'Selected sign-in provider is not configured.';
  }
  return 'External sign-in could not be completed. Please try again or use email and password.';
}

const OAuthProviderButtons: React.FC<{ apiReady: boolean }> = ({
  apiReady,
}) => {
  const [providers, setProviders] = useState<OAuthProviders | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    apiReady ? 'loading' : 'idle'
  );

  useEffect(() => {
    if (!apiReady) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    authApi
      .getOAuthProviders({ signal: controller.signal })
      .then((res) => {
        if (!active) return;
        setProviders(res);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setProviders(null);
        setStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiReady]);

  if (!apiReady) return null;

  if (status === 'loading') {
    return (
      <p className="mt-5 text-center text-xs text-slate-500">
        Checking sign-in providers…
      </p>
    );
  }

  if (status === 'error') {
    return (
      <p className="mt-5 text-center text-xs text-slate-500">
        External sign-in providers are currently unavailable.
      </p>
    );
  }

  const hasGoogle = Boolean(providers?.google);
  const hasApple = Boolean(providers?.apple);

  if (!hasGoogle && !hasApple) {
    return null;
  }

  return (
    <div
      className={`mt-5 grid gap-3 ${hasGoogle && hasApple ? 'grid-cols-2' : 'grid-cols-1'}`}
    >
      {hasGoogle && (
        <a
          href={authApi.getGoogleOAuthUrl()}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:border-blue-300"
        >
          Continue with Google
        </a>
      )}
      {hasApple && (
        <a
          href={authApi.getAppleOAuthUrl()}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:border-blue-300"
        >
          Continue with Apple
        </a>
      )}
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { login, apiReady } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthError = mapOAuthQueryError(searchParams);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(oauthError);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      setPassword('');
      void navigate('/portal');
    } catch (err) {
      setError(formatAuthError(err, 'Unable to sign in right now.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FBFF] px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AMRIX Tech
        </Link>

        <div className="liquid-glass rounded-[2rem] p-8">
          <BrandMark />
          <h1 className="mt-6 font-display text-2xl font-bold text-slate-900">
            Welcome Back
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to track your projects, manage licenses, download software,
            and reach support.
          </p>

          {!apiReady && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                The AMRIX Tech Customer Portal is launching soon. Account
                sign-in and registration will be available shortly.
              </span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !apiReady}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <OAuthProviderButtons apiReady={apiReady} />

          <p className="mt-6 text-center text-sm text-slate-600">
            New to AMRIX Tech?{' '}
            <Link
              to="/register"
              className="font-semibold text-blue-700 hover:underline"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, apiReady } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(fullName, email, password);
      setPassword('');
      setDone(true);
    } catch (err) {
      setError(formatAuthError(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FBFF] px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AMRIX Tech
        </Link>

        <div className="liquid-glass rounded-[2rem] p-8">
          <BrandMark />
          <h1 className="mt-6 font-display text-2xl font-bold text-slate-900">
            Create Your AMRIX Tech Account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Manage your software licenses, project inquiries, and downloads in
            one place.
          </p>

          {!apiReady && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                The AMRIX Tech Customer Portal is launching soon. Account
                sign-in and registration will be available shortly.
              </span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {done ? (
            <div className="mt-6 rounded-2xl bg-blue-50 p-5 text-sm text-blue-900">
              Account created. Please check your email to verify your address,
              then{' '}
              <Link to="/login" className="font-semibold underline">
                sign in
              </Link>
              .
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Password (8+ characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !apiReady}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Creating Account…' : 'Create Account'}
                </button>
              </form>

              <OAuthProviderButtons apiReady={apiReady} />
            </>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-700 hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const { apiReady } = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'submitting' | 'ok' | 'err'>(
    'idle'
  );
  const [message, setMessage] = useState('');

  const handleVerify = async () => {
    setStatus('submitting');
    setMessage('');
    try {
      await authApi.verifyEmail(token);
      setStatus('ok');
    } catch (err) {
      setStatus('err');
      setMessage(formatAuthError(err, 'Verification failed.'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FBFF] px-4">
      <div className="liquid-glass max-w-md rounded-[2rem] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-blue-600" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Email Verification
        </h1>
        {status === 'ok' ? (
          <p className="mt-3 text-sm text-slate-600">
            Email verified. You may now{' '}
            <Link to="/login" className="font-semibold text-blue-700 underline">
              sign in
            </Link>
            .
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-slate-600">
              {token
                ? 'Click below to confirm your email verification token.'
                : 'No verification token found in URL.'}
            </p>
            {status === 'err' && (
              <p className="mt-3 text-xs text-rose-600">{message}</p>
            )}
            {token && (
              <button
                type="button"
                disabled={status === 'submitting' || !apiReady}
                onClick={() => void handleVerify()}
                className="mt-6 rounded-full bg-gradient-amrix px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {status === 'submitting' ? 'Confirming…' : 'Confirm Email'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { apiReady } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      const res = await authApi.forgotPassword(email);
      setMessage(res.message);
    } catch (err) {
      setMessage(formatAuthError(err, 'Request failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FBFF] px-4">
      <div className="liquid-glass w-full max-w-md rounded-[2rem] p-8">
        <KeyRound className="h-8 w-8 text-blue-600" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Reset Password
        </h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="email"
            required
            placeholder="Your account email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting || !apiReady}
            className="w-full rounded-full bg-gradient-amrix py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </button>
          {message && <p className="text-xs text-slate-600">{message}</p>}
        </form>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { apiReady } = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, newPassword);
      setNewPassword('');
      setDone(true);
    } catch (err) {
      setError(formatAuthError(err, 'Reset failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FBFF] px-4">
      <div className="liquid-glass w-full max-w-md rounded-[2rem] p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Choose New Password
        </h1>
        {done ? (
          <p className="mt-4 text-sm text-slate-600">
            Password updated.{' '}
            <Link to="/login" className="font-semibold text-blue-700 underline">
              Sign in
            </Link>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="password"
              required
              minLength={8}
              placeholder="New password (8+ chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
            />
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={!token || submitting || !apiReady}
              className="w-full rounded-full bg-gradient-amrix py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
