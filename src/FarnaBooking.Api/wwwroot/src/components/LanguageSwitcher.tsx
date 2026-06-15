import { useRef, useState, useEffect } from 'react';
import { LANGS, useT } from '../i18n';
import type { Lang } from '../i18n';

const META: Record<Lang, { label: string; native: string; flag: string }> = {
  ru: { label: 'Russian',  native: 'Русский', flag: '🇷🇺' },
  tj: { label: 'Tajik',    native: 'Тоҷикӣ', flag: '🇹🇯' },
  en: { label: 'English',  native: 'English', flag: '🇬🇧' },
};

function GlobeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M10 2c-2 2.5-3 5-3 8s1 5.5 3 8M10 2c2 2.5 3 5 3 8s-1 5.5-3 8M2 10h16" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true">
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  );
}

export function LanguageSwitcher() {
  const { lang, setLang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function select(l: Lang) { setLang(l); setOpen(false); }

  const current = META[lang];

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Выбор языка"
        className="flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm transition hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
        <GlobeIcon />
        <span className="hidden sm:inline">{current.native}</span>
        <span className="inline sm:hidden uppercase text-xs tracking-wide">{lang}</span>
        <ChevronIcon open={open} />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          aria-label="Язык"
          className="absolute right-0 top-full z-50 mt-1.5 w-44 overflow-hidden rounded-2xl border border-border bg-white shadow-lg shadow-black/10 animate-in">
          {LANGS.map((l) => {
            const m = META[l];
            const active = l === lang;
            return (
              <button
                key={l}
                role="option"
                aria-selected={active}
                onClick={() => select(l)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'text-ink hover:bg-gray-50'
                }`}>
                <span className="text-base leading-none" aria-hidden="true">{m.flag}</span>
                <span className="flex-1 text-left">{m.native}</span>
                {active && (
                  <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 0 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
