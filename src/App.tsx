import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { SectionViews } from './components/SectionViews';
import { LOCALE_OPTIONS, TRANSLATIONS } from './i18n/translations';
import type {
  ActiveIdentityView,
  IdentityAggregateStats,
  LocaleCode,
  SectionId,
} from './types/tgz';

const LOCALE_PREF_KEY = 'tgz_ui_locale_tn';

function getInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(LOCALE_PREF_KEY);
    if (saved === 'en' || saved === 'fr' || saved === 'ar' || saved === 'tn') {
      return saved;
    }
  } catch {
    // Ignore storage restriction in private/embedded contexts
  }
  return 'tn';
}

function getInitialSection(): SectionId {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (window.location.hash === '#admin' || params.get('admin') === '1') {
      return 'admin';
    }
  }
  return 'home';
}

export default function App() {
  const [locale, setLocale] = useState<LocaleCode>(getInitialLocale);
  const [activeSection, setActiveSection] = useState<SectionId>(getInitialSection);
  const [selectedGovernorateSlug, setSelectedGovernorateSlug] = useState<string | null>('tunis');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [activeProfilePseudonym, setActiveProfilePseudonym] = useState<string | null>(null);
  const [profileBackSection, setProfileBackSection] = useState<SectionId>('explore');

  // Anonymous session Bearer token & guest presence token are kept strictly in React memory (never localStorage/sessionStorage).
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [presenceToken, setPresenceToken] = useState<string | null>(null);
  const [activeIdentity, setActiveIdentity] = useState<ActiveIdentityView | null>(null);
  const [identityStats, setIdentityStats] = useState<IdentityAggregateStats>({
    totalIdentities: 0,
    temporaryIdentities: 0,
    persistentIdentities: 0,
    activeSessions: 0,
  });

  const localeMeta = LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0];
  const t = TRANSLATIONS[locale];

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch('/api/identity/stats');
      if (res.ok) {
        const data = (await res.json()) as IdentityAggregateStats;
        setIdentityStats(data);
      }
    } catch {
      // Ignore transient network errors on passive stats refresh
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    document.documentElement.dir = localeMeta.dir;
    document.documentElement.lang = locale === 'tn' ? 'ar-TN' : locale;
    document.title = t.brandName;
    try {
      localStorage.setItem(LOCALE_PREF_KEY, locale);
    } catch {
      // Ignore storage restriction
    }
  }, [locale, localeMeta.dir, t.brandName]);

  const handleNavigate = (section: SectionId) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPost = (postId: string) => {
    setActivePostId(postId);
    handleNavigate('post-detail');
  };

  const handleSelectProfile = (pseudonym: string) => {
    if (activeSection !== 'profile') {
      setProfileBackSection(activeSection);
    }
    setActiveProfilePseudonym(pseudonym);
    handleNavigate('profile');
  };

  const handleBackFromProfile = () => {
    handleNavigate(profileBackSection);
  };

  const handleSessionEstablished = (token: string, identity: ActiveIdentityView) => {
    setSessionToken(token);
    setActiveIdentity(identity);
  };

  const handleSessionCleared = () => {
    setSessionToken(null);
    setActiveIdentity(null);
  };

  return (
    <div dir={localeMeta.dir} className="min-h-screen bg-[#07130d] text-[#f4faf6]">
      <AppShell
        locale={locale}
        onChangeLocale={setLocale}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        activeIdentity={activeIdentity}
        t={t}
      >
        <SectionViews
          section={activeSection}
          locale={locale}
          t={t}
          selectedGovernorateSlug={selectedGovernorateSlug}
          selectedCategorySlug={selectedCategorySlug}
          activePostId={activePostId}
          activeProfilePseudonym={activeProfilePseudonym}
          onSelectGovernorate={setSelectedGovernorateSlug}
          onSelectCategory={setSelectedCategorySlug}
          onSelectPost={handleSelectPost}
          onSelectProfile={handleSelectProfile}
          onBackFromProfile={handleBackFromProfile}
          onNavigate={handleNavigate}
          activeIdentity={activeIdentity}
          sessionToken={sessionToken}
          presenceToken={presenceToken}
          onPresenceTokenIssued={setPresenceToken}
          identityStats={identityStats}
          onSessionEstablished={handleSessionEstablished}
          onSessionCleared={handleSessionCleared}
          onRefreshStats={refreshStats}
        />
      </AppShell>
    </div>
  );
}
