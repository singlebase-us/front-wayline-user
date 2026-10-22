import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';
import { useWorkbench } from '@/context/workbench-context';
import { consumeGitHubOAuthCallback } from '@/lib/oauth';

export default function OAuthCallbackPage() {
  const { t } = useTranslation();
  const { signInWithGitHub } = useWorkbench();
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    const complete = async () => {
      try {
        const { code, verifier, returnTo } = consumeGitHubOAuthCallback(window.location.search);
        await signInWithGitHub(code, verifier);
        if (active) navigate(returnTo, { replace: true });
      } catch {
        if (!active) return;
        toast.error(t('common.oauthFailed'));
        navigate('/sign-in', { replace: true });
      }
    };
    void complete();
    return () => { active = false; };
  }, [navigate, signInWithGitHub, t]);
  return <main className="wl-centered-page"><LanguageSwitcher floating /><Brand /><div className="wl-loader" /><h1>{t('oauth.title')}</h1><p>{t('oauth.description')}</p></main>;
}

