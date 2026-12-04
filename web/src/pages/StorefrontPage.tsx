import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckoutModal } from '../components/CheckoutModal';
import { StoreContext, SunsetContext } from '../components/Layout';
import { PakistanOrnamentDivider } from '../components/PakistanSunsetStage';
import { api, Bundle, CompatibleDevice, formatPkr } from '../lib/api';

const BRANDS = [
  { name: 'Apple', glyph: 'A' },
  { name: 'Samsung', glyph: 'S' },
  { name: 'Google', glyph: 'G' },
  { name: 'Xiaomi', glyph: 'Mi' },
  { name: 'Huawei', glyph: 'H' },
  { name: 'Motorola', glyph: 'M' },
  { name: 'OnePlus', glyph: '1+' },
  { name: 'Oppo', glyph: 'O' },
  { name: 'Sony', glyph: 'X' },
  { name: 'Honor', glyph: 'Hn' },
];

const PK_CITIES = [
  'Islamabad',
  'Lahore',
  'Karachi',
  'Rawalpindi',
  'Peshawar',
  'Multan',
  'Faisalabad',
  'Hunza & Skardu',
];

const FAQS = [
  {
    q: 'What is an eSIM and how does it work in Pakistan?',
    a: 'An eSIM is a digital SIM built directly into your smartphone. Instead of visiting a franchise or inserting a plastic SIM card, you simply scan a QR code to connect to fast 5G/4G/LTE mobile data across Pakistan — including PTA-restricted devices that need reliable mobile data.',
  },
  {
    q: 'How do I buy a Pak-Tel plan?',
    a: 'Pick any plan above, tap "Get this plan ↗", enter your email address, and complete payment in PKR via DPay (Easypaisa, JazzCash, Raast, or bank card). No user account creation is required — your eSIM QR code is delivered automatically to your email as soon as payment succeeds.',
  },
  {
    q: 'How quickly will I receive my eSIM?',
    a: 'Immediately after payment confirmation! Once DPay confirms payment.succeeded, our system provisions your eSIM and delivers the QR code and one-tap install link straight to your email via Mailjet (and right on your order receipt page).',
  },
  {
    q: 'Do Pak-Tel plans include calls and SMS?',
    a: 'These are data-only eSIM plans. Voice and SMS are not included unless explicitly stated on a plan. You can keep your regular Pakistani SIM active for calls while using WhatsApp, FaceTime, maps, and streaming over Pak-Tel high-speed data.',
  },
  {
    q: 'How do I activate my eSIM?',
    a: 'On a compatible unlocked phone, open Settings → Mobile Data (or Connections → SIM Manager), choose Add eSIM, and scan the QR code sent to your email. Set Pak-Tel as your mobile data line and enable Data Roaming if prompted.',
  },
  {
    q: 'Can I reload my eSIM without scanning a new QR code?',
    a: 'Yes! Plans marked "Reloadable" can be topped up anytime from our eSIM Top-up page using your 19–20 digit ICCID.',
  },
  {
    q: 'Will it work on my phone?',
    a: 'Use the Compatibility Checker above to search your model across 10 major brands, or message us on WhatsApp before ordering if you would like our team in Pakistan to verify your exact variant.',
  },
];

type DataFilter = 'all' | 'under1' | '1to5' | '5to10' | 'over10';
type SortMode = 'recommended' | 'price_asc' | 'price_desc' | 'data_asc' | 'data_desc';

