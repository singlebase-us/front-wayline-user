import {
  BadgeCheck,
  CircleAlert,
  FilePenLine,
  History,
  Send,
  UsersRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeading } from '@/components/wayline/page-heading';

const flowSteps = [
  { key: 'edit', icon: FilePenLine },
  { key: 'submit', icon: Send },
  { key: 'confirm', icon: UsersRound },
  { key: 'publish', icon: BadgeCheck },
] as const;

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

export default function FaqPage() {
  const { t } = useTranslation();

  return (
    <div className="wl-page wl-faq-page">
      <PageHeading eyebrow={t('faq.eyebrow')} title={t('faq.title')} description={t('faq.description')} />

      <section className="wl-faq-callout">
        <span><CircleAlert aria-hidden="true" /></span>
        <div><h2>{t('faq.calloutTitle')}</h2><p>{t('faq.calloutDescription')}</p></div>
      </section>

      <section className="wl-faq-section" aria-labelledby="faq-flow-title">
        <div className="wl-section-heading"><div><div className="wl-eyebrow">{t('faq.flowEyebrow')}</div><h2 id="faq-flow-title">{t('faq.flowTitle')}</h2></div></div>
        <div className="wl-faq-flow">
          {flowSteps.map(({ key, icon: Icon }, index) => (
            <article key={key}>
              <header><span>{String(index + 1).padStart(2, '0')}</span><Icon aria-hidden="true" /></header>
              <h3>{t(`faq.flow.${key}.title`)}</h3>
              <p>{t(`faq.flow.${key}.description`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wl-faq-section" aria-labelledby="faq-questions-title">
        <div className="wl-section-heading"><div><div className="wl-eyebrow">{t('faq.questionsEyebrow')}</div><h2 id="faq-questions-title">{t('faq.questionsTitle')}</h2></div></div>
        <div className="wl-faq-list">
          {questions.map((key, index) => (
            <details key={key} open={index === 0}>
              <summary><span>{t(`faq.questions.${key}.question`)}</span><span aria-hidden="true">＋</span></summary>
              <div><p>{t(`faq.questions.${key}.answer`)}</p></div>
            </details>
          ))}
        </div>
      </section>

      <section className="wl-faq-principle">
        <History aria-hidden="true" />
        <div><small>{t('faq.principleLabel')}</small><strong>{t('faq.principleTitle')}</strong><p>{t('faq.principleDescription')}</p></div>
      </section>
    </div>
  );
}
