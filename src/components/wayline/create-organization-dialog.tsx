import { useRef, useState, type FormEvent } from 'react';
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
import { useWorkbench } from '@/context/workbench-context';
import { userFacingError } from '@/lib/api/user-facing-error';
import { runGlobalTransition } from '@/stores/global-loading-store';

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export function CreateOrganizationDialog({ open, onOpenChange, onCreated }: CreateOrganizationDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const { createOrganization } = useWorkbench();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const organizationName = name.trim();
    if (!organizationName || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    try {
      // Creating switches to the new organization: an app-level change.
      await runGlobalTransition(async () => {
        await createOrganization(organizationName);
        setName('');
        onOpenChange(false);
      });
      onCreated?.();
      toast.success(t('createOrganization.success', { name: organizationName }));
    } catch (error) {
      toast.error(userFacingError(error, t));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wl-dialog-wide">
        <DialogHeader>
          <DialogTitle>{t('createOrganization.title')}</DialogTitle>
          <DialogDescription>{t('createOrganization.description')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="wl-form-stack">
          <Field label={t('createOrganization.name')} hint={t('createOrganization.hint')}>
            <Input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={255}
              placeholder={t('createOrganization.placeholder')}
              required
              disabled={submitting}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t('common.cancel')}</Button>
            <Button className="wl-primary-button" type="submit" disabled={!name.trim() || submitting}>{t(submitting ? 'createOrganization.submitting' : 'createOrganization.submit')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
