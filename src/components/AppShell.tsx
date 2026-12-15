import React, { useState } from 'react';
import {
  Compass,
  FilePlus2,
  Flame,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Scale,
  Shield,
  ShieldAlert,
  User,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { LOCALE_OPTIONS, type TranslationBundle } from '../i18n/translations';
import type { ActiveIdentityView, LocaleCode, SectionId } from '../types/tgz';
import { TgzLogo } from './TgzLogo';

interface AppShellProps {
  locale: LocaleCode;
  onChangeLocale: (locale: LocaleCode) => void;
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
  activeIdentity: ActiveIdentityView | null;
  t: TranslationBundle;
  children: React.ReactNode;
}

const SECTION_ICONS: Record<SectionId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  map: MapIcon,
  explore: Compass,
  trending: Flame,
  videos: Video,
  photos: ImageIcon,
  categories: LayoutGrid,
  create: FilePlus2,
  'post-detail': MessageSquare,
  comments: MessageSquare,
  identity: UserCheck,
  profile: User,
  privacy: Lock,
  guidelines: Scale,
  admin: ShieldAlert,
};

export const AppShell: React.FC<AppShellProps> = ({
  locale,
  onChangeLocale,
  activeSection,
  onNavigate,
  activeIdentity,
  t,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navGroups: { label: string; items: SectionId[] }[] = [
    {
      label: t.navGroups.discover,
      items: ['home', 'explore', 'trending', 'videos', 'photos', 'categories'],
    },
    {
      label: t.navGroups.participate,
      items: ['create', 'post-detail', 'comments', 'identity'],
    },
    {
      label: t.navGroups.trust,
      items: ['privacy', 'guidelines'],
    },
  ];

  const topQuickLinks: SectionId[] = ['home', 'explore', 'trending', 'create', 'privacy'];

  const handleSelectSection = (section: SectionId) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#07130d] text-[#f4faf6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-[#1f4230] bg-[#07130d] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-[#1f4230]">
          <button
            type="button"
            onClick={() => handleSelectSection('home')}
            className="text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d90416] rounded-md"
            aria-label={t.brandName}
          >
            <TgzLogo />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-6" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1.5">
              <p className="px-3 text-xs font-medium text-[#8fb09d]">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((sectionId) => {
                  const Icon = SECTION_ICONS[sectionId];
                  const isActive = activeSection === sectionId;
                  return (
                    <button
                      key={sectionId}
                      type="button"
                      onClick={() => handleSelectSection(sectionId)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer text-start ${
                        isActive
                          ? 'bg-[#12291d] text-white font-medium'
                          : 'text-[#b5cfc0] hover:text-white hover:bg-[#0c1d14]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-[#8fb09d]'}`} />
                      <span className="truncate">{t.nav[sectionId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Language & Identity Footer inside Sidebar */}
        <div className="p-4 border-t border-[#1f4230] space-y-3">
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#0c1d14] border border-[#1f4230] rounded-lg">
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLocale(opt.code)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  locale === opt.code
                    ? 'bg-[#d90416] text-white'
                    : 'text-[#b5cfc0] hover:text-white'
                }`}
                title={opt.nativeLabel}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleSelectSection('identity')}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#0c1d14] border border-[#1f4230] hover:border-emerald-500/60 text-xs transition-colors cursor-pointer text-start"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Shield className={`w-3.5 h-3.5 shrink-0 ${activeIdentity ? 'text-emerald-400' : 'text-[#8fb09d]'}`} />
              <span className="truncate font-mono text-[#e3f1e9]">
                {activeIdentity ? activeIdentity.pseudonym : t.identity.sidebarNoSession}
              </span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: 3 zones, single line */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#07130d]/95 backdrop-blur-sm border-b border-[#1f4230] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand on mobile / Section title on desktop */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ms-2 text-[#c8ddd1] hover:text-white rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('home')}
              className="lg:hidden cursor-pointer"
              aria-label={t.brandName}
            >
              <TgzLogo />
            </button>
            <span className="hidden lg:inline-block font-display text-base font-semibold text-white whitespace-nowrap shrink-0">
              {t.nav[activeSection]}
            </span>
          </div>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-[#b5cfc0]">
            {topQuickLinks.map((sectionId) => {
              const isActive = activeSection === sectionId;
              return (
                <button
                  key={sectionId}
                  type="button"
                  onClick={() => handleSelectSection(sectionId)}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                    isActive
                      ? 'text-white border-[#d90416]'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {t.nav[sectionId]}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA (Tunisian Flag Red & White) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectSection('create')}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.actions.createPublication}
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
          {children}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[#1f4230] px-4 sm:px-6 lg:px-8 py-6 mb-14 lg:mb-0">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#8fb09d]">
            <span>{t.footer.copyright}</span>
            <span>{t.footer.noFakeData}</span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (Compact 56px height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#07130d]/95 backdrop-blur-sm border-t border-[#1f4230] grid grid-cols-4"
        aria-label="Mobile quick navigation"
      >
        {(['home', 'explore', 'create', 'identity'] as SectionId[]).map((sectionId) => {
          const Icon = SECTION_ICONS[sectionId];
          const isActive = activeSection === sectionId;
          return (
            <button
              key={sectionId}
              type="button"
              onClick={() => handleSelectSection(sectionId)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-[#9ec0ac] hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#e70013]' : ''}`} />
              <span className="truncate max-w-[76px]">{t.nav[sectionId]}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-[#07130d] border-e border-[#1f4230] h-full flex flex-col z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-[#1f4230]">
              <TgzLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#b5cfc0] hover:text-white rounded-lg cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1.5">
                  <p className="px-3 text-xs font-medium text-[#8fb09d]">{group.label}</p>
                  <div className="space-y-0.5">
                    {group.items.map((sectionId) => {
                      const Icon = SECTION_ICONS[sectionId];
                      const isActive = activeSection === sectionId;
                      return (
                        <button
                          key={sectionId}
                          type="button"
                          onClick={() => handleSelectSection(sectionId)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors cursor-pointer text-start ${
                            isActive
                              ? 'bg-[#12291d] text-white font-medium'
                              : 'text-[#b5cfc0] hover:text-white hover:bg-[#0c1d14]'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-[#8fb09d]'}`} />
                          <span className="truncate">{t.nav[sectionId]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-[#1f4230]">
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#0c1d14] border border-[#1f4230] rounded-lg">
                {LOCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onChangeLocale(opt.code)}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      locale === opt.code
                        ? 'bg-[#d90416] text-white'
                        : 'text-[#b5cfc0] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
