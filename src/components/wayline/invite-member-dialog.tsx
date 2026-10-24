import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link2, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { useWorkbench, type InvitationGrant } from '@/context/workbench-context';
import { userFacingError } from '@/lib/api/user-facing-error';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 传入邀请编号时改为重发：链接即凭证，重发会换一条新的。 */
  invitationId?: string | null;
  invitationEmail?: string | null;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  invitationId,
  invitationEmail,
}: InviteMemberDialogProps) {
  const { t } = useTranslation();
  const { inviteMember, resendInvitation } = useWorkbench();
  const [email, setEmail] = useState('');
  const [grant, setGrant] = useState<InvitationGrant | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (open) return;
    setEmail('');
    setGrant(null);
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (invitationId) {
      await run(() => resendInvitation(invitationId));
      return;
    }
    const inviteEmail = email.trim();
    if (!inviteEmail) return;
    await run(() => inviteMember(inviteEmail));
  };

  const run = async (operation: () => Promise<InvitationGrant>) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      setGrant(await operation());
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const copy = async () => {
    if (!grant) return;
    try {
      await navigator.clipboard.writeText(grant.inviteUrl);
      toast.success(t('organization.linkCopied'));
    } catch {
      toast.error(t('organization.linkCopyFailed'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wl-dialog-wide">
        <DialogHeader>
          <div className="wl-eyebrow">{t('organization.inviteEyebrow')}</div>
          <DialogTitle>{t(invitationId ? 'organization.resendTitle' : 'organization.inviteTitle')}</DialogTitle>
          <DialogDescription>
            {t(invitationId ? 'organization.resendDescription' : 'organization.inviteDescription')}
          </DialogDescription>
        </DialogHeader>
        {grant ? (
          <div className="wl-form-stack">
            <div className="wl-invite-link">
              <code>{grant.inviteUrl}</code>
              <Button variant="outline" onClick={() => void copy()}><Link2 />{t('organization.copyLink')}</Button>
            </div>
            <p className="wl-invite-note">
              {grant.invitation.deliveryStatus === 'sent'
                ? t('organization.emailSentNotice', { email: grant.invitation.maskedEmail ?? '' })
                : grant.invitation.deliveryStatus === 'failed'
                  ? t('organization.emailFailedNotice')
                  : t('organization.emailQueuedNotice')}
            </p>
            <p className="wl-invite-note">{t('organization.linkOnceWarning')}</p>
            <DialogFooter>
              <Button className="wl-primary-button" onClick={() => onOpenChange(false)}>{t('organization.done')}</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="wl-form-stack">
            {invitationId ? (
              <Field label={t('organization.inviteEmail')} hint={t('organization.resendHint')}>
                <Input value={invitationEmail ?? ''} disabled />
              </Field>
            ) : (
              <Field label={t('organization.inviteEmail')} hint={t('organization.inviteEmailHint')}>
                <Input
                  autoFocus
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={320}
                  placeholder={t('organization.inviteEmailPlaceholder')}
                  required
                  disabled={submitting}
                />
              </Field>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t('common.cancel')}</Button>
              <Button
                className="wl-primary-button"
                type="submit"
                disabled={submitting || (!invitationId && !email.trim())}
              >
                <Mail />{t(submitting ? 'organization.inviteSubmitting' : invitationId ? 'organization.resendSubmit' : 'organization.inviteSubmit')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
