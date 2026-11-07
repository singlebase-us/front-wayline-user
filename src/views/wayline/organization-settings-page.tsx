import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Mail, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { CreateOrganizationDialog } from '@/components/wayline/create-organization-dialog';
import { InviteMemberDialog } from '@/components/wayline/invite-member-dialog';
import { OrganizationServiceTime } from '@/components/wayline/organization-service-time';
import { Field } from '@/components/wayline/field';
import { PageHeading } from '@/components/wayline/page-heading';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime, type OrganizationInvitation } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';
import { cn } from '@/lib/utils';
import { ListSkeleton } from '@/components/wayline/skeletons';
import { useDataRefresh } from '@/hooks/use-data-refresh';

const settingsTabs = ['billing', 'members', 'info'] as const;
type SettingsTab = (typeof settingsTabs)[number];

export default function OrganizationSettingsPage() {
  const { t, i18n } = useTranslation();
  const {
    currentOrganization,
    user,
    members,
    invitations,
    membersLoaded,
    invitationsLoaded,
    renameOrganization,
    loadOrganizationAccess,
    revokeInvitation,
  } = useWorkbench();
  const membersRefresh = useDataRefresh<HTMLDivElement>([members, invitations], currentOrganization?.id ?? '');
  const [name, setName] = useState(currentOrganization?.name ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [resendTarget, setResendTarget] = useState<OrganizationInvitation | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<OrganizationInvitation | null>(null);
  const organizationId = currentOrganization?.id ?? '';
  // Billing opens first; `?tab=members|info` links to the other sections directly.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const tab: SettingsTab = settingsTabs.find((item) => item === requestedTab) ?? 'billing';
  const selectTab = (next: SettingsTab) => setSearchParams(next === 'billing' ? {} : { tab: next }, { replace: true });
  useEffect(() => setName(currentOrganization?.name ?? ''), [currentOrganization?.name]);
  useEffect(() => {
    if (!organizationId) return;
    void loadOrganizationAccess().catch((error: unknown) => toast.error(userFacingError(error, t)));
  }, [loadOrganizationAccess, organizationId, t]);

  const canManage = (invitation: OrganizationInvitation) =>
    currentOrganization?.currentUserRole === 'owner' || invitation.invitedByHubUserId === user?.id;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await renameOrganization(name.trim());
      toast.success(t('organization.saved'));
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };

  const revoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeInvitation(revokeTarget.id);
      toast.success(t('organization.invitationRevoked'));
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };

  return (
    <div className="wl-page wl-settings-page">
      <PageHeading title={t('organization.title')} description={t('organization.description')} action={<Button className="wl-primary-button" onClick={() => setCreateOpen(true)}><Plus />{t('organization.new')}</Button>} />
      <div className="wl-tabbar" role="tablist" aria-label={t('organization.title')}>
        {settingsTabs.map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={cn(tab === key && 'is-active')} onClick={() => selectTab(key)}>{t(`organization.tabs.${key}`)}</button>
        ))}
      </div>
      {tab === 'info' && (
      <form className="wl-settings-grid" onSubmit={save}>
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('organization.basics')}</h2><p>{t('organization.basicsDescription')}</p></div></div><div className="wl-form-grid"><Field label={t('organization.name')}><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required /></Field><Field label={t('organization.role')}><Input value={currentOrganization?.currentUserRole === 'owner' ? t('organization.ownerRole') : t('organization.collaboratorRole')} disabled /></Field></div><div className="wl-settings-card__footer"><Button className="wl-primary-button" type="submit">{t('organization.save')}</Button></div></section>
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('organization.statusAndAccess')}</h2><p>{t('organization.statusDescription')}</p></div></div><dl className="wl-org-facts"><div><dt>{t('organization.status')}</dt><dd><span className="wl-status">{currentOrganization ? t(`organization.${currentOrganization.status}`) : '—'}</span></dd></div><div><dt>{t('organization.yourAccess')}</dt><dd>{t(currentOrganization?.currentUserRole === 'owner' ? 'organization.ownerAccess' : 'organization.collaboratorAccess')}</dd></div></dl></section>
      </form>
      )}
      {tab === 'members' && (
      <div ref={membersRefresh} className="wl-settings-grid">
        <section className="wl-settings-card">
          <div className="wl-settings-card__heading"><div><h2>{t('organization.members')}</h2><p>{t('organization.membersDescription')}</p></div></div>
          {membersLoaded ? (
            members.length ? (
              <ul className="wl-member-list">
                {members.map((member) => (
                  <li className="wl-member-row" key={member.membershipId}>
                    <div className="wl-member-row__main">
                      <strong>{member.username ?? t('organization.memberAnonymous')}</strong>
                      <small>{t('organization.memberJoined', { date: formatDateTime(member.joinedAt, i18n.language) })}</small>
                    </div>
                    {member.hubUserId === user?.id ? <span className="wl-role-tag">{t('organization.you')}</span> : null}
                    <span className="wl-role-tag">{t(member.role === 'owner' ? 'organization.ownerRole' : 'organization.collaboratorRole')}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="wl-quiet-note">{t('organization.membersEmpty')}</p>
          ) : <ListSkeleton rows={2} />}
        </section>

        <section className="wl-settings-card">
          <div className="wl-settings-card__heading">
            <div><h2>{t('organization.invitations')}</h2><p>{t('organization.invitationsDescription')}</p></div>
            <Button variant="outline" onClick={() => setInviteOpen(true)} disabled={!currentOrganization}><Mail />{t('organization.invite')}</Button>
          </div>
          {invitationsLoaded ? (
            invitations.length ? (
              <ul className="wl-member-list">
                {invitations.map((invitation) => (
                  <li className="wl-member-row" key={invitation.id}>
                    <div className="wl-member-row__main">
                      <strong>{invitation.maskedEmail ?? invitation.acceptedByUsername ?? t('organization.memberAnonymous')}</strong>
                      <small>
                        {invitation.status === 'pending'
                          ? t('organization.invitationExpires', { date: formatDateTime(invitation.expiresAt, i18n.language) })
                          : t(`organization.invitationState.${invitation.status}`)}
                        {invitation.status === 'pending' ? ` · ${t(`organization.deliveryState.${invitation.deliveryStatus}`)}` : ''}
                        {invitation.invitedByUsername ? ` · ${t('organization.invitedBy', { name: invitation.invitedByUsername })}` : ''}
                      </small>
                    </div>
                    <span className="wl-role-tag">{t(`organization.invitationState.${invitation.status}`)}</span>
                    {canManage(invitation) && invitation.status !== 'accepted' && invitation.status !== 'revoked' ? (
                      <div className="wl-invite-actions">
                        <Button variant="outline" size="sm" onClick={() => setResendTarget(invitation)}>{t('organization.resend')}</Button>
                        {invitation.status === 'pending' ? (
                          <Button variant="ghost" size="sm" onClick={() => setRevokeTarget(invitation)}>{t('organization.revoke')}</Button>
                        ) : null}
                      </div>
                    ) : <span />}
                  </li>
                ))}
              </ul>
            ) : <p className="wl-quiet-note">{t('organization.invitationsEmpty')}</p>
          ) : <ListSkeleton rows={2} />}
        </section>
      </div>
      )}
      {tab === 'billing' && <OrganizationServiceTime organizationId={currentOrganization?.id ?? null} />}
      <CreateOrganizationDialog open={createOpen} onOpenChange={setCreateOpen} />
      <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      <InviteMemberDialog
        open={resendTarget !== null}
        onOpenChange={(open) => { if (!open) setResendTarget(null); }}
        invitationId={resendTarget?.id ?? null}
        invitationEmail={resendTarget?.maskedEmail ?? null}
      />
      <ConfirmationDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}
        title={t('organization.revokeTitle')}
        description={t('organization.revokeDescription', { email: revokeTarget?.maskedEmail ?? '' })}
        confirmLabel={t('organization.confirmRevoke')}
        onConfirm={revoke}
      />
    </div>
  );
}

function ConfirmationDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia><ShieldCheck /></AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => { void onConfirm().catch((error: unknown) => toast.error(userFacingError(error, t))); }}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
