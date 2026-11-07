import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { HoldGlobalLoading } from '@/components/wayline/global-loading-screen';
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
  // Completing sign-in is an app-level change: the global loading screen covers it.
  return <HoldGlobalLoading />;
}

