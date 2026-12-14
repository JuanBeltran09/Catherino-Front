import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/auth.service';
import type { MfaEnrollmentResponse } from '../../types';

type AuthStep = 'login' | '2fa' | 'mfa_setup' | 'onboarding';

interface FeedbackState {
  type: 'error' | 'success' | 'info';
  message: string;
}

function MfaEnrollmentCard({
  enrollmentData,
  totpCode,
  onChangeTotpCode,
  savedRecoveryConfirmed,
  onToggleSavedRecovery,
  onSubmit,
  onCancel,
  isLoading,
  submitLabel,
}: {
  enrollmentData: MfaEnrollmentResponse;
  totpCode: string;
  onChangeTotpCode: (code: string) => void;
  savedRecoveryConfirmed: boolean;
  onToggleSavedRecovery: (checked: boolean) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
  isLoading: boolean;
  submitLabel: string;
}) {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const handleCopy = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // Fallback ignorado si el navegador bloquea el portapapeles
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fdecea] text-[#e74c3c]">
          <QrCode className="h-5 w-5" />
        </div>
        <h3 className="font-display text-sm font-bold text-[#1a1a1a]">
          Vincula tu Authenticator (2FA)
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Escanea el código QR con Google Authenticator, Authy o Microsoft Authenticator.
        </p>
      </div>

      {enrollmentData.qrDataUrl && (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <img
            src={enrollmentData.qrDataUrl}
            alt="Código QR Authenticator Catherino"
            className="h-44 w-44 rounded-xl bg-white p-1.5 shadow-xs"
          />
        </div>
      )}

      {enrollmentData.manualSetupKey && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Clave manual
            </span>
            <button
              type="button"
              onClick={() =>
                void handleCopy(enrollmentData.manualSetupKey, setCopiedKey)
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#e74c3c] hover:underline cursor-pointer"
            >
              {copiedKey ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copiedKey ? 'Copiada' : 'Copiar clave'}
            </button>
          </div>
          <p className="mt-1 break-all font-mono text-xs font-bold text-slate-800">
            {enrollmentData.manualSetupKey}
          </p>
        </div>
      )}

      {Array.isArray(enrollmentData.recoveryCodes) &&
        enrollmentData.recoveryCodes.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Códigos de recuperación (1 solo uso)
              </span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    enrollmentData.recoveryCodes.join('\n'),
                    setCopiedCodes,
                  )
                }
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
              >
                {copiedCodes ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedCodes ? 'Copiados' : 'Copiar todos'}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-amber-950">
              {enrollmentData.recoveryCodes.map((code) => (
                <div
                  key={code}
                  className="rounded-lg border border-amber-200/80 bg-white px-2 py-1 text-center font-semibold"
                >
                  {code}
                </div>
              ))}
            </div>
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-amber-900">
              <input
                type="checkbox"
                checked={savedRecoveryConfirmed}
                onChange={(e) => onToggleSavedRecovery(e.target.checked)}
                className="rounded border-amber-400 accent-[#e74c3c]"
              />
              <span>Guardé mis códigos de recuperación en un lugar seguro.</span>
            </label>
          </div>
        )}

      <div>
        <label className="block text-xs font-bold text-slate-700">
          Código de 6 dígitos del Authenticator *
        </label>
        <div className="relative mt-1">
          <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            value={totpCode}
            onChange={(e) =>
              onChangeTotpCode(e.target.value.replace(/\D/g, ''))
            }
            disabled={isLoading}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-center font-mono text-base font-bold tracking-[0.35em] text-slate-900 focus:border-[#e74c3c] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <button
          type="submit"
          disabled={
            isLoading || !savedRecoveryConfirmed || totpCode.length !== 6
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e74c3c] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#e74c3c]/25 hover:bg-[#c0392b] disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer"
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isLoading ? 'Verificando...' : submitLabel}</span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Cancelar</span>
        </button>
      </div>
    </form>
  );
}

