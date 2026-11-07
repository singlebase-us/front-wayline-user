import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { useWorkbench } from '@/context/workbench-context';
import { startGitHubOAuth } from '@/lib/oauth';
import { requestGoogleCredential } from '@/lib/google-oauth';
import { GitHubMark } from '@/components/wayline/github-mark';
import { userFacingError } from '@/lib/api/user-facing-error';
import { forgotPasswordPath, returnToFromSearch, signUpPath } from '@/lib/auth-return';
import { runGlobalTransition } from '@/stores/global-loading-store';

const previewEnabled = import.meta.env.DEV && import.meta.env.VITE_UI_PREVIEW === 'true';

export default function SignInPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signIn, signInWithGoogle } = useWorkbench();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = returnToFromSearch(location.search);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await signIn(email, password);
      // Entering the workspace is an app-level change; errors above stay on the form.
      await runGlobalTransition(() => navigate(returnTo, { replace: true }));
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  const googleLogin = () => {
    setSubmitting(true);
    void requestGoogleCredential()
      .then((credential) => signInWithGoogle(credential))
      .then(() => runGlobalTransition(() => navigate(returnTo, { replace: true })))
      .catch(() => {
        toast.error(t('signIn.oauthUnavailable'));
      })
      .finally(() => setSubmitting(false));
  };
  const githubLogin = () => {
    void startGitHubOAuth(returnTo).catch(() => {
      toast.error(t('signIn.oauthUnavailable'));
    });
  };

  return (
    <div className="wl-auth-card">
      <h2>{t('signIn.title')}</h2>
      <p>{t(previewEnabled ? 'preview.signIn' : 'signIn.description')}</p>
      <form onSubmit={submit} className="wl-form-stack" noValidate={previewEnabled}>
        <Field label={t('signIn.email')}><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></Field>
        <div className="wl-field">
          <span>{t('signIn.password')}</span>
          <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
          <Link className="wl-help-link" to={forgotPasswordPath(returnTo)}>{t('signIn.forgotPassword')}</Link>
        </div>
        <Button className="wl-primary-button" type="submit" size="lg" disabled={submitting}>{submitting ? t('signIn.submitting') : t('signIn.submit')}</Button>
      </form>
      <div className="wl-auth-divider"><span>{t('signIn.divider')}</span></div>
      <div className="wl-social-grid">
        <Button variant="outline" size="lg" disabled={submitting || previewEnabled} onClick={googleLogin}><span className="wl-google-g">G</span>Google</Button>
        <Button variant="outline" size="lg" disabled={submitting || previewEnabled} onClick={githubLogin}><GitHubMark />GitHub</Button>
      </div>
      <p className="wl-auth-switch">{t('signIn.firstTime')} <Link to={signUpPath(returnTo)}>{t('signIn.createAccount')}</Link></p>
    </div>
  );
}

