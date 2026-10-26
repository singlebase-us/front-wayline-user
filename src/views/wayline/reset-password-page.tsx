import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { ApiError } from '@/lib/api/errors';
import { passwordApi } from '@/lib/api/services';
import { userFacingError } from '@/lib/api/user-facing-error';
import { useAuthStore } from '@/stores/auth-store';

type ResetStage = 'form' | 'done' | 'broken';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<ResetStage>(() => (token ? 'form' : 'broken'));
  const [notice, setNotice] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setNotice(t('resetPassword.passwordMismatch'));
      return;
    }
    setSubmitting(true);
    setNotice('');
    try {
      await passwordApi.reset({ token, password });
      // 服务端已撤销原有长效会话，本地 Session 必须一起清掉，否则页面继续拿着失效的凭证。
      useAuthStore.getState().clear();
      setStage('done');
    } catch (error) {
      if (error instanceof ApiError && String(error.code) === '410017') {
        setStage('broken');
        return;
      }
      setNotice(userFacingError(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  if (stage === 'done') {
    return (
      <div className="wl-auth-card">
        <div className="wl-eyebrow">{t('resetPassword.eyebrow')}</div>
        <h2>{t('resetPassword.doneTitle')}</h2>
        <p>{t('resetPassword.doneDescription')}</p>
        <div className="wl-form-stack">
          <Button className="wl-primary-button" size="lg" onClick={() => navigate('/sign-in', { replace: true })}>
            {t('resetPassword.signInNow')}
          </Button>
        </div>
      </div>
    );
  }

  if (stage === 'broken') {
    return (
      <div className="wl-auth-card">
        <div className="wl-eyebrow">{t('resetPassword.eyebrow')}</div>
        <h2>{t('resetPassword.brokenTitle')}</h2>
        <p>{t('resetPassword.brokenDescription')}</p>
        <p className="wl-auth-switch"><Link to="/forgot-password">{t('resetPassword.requestAgain')}</Link></p>
      </div>
    );
  }

  return (
    <div className="wl-auth-card">
      <div className="wl-eyebrow">{t('resetPassword.eyebrow')}</div>
      <h2>{t('resetPassword.title')}</h2>
      <p>{t('resetPassword.description')}</p>
      <form onSubmit={submit} className="wl-form-stack">
        <Field label={t('resetPassword.password')} hint={t('resetPassword.passwordHint')}>
          <Input type="password" minLength={8} maxLength={32} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="new-password" />
        </Field>
        <Field label={t('resetPassword.confirmPassword')}>
          <Input type="password" minLength={8} maxLength={32} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" aria-invalid={Boolean(confirmPassword) && password !== confirmPassword} />
        </Field>
        <Button className="wl-primary-button" type="submit" size="lg" disabled={submitting}>
          {submitting ? t('resetPassword.submitting') : t('resetPassword.submit')}
        </Button>
      </form>
      {notice && <p className="wl-demo-note">{notice}</p>}
    </div>
  );
}
