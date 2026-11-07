import { useTranslation } from 'react-i18next';

const installPrompt = 'npx skills add singlebase-us/wayline-skill';

const firstTaskPrompt = 'Use Wayline to list my organizations, let me choose one, then show its delivery requests that are still in planning.';

const skills = [
  { key: 'workspace', name: 'wayline-workspace' },
  { key: 'estimate', name: 'wayline-estimate' },
  { key: 'review', name: 'wayline-review' },
  { key: 'execution', name: 'wayline-execution' },
] as const;

const usageExamples = ['browse', 'organize', 'estimate', 'submit', 'review', 'progress'] as const;

/** Wayline Skills setup and reference, shown as a tab of the Help page. */
export function SkillsGuide() {
  const { t } = useTranslation();

  return (
    <div className="wl-help-guide">
      <p className="wl-skills-section__lead">
        {t('skillsGuide.description')}{' '}
        <a className="wl-text-link" href="https://github.com/singlebase-us/wayline-skill" target="_blank" rel="noreferrer">{t('skillsGuide.sourceLink')}</a>
      </p>

      <section className="wl-skills-section" aria-labelledby="skills-setup-title">
        <h2 id="skills-setup-title">{t('skillsGuide.quickStartTitle')}</h2>
        <dl className="wl-skills-requirements">
          <div><dt>Node.js 20+</dt><dd>{t('skillsGuide.requirements.node')}</dd></div>
          <div><dt>{t('skillsGuide.requirements.agentTitle')}</dt><dd>{t('skillsGuide.requirements.agent')}</dd></div>
          <div><dt>{t('skillsGuide.requirements.accountTitle')}</dt><dd>{t('skillsGuide.requirements.account')}</dd></div>
        </dl>
        <ol className="wl-skills-steps">
          <li>
            <h3>{t('skillsGuide.steps.install.title')}</h3>
            <p>{t('skillsGuide.steps.install.description')}</p>
            <pre className="wl-skills-code"><code>{installPrompt}</code></pre>
          </li>
          <li>
            <h3>{t('skillsGuide.steps.try.title')}</h3>
            <p>{t('skillsGuide.steps.try.description')}</p>
            <pre className="wl-skills-code"><code>{firstTaskPrompt}</code></pre>
          </li>
        </ol>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-usage-title">
        <h2 id="skills-usage-title">{t('skillsGuide.usageTitle')}</h2>
        <p className="wl-skills-section__lead">{t('skillsGuide.usageDescription')}</p>
        <ul className="wl-skills-usage">
          {usageExamples.map((key) => <li key={key}>{t(`skillsGuide.usage.${key}`)}</li>)}
        </ul>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-capabilities-title">
        <h2 id="skills-capabilities-title">{t('skillsGuide.capabilitiesTitle')}</h2>
        <p className="wl-skills-section__lead">{t('skillsGuide.capabilitiesDescription')}</p>
        <div className="wl-skills-capabilities">
          {skills.map(({ key, name }) => (
            <article key={key}>
              <h3>{t(`skillsGuide.capabilities.${key}.title`)}</h3>
              <code>{name}</code>
              <ul>
                {[1, 2, 3].map((item) => <li key={item}>{t(`skillsGuide.capabilities.${key}.item${item}`)}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <p className="wl-skills-section__lead">{t('skillsGuide.cliDescription')}</p>
      </section>

      <section className="wl-skills-section" aria-labelledby="skills-security-title">
        <h2 id="skills-security-title">{t('skillsGuide.securityTitle')}</h2>
        <p className="wl-skills-section__lead">{t('skillsGuide.securityDescription')}</p>
      </section>
    </div>
  );
}
