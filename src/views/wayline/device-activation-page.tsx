import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CircleCheck,
  CircleX,
  Clock3,
  Laptop,
  ShieldCheck,
  Terminal,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWorkbench } from '@/context/workbench-context';
import { cliDeviceAuthApi } from '@/lib/api/services';
import type { InspectedCliDeviceAuthorization } from '@/lib/api/types';
import { ApiError } from '@/lib/api/errors';
import { userFacingError } from '@/lib/api/user-facing-error';

type Decision = 'approve' | 'deny';
type Result = 'approved' | 'denied';

const userCodeAlphabet = /[A-HJ-NP-Z2-9]/gu;

export function formatCliUserCode(value: string): string {
  const normalized = (value.toUpperCase().match(userCodeAlphabet) ?? []).join('').slice(0, 8);
  return normalized.length > 4 ? `${normalized.slice(0, 4)}-${normalized.slice(4)}` : normalized;
}

function isCompleteCode(value: string): boolean {
  return value.replace('-', '').length === 8;
}

function authorizationError(error: unknown, t: TFunction, decision = false): string {
  if (error instanceof ApiError) {
    if (String(error.code) === '410104') return t('deviceAuth.errors.unavailable');
    if (String(error.code) === '410105' || error.status === 409) {
      return t('deviceAuth.errors.alreadyHandled');
    }
  }
  return decision ? t('deviceAuth.errors.decisionFailed') : userFacingError(error, t);
}

