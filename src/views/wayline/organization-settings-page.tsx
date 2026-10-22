import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreateOrganizationDialog } from '@/components/wayline/create-organization-dialog';
import { Field } from '@/components/wayline/field';
import { PageHeading } from '@/components/wayline/page-heading';
import { useWorkbench } from '@/context/workbench-context';
import { userFacingError } from '@/lib/api/user-facing-error';

export default function OrganizationSettingsPage() {
  const { t } = useTranslation();
  const { currentOrganization, renameOrganization } = useWorkbench();
  const [name, setName] = useState(currentOrganization?.name ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  useEffect(() => setName(currentOrganization?.name ?? ''), [currentOrganization?.name]);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await renameOrganization(name.trim());
      toast.success(t('organization.saved'));
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };
  return (
    <div className="wl-page wl-settings-page">
      <PageHeading eyebrow={t('organization.eyebrow')} title={t('organization.title')} description={t('organization.description')} action={<Button className="wl-primary-button" onClick={() => setCreateOpen(true)}><Plus />{t('organization.new')}</Button>} />
      <form className="wl-settings-grid" onSubmit={save}>
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('organization.basics')}</h2><p>{t('organization.basicsDescription')}</p></div><Building2 /></div><div className="wl-form-grid"><Field label={t('organization.name')}><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required /></Field><Field label={t('organization.role')}><Input value={currentOrganization?.currentUserRole === 'owner' ? t('organization.ownerRole') : t('organization.collaboratorRole')} disabled /></Field></div><Button className="wl-primary-button" type="submit">{t('organization.save')}</Button></section>
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('organization.statusAndAccess')}</h2><p>{t('organization.statusDescription')}</p></div><ShieldCheck /></div><dl className="wl-org-facts"><div><dt>{t('organization.status')}</dt><dd><span className="wl-status"><span>·</span>{currentOrganization ? t(`organization.${currentOrganization.status}`) : '—'}</span></dd></div><div><dt>{t('organization.yourAccess')}</dt><dd>{t(currentOrganization?.currentUserRole === 'owner' ? 'organization.ownerAccess' : 'organization.collaboratorAccess')}</dd></div></dl><div className="wl-integrity-note"><span>{t('organization.guardrailLabel')}</span> {t('organization.guardrail')}</div></section>
      </form>
      <CreateOrganizationDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

