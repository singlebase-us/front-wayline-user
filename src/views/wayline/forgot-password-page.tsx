import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { passwordApi } from '@/lib/api/services';
import { userFacingError } from '@/lib/api/user-facing-error';
import { returnToFromSearch, signInPath } from '@/lib/auth-return';

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const returnTo = returnToFromSearch(location.search);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const send = async () => {
    setSubmitting(true);
    try {
      await passwordApi.forgot({ email });
      // 接口对已注册与未注册的邮箱都返回已受理，界面因此不能暗示账号是否存在。
      setSentTo(email.trim());
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send();
  };

  if (sentTo) {
    return (
      <div className="wl-auth-card">
        <div className="wl-eyebrow">{t('forgotPassword.eyebrow')}</div>
        <h2>{t('forgotPassword.sentTitle')}</h2>
        <p>{t('forgotPassword.sentDescription', { email: sentTo })}</p>
        <p className="wl-demo-note">{t('forgotPassword.sentNote')}</p>
        <div className="wl-form-stack">
          <Button variant="outline" size="lg" disabled={submitting} onClick={() => void send()}>
            {submitting ? t('forgotPassword.submitting') : t('forgotPassword.resend')}
          </Button>
        </div>
        <p className="wl-auth-switch">{t('forgotPassword.remembered')} <Link to={signInPath(returnTo)}>{t('forgotPassword.back')}</Link></p>
      </div>
    );
  }

  return (
    <div className="wl-auth-card">
      <div className="wl-eyebrow">{t('forgotPassword.eyebrow')}</div>
      <h2>{t('forgotPassword.title')}</h2>
      <p>{t('forgotPassword.description')}</p>
      <form onSubmit={submit} className="wl-form-stack">
        <Field label={t('forgotPassword.email')}>
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </Field>
        <Button className="wl-primary-button" type="submit" size="lg" disabled={submitting}>
          {submitting ? t('forgotPassword.submitting') : t('forgotPassword.submit')}
        </Button>
      </form>
      <p className="wl-auth-switch">{t('forgotPassword.remembered')} <Link to={signInPath(returnTo)}>{t('forgotPassword.back')}</Link></p>
    </div>
  );
}
