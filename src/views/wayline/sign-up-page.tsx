import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { useWorkbench } from '@/context/workbench-context';
import { ApiError } from '@/lib/api/errors';
import { userFacingError } from '@/lib/api/user-facing-error';
import { returnToFromSearch, signInPath } from '@/lib/auth-return';
import { runGlobalTransition } from '@/stores/global-loading-store';

const invalidInviteCodeError = 410018;

function inviteCodeFromSearch(search: string): string {
  return (new URLSearchParams(search).get('invite_code') ?? '').trim().slice(0, 128);
}

export default function SignUpPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(() => inviteCodeFromSearch(location.search));
  const [inviteCodeInvalid, setInviteCodeInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useWorkbench();
  const navigate = useNavigate();
  const returnTo = returnToFromSearch(location.search);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t('signUp.passwordMismatch'));
      return;
    }
    setSubmitting(true);
    setInviteCodeInvalid(false);
    try {
      await signUp({ username, email, password, inviteCode });
      await runGlobalTransition(() => navigate(returnTo === '/' ? '/onboarding' : returnTo, { replace: true }));
    } catch (error) {
      if (error instanceof ApiError && Number(error.code) === invalidInviteCodeError) setInviteCodeInvalid(true);
      toast.error(userFacingError(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="wl-auth-card">
      <h2>{t('signUp.title')}</h2>
      <p>{t('signUp.description')}</p>
      <form onSubmit={submit} className="wl-form-stack">
        <Field label={t('signUp.displayName')}><Input value={username} onChange={(event) => setUsername(event.target.value)} maxLength={64} required autoComplete="name" /></Field>
        <Field label={t('signUp.email')}><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></Field>
        <Field label={t('signUp.password')} hint={t('signUp.passwordHint')}><Input type="password" minLength={8} maxLength={32} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="new-password" /></Field>
        <Field label={t('signUp.confirmPassword')}><Input type="password" minLength={8} maxLength={32} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" aria-invalid={Boolean(confirmPassword) && password !== confirmPassword} /></Field>
        <Field label={t('signUp.inviteCode')} hint={inviteCodeInvalid ? t('signUp.inviteCodeInvalid') : t('signUp.inviteCodeHint')}><Input value={inviteCode} onChange={(event) => { setInviteCode(event.target.value); setInviteCodeInvalid(false); }} maxLength={128} required pattern=".*\S.*" autoComplete="off" spellCheck={false} aria-invalid={inviteCodeInvalid} /></Field>
        <Button className="wl-primary-button" type="submit" size="lg" disabled={submitting}>{submitting ? t('signUp.submitting') : t('signUp.submit')}</Button>
      </form>
      <p className="wl-auth-switch">{t('signUp.existing')} <Link to={signInPath(returnTo)}>{t('signUp.back')}</Link></p>
    </div>
  );
}

