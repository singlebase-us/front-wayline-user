import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Building2, ChevronDown, CircleHelp, FileStack, LayoutDashboard, LogOut, Menu, Settings, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CreateOrganizationDialog } from '@/components/wayline/create-organization-dialog';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';
import { Button } from '@/components/ui/button';
import { useWorkbench } from '@/context/workbench-context';
import { cn } from '@/lib/utils';
import { runGlobalTransition } from '@/stores/global-loading-store';
import { objectContentUrl } from '@/lib/api/config';

const navItems = [
  { to: '/', labelKey: 'nav.overview', icon: LayoutDashboard, end: true },
  { to: '/requests', labelKey: 'nav.requests', icon: FileStack, end: false },
  { to: '/settings/organization', labelKey: 'nav.organization', icon: Settings, end: false },
  { to: '/faq', labelKey: 'nav.faq', icon: CircleHelp, end: false },
];

const previewEnabled = import.meta.env.DEV && import.meta.env.VITE_UI_PREVIEW === 'true';
const createOrganizationOption = '__create_organization__';

export default function AppShell() {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOrganizationOpen, setCreateOrganizationOpen] = useState(false);
  const { currentOrganization, organizations, selectOrganization, user, signOut } = useWorkbench();
  const avatarUrl = objectContentUrl(user?.avatarUri);
  const navigate = useNavigate();
  const main = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  // The main card scrolls on its own (desktop), so a new page must start at its top.
  useEffect(() => { main.current?.scrollTo(0, 0); window.scrollTo(0, 0); }, [pathname]);
  const logout = () => runGlobalTransition(async () => { await signOut(); navigate('/sign-in'); });

  return (
    <div className="wl-app-shell">
      <header className="wl-workspace-bar">
        <div className="wl-workspace-bar__start">
          <Button className="wl-menu-button" variant="ghost" size="icon" onClick={() => setMobileOpen(true)} aria-label={t('nav.open')}><Menu /></Button>
          <Brand />
        </div>
        <div className="wl-workspace-bar__end">
          {previewEnabled && <span className="wl-workspace-bar__preview">{t('preview.label')}</span>}
          <LanguageSwitcher onBrand />
        </div>
      </header>
      <aside className={cn('wl-sidebar', mobileOpen && 'is-open')}>
        <div className="wl-sidebar__top"><Button className="wl-mobile-close" variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label={t('nav.close')}><X /></Button></div>
        <div className="wl-org-switcher">
          <Building2 aria-hidden="true" />
          <label><span>{t('nav.currentOrganization')}</span><select value={currentOrganization?.id ?? ''} onChange={(event) => { const value = event.target.value; if (value === createOrganizationOption) setCreateOrganizationOpen(true); else if (value !== currentOrganization?.id) void runGlobalTransition(() => selectOrganization(value)); }}>{organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}<option value={createOrganizationOption}>{t('nav.newOrganization')}</option></select></label>
          <ChevronDown aria-hidden="true" />
        </div>
        <nav className="wl-primary-nav" aria-label={t('nav.main')}>
          <div className="wl-nav-label">{t('nav.workspace')}</div>
          {navItems.map(({ to, labelKey, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => cn('wl-nav-item', isActive && 'is-active')}>
              <Icon aria-hidden="true" /><span>{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="wl-sidebar__footer">
          {/* The avatar is the way into the profile; it has no separate nav item. */}
          <NavLink to="/settings/profile" onClick={() => setMobileOpen(false)} className={({ isActive }) => cn('wl-user-chip', isActive && 'is-active')} aria-label={`${t('nav.profile')}: ${user?.displayName ?? ''}`} title={t('nav.profile')}>
            <span className="wl-avatar">{avatarUrl ? <img src={avatarUrl} alt="" /> : user?.displayName.slice(0, 2).toUpperCase()}</span><span><strong>{user?.displayName}</strong><small>{user?.email}</small></span>
          </NavLink>
          <Button variant="ghost" size="icon" onClick={() => void logout()} aria-label={t('nav.signOut')}><LogOut /></Button>
        </div>
      </aside>
      {mobileOpen && <button className="wl-sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-label={t('nav.closeBackdrop')} />}
      <div className="wl-main" ref={main}>
        <main className="wl-content"><Outlet /></main>
        <footer className="wl-footer"><span>© 2026 Wayline</span></footer>
      </div>
      <CreateOrganizationDialog open={createOrganizationOpen} onOpenChange={setCreateOrganizationOpen} onCreated={() => setMobileOpen(false)} />
    </div>
  );
}

