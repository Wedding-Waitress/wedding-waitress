import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, CreditCard, Tag, LayoutDashboard, LogOut, Menu, RotateCcw, ShieldCheck, Users, X, type LucideIcon } from 'lucide-react';
import { Navigate, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useDashboardSession } from '@/hooks/useDashboardSession';
import { ProfileAvatar } from '@/components/Account/ProfileAvatar';
import { SeoHead } from '@/components/SEO/SeoHead';
import { clearAllCaches } from '@/lib/cacheRegistry';
import { AdminOverviewPage, AdminCustomersPage, AdminSubscriptionsPaymentsPage, AdminPromotionsPage, AdminAccountLifecyclePage } from '@/components/Admin/AdminCentrePages';
import logoImage from '@/assets/wedding-waitress-full-logo.png';
import styles from './Admin.module.css';
const loadOperations = () => import('@/components/Admin/AdminOperationsPages');
const warmOperations = () => { void loadOperations().catch(() => {}); };
const AdminSupportPage = lazy(() => loadOperations().then(m => ({ default: m.AdminSupportPage })));
const AdminMessagesCreditsPage = lazy(() => loadOperations().then(m => ({ default: m.AdminMessagesCreditsPage })));
const AdminSystemHealthPage = lazy(() => loadOperations().then(m => ({ default: m.AdminSystemHealthPage })));
const AdminActivityPage = lazy(() => loadOperations().then(m => ({ default: m.AdminActivityPage })));
const AdminCustomerAccountPreview = lazy(() => import('@/components/Admin/AdminCustomerAccountPreview').then(m => ({ default: m.AdminCustomerAccountPreview })));