export function AuthPage() {
  const { setAuthenticatedSession } = useAuth();
  const [step, setStep] = useState<AuthStep>('login');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Login & 2FA state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  // First-time MFA setup or Onboarding enrollment state
  const [enrollmentData, setEnrollmentData] =
    useState<MfaEnrollmentResponse | null>(null);
  const [enrollmentTotp, setEnrollmentTotp] = useState('');
  const [savedRecoveryConfirmed, setSavedRecoveryConfirmed] = useState(false);

  // Onboarding activation state
  const [activationCode, setActivationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const resetEnrollmentState = () => {
    setEnrollmentData(null);
    setEnrollmentTotp('');
    setSavedRecoveryConfirmed(false);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setFeedback({
        type: 'error',
        message: 'Ingresa tu correo o teléfono y contraseña.',
      });
      return;
    }

    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await authService.login(identifier.trim(), password);
      if ('requires2Fa' in data && data.requires2Fa && data.tempToken) {
        setTempToken(data.tempToken);
        setMfaCode('');
        setUseRecoveryCode(false);
        setStep('2fa');
        setFeedback({
          type: 'info',
          message:
            'Credenciales validadas. Ingresa el código de tu Authenticator.',
        });
      } else if (
        'enrollmentToken' in data &&
        data.requiresMfaSetup &&
        data.enrollmentToken
      ) {
        setEnrollmentData(data);
        setEnrollmentTotp('');
        setSavedRecoveryConfirmed(false);
        setStep('mfa_setup');
        setFeedback({
          type: 'info',
          message:
            'Primer ingreso detectado: vincula tu aplicación Authenticator para continuar.',
        });
      }
    } catch (error) {
      const err = error as Error | undefined;
      setFeedback({
        type: 'error',
        message:
          err?.message || 'No fue posible iniciar sesión administrativa.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handle2faSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = mfaCode.trim().toUpperCase();
    if (!cleaned) {
      setFeedback({
        type: 'error',
        message: 'Ingresa tu código de verificación.',
      });
      return;
    }

    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await authService.verify2fa(tempToken, cleaned);
      setAuthenticatedSession(data.user);
    } catch (error) {
      const err = error as Error | undefined;
      setFeedback({
        type: 'error',
        message: err?.message || 'Código Authenticator inválido o expirado.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSetupVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!enrollmentData?.enrollmentToken || enrollmentTotp.length !== 6) return;

    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await authService.verifyOnboarding(
        enrollmentData.enrollmentToken,
        enrollmentTotp,
      );
      if ('user' in data && data.user) {
        setAuthenticatedSession(data.user);
      } else {
        resetEnrollmentState();
        setStep('login');
      }
    } catch (error) {
      const err = error as Error | undefined;
      setFeedback({
        type: 'error',
        message: err?.message || 'El código de Authenticator no es válido.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOnboardingStart = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setFeedback({ type: 'error', message: 'Las contraseñas no coinciden.' });
      return;
    }

    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await authService.startOnboarding(
        identifier.trim(),
        activationCode.trim(),
        newPassword,
      );
      setEnrollmentData(data);
      setEnrollmentTotp('');
      setSavedRecoveryConfirmed(false);
      setFeedback({
        type: 'success',
        message:
          'Código validado. Escanea el QR con tu Authenticator y confirma el código.',
      });
    } catch (error) {
      const err = error as Error | undefined;
      setFeedback({
        type: 'error',
        message:
          err?.message || 'No fue posible validar el código de activación.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOnboardingVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!enrollmentData?.enrollmentToken || enrollmentTotp.length !== 6) return;

    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await authService.verifyOnboarding(
        enrollmentData.enrollmentToken,
        enrollmentTotp,
      );
      resetEnrollmentState();
      setActivationCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
      setStep('login');
      setFeedback({
        type: 'success',
        message:
          ('message' in data && data.message) ||
          '¡Cuenta administrativa activada! Inicia sesión con tu contraseña y Authenticator.',
      });
    } catch (error) {
      const err = error as Error | undefined;
      setFeedback({
        type: 'error',
        message:
          err?.message || 'No fue posible activar la cuenta administrativa.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#121212] via-[#1c1c1c] to-[#2b1514] p-4 selection:bg-[#e74c3c] selection:text-white">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e74c3c] to-[#b53023] text-white shadow-xl shadow-[#e74c3c]/30">
            <ShieldCheck className="h-7 w-7 stroke-[2.2]" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-wide text-white">
              Cather<span className="text-[#e74c3c]">ino</span>
            </h1>
            <span className="rounded-md bg-[#e74c3c]/20 px-2 py-0.5 text-xs font-bold text-red-200 ring-1 ring-[#e74c3c]/40">
              ADMIN
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-300/80">
            Acceso protegido con verificación Authenticator (2FA)
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-7 shadow-2xl">
          {feedback && (
            <div
              className={`mb-5 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-medium ${
                feedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : feedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-[#fdecea] text-[#8a2319]'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : feedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#e74c3c]" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {step === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#1a1a1a]">
                  Iniciar Sesión Administrativa
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ingresa tus credenciales registradas y luego el código de tu Authenticator.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Correo Electrónico o Teléfono *
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="catherino.almacen@gmail.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#e74c3c] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Contraseña *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#e74c3c] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e74c3c] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#e74c3c]/25 hover:bg-[#c0392b] disabled:opacity-60 transition-all cursor-pointer"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isLoading
                    ? 'Validando credenciales...'
                    : 'Continuar al Authenticator (2FA)'}
                </span>
              </button>

              <div className="border-t border-slate-100 pt-4 text-center">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setFeedback(null);
                    resetEnrollmentState();
                    setStep('onboarding');
                  }}
                  className="text-xs font-bold text-[#e74c3c] hover:underline cursor-pointer"
                >
                  ¿Te crearon una cuenta? Activar acceso y vincular Authenticator
                </button>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Solo un administrador activo dentro del panel puede generar nuevos usuarios administradores.
                </p>
              </div>
            </form>
          )}

          {step === '2fa' && (
            <form onSubmit={handle2faSubmit} className="space-y-4">
              <div className="text-center">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdecea] text-[#e74c3c]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="font-display text-base font-bold text-[#1a1a1a]">
                  Verificación Authenticator
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {useRecoveryCode
                    ? 'Ingresa uno de tus códigos de recuperación de un solo uso.'
                    : 'Ingresa el código de 6 dígitos generado por tu aplicación Authenticator.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  {useRecoveryCode
                    ? 'Código de Recuperación'
                    : 'Código Authenticator (6 dígitos)'}
                </label>
                <div className="relative mt-1">
                  <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoFocus
                    disabled={isLoading}
                    inputMode={useRecoveryCode ? 'text' : 'numeric'}
                    maxLength={useRecoveryCode ? 17 : 6}
                    placeholder={
                      useRecoveryCode ? 'A1B2C3D4-E5F6A7B8' : '000000'
                    }
                    value={mfaCode}
                    onChange={(e) =>
                      setMfaCode(
                        useRecoveryCode
                          ? e.target.value.toUpperCase()
                          : e.target.value.replace(/\D/g, ''),
                      )
                    }
                    className={`w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-center font-mono font-bold text-slate-900 focus:border-[#e74c3c] focus:outline-none ${
                      useRecoveryCode
                        ? 'text-sm tracking-wider'
                        : 'text-lg tracking-[0.35em]'
                    }`}
                  />
                </div>
              </div>

              <div className="text-right">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setUseRecoveryCode((prev) => !prev);
                    setMfaCode('');
                  }}
                  className="text-xs font-semibold text-[#e74c3c] hover:underline cursor-pointer"
                >
                  {useRecoveryCode
                    ? 'Usar código de 6 dígitos del Authenticator'
                    : '¿Perdiste acceso al Authenticator? Usar código de recuperación'}
                </button>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={
                    isLoading || (!useRecoveryCode && mfaCode.length !== 6)
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e74c3c] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#e74c3c]/25 hover:bg-[#c0392b] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {isLoading
                      ? 'Verificando...'
                      : 'Verificar y Entrar al Panel'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setStep('login');
                    setTempToken('');
                    setMfaCode('');
                    setFeedback(null);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Volver al inicio de sesión</span>
                </button>
              </div>
            </form>
          )}

          {step === 'mfa_setup' && enrollmentData && (
            <MfaEnrollmentCard
              enrollmentData={enrollmentData}
              totpCode={enrollmentTotp}
              onChangeTotpCode={setEnrollmentTotp}
              savedRecoveryConfirmed={savedRecoveryConfirmed}
              onToggleSavedRecovery={setSavedRecoveryConfirmed}
              onSubmit={handleMfaSetupVerify}
              onCancel={() => {
                resetEnrollmentState();
                setStep('login');
                setFeedback(null);
              }}
              isLoading={isLoading}
              submitLabel="Activar Authenticator y Entrar"
            />
          )}

          {step === 'onboarding' && !enrollmentData && (
            <form onSubmit={handleOnboardingStart} className="space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#1a1a1a]">
                  Activar Cuenta Administrativa
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ingresa el identificador registrado dentro del panel, tu código de activación y define tu contraseña segura.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Correo Electrónico o Teléfono *
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    disabled={isLoading}
                    placeholder="admin@catherino.com o 3001234567"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 focus:border-[#e74c3c] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Código de Activación (6 dígitos) *
                </label>
                <div className="relative mt-1">
                  <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    disabled={isLoading}
                    maxLength={6}
                    placeholder="123456"
                    value={activationCode}
                    onChange={(e) =>
                      setActivationCode(e.target.value.replace(/\D/g, ''))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 font-mono text-sm font-bold tracking-widest text-slate-900 focus:border-[#e74c3c] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Nueva Contraseña Segura *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    minLength={12}
                    placeholder="Mín. 12 caracteres, Mayús, minús, # y símbolo"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-xs font-medium text-slate-800 focus:border-[#e74c3c] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Debe incluir al menos 12 caracteres, mayúscula, minúscula, número y símbolo.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Confirmar Contraseña *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    minLength={12}
                    placeholder="Repite tu contraseña"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 focus:border-[#e74c3c] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={isLoading || activationCode.length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e74c3c] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#e74c3c]/25 hover:bg-[#c0392b] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {isLoading
                      ? 'Validando...'
                      : 'Validar Código y Generar QR'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setStep('login');
                    setFeedback(null);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Volver al inicio de sesión</span>
                </button>
              </div>
            </form>
          )}

          {step === 'onboarding' && enrollmentData && (
            <MfaEnrollmentCard
              enrollmentData={enrollmentData}
              totpCode={enrollmentTotp}
              onChangeTotpCode={setEnrollmentTotp}
              savedRecoveryConfirmed={savedRecoveryConfirmed}
              onToggleSavedRecovery={setSavedRecoveryConfirmed}
              onSubmit={handleOnboardingVerify}
              onCancel={() => {
                resetEnrollmentState();
                setFeedback(null);
              }}
              isLoading={isLoading}
              submitLabel="Confirmar Authenticator y Activar Cuenta"
            />
          )}
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-300/70">
          Almacén Catherino · Panel Administrativo Protegido con 2FA
        </p>
      </div>
    </div>
  );
}

export default AuthPage;
