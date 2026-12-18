import { useState } from 'react';
import { RotateCcw, Languages } from 'lucide-react';
import { Lang, ModuleId, TRANSLATIONS } from './i18n/translations';
import { Module1Pascal } from './components/modules/Module1Pascal';
import { Module2Torricelli } from './components/modules/Module2Torricelli';
import { Module3Weather } from './components/modules/Module3Weather';

export default function App() {
  const [lang, setLang] = useState<Lang>('bn');
  const [activeModule, setActiveModule] = useState<ModuleId>('pascal');
  const [resetSignals, setResetSignals] = useState<Record<ModuleId, number>>({
    pascal: 0,
    torricelli: 0,
    weather: 0,
  });

  const t = TRANSLATIONS[lang];

  const handleReset = () => {
    setResetSignals((prev) => ({
      ...prev,
      [activeModule]: prev[activeModule] + 1,
    }));
  };

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'bn' ? 'en' : 'bn';
      document.documentElement.lang = next;
      return next;
    });
  };

  const tabs: { id: ModuleId; label: string; shortLabel: string }[] = [
    { id: 'pascal', label: t.tabs.pascal, shortLabel: t.tabs.pascalShort },
    { id: 'torricelli', label: t.tabs.torricelli, shortLabel: t.tabs.torricelliShort },
    { id: 'weather', label: t.tabs.weather, shortLabel: t.tabs.weatherShort },
  ];

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-gradient-to-b from-sky-50 via-sky-50/70 to-slate-50 text-slate-950">
      {/* TOP NAVIGATION & BRANDING BAR */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-sky-200 shadow-xs px-4 py-2.5">
        <div className="max-w-[1680px] mx-auto flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          {/* Left: Dynamic Studio Title */}
          <div className="min-w-0 shrink">
            <span className="block font-display text-sm sm:text-base font-extrabold tracking-tight text-slate-950 truncate">
              {t.studioTitle}
            </span>
          </div>

          {/* Center: 3 Interactive Lab Mode Tabs (Pill Navigation) */}
          <nav
            aria-label="Lab Modules"
            className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 p-1 bg-sky-50 border border-sky-200 rounded-full overflow-x-auto"
          >
            {tabs.map((tab) => {
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveModule(tab.id)}
                  className={`flex-1 xl:flex-initial px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-sky-100/80'
                  }`}
                >
                  <span className="hidden 2xl:inline">{tab.label}</span>
                  <span className="2xl:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Language Switcher, Reset Button & Bold Red Institution Badge */}
          <div className="order-2 xl:order-3 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle Language"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-sky-50 border border-sky-200 text-slate-900 hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-sky-700" />
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>{t.reset}</span>
            </button>

            <span className="bg-rose-50 border border-rose-300 text-rose-600 font-extrabold px-3 py-1 rounded-full text-sm whitespace-nowrap shrink-0">
              উদ্ভাস
            </span>
          </div>
        </div>
      </header>

      {/* MAIN 3-COLUMN SCIENTIFIC WORKSPACE */}
      <main className="flex-1 min-h-0 max-w-[1680px] w-full mx-auto p-3 sm:p-4">
        {activeModule === 'pascal' && (
          <Module1Pascal t={t.module1} resetSignal={resetSignals.pascal} />
        )}
        {activeModule === 'torricelli' && (
          <Module2Torricelli t={t.module2} resetSignal={resetSignals.torricelli} />
        )}
        {activeModule === 'weather' && (
          <Module3Weather t={t.module3} resetSignal={resetSignals.weather} />
        )}
      </main>
    </div>
  );
}
