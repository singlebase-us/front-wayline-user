import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, PencilLine } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/wayline/field';
import { PageHeading } from '@/components/wayline/page-heading';
import { useWorkbench } from '@/context/workbench-context';
import { objectContentUrl } from '@/lib/api/config';
import { userFacingError } from '@/lib/api/user-facing-error';
import { ApiError } from '@/lib/api/errors';

export default function ProfileSettingsPage() {
  const { t } = useTranslation();
  const { user, updateProfile } = useWorkbench();
  const [displayName, setDisplayName] = useState(user?.displayName ?? user?.username ?? '');
  const [phone, setPhone] = useState(user?.contactInfo.phone ?? '');
  const [telegram, setTelegram] = useState(user?.contactInfo.telegram ?? '');
  const [whatsapp, setWhatsapp] = useState(user?.contactInfo.whatsapp ?? '');
  const [avatar, setAvatar] = useState(objectContentUrl(user?.avatarUri) ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await updateProfile(displayName, { ...(phone && { phone }), ...(telegram && { telegram }), ...(whatsapp && { whatsapp }) }, avatarFile);
      setAvatarFile(null);
      toast.success(t('profile.saved'));
    } catch (error) {
      toast.error(error instanceof ApiError && error.status === 404
        ? t('profile.updateUnavailable')
        : userFacingError(error, t));
    }
  };
  const chooseAvatar = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { toast.error(t('profile.avatarTooLarge')); return; } setAvatarFile(file); setAvatar(URL.createObjectURL(file)); };

  return (
    <div className="wl-page wl-settings-page">
      <PageHeading eyebrow={t('profile.eyebrow')} title={t('profile.title')} description={t('profile.description')} />
      <form onSubmit={save} className="wl-settings-grid">
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('profile.identity')}</h2><p>{t('profile.identityDescription')}</p></div><PencilLine /></div><div className="wl-profile-photo"><span className="wl-profile-photo__image">{avatar ? <img src={avatar} alt={t('profile.avatarAlt')} /> : displayName.slice(0, 2).toUpperCase()}</span><label className="wl-upload-button"><Camera />{t('profile.chooseAvatar')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} /></label><small>{t('profile.avatarHint')}</small></div><div className="wl-form-grid"><Field label={t('profile.displayName')} hint={t('profile.displayNameHint')}><Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={64} required autoComplete="name" /></Field><Field label={t('profile.email')}><Input value={user?.email ?? ''} disabled /></Field></div></section>
        <section className="wl-settings-card"><div className="wl-settings-card__heading"><div><h2>{t('profile.contact')}</h2><p>{t('profile.contactDescription')}</p></div></div><div className="wl-form-grid"><Field label={t('profile.phone')} hint={t('profile.phoneHint')}><Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+8613800138000" /></Field><Field label="Telegram"><Input value={telegram} onChange={(event) => setTelegram(event.target.value)} placeholder="@username" /></Field><Field label="WhatsApp"><Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="+8613800138000" /></Field></div></section>
        <div className="wl-settings-actions"><span>{t('profile.mockSave')}</span><Button className="wl-primary-button" type="submit">{t('profile.submit')}</Button></div>
      </form>
    </div>
  );
}