export function StorefrontPage() {
  const storeConfig = useContext(StoreContext);
  const sunsetPhase = useContext(SunsetContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataFilter, setDataFilter] = useState<DataFilter>('all');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [selectedBundle, setSelectedBundle] = useState<Bundle | null>(null);

  // Compatibility checker state
  const [deviceQuery, setDeviceQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [deviceResults, setDeviceResults] = useState<CompatibleDevice[] | null>(null);
  const [checkedLabel, setCheckedLabel] = useState<string>('');

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const paymentCancelled = searchParams.get('payment') === 'cancelled';

  useEffect(() => {
    setLoading(true);
    api
      .getBundles()
      .then((rows) => setBundles(rows))
      .catch(() => setBundles([]))
      .finally(() => setLoading(false));
  }, []);

  const countries = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of bundles) {
      map.set(b.countryCode, b.countryName);
    }
    return Array.from(map.entries());
  }, [bundles]);

  const filteredBundles = useMemo(() => {
    let list = [...bundles];
    if (countryFilter !== 'ALL') {
      list = list.filter((b) => b.countryCode === countryFilter);
    }
    if (dataFilter === 'under1') {
      list = list.filter((b) => !b.unlimited && b.dataMb < 1024);
    } else if (dataFilter === '1to5') {
      list = list.filter((b) => !b.unlimited && b.dataMb >= 1024 && b.dataMb <= 5120);
    } else if (dataFilter === '5to10') {
      list = list.filter((b) => !b.unlimited && b.dataMb > 5120 && b.dataMb <= 10240);
    } else if (dataFilter === 'over10') {
      list = list.filter((b) => b.unlimited || b.dataMb > 10240);
    }

    if (sortMode === 'price_asc') {
      list.sort((a, b) => a.pricePkr - b.pricePkr);
    } else if (sortMode === 'price_desc') {
      list.sort((a, b) => b.pricePkr - a.pricePkr);
    } else if (sortMode === 'data_asc') {
      list.sort((a, b) => a.dataMb - b.dataMb);
    } else if (sortMode === 'data_desc') {
      list.sort((a, b) => b.dataMb - a.dataMb);
    } else {
      list.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return list;
  }, [bundles, countryFilter, dataFilter, sortMode]);

  async function handleDeviceSearch(e?: React.FormEvent, brandOverride?: string) {
    if (e) e.preventDefault();
    const b = brandOverride !== undefined ? brandOverride : selectedBrand;
    const q = brandOverride !== undefined ? '' : deviceQuery.trim();
    if (!b && !q) {
      setDeviceResults(null);
      setCheckedLabel('');
      return;
    }
    try {
      const res = await api.searchDevices(q || undefined, b || undefined);
      setDeviceResults(res.devices);
      setCheckedLabel(b || q);
    } catch {
      setDeviceResults([]);
      setCheckedLabel(b || q);
    }
  }

  const tickerText =
    storeConfig.storeNotice ||
    "Welcome to Pak-tel.com 📱 PTA Blocked Phone? Need mobile data? 🌐 Contact us and stay connected! 🚀 📲 Pak-tel | Pakistan's Cheapest Data eSIM Provider 🇵🇰📶";

  const waSupportUrl = `https://wa.me/${storeConfig.supportWhatsapp}?text=${encodeURIComponent(
    'Hi Pak-Tel, can you check my phone for eSIM support?',
  )}`;

  return (
    <div>
      {/* Scrolling Pakistani Sunset Updates Ticker */}
      <div className="pt-ticker">
        <div className="pt-ticker-label">
          <span className="w-2 h-2 rounded-full bg-[#140d06]" />
          Pak-Tel / PK Live
        </div>
        <div className="flex-1 overflow-hidden flex items-center">
          <div className="pt-ticker-track text-xs md:text-sm text-[#fff5e4]/95 font-medium">
            <span className="px-8 whitespace-nowrap">{tickerText}</span>
            <span className="px-8 whitespace-nowrap">{tickerText}</span>
            <span className="px-8 whitespace-nowrap">{tickerText}</span>
            <span className="px-8 whitespace-nowrap">{tickerText}</span>
          </div>
        </div>
      </div>

      {/* Payment Cancelled Banner */}
      {paymentCancelled && (
        <div className="relative z-20 bg-gradient-to-r from-[#ffd27d] via-[#ffb347] to-[#f2853b] text-[#170e05] px-4 py-3 text-xs sm:text-sm font-semibold">
          <div className="pt-container flex items-center justify-between gap-4">
            <span>
              Payment cancelled — you have not been charged. Your plan is still available whenever
              you are ready.
            </span>
            <button
              type="button"
              onClick={() => {
                searchParams.delete('payment');
                setSearchParams(searchParams);
              }}
              className="font-bold px-2 py-0.5 rounded hover:bg-black/10"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1 — GOLDEN HOUR HERO OVER MARGALLA HILLS & FAISAL MOSQUE */}
      <section className="relative pt-14 pb-20 md:pt-20 md:pb-28">
        <div className="pt-container relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#ffd27d]/35 bg-[#0b1120]/55 backdrop-blur-md px-3.5 py-1.5 font-mono-pt text-[11px] uppercase tracking-[0.1em] text-[#ffe8c2]">
              <span className="pt-sun-dot" />
              <span>Pakistan Digital eSIM · From Margalla Golden Hour to Karakoram Starlight</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl xl:text-[80px] font-semibold tracking-[-0.06em] leading-[0.95] mt-6 text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
              Your data.{' '}
              <span className="bg-gradient-to-r from-[#ffe6ad] via-[#ffb347] to-[#ff8b42] bg-clip-text text-transparent block sm:inline">
                On your terms.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#fff4e4]/90 max-w-xl leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              Seamless 5G/4G/LTE mobile data built for life across Pakistan — from golden evenings
              in Islamabad and Lahore to coastal Karachi and northern valleys. Pay in PKR with zero
              account signups, receive your QR code by email, and connect in under two minutes.
            </p>

            {/* Nationwide Coverage Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-1.5 max-w-xl">
              {PK_CITIES.map((city) => (
                <span
                  key={city}
                  className="rounded-full bg-[#0b1120]/55 border border-white/15 backdrop-blur-md px-2.5 py-1 font-mono-pt text-[10px] text-[#ffe9c7]/85"
                >
                  • {city}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a href="#plans" className="pt-btn pt-btn--lime">
                Shop data plans ↗
              </a>
              <Link to="/my-esim" className="pt-btn pt-btn--ghost-light">
                eSIM Top-up ↗
              </Link>
              <a
                href="#how"
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#ffe6be] hover:text-[#ffb347]"
              >
                Scroll the sunset ↓
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-xs text-[#fff4e3]/85 font-mono-pt">
              <span className="inline-flex items-center gap-2">
                <span className="text-[#19c37d]">✓</span> Instant QR delivery via Mailjet Email
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-[#ffb347]">✓</span> Easypaisa · JazzCash · Raast · Cards
              </span>
            </div>

            <div className="mt-9 rounded-2xl pk-glass-dark p-5 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <strong className="block font-display text-2xl sm:text-3xl text-[#fff9ef]">
                  100%
                </strong>
                <span className="text-xs text-[#ffe7c4]/65">digital setup</span>
              </div>
              <div>
                <strong className="block font-display text-2xl sm:text-3xl text-[#ffb347]">
                  &lt; 2 min
                </strong>
                <span className="text-xs text-[#ffe7c4]/65">automated email QR</span>
              </div>
              <div>
                <strong className="block font-display text-2xl sm:text-3xl text-[#19c37d]">
                  24/7
                </strong>
                <span className="text-xs text-[#ffe7c4]/65">Pakistan WhatsApp</span>
              </div>
            </div>
          </div>

          {/* Right-hand Interactive Sunset Glass eSIM Phone Widget */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-sm rounded-[32px] pk-glass-dark pk-arch-border p-6">
              <div className="flex items-center justify-between text-[11px] font-mono-pt text-[#ffe9c7]/80 pb-4 border-b border-[#ffb347]/20">
                <span>{sunsetPhase.pktTime}</span>
                <span className="inline-flex items-center gap-1.5 text-[#19c37d]">
                  <span className="pt-live-dot" /> PK • 5G / 4G LTE
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2">
                <img src="/ptlogo.png" alt="Pak-Tel" className="h-11 w-auto object-contain" />
                <span className="rounded-full bg-[#19c37d]/15 border border-[#19c37d]/45 px-3 py-1 font-mono-pt text-[10px] font-bold uppercase text-[#6bf2b4]">
                  PAK-TEL ESIM ACTIVE
                </span>
              </div>

              {/* Mini Scenic Sunset Window inside Phone */}
              <div className="mt-5 relative overflow-hidden rounded-2xl border border-[#ffb347]/30 p-5 bg-gradient-to-br from-[#1b1429]/95 via-[#381c2b]/85 to-[#102b27]/95">
                <div className="flex items-center justify-between font-mono-pt text-[10px] uppercase tracking-wider text-[#ffd99c]/80">
                  <span>Live Data Balance</span>
                  <span>{sunsetPhase.city}</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="font-display text-5xl font-semibold tracking-tight text-white">
                      15.0
                    </span>
                    <span className="ml-1.5 font-mono-pt text-xs text-[#ffb347]">GB</span>
                  </div>
                  <span className="font-mono-pt text-xs text-[#ffe8c4]/70">30 days • High-speed</span>
                </div>
                <div className="mt-4 h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-[#ffb347] via-[#ff8f40] to-[#19c37d]" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.05] border border-[#ffb347]/20 p-3.5">
                  <span className="font-mono-pt text-[10px] text-[#ffb347] block">
                    ☀ INSTANT QR
                  </span>
                  <strong className="text-xs text-white mt-1 block">Delivered on payment</strong>
                </div>
                <div className="rounded-xl bg-white/[0.05] border border-[#19c37d]/25 p-3.5">
                  <span className="font-mono-pt text-[10px] text-[#19c37d] block">
                    ↗ RELOADABLE
                  </span>
                  <strong className="text-xs text-white mt-1 block">Top up via ICCID</strong>
                </div>
              </div>

              <p className="mt-5 text-center font-serif-pk italic text-base text-[#ffe8c5]/85">
                “From golden dusk in Islamabad to starlight in Hunza — stay effortlessly online.”
              </p>
            </div>
          </div>
        </div>
      </section>

      <PakistanOrnamentDivider label="Lahore & Indus Horizon · Live PKR Data Inventory" />

      {/* STAGE 2 — CRIMSON-SAFFRON SUNSET PLANS / LIVE INVENTORY */}
      <section id="plans" className="py-16 md:py-24">
        <div className="pt-container">
          <div className="rounded-[32px] pk-glass-dark pk-jali-pattern p-6 sm:p-10 md:p-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 font-mono-pt text-[10px] uppercase tracking-[0.14em] text-[#ffd27d]">
                  <span className="pt-sun-dot" />
                  Plans / live PKR inventory
                </div>
                <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.055em] leading-[0.96] mt-4 text-white">
                  Pick a plan,{' '}
                  <span className="font-serif-pk italic font-semibold text-[#ffb347]">
                    not a compromise.
                  </span>
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#fff1dc]/75 max-w-xl">
                  From a quick daily trial to unlimited 30-day 5G/4G streaming across Pakistan,
                  choose the data that fits your journey and receive your eSIM QR code right in
                  your inbox.
                </p>
              </div>

              <div className="inline-flex items-center gap-2.5 self-start md:self-auto rounded-full bg-white/[0.08] border border-[#ffb347]/35 text-[#ffe8c2] px-4 py-2 font-mono-pt text-[10px] uppercase tracking-wider">
                <span className="pt-live-dot" />
                Live pricing synced · {bundles.length} plans
              </div>
            </div>

            {/* Filter Tabs & Sort Bar */}
            <div className="mt-9 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/15">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', 'All plans'],
                    ['under1', 'Under 1 GB'],
                    ['1to5', '1–5 GB'],
                    ['5to10', '5–10 GB'],
                    ['over10', '10 GB+ / Unlimited'],
                  ] as [DataFilter, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDataFilter(id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      dataFilter === id
                        ? 'bg-gradient-to-r from-[#ffd27d] to-[#ffb347] text-[#170e05] shadow-lg'
                        : 'bg-white/[0.08] border border-white/15 text-[#fff2de]/85 hover:border-[#ffb347]/60'
                    }`}
                  >
                    {label}
                  </button>
                ))}

                {countries.length > 1 && (
                  <select
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    aria-label="Filter by country"
                    className="ml-1 rounded-full bg-[#121629] border border-[#ffb347]/35 px-3.5 py-2 text-xs font-bold text-[#ffe6be]"
                  >
                    <option value="ALL">All Destinations ({countries.length})</option>
                    {countries.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name} ({code})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-mono-pt uppercase text-[10px] text-[#ffe4bb]/65">Sort by</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="rounded-xl bg-[#121629]/90 border border-[#ffb347]/35 px-3.5 py-2 text-xs font-bold text-[#ffe9c7] outline-none"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                  <option value="data_asc">Data: low to high</option>
                  <option value="data_desc">Data: high to low</option>
                </select>
              </div>
            </div>

            {/* Plan Cards Grid */}
            {loading ? (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-[460px] rounded-[20px] bg-white/10 border border-white/15 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredBundles.length === 0 ? (
              <div className="mt-8 rounded-[20px] border border-dashed border-[#ffb347]/40 p-14 text-center">
                <p className="text-sm text-[#ffe8c4]/80 mb-4">
                  No plans match this filter right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDataFilter('all');
                    setCountryFilter('ALL');
                  }}
                  className="text-xs font-bold text-[#ffb347] underline"
                >
                  Reset plan filters
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredBundles.map((plan, idx) => {
                  const isPopular =
                    (plan.badge || '').toLowerCase().includes('popular') ||
                    (idx < 4 &&
                      dataFilter === 'all' &&
                      sortMode === 'recommended' &&
                      Boolean(plan.badge?.toLowerCase().includes('popular')));
                  const discount =
                    plan.originalPricePkr && plan.originalPricePkr > plan.pricePkr
                      ? Math.round(
                          ((plan.originalPricePkr - plan.pricePkr) / plan.originalPricePkr) * 100,
                        )
                      : 0;
                  const displayNumber = String(idx + 1).padStart(2, '0');

                  return (
                    <article
                      key={plan.id}
                      className={`pt-plan-card ${isPopular ? 'is-popular' : ''}`}
                    >
                      {/* Card Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-pt text-[11px] font-bold px-2.5 py-1 rounded-md ${
                              isPopular
                                ? 'bg-white/10 text-[#ffd27d]'
                                : 'bg-[#1a131e]/10 text-[#1a131e]'
                            }`}
                          >
                            {displayNumber}
                          </span>
                          <span
                            className={`font-mono-pt text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full font-semibold ${
                              isPopular
                                ? 'bg-[#ffb347]/15 text-[#ffd27d] border border-[#ffb347]/40'
                                : 'bg-[#e8633a]/12 text-[#8f2d1e]'
                            }`}
                          >
                            {plan.badge || (plan.reloadable ? 'Flexible data' : plan.countryName)}
                          </span>
                        </div>

                        {discount > 0 && (
                          <span
                            className={`font-mono-pt text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                              isPopular
                                ? 'border-[#19c37d]/60 text-[#6bf2b4] bg-[#19c37d]/15'
                                : 'border-[#0c5c3e]/25 text-[#0c5c3e] bg-[#19c37d]/18'
                            }`}
                          >
                            SAVE {discount}% OFF
                          </span>
                        )}
                      </div>

                      {/* Plan Title & Big Metric */}
                      <div className="mt-5">
                        <p
                          className={`text-xs font-semibold ${
                            isPopular ? 'text-[#ffe8c5]/70' : 'text-[#2b2129]/70'
                          }`}
                        >
                          {plan.name} • {plan.countryName}
                        </p>
                        <div className="mt-2 flex items-end gap-2">
                          <strong className="font-display text-4xl sm:text-[44px] font-semibold tracking-[-0.07em] leading-none">
                            {plan.unlimited ? 'Unlimited' : plan.dataDisplay}
                          </strong>
                          <span
                            className={`font-mono-pt text-[10px] uppercase pb-1 ${
                              isPopular ? 'text-[#ffd27d]/70' : 'text-[#2b2129]/55'
                            }`}
                          >
                            data
                          </span>
                        </div>
                      </div>

                      {/* Specs List */}
                      <dl
                        className={`mt-5 border-t text-xs ${
                          isPopular ? 'border-white/12' : 'border-[#1a131e]/10'
                        }`}
                      >
                        {[
                          ['Coverage', plan.coverage || '5G/4G/LTE'],
                          ['Plan type', plan.planType || 'Data only'],
                          [
                            'Validity period',
                            `${plan.validityDays} ${plan.validityDays === 1 ? 'Day' : 'Days'}`,
                          ],
                          ['Hotspot', plan.hotspotSupported ? 'Yes' : 'No'],
                          ['Plan activation', plan.activationType || 'Instant'],
                          ['Reloadable', plan.reloadable ? 'Yes' : 'No'],
                        ].map(([dt, dd]) => (
                          <div
                            key={dt}
                            className={`flex items-center justify-between py-2.5 border-b ${
                              isPopular ? 'border-white/12' : 'border-[#1a131e]/10'
                            }`}
                          >
                            <dt
                              className={`font-semibold ${
                                isPopular ? 'text-white/60' : 'text-[#2b2129]/65'
                              }`}
                            >
                              {dt}
                            </dt>
                            <dd
                              className={`font-mono-pt font-bold ${
                                isPopular ? 'text-[#fff7ea]' : 'text-[#171219]'
                              }`}
                            >
                              {dd}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {/* Price & Get This Plan CTA */}
                      <div className="mt-auto pt-5 flex items-end justify-between gap-3 flex-wrap">
                        <div>
                          <span
                            className={`block font-mono-pt text-[9px] font-bold uppercase ${
                              isPopular ? 'text-white/50' : 'text-[#2b2129]/50'
                            }`}
                          >
                            Price (PKR)
                          </span>
                          {plan.originalPricePkr && plan.originalPricePkr > plan.pricePkr ? (
                            <span
                              className={`block font-mono-pt text-xs font-bold line-through decoration-2 ${
                                isPopular
                                  ? 'text-white/65 decoration-[#ff8b5e]'
                                  : 'text-[#2b2129]/55 decoration-[#d9483b]'
                              }`}
                            >
                              {formatPkr(plan.originalPricePkr)}
                            </span>
                          ) : null}
                          <strong
                            className={`font-display text-[26px] font-bold tracking-[-0.05em] leading-none mt-0.5 block ${
                              isPopular ? 'text-[#ffd27d]' : 'text-[#171219]'
                            }`}
                          >
                            {formatPkr(plan.pricePkr)}
                          </strong>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedBundle(plan)}
                          className="pt-plan-btn"
                        >
                          Get this plan ↗
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#ffe8c5]/75">
              <p>
                ✓ All plans are data-only eSIMs. Reload plans marked{' '}
                <strong className="text-[#ffd27d]">Reloadable</strong> anytime via ICCID.
              </p>
              <a href="#faq" className="font-bold text-[#ffb347] underline">
                Questions before you buy? ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3 — HOW IT WORKS (CRIMSON DUSK TRANSITION) */}
      <section id="how" className="py-16 md:py-24">
        <div className="pt-container">
          <div className="inline-flex items-center gap-2 font-mono-pt text-[10px] uppercase tracking-[0.13em] text-[#ffd27d]">
            <span className="pt-sun-dot" />
            How it works
          </div>
          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.055em] mt-4 text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.4)]">
            Three steps.{' '}
            <span className="text-[#ffb347]">Zero runaround.</span>
          </h2>
          <p className="mt-4 text-[#fff2df]/80 max-w-xl text-sm sm:text-base">
            Everything happens digitally on your phone — whether you are at a café in Gulberg,
            F-7 Markaz, Clifton, or on the motorway. Pick your plan, pay in PKR, and scan your QR.
          </p>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                badgeBg: 'bg-gradient-to-br from-[#ffd27d] to-[#ffb347]',
                icon: '⌁',
                title: 'Choose your data',
                desc: 'Pick the allowance that matches your week or month — from a 220 PKR quick day pass to Unlimited 30-day data.',
              },
              {
                num: '02',
                badgeBg: 'bg-gradient-to-br from-[#ff9f5a] to-[#e8633a]',
                icon: '↗',
                title: 'Pay in PKR via DPay',
                desc: 'Enter your email address and complete checkout with Easypaisa, JazzCash, Raast, or card. No account signup needed.',
              },
              {
                num: '03',
                badgeBg: 'bg-gradient-to-br from-[#34d399] to-[#0f8a58]',
                icon: '✓',
                title: 'Scan from email & connect',
                desc: 'Once payment succeeds, Mailjet delivers your eSIM QR code & iPhone one-tap install link straight to your inbox.',
              },
            ].map((s) => (
              <div
                key={s.num}
                className="relative rounded-[22px] pk-glass-dark pk-arch-border p-7 min-h-[260px] flex flex-col justify-between hover:-translate-y-1 transition-transform"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-pt text-xs text-[#ffd27d]/70">{s.num}</span>
                  <span
                    className={`w-10 h-10 rounded-full ${s.badgeBg} text-[#140d06] font-display font-bold grid place-items-center text-lg shadow-lg`}
                  >
                    {s.icon}
                  </span>
                </div>
                <div className="mt-12">
                  <h3 className="font-display text-2xl font-medium tracking-tight text-white">
                    {s.title}
                  </h3>
                  <p className="mt-2.5 text-xs sm:text-sm text-[#fff0db]/75 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-[20px] pk-glass-dark border border-[#19c37d]/35 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <strong className="font-display text-sm text-[#fff9ef] block">
                Built for Pakistani Dual-SIM &amp; PTA Data Needs
              </strong>
              <span className="text-xs text-[#ffe9c7]/75">
                Keep your physical SIM for local calls or run high-speed Pak-Tel data directly via
                eSIM without swapping trays.
              </span>
            </div>
            <a href="#compatibility" className="text-xs font-bold text-[#ffb347] underline shrink-0">
              Check your phone ↗
            </a>
          </div>
        </div>
      </section>

      <PakistanOrnamentDivider label="Maghrib Twilight · Crafted for Everyday Speed" />

      {/* STAGE 4 — WHY PAK-TEL */}
      <section id="why" className="py-16 md:py-24">
        <div className="pt-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-pt text-[10px] uppercase tracking-[0.13em] text-[#19c37d]">
                <span className="pt-live-dot" />
                Why Pak-Tel
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.055em] mt-4 text-white">
                Small switch.{' '}
                <span className="font-serif-pk italic font-semibold text-[#ffd27d]">
                  Big difference.
                </span>
              </h2>
            </div>
            <p className="text-sm text-[#fff0db]/80 max-w-sm">
              A better way to stay online in Pakistan isn’t another password or plastic SIM — it’s
              instant digital data that works when you need it.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 rounded-[22px] pk-glass-dark pk-arch-border p-7 flex flex-col justify-between min-h-[290px]">
              <span className="font-mono-pt text-[10px] uppercase tracking-wider text-[#ffd27d]/70">
                01 / FASTER
              </span>
              <div className="my-6 h-24 rounded-2xl bg-gradient-to-r from-[#3a1d32] via-[#6e2a35] to-[#173b34] border border-[#ffb347]/25 grid place-items-center">
                <span className="font-display text-6xl text-[#ffd27d]">↯</span>
              </div>
              <div>
                <h3 className="font-display text-2xl font-medium text-white">Instant by design</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#fff0db]/70 leading-relaxed">
                  Your plan arrives digitally via Mailjet the moment payment succeeds. No biometric
                  franchise queues, no courier delay, no plastic card to lose.
                </p>
              </div>
            </div>

            <div className="md:col-span-4 rounded-[22px] pk-glass-sandstone p-7 flex flex-col justify-between min-h-[290px]">
              <span className="font-mono-pt text-[10px] uppercase tracking-wider text-[#5a3c28]/70">
                02 / FLEXIBLE
              </span>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ffd27d] to-[#f2853b] text-[#170e05] font-display text-3xl font-bold grid place-items-center my-6 shadow-md">
                ↗
              </div>
              <div>
                <h3 className="font-display text-2xl font-medium text-[#18121a]">
                  Only pay for what you need
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#2c2129]/75 leading-relaxed">
                  Light trial data or heavy 30-day streaming — reload your existing ICCID in two
                  taps whenever you run low.
                </p>
              </div>
            </div>

            <div className="md:col-span-3 rounded-[22px] pk-glass-sandstone p-7 flex flex-col justify-between min-h-[290px]">
              <span className="font-mono-pt text-[10px] uppercase tracking-wider text-[#5a3c28]/70">
                03 / EFFORTLESS
              </span>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#19c37d] to-[#0c6945] text-white font-display text-3xl font-bold grid place-items-center my-6 shadow-md">
                ⌁
              </div>
              <div>
                <h3 className="font-display text-2xl font-medium text-[#18121a]">
                  No physical SIM
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#2c2129]/75 leading-relaxed">
                  Leave your main number where it is. Add Pak-Tel data without opening the SIM tray.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 5 — MAGHRIB DUSK COMPATIBILITY CHECKER */}
      <section id="compatibility" className="py-16 md:py-24">
        <div className="pt-container">
          <div className="rounded-[32px] pk-glass-dark pk-arch-border p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 font-mono-pt text-[10px] uppercase tracking-[0.13em] text-[#ffb347]">
                <span className="pt-sun-dot" />
                Compatibility checker
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.055em] leading-[0.96] mt-4 text-white">
                Is your phone{' '}
                <span className="font-serif-pk italic font-semibold text-[#ffd27d]">
                  eSIM ready?
                </span>
              </h2>
              <p className="mt-5 text-sm sm:text-base text-[#fff1dc]/75 leading-relaxed">
                Most recent iPhone, Samsung Galaxy, Google Pixel, and flagship Android phones in
                Pakistan support eSIM out of the box. Search your model or tap a brand to check.
              </p>
              <div className="mt-6 pt-4 border-t border-white/15 text-xs text-[#ffe8c5]/70">
                <strong className="text-[#ffd27d]">Quick Tip:</strong> Dial{' '}
                <code className="font-mono-pt font-bold text-white">*#06#</code> on your keypad —
                if an <strong>EID</strong> barcode/number appears, your phone supports eSIM.
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-[26px] pk-glass-sandstone p-6 sm:p-8">
                <div className="flex items-center justify-between font-mono-pt text-[10px] uppercase tracking-wider text-[#2c2129]">
                  <span className="inline-flex items-center gap-2 font-bold">
                    <span className="w-2 h-2 rounded-full bg-[#0f8a58]" /> Device lookup
                  </span>
                  <span className="text-[#2c2129]/60">10 brands</span>
                </div>

                <form onSubmit={(e) => handleDeviceSearch(e)} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={deviceQuery}
                    onChange={(e) => {
                      setDeviceQuery(e.target.value);
                      if (selectedBrand) setSelectedBrand('');
                    }}
                    placeholder="Search your phone model (e.g. iPhone 15, Galaxy S24, Pixel 8)…"
                    className="flex-1 rounded-xl border border-[#1a131e]/20 bg-white px-4 py-3 text-xs sm:text-sm text-[#171219] outline-none focus:border-[#e8633a]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#14101d] text-[#ffd27d] px-5 py-3 text-xs font-bold hover:bg-[#ffb347] hover:text-[#140d06] transition-colors"
                  >
                    Check
                  </button>
                </form>

                {deviceResults !== null && (
                  <div
                    className={`mt-4 rounded-xl p-4 text-xs ${
                      deviceResults.length > 0
                        ? 'bg-[#19c37d]/15 border border-[#0f8a58]/30 text-[#12261d]'
                        : 'bg-[#ffb347]/25 border border-[#e8633a]/35 text-[#2b170d]'
                    }`}
                  >
                    {deviceResults.length > 0 ? (
                      <div className="space-y-2">
                        <strong className="font-display text-sm block">
                          ✓ {deviceResults.length} compatible model group
                          {deviceResults.length > 1 ? 's' : ''} for “{checkedLabel}”
                        </strong>
                        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                          {deviceResults.map((d, i) => (
                            <div
                              key={i}
                              className="rounded-lg bg-white/85 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[#171219]"
                            >
                              <span className="font-bold">
                                {d.brand} — {d.model}
                              </span>
                              <span className="text-[11px] text-[#2c2129]/70">{d.notes}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <strong className="font-display text-sm block">
                          Model “{checkedLabel}” wasn’t found in our quick list
                        </strong>
                        <span>
                          Check Settings → Mobile Data → Add eSIM, or{' '}
                          <a
                            href={waSupportUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold underline"
                          >
                            ask us on WhatsApp ↗
                          </a>
                          .
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between font-mono-pt text-[10px] uppercase text-[#2c2129]/60">
                  <span>Browse by brand</span>
                  <span>Tap to explore</span>
                </div>

                <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {BRANDS.map((b) => {
                    const active = selectedBrand === b.name;
                    return (
                      <button
                        key={b.name}
                        type="button"
                        onClick={() => {
                          setSelectedBrand(b.name);
                          setDeviceQuery('');
                          handleDeviceSearch(undefined, b.name);
                        }}
                        className={`rounded-xl border p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#14101d] text-[#ffd27d] border-[#14101d]'
                            : 'bg-white/85 border-[#1a131e]/15 text-[#171219] hover:bg-white'
                        }`}
                      >
                        <span className="font-display text-base font-bold">{b.glyph}</span>
                        <span className="text-[11px]">{b.name}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 text-[11px] text-[#2c2129]/70">
                  Not seeing your model?{' '}
                  <a
                    href={waSupportUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold underline text-[#171219]"
                  >
                    Ask us on WhatsApp ↗
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PakistanOrnamentDivider label="Hunza Starlight · Support & Answers" />

      {/* STAGE 6 — STARLIT NIGHT FAQ ACCORDION */}
      <section id="faq" className="py-16 md:py-24">
        <div className="pt-container grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 font-mono-pt text-[10px] uppercase tracking-[0.13em] text-[#ffd27d]">
              <span className="pt-live-dot" />
              FAQ / the useful bits
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.055em] mt-4 text-white">
              Questions?{' '}
              <span className="font-serif-pk italic font-semibold text-[#ffb347]">
                We’ve got data.
              </span>
            </h2>
            <p className="mt-4 text-sm text-[#fff1dc]/75 max-w-sm leading-relaxed">
              Whether it’s dusk in Rawalpindi or midnight on the Karakoram Highway, send us a
              message on WhatsApp and a real person from the Pak-Tel team will help you out.
            </p>
            <a
              href={waSupportUrl}
              target="_blank"
              rel="noreferrer"
              className="pt-btn pt-btn--lime mt-6"
            >
              Chat with Pak-Tel ↗
            </a>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {FAQS.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-2xl pk-glass-dark overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-display text-base sm:text-lg font-semibold text-[#fff9ef]"
                  >
                    <span>{item.q}</span>
                    <span className="w-7 h-7 rounded-full bg-white/10 text-[#ffd27d] grid place-items-center text-sm shrink-0">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#fff0db]/75 leading-relaxed border-t border-white/10 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* STARLIT EMERALD NIGHT FINAL CALL-TO-ACTION */}
      <section className="py-16 md:py-24">
        <div className="pt-container">
          <div className="rounded-[32px] pk-glass-dark pk-arch-border px-6 py-14 sm:p-16 text-center max-w-4xl mx-auto">
            <p className="font-mono-pt text-[10px] uppercase tracking-[0.16em] text-[#19c37d]">
              From Golden Sunset to Starlit Signal across Pakistan
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.055em] mt-3 text-white">
              Ready to get{' '}
              <span className="text-[#ffb347]">properly connected?</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#fff1dc]/75 max-w-xl mx-auto">
              Choose your data plan, complete PKR checkout in seconds, and scan your eSIM QR code
              straight from your email.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <a href="#plans" className="pt-btn pt-btn--lime">
                Browse eSIM plans ↗
              </a>
              <Link to="/my-esim" className="pt-btn pt-btn--ghost-light">
                Reload existing ICCID ↗
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CheckoutModal bundle={selectedBundle} onClose={() => setSelectedBundle(null)} />
    </div>
  );
}