export type AdminSection = 'overview' | 'customers' | 'subscriptions-payments' | 'promotions-codes' | 'account-lifecycle' | 'support' | 'messages-credits' | 'system-health' | 'admin-activity';
type Item = { id: AdminSection; label: string; description: string; icon: LucideIcon };
const groups: Array<{ label: string; items: Item[] }> = [
  { label: 'Management', items: [
    { id: 'overview', label: 'Overview', description: 'Operational health and recent activity', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers', description: 'Customer records, access and activity', icon: Users },
    { id: 'subscriptions-payments', label: 'Subscriptions & Payments', description: 'Plans, purchases and payment status', icon: CreditCard },
    { id: 'promotions-codes', label: 'Promotions & Codes', description: 'Create and manage promotional campaigns and discount codes', icon: Tag },
  ] },
  { label: 'Account Control', items: [
    { id: 'account-lifecycle', label: 'Account Lifecycle', description: 'Closures, recovery and permanent deletion', icon: RotateCcw },
  ] },
  { label: 'Operations', items: [
    { id: 'support', label: 'Support', description: 'Customer enquiries and status', icon: Users },
    { id: 'messages-credits', label: 'Messages & Credits', description: 'Delivery records and communication allowances', icon: CreditCard },
    { id: 'system-health', label: 'System Health', description: 'Queues and integration configuration', icon: ShieldCheck },
    { id: 'admin-activity', label: 'Admin Activity', description: 'Recorded owner and lifecycle actions', icon: RotateCcw },
  ] },
];
const items = groups.flatMap((group) => group.items);
const operationsSections = new Set(groups.find(group => group.label === 'Operations')?.items.map(item => item.id));
const valid = new Set(items.map((item) => item.id));
const legacy: Record<string, AdminSection> = {
  users: 'customers', venues: 'customers', subscriptions: 'subscriptions-payments', payments: 'subscriptions-payments',
  'closed-accounts': 'account-lifecycle', invitations: 'overview', settings: 'overview', notifications: 'overview', logs: 'overview',
  'feature-flags': 'overview', maintenance: 'overview', 'data-tools': 'overview',
  events: 'customers',
};
const content: Record<AdminSection, React.ReactNode> = {
  overview: <AdminOverviewPage />, customers: <AdminCustomersPage />,
  'subscriptions-payments': <AdminSubscriptionsPaymentsPage />,
  'promotions-codes': <AdminPromotionsPage />,
  'account-lifecycle': <AdminAccountLifecyclePage />,
  support: <AdminSupportPage />, 'messages-credits': <AdminMessagesCreditsPage />,
  'system-health': <AdminSystemHealthPage />, 'admin-activity': <AdminActivityPage />,
};

export const Admin: React.FC = () => {
  const { section } = useParams<{ section?: string }>();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session, loading: authLoading } = useDashboardSession();
  const { isAdmin, loading: adminLoading, error: adminError, retry: retryAdmin } = useIsAdmin();
  const { profile } = useProfile();
  const [grantValid, setGrantValid] = useState(false);
  const [grantChecked, setGrantChecked] = useState(false);
  const [grantUser, setGrantUser] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [grantError, setGrantError] = useState('');
  const [grantAttempt, setGrantAttempt] = useState(0);
  const [openedUser, setOpenedUser] = useState<string | null>(null);

  useEffect(() => {
    const expire = () => setGrantValid(false);
    window.addEventListener('ww-admin-verification-expired', expire);
    return () => window.removeEventListener('ww-admin-verification-expired', expire);
  }, []);
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    setGrantChecked(false);
    setGrantError('');
    const revoke = () => {
      sessionStorage.removeItem('ww_admin_grant'); sessionStorage.removeItem('ww_admin_grant_sig');
      clearAllCaches(); setGrantValid(false);
    };
    const check = async () => {
      try {
        const grant = sessionStorage.getItem('ww_admin_grant');
        if (!session || !grant || !sessionStorage.getItem('ww_admin_grant_sig')) { revoke(); return; }
        let parsed: { user_id?: string; exp?: number };
        try { parsed = JSON.parse(atob(grant)); } catch { revoke(); return; }
        const expiresAt = Number(parsed.exp);
        if (parsed.user_id !== session.user.id || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) { revoke(); return; }
        // Expiry remains enforced even if the server check is temporarily unavailable.
        timer = window.setTimeout(revoke, Math.max(0, expiresAt - Date.now()));
        const { data, error } = await supabase.rpc('admin_require_verified_session' as never);
        if (cancelled) return;
        if (expiresAt <= Date.now()) { revoke(); return; }
        if (error) {
          if (error.code === '42501') { revoke(); return; }
          throw error;
        }
        if (data === false) { revoke(); return; }
        if (data !== true) throw new Error('Unconfirmed verification response');
        setGrantUser(session.user.id); setGrantValid(true);
      } catch {
        if (!cancelled) setGrantError('Administrator verification is temporarily unavailable. Your form has been kept. Please try again.');
      } finally {
        if (!cancelled) setGrantChecked(true);
      }
    };
    void check();
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, [session?.user.id, session?.access_token, grantAttempt]);
  useEffect(() => {
    if (adminLoading || authLoading || !grantChecked) return;
    if (!session || (!grantValid && !grantError) || (!isAdmin && !adminError)) {
      clearAllCaches(); navigate('/dashboard', { replace: true });
    } else if (isAdmin && grantValid && !grantError && !adminError) setOpenedUser(session.user.id);
  }, [session?.user.id, adminLoading, authLoading, grantChecked, grantValid, grantError, adminError, isAdmin, navigate]);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', close); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', close); document.body.style.overflow = ''; };
  }, [mobileOpen]);
  const active = (section && valid.has(section as AdminSection) ? section : 'overview') as AdminSection;
  const definition = items.find((item) => item.id === active)!;
  const name = useMemo(() => [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Administrator', [profile]);
  if (location.pathname === '/admin') { const oldTab = params.get('tab'); return <Navigate to={`/admin/${oldTab ? legacy[oldTab] || 'overview' : 'overview'}`} replace />; }
  if (section === 'events') return <Navigate to="/admin/customers#customer-events" replace />;
  if (section && legacy[section]) return <Navigate to={`/admin/${legacy[section]}`} replace />;
  if (section && !valid.has(section as AdminSection)) return <Navigate to="/admin/overview" replace />;
  const checking = adminLoading || authLoading || !grantChecked;
  const accessError = grantError || adminError;
  const currentGrant = grantValid && grantUser === session?.user.id;
  const retainingPage = !!session && openedUser === session.user.id && currentGrant;
  const retryAccess = () => { retryAdmin?.(); setGrantAttempt(value => value + 1); };
  if (!retainingPage && accessError) return <div role="alert"><p>{accessError}</p><button onClick={retryAccess}>Try administrator verification again</button></div>;
  if (!retainingPage && checking) return <div className={`${styles.loading} ww-application-background`} role="status"><span />Opening Admin Centre…</div>;
  if (!session || (!retainingPage && (!isAdmin || !currentGrant))) return null;

  const signOut = async () => { sessionStorage.removeItem('ww_admin_grant'); sessionStorage.removeItem('ww_admin_grant_sig'); clearAllCaches(); await supabase.auth.signOut(); navigate('/', { replace: true }); };
  const sidebar = <div className={styles.sidebarInner}>
    <div className={styles.brand}><img src={logoImage} alt="Wedding Waitress" /><span>Admin Centre</span></div>
    <div className={styles.adminCard}><ProfileAvatar profile={profile} className={styles.avatar} /><div><strong>{name}</strong><span>{profile?.email || 'Authorised administrator'}</span><em><ShieldCheck />Owner Administrator · Verified</em></div></div>
    <nav className={styles.navigation} aria-label="Admin Centre navigation">{groups.map((group) => <section key={group.label}>{group.items.map((item) => { const Icon = item.icon; return <NavLink key={item.id} to={`/admin/${item.id}`} onClick={() => setMobileOpen(false)} onPointerEnter={operationsSections.has(item.id) ? warmOperations : undefined} onPointerDown={operationsSections.has(item.id) ? warmOperations : undefined} onFocus={operationsSections.has(item.id) ? warmOperations : undefined} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}><Icon /><span>{item.label}</span></NavLink>; })}</section>)}</nav>
    <div className={styles.actions}><NavLink to="/dashboard" className={styles.back}><ArrowLeft />Back to Wedding Waitress</NavLink><button type="button" className={styles.logout} onClick={() => void signOut()}><LogOut />Log Out</button></div>
  </div>;
  return <div className={`${styles.adminCentre} ww-application-background`} data-admin-shell>
    <SeoHead title={`${definition.label} | Admin Centre | Wedding Waitress`} description="Wedding Waitress administration." noIndex />
    <aside className={`${styles.desktop} ww-sidebar-background`}>{sidebar}</aside>
    <button type="button" className={styles.mobileTrigger} onClick={() => setMobileOpen(true)} aria-expanded={mobileOpen} aria-controls="admin-mobile-nav"><Menu />Admin Centre</button>
    {mobileOpen && <div className={styles.mobileLayer}><button type="button" className={styles.backdrop} onClick={() => setMobileOpen(false)} aria-label="Close Admin Centre navigation" /><aside id="admin-mobile-nav" className={`${styles.drawer} ww-sidebar-background`} role="dialog" aria-modal="true" aria-label="Admin Centre navigation"><button type="button" className={styles.close} onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X /></button>{sidebar}</aside></div>}
    <main className={styles.main}>{accessError && <div role="alert"><p>{accessError}</p><button onClick={retryAccess}>Try administrator verification again</button></div>}{checking && <p role="status">Checking administrator access…</p>}<header className={styles.pageHeader}><h1>{definition.label}</h1><p>{definition.description}</p></header><div className={styles.content} {...(checking || accessError || !isAdmin || !currentGrant ? { inert: '' } : {})}><Suspense fallback={<p role="status">Loading {definition.label}…</p>}>{active==='customers'&&params.get('preview')?<AdminCustomerAccountPreview key={params.get('preview')} customerId={params.get('preview')!}/>:content[active]}</Suspense></div></main>
  </div>;
};
export default Admin;
