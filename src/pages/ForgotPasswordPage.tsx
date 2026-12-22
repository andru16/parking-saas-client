import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { forgotPasswordRequest } from '@/api/auth';
import { extractApiErrorMessage } from '@/utils/apiError';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError('Ingresa el correo electrónico de tu cuenta.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordRequest(trimmed);
      setSuccessMessage(
        res.message ||
          'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No se pudo procesar la solicitud. Intenta de nuevo.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Recuperar contraseña"
      subtitle="Ingresa tu correo electrónico y te enviaremos un enlace para crear una nueva contraseña."
    >
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6 space-y-5">
        {successMessage ? (
          <div className="space-y-4">
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              <p className="font-semibold">Revisa tu bandeja de entrada</p>
              <p className="mt-1">{successMessage}</p>
              <p className="mt-2 text-xs text-emerald-700">
                El enlace tiene una validez de 60 minutos. Si no lo ves, revisa tu carpeta de spam.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex w-full justify-center rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Volver al inicio de sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-slate-700">
                Correo electrónico
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@parqueadero.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full justify-center rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Enviando enlace…' : 'Enviar enlace de recuperación'}
            </button>

            <Link
              to="/login"
              className="inline-flex w-full justify-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Volver al inicio de sesión
            </Link>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
