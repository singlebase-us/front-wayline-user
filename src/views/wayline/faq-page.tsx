import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { PageHeading } from '@/components/wayline/page-heading';
import { SkillsGuide } from '@/components/wayline/skills-guide';
import { cn } from '@/lib/utils';

const flowSteps = ['edit', 'submit', 'confirm', 'publish'] as const;

const questions = [
  'version',
  'editingVsPublished',
  'submission',
  'doubleConfirmation',
  'submittedByMe',
  'newVersionDuringReview',
  'changesRequested',
  'replacement',
  'releaseMeaning',
  'restore',
] as const;

const tabs = [
  { key: 'plans', labelKey: 'faq.title' },
  { key: 'skills', labelKey: 'skillsGuide.title' },
] as const;

/** Help page: plan-confirmation FAQ and the Wayline Skills guide, one tab each (`?tab=skills`). */
export default function HelpPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'skills' ? 'skills' : 'plans';

  return (
    <div className="wl-page wl-help-page">
      <PageHeading title={t('help.title')} />
      <div className="wl-tabbar" role="tablist" aria-label={t('help.title')}>
        {tabs.map(({ key, labelKey }) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={cn(tab === key && 'is-active')}
            onClick={() => setSearchParams(key === 'plans' ? {} : { tab: key }, { replace: true })}>{t(labelKey)}</button>
        ))}
      </div>
      {tab === 'skills' ? <SkillsGuide /> : <PlanConfirmationGuide />}
    </div>
  );
}

function PlanConfirmationGuide() {
  const { t } = useTranslation();

  return (
    <div className="wl-help-guide">
      <p className="wl-skills-section__lead">{t('faq.description')}</p>

      <aside className="wl-note">
        <strong>{t('faq.calloutTitle')}</strong>
        <p>{t('faq.calloutDescription')}</p>
      </aside>

      <section className="wl-faq-section" aria-labelledby="faq-flow-title">
        <h2 id="faq-flow-title">{t('faq.flowTitle')}</h2>
        <ol className="wl-faq-flow">
          {flowSteps.map((key) => (
            <li key={key}>
              <h3>{t(`faq.flow.${key}.title`)}</h3>
              <p>{t(`faq.flow.${key}.description`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wl-faq-section" aria-labelledby="faq-questions-title">
        <h2 id="faq-questions-title">{t('faq.questionsTitle')}</h2>
        <div className="wl-faq-list">
          {questions.map((key, index) => (
            <details key={key} open={index === 0}>
              <summary>{t(`faq.questions.${key}.question`)}</summary>
              <div><p>{t(`faq.questions.${key}.answer`)}</p></div>
            </details>
          ))}
        </div>
      </section>

    </div>
  );
}
