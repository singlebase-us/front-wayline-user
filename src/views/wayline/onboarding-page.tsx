import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';
import { Field } from '@/components/wayline/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWorkbench } from '@/context/workbench-context';
import { userFacingError } from '@/lib/api/user-facing-error';
import { runGlobalTransition } from '@/stores/global-loading-store';

export default function OnboardingPage() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const { createOrganization, organizations } = useWorkbench();
  const navigate = useNavigate();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      // Creating the first organization switches into it: an app-level change.
      await runGlobalTransition(async () => { await createOrganization(name); navigate('/'); });
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };
  if (organizations.length > 0) return <main className="wl-centered-page"><LanguageSwitcher floating /><Brand /><p>{t('onboarding.created')}</p><Button onClick={() => navigate('/')}>{t('onboarding.enter')}</Button></main>;
  return (
    <main className="wl-onboarding">
      <LanguageSwitcher floating />
      <Brand />
      <div className="wl-onboarding__card">
        <span className="wl-large-icon"><Building2 /></span>
        <h1>{t('onboarding.title')}</h1>
        <p>{t('onboarding.description')}</p>
        <form onSubmit={submit} className="wl-form-stack">
          <Field label={t('onboarding.organizationName')}><Input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={255} placeholder={t('onboarding.placeholder')} required disabled={submitting} /></Field>
          <Button className="wl-primary-button" size="lg" type="submit" disabled={submitting}>{t(submitting ? 'onboarding.submitting' : 'onboarding.submit')}</Button>
        </form>
      </div>
    </main>
  );
}

