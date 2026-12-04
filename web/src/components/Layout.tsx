import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, StoreConfig } from '../lib/api';
import {
  computeSunsetPhase,
  PakistanSunsetStage,
  SunsetPhaseInfo,
  useSunsetScroll,
} from './PakistanSunsetStage';

export const StoreContext = React.createContext<StoreConfig>({
  storeName: 'Pak-Tel eSIM',
  currency: 'PKR',
  paymentProvider: 'DPAY',
  supportWhatsapp: '923259717066',
  storeNotice:
    "Welcome to Pak-tel.com 📱 PTA Blocked Phone? Need mobile data? 🌐 Contact us and stay connected! 🚀 📲 Pak-tel | Pakistan's Cheapest Data eSIM Provider 🇵🇰📶",
  compatibilityBrands: 10,
});

export const SunsetContext = React.createContext<SunsetPhaseInfo>(computeSunsetPhase(0.04));

export function Layout({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [config, setConfig] = useState<StoreConfig>({
    storeName: 'Pak-Tel eSIM',
    currency: 'PKR',
    paymentProvider: 'DPAY',
    supportWhatsapp: '923259717066',
    storeNotice:
      "Welcome to Pak-tel.com 📱 PTA Blocked Phone? Need mobile data? 🌐 Contact us and stay connected! 🚀 📲 Pak-tel | Pakistan's Cheapest Data eSIM Provider 🇵🇰📶",
    compatibilityBrands: 10,
  });
  const location = useLocation();
  const sunsetPhase = useSunsetScroll();

  useEffect(() => {
    api
      .getStoreConfig()
      .then(setConfig)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const isMyEsim = location.pathname.startsWith('/my-esim');
  const waHref = `https://wa.me/${config.supportWhatsapp}?text=${encodeURIComponent(
    'Hi Pak-Tel, I have a question about eSIM data plans.',
  )}`;

  return (
    <StoreContext.Provider value={config}>
      <SunsetContext.Provider value={sunsetPhase}>
        <div className="relative min-h-screen flex flex-col text-white">
          {/* Continuous Scroll-Driven Pakistani Sunset Stage */}
          <PakistanSunsetStage phase={sunsetPhase} />

          {/* Fixed Smoked Sunset-Glass Header */}
          <header className={`pt-header ${scrolled ? 'is-scrolled' : ''}`}>
            <div className="pt-container flex items-center justify-between gap-4 min-h-[84px]">
              <Link
                to="/"
                className="inline-flex items-center gap-3 shrink-0"
                aria-label="Pak-Tel Home"
              >
                <img
                  src="/ptlogo.png"
                  alt="Pak-Tel eSIM"
                  className="h-[56px] md:h-[62px] w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
                />
              </Link>

              <nav className="hidden lg:flex items-center gap-7 ml-auto text-[13px] font-semibold text-[#fff5e6]/80">
                <a href="/#plans" className="hover:text-[#ffb347] transition-colors">
                  Plans
                </a>
                <a href="/#how" className="hover:text-[#ffb347] transition-colors">
                  How it works
                </a>
                <a href="/#why" className="hover:text-[#ffb347] transition-colors">
                  Why Pak-Tel
                </a>
                <a href="/#compatibility" className="hover:text-[#ffb347] transition-colors">
                  Compatibility
                </a>
                <a href="/#faq" className="hover:text-[#ffb347] transition-colors">
                  FAQ
                </a>
              </nav>

              <div className="hidden sm:flex items-center gap-3.5 ml-3">
                {/* Live Scroll-Synced Pakistan Sunset Badge */}
                <div
                  title={`${sunsetPhase.landmark} • Solar altitude ${sunsetPhase.elevationDeg}°`}
                  className="hidden xl:inline-flex items-center gap-2 rounded-full border border-[#ffb347]/30 bg-white/[0.06] px-3 py-1.5 font-mono-pt text-[10px] tracking-[0.04em] uppercase text-[#ffe7c2]"
                >
                  <span className={sunsetPhase.phaseIndex >= 3 ? 'pt-live-dot' : 'pt-sun-dot'} />
                  <span>
                    {sunsetPhase.city} · {sunsetPhase.phaseLabel} · {sunsetPhase.pktTime}
                  </span>
                </div>

                {isMyEsim ? (
                  <Link to="/#plans" className="pt-btn pt-btn--ghost-light pt-btn--small">
                    Browse Data Plans ↗
                  </Link>
                ) : (
                  <Link to="/my-esim" className="pt-btn pt-btn--ghost-light pt-btn--small">
                    eSIM Top-up ↗
                  </Link>
                )}

                <a href="/#plans" className="pt-btn pt-btn--lime pt-btn--small">
                  Shop Plans ↗
                </a>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#ffb347]/35 text-[#ffe6be]"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? '✕' : '☰'}
              </button>
            </div>

            {/* Live Sunset Horizon Scroll Progress Bar */}
            <div className="h-[2px] w-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full transition-[width] duration-150 ease-out"
                style={{
                  width: `${Math.max(4, Math.round(sunsetPhase.progress * 100))}%`,
                  background:
                    'linear-gradient(90deg, #ffd27d 0%, #ff9340 42%, #d94854 74%, #19c37d 100%)',
                }}
              />
            </div>

            {mobileMenuOpen && (
              <div className="sm:hidden border-t border-[#ffb347]/20 bg-[#0b1020]/95 backdrop-blur-xl px-6 py-5 space-y-3 text-sm">
                <div className="flex items-center justify-between pb-2 border-b border-white/10 font-mono-pt text-[10px] uppercase text-[#ffd27d]">
                  <span>
                    {sunsetPhase.city} · {sunsetPhase.phaseLabel}
                  </span>
                  <span>{sunsetPhase.pktTime}</span>
                </div>
                <a href="/#plans" className="block py-2 text-white/90 hover:text-[#ffb347]">
                  Plans
                </a>
                <a href="/#how" className="block py-2 text-white/90 hover:text-[#ffb347]">
                  How it works
                </a>
                <a href="/#why" className="block py-2 text-white/90 hover:text-[#ffb347]">
                  Why Pak-Tel
                </a>
                <a href="/#compatibility" className="block py-2 text-white/90 hover:text-[#ffb347]">
                  Compatibility
                </a>
                <a href="/#faq" className="block py-2 text-white/90 hover:text-[#ffb347]">
                  FAQ
                </a>
                <div className="pt-2 flex flex-col gap-2.5">
                  <Link to="/my-esim" className="pt-btn pt-btn--ghost-light w-full">
                    eSIM Top-up / Check Balance ↗
                  </Link>
                  <a href="/#plans" className="pt-btn pt-btn--lime w-full">
                    Shop Data Plans ↗
                  </a>
                </div>
              </div>
            )}
          </header>

          <main className="relative z-10 flex-1">{children}</main>

          {/* Starlit Pakistani Night Footer */}
          <footer className="relative z-10 bg-[#060b16]/90 backdrop-blur-2xl text-white border-t border-[#ffb347]/20">
            <div className="pt-container py-16">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
                <div className="md:col-span-5 space-y-4">
                  <img
                    src="/ptlogo.png"
                    alt="Pak-Tel eSIM"
                    className="h-[62px] w-auto object-contain"
                  />
                  <p className="text-sm text-[#fff3e0]/70 max-w-sm leading-relaxed">
                    Digital 5G/4G/LTE eSIM connectivity across Pakistan — from Islamabad &amp;
                    Lahore to Karachi, Multan, Peshawar, and the Karakoram North. Pay securely in
                    PKR and receive your QR code straight in your email.
                  </p>
                  <div className="inline-flex items-center gap-2 font-mono-pt text-[11px] uppercase tracking-wider text-[#19c37d]">
                    <span className="pt-live-dot" />
                    Instant Automated Mailjet QR Delivery
                  </div>
                </div>

                <div className="md:col-span-3 space-y-2.5 text-sm">
                  <p className="font-mono-pt text-[10px] uppercase tracking-[0.14em] text-[#ffb347]/80 mb-3">
                    Explore
                  </p>
                  <a href="/#plans" className="block text-white/75 hover:text-[#ffb347]">
                    Data Plans
                  </a>
                  <Link to="/my-esim" className="block text-white/75 hover:text-[#ffb347]">
                    ICCID Balance &amp; Top-up
                  </Link>
                  <a href="/#compatibility" className="block text-white/75 hover:text-[#ffb347]">
                    Phone Compatibility
                  </a>
                  <a href="/#how" className="block text-white/75 hover:text-[#ffb347]">
                    How Activation Works
                  </a>
                  <a href="/#faq" className="block text-white/75 hover:text-[#ffb347]">
                    FAQ
                  </a>
                </div>

                <div className="md:col-span-4 space-y-3 text-sm">
                  <p className="font-mono-pt text-[10px] uppercase tracking-[0.14em] text-[#ffb347]/80 mb-3">
                    PKR Checkout &amp; Support
                  </p>
                  <p className="text-white/70 text-xs leading-relaxed">
                    Pay in PKR via DPay (Easypaisa, JazzCash, Raast, or Bank Card). Once payment
                    succeeds, your eSIM QR code &amp; one-tap install link are sent immediately to
                    your email.
                  </p>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="pt-btn pt-btn--ghost-light pt-btn--small mt-2"
                  >
                    24/7 WhatsApp Support ↗
                  </a>
                </div>
              </div>

              <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50 font-mono-pt">
                <span>
                  © {new Date().getFullYear()} Pak-Tel Digital Data eSIM · Crafted for Pakistan
                </span>
                <span>Golden Hour to Starlight • 24/7 PKR Connectivity</span>
              </div>
            </div>
          </footer>

          {/* Floating WhatsApp Support Button */}
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#0b1120]/90 backdrop-blur-xl text-[#fff6e6] border border-[#19c37d]/55 px-4 py-3 text-xs font-bold shadow-2xl hover:bg-[#19c37d] hover:text-[#06140e] transition-colors"
          >
            <span className="pt-live-dot" />
            WhatsApp Support
          </a>
        </div>
      </SunsetContext.Provider>
    </StoreContext.Provider>
  );
}
