import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { PALETTE, getKindStyle } from '../constants/diagram.constants';
import { useOutsidePress } from '../hooks/useOutsidePress';
import type { NodeKind } from '../types/diagram.types';
import { foldText, searchKinds } from '../utils/kindSearch';
import { getIconMap } from './icons/DiagramIcons';

const GAP = 6;
const MAX_HEIGHT = 340;

interface KindPickerProps {
  value: NodeKind;
  infographic: boolean;
  onChange: (kind: NodeKind) => void;
}

function KindChip({ kind, infographic }: { kind: NodeKind; infographic: boolean }) {
  const { color, bg } = getKindStyle(kind);
  const Icon = getIconMap(infographic)[kind];
  return <span className="kind-picker__chip" style={{ color, background: bg }}>{Icon && <Icon size={14} />}</span>;
}

function Highlighted({ text, query }: { text: string; query: string }) {
  const q = foldText(query.trim());
  const start = q ? foldText(text).indexOf(q) : -1;
  if (start < 0) return <>{text}</>;
  return <>{text.slice(0, start)}<mark>{text.slice(start, start + q.length)}</mark>{text.slice(start + q.length)}</>;
}

/** Element type field: a searchable list with the icon, color and group of each kind. */
export function KindPicker({ value, infographic, onChange }: KindPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const groups = useMemo(() => searchKinds(query), [query]);
  const kinds = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  const close = useCallback((returnFocus = false) => {
    setIsOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);
  useOutsidePress(isOpen, [triggerRef, popoverRef], close);

  const open = () => {
    setQuery('');
    setActive(Math.max(0, searchKinds('').flatMap((group) => group.items).findIndex((item) => item.type === value)));
    setIsOpen(true);
  };

  const pick = (kind: NodeKind | undefined) => {
    if (!kind) return;
    if (kind !== value) onChange(kind);
    close(true);
  };

  // The sidebar clips whatever sticks out of it, so the list lives in <body>
  // and follows the field, above it when there is more room there.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      const popover = popoverRef.current;
      if (!rect || !popover) return;
      const below = window.innerHeight - rect.bottom - GAP * 2;
      const above = rect.top - GAP * 2;
      const goesUp = below < MAX_HEIGHT && above > below;
      popover.style.left = `${rect.left}px`;
      popover.style.width = `${rect.width}px`;
      popover.style.maxHeight = `${Math.min(MAX_HEIGHT, goesUp ? above : below)}px`;
      popover.style.top = goesUp ? 'auto' : `${rect.bottom + GAP}px`;
      popover.style.bottom = goesUp ? `${window.innerHeight - rect.top + GAP}px` : 'auto';
    };
    place();
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) listRef.current?.scrollTo({ top: 0 });
  // Only a new search goes back to the top; opening scrolls to the current kind.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(kinds.length - 1, index));
    setActive(next);
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(kinds[active]?.type); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(true);
  };

  let index = -1;
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="kind-picker__trigger"
        aria-label={`Tipo: ${PALETTE.find((item) => item.type === value)?.label ?? value}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={(e) => { if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(); } }}
      >
        <KindChip kind={value} infographic={infographic} />
        <span className="kind-picker__name">{PALETTE.find((item) => item.type === value)?.label ?? value}</span>
        <ChevronDown size={14} className="picker-chevron" />
      </button>

      {isOpen && createPortal(
        <div ref={popoverRef} className="kind-picker__popover">
          <div className="kind-picker__search">
            <Search size={14} />
            <input
              autoFocus
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              onKeyDown={onKeyDown}
              placeholder={`Buscar entre ${PALETTE.length} tipos`}
              role="combobox"
              aria-label="Buscar tipo"
              aria-expanded
              aria-controls={`${id}-list`}
              aria-activedescendant={kinds.length > 0 ? `${id}-${active}` : undefined}
            />
          </div>
          <div ref={listRef} id={`${id}-list`} className="kind-picker__list" role="listbox" aria-label="Tipo">
            {groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <div className="kind-picker__group">{group.label}</div>
                {group.items.map((item) => {
                  index += 1;
                  const i = index;
                  const selected = item.type === value;
                  return (
                    <div
                      key={item.type}
                      id={`${id}-${i}`}
                      role="option"
                      aria-selected={selected}
                      className={`picker-option${i === active ? ' picker-option--active' : ''}`}
                      onMouseMove={() => { if (i !== active) setActive(i); }}
                      // Keeps the focus in the search box until the click ends.
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(item.type)}
                    >
                      <KindChip kind={item.type} infographic={infographic} />
                      <span className="kind-picker__name"><Highlighted text={item.label} query={query} /></span>
                      {selected && <Check size={15} />}
                    </div>
                  );
                })}
              </div>
            ))}
            {kinds.length === 0 && <div className="kind-picker__empty">Ningún tipo coincide con la búsqueda</div>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
