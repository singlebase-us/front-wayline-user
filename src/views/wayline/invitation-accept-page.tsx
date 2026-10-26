import { useCallback, useEffect, useState } from 'react';
import { Building2, CircleCheck, Clock3, MailCheck, TriangleAlert } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';
import { Button } from '@/components/ui/button';
import { useWorkbench } from '@/context/workbench-context';
import type { InvitationPreview } from '@/domain/workbench';
import { formatDateTime } from '@/domain/workbench';
import { ApiError } from '@/lib/api/errors';
import { signInPath, signUpPath } from '@/lib/auth-return';
import { userFacingError } from '@/lib/api/user-facing-error';
import { decideInvitationRoute } from '@/routes/route-guards';

function invitationError(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    const code = String(error.code);
    if (code === '422003') return t('invitation.expiredDescription');
    if (code === '422004') return t('invitation.memberAlreadyDescription');
    if (code === '420004' || error.status === 404) return t('invitation.invalidDescription');
  }
  return userFacingError(error, t);
}

type InvitationPreviewState =
  | { status: 'pending' }
  | { status: 'usable'; preview: InvitationPreview }
  | { status: 'invalid'; notice: string };

export default function InvitationAcceptPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { ready, user, previewInvitation, acceptInvitation } = useWorkbench();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const malformed = token.length < 32 || token.length > 64;
  const [previewState, setPreviewState] = useState<InvitationPreviewState>(
    () => (malformed ? { status: 'invalid', notice: '' } : { status: 'pending' }),
  );
  const [notice, setNotice] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (malformed) return;
    let active = true;
    void previewInvitation(token)
      .then((result) => { if (active) setPreviewState({ status: 'usable', preview: result }); })
      .catch((error: unknown) => {
        if (!active) return;
        setPreviewState({ status: 'invalid', notice: invitationError(error, t) });
      });
    return () => { active = false; };
  }, [malformed, previewInvitation, t, token]);

  const join = useCallback(async () => {
    setJoining(true);
    setNotice('');
    try {
      await acceptInvitation(token);
      navigate('/', { replace: true });
    } catch (error) {
      const message = invitationError(error, t);
      if (error instanceof ApiError && String(error.code) === '422004') {
        navigate('/', { replace: true });
        return;
      }
      setNotice(message);
    } finally {
      setJoining(false);
    }
  }, [acceptInvitation, navigate, t, token]);

  const preview = previewState.status === 'usable' ? previewState.preview : null;
  const stage = decideInvitationRoute({
    ready,
    hasUser: Boolean(user),
    previewStatus: preview?.status ?? null,
    invalid: previewState.status === 'invalid',
    previewPending: previewState.status === 'pending',
  });
  const returnTo = `${window.location.pathname}${window.location.search}`;
  const expiresAt = preview ? formatDateTime(preview.expiresAt, i18n.language) : '';

  return (
    <main className="wl-device-auth-shell">
      <header className="wl-device-auth-header">
        <Brand />
        <LanguageSwitcher />
      </header>
      <section className="wl-device-auth-stage">
        <div className="wl-device-auth-card">
          <span className="wl-device-auth-icon"><MailCheck aria-hidden="true" /></span>

          {stage.type === 'checking' && (
            <>
              <div className="wl-eyebrow">{t('invitation.eyebrow')}</div>
              <h1>{t('invitation.checking')}</h1>
              <p className="wl-device-auth-lead">{t('invitation.checkingDescription')}</p>
              <div className="wl-device-auth-loading" role="status" aria-label={t('invitation.checking')}><span /><span /><span /><span /><span /><span /><span /><span /></div>
            </>
          )}

          {stage.type === 'invalid' && (
            <>
              <div className="wl-eyebrow">{t('invitation.eyebrow')}</div>
              <h1>{t('invitation.invalid')}</h1>
              <p className="wl-device-auth-lead">{previewState.status === 'invalid' && previewState.notice ? previewState.notice : t('invitation.invalidDescription')}</p>
              <Button variant="outline" size="lg" onClick={() => navigate('/', { replace: true })}>{t('invitation.goHome')}</Button>
            </>
          )}

          {stage.type === 'unusable' && (
            <>
              <div className="wl-eyebrow">{t('invitation.eyebrow')}</div>
              <h1>{t(`invitation.${stage.reason}Title`)}</h1>
              <p className="wl-device-auth-lead">{t(`invitation.${stage.reason}Description`)}</p>
              <Button variant="outline" size="lg" onClick={() => navigate('/', { replace: true })}>{t('invitation.goHome')}</Button>
            </>
          )}

          {(stage.type === 'signIn' || stage.type === 'join') && preview && (
            <>
              <div className="wl-eyebrow">{t('invitation.eyebrow')}</div>
              <h1>{t('invitation.title', { name: preview.organizationName })}</h1>
              <p className="wl-device-auth-lead">{t(stage.type === 'join' ? 'invitation.joinDescription' : 'invitation.signInDescription')}</p>

              <dl className="wl-device-auth-facts">
                <div><dt><Building2 />{t('invitation.organization')}</dt><dd>{preview.organizationName}</dd></div>
                <div><dt><Clock3 />{t('invitation.expires')}</dt><dd>{expiresAt}</dd></div>
                <div><dt><CircleCheck />{t('invitation.role')}</dt><dd>{t('invitation.roleValue')}</dd></div>
              </dl>

              {notice && <div className="wl-device-auth-error" role="alert"><TriangleAlert />{notice}</div>}

              {stage.type === 'join' ? (
                <Button className="wl-primary-button" size="lg" disabled={joining} onClick={() => void join()}>
                  {joining ? t('invitation.joining') : t('invitation.join')}
                </Button>
              ) : (
                <div className="wl-device-auth-actions">
                  <Button variant="outline" size="lg" onClick={() => navigate(signInPath(returnTo))}>{t('invitation.signIn')}</Button>
                  <Button className="wl-primary-button" size="lg" onClick={() => navigate(signUpPath(returnTo))}>{t('invitation.signUp')}</Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
      <footer className="wl-device-auth-footer">
        <span>{t('invitation.footer')}</span>
      </footer>
    </main>
  );
}
