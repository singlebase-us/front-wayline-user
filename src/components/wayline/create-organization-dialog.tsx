import { useState, type FormEvent } from 'react';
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

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export function CreateOrganizationDialog({ open, onOpenChange, onCreated }: CreateOrganizationDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const { createOrganization } = useWorkbench();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const organizationName = name.trim();
    if (!organizationName) return;

    try {
      await createOrganization(organizationName);
      setName('');
      onOpenChange(false);
      onCreated?.();
      toast.success(t('createOrganization.success', { name: organizationName }));
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wl-dialog-wide">
        <DialogHeader>
          <div className="wl-eyebrow">{t('createOrganization.eyebrow')}</div>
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
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button className="wl-primary-button" type="submit" disabled={!name.trim()}>{t('createOrganization.submit')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
