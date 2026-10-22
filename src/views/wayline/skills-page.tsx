import {
  Activity,
  Bot,
  Braces,
  CheckCircle2,
  GitCompareArrows,
  KeyRound,
  ListTree,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeading } from '@/components/wayline/page-heading';

const installPrompt = `Install the Wayline CLI and Skills from GitHub by running:
npm install --global github:singlebase-us/wayline-skill
npx skills add singlebase-us/wayline-skill

Then verify the installation with: wayline-cli capabilities`;

const authCommand = 'wayline-cli auth login';
const firstTaskPrompt = 'Use Wayline to list my organizations, let me choose one, then show its delivery requests that are still in planning.';

const benefits = [
  { key: 'naturalLanguage', icon: Bot },
  { key: 'codeAware', icon: SearchCheck },
  { key: 'controlled', icon: ShieldCheck },
] as const;

const skills = [
  { key: 'workspace', name: 'wayline-workspace', icon: ListTree },
  { key: 'estimate', name: 'wayline-estimate', icon: Braces },
  { key: 'review', name: 'wayline-review', icon: GitCompareArrows },
  { key: 'execution', name: 'wayline-execution', icon: Activity },
] as const;

const usageExamples = ['browse', 'organize', 'estimate', 'submit', 'review', 'progress'] as const;

export default function SkillsPage() {
  const { t } = useTranslation();

  return (
    <div className="wl-page wl-skills-page">
      <PageHeading eyebrow={t('skillsGuide.eyebrow')} title={t('skillsGuide.title')} description={t('skillsGuide.description')} />

      <section className="wl-skills-hero">
        <span><Sparkles aria-hidden="true" /></span>
        <div>
          <div className="wl-eyebrow">WAYLINE AGENT TOOLKIT</div>
          <h2>{t('skillsGuide.heroTitle')}</h2>
          <p>{t('skillsGuide.heroDescription')}</p>
          <a href="https://github.com/singlebase-us/wayline-skill" target="_blank" rel="noreferrer">{t('skillsGuide.sourceLink')} ↗</a>
        </div>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-why-title">
        <div className="wl-skills-section__heading">
          <span>01</span>
          <div><div className="wl-eyebrow">{t('skillsGuide.whyEyebrow')}</div><h2 id="skills-why-title">{t('skillsGuide.whyTitle')}</h2></div>
        </div>
        <div className="wl-skills-benefits">
          {benefits.map(({ key, icon: Icon }) => (
            <article key={key}>
              <Icon aria-hidden="true" />
              <h3>{t(`skillsGuide.benefits.${key}.title`)}</h3>
              <p>{t(`skillsGuide.benefits.${key}.description`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-quick-start-title">
        <div className="wl-skills-section__heading">
          <span>02</span>
          <div><div className="wl-eyebrow">{t('skillsGuide.quickStartEyebrow')}</div><h2 id="skills-quick-start-title">{t('skillsGuide.quickStartTitle')}</h2></div>
        </div>
        <div className="wl-skills-requirements">
          <div><Terminal aria-hidden="true" /><span><strong>Node.js 20+</strong><small>{t('skillsGuide.requirements.node')}</small></span></div>
          <div><Bot aria-hidden="true" /><span><strong>{t('skillsGuide.requirements.agentTitle')}</strong><small>{t('skillsGuide.requirements.agent')}</small></span></div>
          <div><KeyRound aria-hidden="true" /><span><strong>{t('skillsGuide.requirements.accountTitle')}</strong><small>{t('skillsGuide.requirements.account')}</small></span></div>
        </div>

        <div className="wl-skills-steps">
          <article>
            <header><span>01</span><h3>{t('skillsGuide.steps.install.title')}</h3></header>
            <p>{t('skillsGuide.steps.install.description')}</p>
            <pre className="wl-skills-code"><code>{installPrompt}</code></pre>
          </article>
          <article>
            <header><span>02</span><h3>{t('skillsGuide.steps.authenticate.title')}</h3></header>
            <p>{t('skillsGuide.steps.authenticate.description')}</p>
            <pre className="wl-skills-code"><code>{authCommand}</code></pre>
            <div className="wl-skills-note"><ShieldCheck aria-hidden="true" /><p>{t('skillsGuide.steps.authenticate.note')}</p></div>
          </article>
          <article>
            <header><span>03</span><h3>{t('skillsGuide.steps.try.title')}</h3></header>
            <p>{t('skillsGuide.steps.try.description')}</p>
            <pre className="wl-skills-code"><code>{firstTaskPrompt}</code></pre>
          </article>
        </div>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-usage-title">
        <div className="wl-skills-section__heading">
          <span>03</span>
          <div><div className="wl-eyebrow">{t('skillsGuide.usageEyebrow')}</div><h2 id="skills-usage-title">{t('skillsGuide.usageTitle')}</h2></div>
        </div>
        <p className="wl-skills-section__lead">{t('skillsGuide.usageDescription')}</p>
        <div className="wl-skills-usage">
          {usageExamples.map((key) => <blockquote key={key}>“{t(`skillsGuide.usage.${key}`)}”</blockquote>)}
        </div>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-capabilities-title">
        <div className="wl-skills-section__heading">
          <span>04</span>
          <div><div className="wl-eyebrow">{t('skillsGuide.capabilitiesEyebrow')}</div><h2 id="skills-capabilities-title">{t('skillsGuide.capabilitiesTitle')}</h2></div>
        </div>
        <p className="wl-skills-section__lead">{t('skillsGuide.capabilitiesDescription')}</p>
        <div className="wl-skills-capabilities">
          {skills.map(({ key, name, icon: Icon }) => (
            <article key={key}>
              <header><Icon aria-hidden="true" /><code>{name}</code></header>
              <h3>{t(`skillsGuide.capabilities.${key}.title`)}</h3>
              <p>{t(`skillsGuide.capabilities.${key}.description`)}</p>
              <ul>
                {[1, 2, 3].map((item) => <li key={item}><CheckCircle2 aria-hidden="true" />{t(`skillsGuide.capabilities.${key}.item${item}`)}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <div className="wl-skills-cli">
          <Terminal aria-hidden="true" />
          <div><h3>{t('skillsGuide.cliTitle')}</h3><p>{t('skillsGuide.cliDescription')}</p></div>
          <code>wayline-cli --help</code>
        </div>
      </section>

      <section className="wl-skills-security">
        <ShieldCheck aria-hidden="true" />
        <div><div className="wl-eyebrow">{t('skillsGuide.securityEyebrow')}</div><h2>{t('skillsGuide.securityTitle')}</h2><p>{t('skillsGuide.securityDescription')}</p></div>
      </section>
    </div>
  );
}