export default function DeviceActivationPage() {
  const { t, i18n } = useTranslation();
  const { user } = useWorkbench();
  const navigate = useNavigate();
  const [initialCode] = useState(() => formatCliUserCode(new URLSearchParams(window.location.search).get('user_code') ?? ''));
  const [code, setCode] = useState(initialCode);
  const [authorization, setAuthorization] = useState<InspectedCliDeviceAuthorization | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [now, setNow] = useState(Date.now());

  const inspect = useCallback(async (userCode: string) => {
    if (!isCompleteCode(userCode)) {
      setError(t('deviceAuth.errors.format'));
      return;
    }
    setLoading(true);
    setError('');
    setAuthorization(null);
    try {
      setAuthorization(await cliDeviceAuthApi.inspect(userCode));
    } catch (requestError) {
      setError(authorizationError(requestError, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (initialCode) void inspect(initialCode);
  }, [initialCode, inspect]);

  useEffect(() => {
    if (!authorization) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [authorization]);

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (!isCompleteCode(code)) {
      setError(t('deviceAuth.errors.format'));
      return;
    }
    navigate(`/cli/activate?user_code=${encodeURIComponent(code)}`, { replace: true });
    void inspect(code);
  };

  const decide = async (nextDecision: Decision) => {
    if (!authorization) return;
    setDecision(nextDecision);
    setError('');
    try {
      await cliDeviceAuthApi.decide(code, nextDecision);
      setResult(nextDecision === 'approve' ? 'approved' : 'denied');
      setAuthorization(null);
    } catch (requestError) {
      setError(authorizationError(requestError, t, true));
    } finally {
      setDecision(null);
    }
  };

  const startOver = () => {
    setCode('');
    setAuthorization(null);
    setResult(null);
    setError('');
    navigate('/cli/activate', { replace: true });
  };

  const expiresAt = authorization ? new Date(authorization.expires_at).getTime() : 0;
  const secondsRemaining = Math.max(0, Math.ceil((expiresAt - now) / 1_000));
  const expired = Boolean(authorization) && secondsRemaining === 0;
  const countdown = `${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, '0')}`;
  const locale = i18n.resolvedLanguage === 'zh-CN' ? 'zh-CN' : 'en';
  const requestedAt = authorization
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(authorization.requested_at))
    : '';
  const initials = user?.displayName.trim().slice(0, 2).toUpperCase() || 'WL';

  return (
    <main className="wl-device-auth-shell">
      <header className="wl-device-auth-header">
        <Brand />
        <LanguageSwitcher />
      </header>

      <section className="wl-device-auth-stage">
        <div className="wl-device-auth-card">
          {!authorization && !result && (
            <>
              <span className="wl-device-auth-icon"><Terminal aria-hidden="true" /></span>
              <div className="wl-eyebrow">{t('deviceAuth.entry.eyebrow')}</div>
              <h1>{loading ? t('deviceAuth.entry.checking') : t('deviceAuth.entry.title')}</h1>
              <p className="wl-device-auth-lead">
                {loading ? t('deviceAuth.entry.checkingDescription') : t('deviceAuth.entry.description')}
              </p>

              {loading ? (
                <div className="wl-device-auth-loading" role="status" aria-label={t('deviceAuth.entry.checking')}>
                  <span /><span /><span /><span /><span /><span /><span /><span />
                </div>
              ) : (
                <form className="wl-device-code-form" onSubmit={submitCode}>
                  <label htmlFor="device-code">{t('deviceAuth.entry.codeLabel')}</label>
                  <Input
                    id="device-code"
                    className="wl-device-code-input"
                    value={code}
                    onChange={(event) => {
                      setCode(formatCliUserCode(event.target.value));
                      if (error) setError('');
                    }}
                    placeholder={t('deviceAuth.entry.codePlaceholder')}
                    maxLength={9}
                    autoCapitalize="characters"
                    autoComplete="one-time-code"
                    spellCheck={false}
                    inputMode="text"
                    aria-invalid={Boolean(error)}
                    aria-describedby="device-code-help device-code-error"
                    autoFocus
                  />
                  <small id="device-code-help">{t('deviceAuth.entry.codeHint')}</small>
                  {error && <div id="device-code-error" className="wl-device-auth-error" role="alert"><AlertTriangle />{error}</div>}
                  <Button className="wl-primary-button" size="lg" type="submit" disabled={!isCompleteCode(code)}>
                    {t('deviceAuth.entry.continue')} →
                  </Button>
                </form>
              )}
            </>
          )}

          {authorization && (
            <>
              <span className="wl-device-auth-icon"><ShieldCheck aria-hidden="true" /></span>
              <div className="wl-eyebrow">{t('deviceAuth.review.eyebrow')}</div>
              <h1>{t('deviceAuth.review.title')}</h1>
              <p className="wl-device-auth-lead">{t('deviceAuth.review.description')}</p>

              <div className="wl-device-code-confirmation">
                <span>{t('deviceAuth.review.code')}</span>
                <strong>{code}</strong>
                <small>{t('deviceAuth.review.matchCode')}</small>
              </div>

              <dl className="wl-device-auth-facts">
                <div><dt><Terminal />{t('deviceAuth.review.application')}</dt><dd>Wayline CLI</dd></div>
                <div><dt><Laptop />{t('deviceAuth.review.device')}</dt><dd>{authorization.device_name}</dd></div>
                <div><dt><Clock3 />{t('deviceAuth.review.requested')}</dt><dd>{requestedAt}</dd></div>
                <div><dt><UserRound />{t('deviceAuth.review.account')}</dt><dd>{user?.email}</dd></div>
              </dl>

              <div className="wl-device-auth-access">
                <h2>{t('deviceAuth.review.accessTitle')}</h2>
                <ul>
                  <li><Check />{t('deviceAuth.review.accessOrganizations')}</li>
                  <li><Check />{t('deviceAuth.review.accessDelivery')}</li>
                  <li><Check />{t('deviceAuth.review.accessBounded')}</li>
                </ul>
              </div>

              <div className="wl-device-auth-safety">
                <AlertTriangle aria-hidden="true" />
                <div><strong>{t('deviceAuth.review.safetyTitle')}</strong><p>{t('deviceAuth.review.safetyDescription')}</p></div>
              </div>

              <div className="wl-device-auth-session">
                <span className="wl-avatar">{user?.avatarUri ? <img src={user.avatarUri} alt="" /> : initials}</span>
                <div><small>{t('deviceAuth.review.signedInAs')}</small><strong>{user?.displayName}</strong></div>
                <span className={expired ? 'is-expired' : ''}>{expired ? t('deviceAuth.review.expired') : t('deviceAuth.review.expiresIn', { time: countdown })}</span>
              </div>

              {error && <div className="wl-device-auth-error" role="alert"><AlertTriangle />{error}</div>}
              {expired ? (
                <Button variant="outline" size="lg" onClick={startOver}>{t('deviceAuth.actions.anotherCode')}</Button>
              ) : (
                <div className="wl-device-auth-actions">
                  <Button variant="outline" size="lg" disabled={decision !== null} onClick={() => void decide('deny')}>
                    {decision === 'deny' ? t('deviceAuth.actions.denying') : t('deviceAuth.actions.deny')}
                  </Button>
                  <Button className="wl-primary-button" size="lg" disabled={decision !== null} onClick={() => void decide('approve')}>
                    {decision === 'approve' ? t('deviceAuth.actions.approving') : t('deviceAuth.actions.approve')}
                  </Button>
                </div>
              )}
            </>
          )}

          {result && (
            <div className="wl-device-auth-result">
              <span className="wl-device-auth-icon">
                {result === 'approved' ? <CircleCheck aria-hidden="true" /> : <CircleX aria-hidden="true" />}
              </span>
              <div className="wl-eyebrow">{t(`deviceAuth.result.${result}.eyebrow`)}</div>
              <h1>{t(`deviceAuth.result.${result}.title`)}</h1>
              <p className="wl-device-auth-lead">{t(`deviceAuth.result.${result}.description`)}</p>
              <div className="wl-device-auth-terminal"><span>$</span> {t(`deviceAuth.result.${result}.terminal`)}</div>
              <Button variant="outline" size="lg" onClick={startOver}>{t('deviceAuth.actions.anotherCode')}</Button>
            </div>
          )}
        </div>
      </section>

      <footer className="wl-device-auth-footer">
        <span>{t('deviceAuth.footer.secure')}</span>
        <span>{t('deviceAuth.footer.help')}</span>
      </footer>
    </main>
  );
}
