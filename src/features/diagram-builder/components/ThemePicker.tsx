import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { INFOGRAPHIC_THEMES } from '../constants/infographic.constants';
import { useOutsidePress } from '../hooks/useOutsidePress';
import type { InfographicTheme } from '../types/diagram.types';

const THEME_KEYS = Object.keys(INFOGRAPHIC_THEMES) as InfographicTheme[];
const SAMPLE_TINTS = ['pink', 'blue', 'green'] as const;

/** Miniature of a theme: its canvas with three of its colors. */
function ThemeSample({ theme }: { theme: InfographicTheme }) {
  const { canvas, tints } = INFOGRAPHIC_THEMES[theme];
  return (
    <span className="theme-sample" style={{ background: canvas }} aria-hidden="true">
      {SAMPLE_TINTS.map((tint) => <i key={tint} style={{ background: tints[tint].line ?? tints[tint].badge }} />)}
    </span>
  );
}

export function ThemePicker({ value, onChange }: { value: InfographicTheme; onChange: (theme: InfographicTheme) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsidePress(isOpen, [wrapRef], () => setIsOpen(false));

  useEffect(() => {
    if (isOpen) menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [isOpen]);

  const onMenuKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const options = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      options[(options.indexOf(document.activeElement as HTMLElement) + step + options.length) % options.length]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div className="theme-picker" ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-picker__trigger"
        aria-label={`Tema de la infografía: ${INFOGRAPHIC_THEMES[value].label}`}
        title={`Tema: ${INFOGRAPHIC_THEMES[value].title}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        onKeyDown={(e) => { if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setIsOpen(true); } }}
      >
        <ThemeSample theme={value} />
        {INFOGRAPHIC_THEMES[value].label}
        <ChevronDown size={13} className="picker-chevron" />
      </button>
      {isOpen && (
        <div ref={menuRef} className="app-header__more-menu theme-picker__menu" role="menu" aria-label="Tema" onKeyDown={onMenuKeyDown}>
          {THEME_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={key === value}
              className="picker-option"
              onClick={() => { if (key !== value) onChange(key); setIsOpen(false); triggerRef.current?.focus(); }}
            >
              <ThemeSample theme={key} />
              <span className="theme-picker__text">
                {INFOGRAPHIC_THEMES[key].label}
                <small>{INFOGRAPHIC_THEMES[key].title}</small>
              </span>
              {key === value && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
