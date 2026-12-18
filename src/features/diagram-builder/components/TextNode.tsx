import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NodeResizer, useReactFlow, useStore, type NodeProps } from '@xyflow/react';
import { Highlighter, Shapes } from 'lucide-react';
import type { TextNode, TextNodeData } from '../types/diagram.types';
import { PALETTE } from '../constants/diagram.constants';
import { themeColor, themeHighlight } from '../constants/infographic.constants';
import { useInfographicTheme } from './InfographicThemeContext';
import { infographicIconMap } from './icons/DiagramIcons';
import { textIconOverrides } from './icons/InfographicIcons';
import { EdgeEditContext } from './EdgeEditContext';

const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48];

const TEXT_COLORS = [
  { value: '#0f172a', name: 'Negro' },
  { value: '#ffffff', name: 'Blanco' },
  { value: '#64748b', name: 'Gris' },
  { value: '#6366f1', name: 'Índigo' },
  { value: '#0ea5e9', name: 'Azul' },
  { value: '#16a34a', name: 'Verde' },
  { value: '#dc2626', name: 'Rojo' },
  { value: '#ea580c', name: 'Naranja' },
  { value: '#f59e0b', name: 'Ámbar' },
  { value: '#9a4a20', name: 'Óxido' },
];

const HIGHLIGHTS = [
  { value: '#ffe15c', name: 'Amarillo' },
  { value: '#bfe6b4', name: 'Verde' },
  { value: '#c9d6ff', name: 'Azul' },
  { value: '#fcd3da', name: 'Rosa' },
  { value: '#c3e8ea', name: 'Turquesa' },
  { value: '#dcd6f7', name: 'Lila' },
];

const TEXT_ICONS = { ...infographicIconMap, ...textIconOverrides };

/** Quick styles. "Nota" matches a brand-new text, so new texts read as "Nota". */
const TEXT_STYLES: Array<{ id: string; name: string; patch: Pick<TextNodeData, 'fontSize' | 'bold' | 'fontFamily'> }> = [
  { id: 'title',    name: 'Título',    patch: { fontSize: 28, bold: true,  fontFamily: 'inter' } },
  { id: 'subtitle', name: 'Subtítulo', patch: { fontSize: 20, bold: true,  fontFamily: 'inter' } },
  { id: 'note',     name: 'Nota',      patch: { fontSize: 16, bold: false, fontFamily: 'inter' } },
  { id: 'code',     name: 'Código',    patch: { fontSize: 14, bold: false, fontFamily: 'jetbrains' } },
];

const ALIGNS: Array<{ value: NonNullable<TextNodeData['align']>; title: string; path: string }> = [
  { value: 'left',   title: 'Alinear a la izquierda', path: 'M2 4h12M2 8h8M2 12h10' },
  { value: 'center', title: 'Centrar',                path: 'M2 4h12M4 8h8M3 12h10' },
  { value: 'right',  title: 'Alinear a la derecha',   path: 'M2 4h12M6 8h8M4 12h10' },
];

type Menu = 'style' | 'color' | 'highlight' | 'icon' | null;

function autoHeight(el: HTMLTextAreaElement) {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

/** Toolbar controls act on mousedown with preventDefault so the textarea keeps focus while typing. */
const keepFocus = (action: () => void) => (e: React.MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
  action();
};

export function TextNodeComponent({ id, data, selected }: NodeProps<TextNode>) {
  const { updateNodeData, deleteElements } = useReactFlow();
  const { presentationMode, editingTextNodeId, startEditingText, stopEditingText, infographic } = useContext(EdgeEditContext);
  const theme = useInfographicTheme();
  const highlight = themeHighlight(theme, data.highlight);
  const color = (highlight && theme.highlightInk) || themeColor(theme, data.color);
  const editing = editingTextNodeId === id && !presentationMode;
  const [draft, setDraft] = useState('');
  const [openMenu, setOpenMenu] = useState<Menu>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const nodeElRef = useRef<HTMLDivElement>(null);
  // Where the toolbar fits on screen: above the text by default, below it near the top edge.
  const [placement, setPlacement] = useState<'top' | 'bottom'>('top');
  const [shiftX, setShiftX] = useState(0);
  const [menuDown, setMenuDown] = useState(false);
  // Guards against committing twice (e.g. Esc followed by the blur it causes).
  const committedRef = useRef(false);

  // The `width` prop is always set (it's the measured width), so it can't tell a
  // hand-resized text from an auto-sized one. Only a resize writes `width` onto the node itself.
  const isResized = useStore((s) => s.nodeLookup.get(id)?.width !== undefined);
  const showToolbar = (selected || editing) && !presentationMode;
  // Re-measure while the toolbar is shown and the view pans/zooms or the node moves.
  // Hidden toolbars select null, so other text nodes don't re-render on every pan frame.
  const transform = useStore((s) => (showToolbar ? s.transform : null));
  const nodePosition = useStore((s) => (showToolbar ? s.nodeLookup.get(id)?.internals.positionAbsolute : null));
  const align = data.align ?? 'left';
  const activeStyle = TEXT_STYLES.find((s) =>
    s.patch.fontSize === data.fontSize && s.patch.bold === data.bold && s.patch.fontFamily === (data.fontFamily ?? 'inter'));
  const activeColor = TEXT_COLORS.find((c) => c.value === data.color);

  // Entering edit mode (new text, double-click, Enter/F2): load the current text and focus.
  useEffect(() => {
    if (!editing) return;
    committedRef.current = false;
    setDraft(data.text);
    // A just-created node stays `visibility: hidden` until React Flow measures it,
    // and hidden elements can't take focus — retry for a few frames until it sticks.
    let frame = 0;
    let raf = 0;
    const tryFocus = () => {
      const el = ref.current;
      if (el) {
        el.focus();
        if (document.activeElement === el) {
          autoHeight(el);
          el.setSelectionRange(el.value.length, el.value.length);
          return;
        }
      }
      if (++frame < 30) raf = requestAnimationFrame(tryFocus);
    };
    raf = requestAnimationFrame(tryFocus);
    return () => cancelAnimationFrame(raf);
    // Only when edit mode starts — not on every text change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  // Keep the textarea sized to its content — also when a style changes the font mid-typing.
  useEffect(() => {
    if (!editing || !ref.current) return;
    if (!isResized && sizerRef.current) ref.current.style.width = `${sizerRef.current.offsetWidth + 4}px`;
    autoHeight(ref.current);
  }, [draft, editing, isResized, data.fontSize, data.fontFamily, data.bold, data.italic, infographic]);

  // Close an open menu on any click outside the toolbar, or when the toolbar goes away.
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (!toolbarRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenu]);
  useEffect(() => { if (!showToolbar) setOpenMenu(null); }, [showToolbar]);

  // Keep the toolbar inside the canvas: flip it below the text when there's no room
  // above, and slide it sideways when it would overflow the left/right edge.
  useLayoutEffect(() => {
    const tb = toolbarRef.current;
    const nodeEl = nodeElRef.current;
    const pane = nodeEl?.closest('.react-flow');
    if (!showToolbar || !tb || !nodeEl || !pane || !transform) return;
    const zoom = transform[2];
    const paneRect = pane.getBoundingClientRect();
    const nodeRect = nodeEl.getBoundingClientRect();
    const tbRect = tb.getBoundingClientRect();
    const needed = tbRect.height + 18 * zoom;
    const roomAbove = nodeRect.top - paneRect.top;
    const roomBelow = paneRect.bottom - nodeRect.bottom;
    setPlacement(roomAbove < needed && roomBelow > roomAbove ? 'bottom' : 'top');

    const margin = 8;
    const center = nodeRect.left + nodeRect.width / 2;
    const left = center - tbRect.width / 2;
    const right = center + tbRect.width / 2;
    let shift = 0;
    if (left < paneRect.left + margin) shift = paneRect.left + margin - left;
    else if (right > paneRect.right - margin) shift = paneRect.right - margin - right;
    // The toolbar lives inside the zoomed viewport, so convert screen px to node px.
    setShiftX(Math.round(shift / zoom));
  }, [showToolbar, transform, nodePosition, draft, data.text, data.fontSize, data.fontFamily, data.bold]);

  // Open a menu downward when there isn't room for it above the toolbar.
  useLayoutEffect(() => {
    if (!openMenu) return;
    if (placement === 'bottom') { setMenuDown(true); return; }
    const tb = toolbarRef.current;
    const pane = tb?.closest('.react-flow');
    const menu = tb?.querySelector('.text-node__tb-menu');
    if (!tb || !pane || !menu) return;
    const roomAbove = tb.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    setMenuDown(roomAbove < menu.getBoundingClientRect().height + 16);
  }, [openMenu, placement]);

  const update = (patch: Partial<TextNodeData>) => updateNodeData(id, patch);
  const toggleMenu = (menu: Menu) => setOpenMenu((m) => (m === menu ? null : menu));

  const startEdit = (e: React.MouseEvent) => {
    if (presentationMode) return;
    e.stopPropagation();
    startEditingText(id);
  };

  /** Saves what was typed and leaves edit mode. A text left empty is removed. */
  const commit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const trimmed = draft.trim();
    if (trimmed) {
      if (trimmed !== data.text) update({ text: trimmed });
    } else {
      deleteElements({ nodes: [{ id }] });
    }
    stopEditingText();
  };

  const resolvedFont = data.fontFamily === 'jetbrains'
    ? "'JetBrains Mono', monospace"
    : infographic ? 'var(--ig-font)' : "Inter, ui-sans-serif, system-ui, sans-serif";
  const TextIcon = data.icon ? TEXT_ICONS[data.icon] : undefined;
  const highlightName = HIGHLIGHTS.find((h) => h.value === data.highlight)?.name;

  const textStyle: React.CSSProperties = {
    fontSize: data.fontSize,
    fontWeight: data.bold ? '700' : '400',
    fontStyle: data.italic ? 'italic' : 'normal',
    textDecoration: data.underline ? 'underline' : 'none',
    textAlign: align,
    color,
    fontFamily: resolvedFont,
    whiteSpace: isResized ? 'pre-wrap' : 'pre',
    wordBreak: isResized ? 'break-word' : undefined,
    width: isResized ? '100%' : undefined,
  };

  const widestLine = draft.split('\n').reduce((a, b) => (b.length > a.length ? b : a), '');

  return (
    <>
      <NodeResizer
        isVisible={selected && !presentationMode}
        minWidth={60}
        minHeight={20}
        handleStyle={{ width: 10, height: 10, borderRadius: 3, background: '#94a3b8', border: '2px solid white' }}
        lineStyle={{ borderColor: '#94a3b8', borderWidth: 1, borderStyle: 'dashed' }}
      />

      <div ref={nodeElRef} className={`text-node${selected ? ' text-node--selected' : ''}${isResized ? ' text-node--resized' : ''}${data.highlight || TextIcon ? ' text-node--decorated' : ''}`}
        style={{ background: highlight, fontSize: data.fontSize }}
      >

        {showToolbar && (
          <div
            ref={toolbarRef}
            className={`text-node__toolbar nodrag nopan${placement === 'bottom' ? ' text-node__toolbar--bottom' : ''}${menuDown ? ' text-node__toolbar--menu-down' : ''}`}
            style={{ '--tb-shift': `${shiftX}px` } as React.CSSProperties}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            {/* Quick style */}
            <div className="text-node__tb-menu-wrap">
              <button
                type="button"
                className={`text-node__tb-select${openMenu === 'style' ? ' text-node__tb-select--open' : ''}`}
                onMouseDown={keepFocus(() => toggleMenu('style'))}
                title="Estilo de texto"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'style'}
              >
                {activeStyle?.name ?? 'Personalizado'}
                <span className="text-node__tb-chev" aria-hidden>▾</span>
              </button>
              {openMenu === 'style' && (
                <div className="text-node__tb-menu" role="menu">
                  {TEXT_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={activeStyle?.id === s.id}
                      className={`text-node__tb-menu-item${activeStyle?.id === s.id ? ' text-node__tb-menu-item--active' : ''}`}
                      onMouseDown={keepFocus(() => { update(s.patch); setOpenMenu(null); })}
                    >
                      <span style={{
                        fontSize: Math.min(s.patch.fontSize, 18),
                        fontWeight: s.patch.bold ? 700 : 400,
                        fontFamily: s.patch.fontFamily === 'jetbrains' ? "'JetBrains Mono', monospace" : undefined,
                      }}>{s.name}</span>
                      <span className="text-node__tb-menu-hint">{s.patch.fontSize}px</span>
                    </button>
                  ))}
                  <div className="text-node__tb-menu-sep" />
                  <div className="text-node__tb-menu-label">Personalizado</div>
                  <div className="text-node__tb-menu-row">
                    {(['inter', 'jetbrains'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={`text-node__tb-chip${(data.fontFamily ?? 'inter') === f ? ' text-node__tb-chip--active' : ''}`}
                        onMouseDown={keepFocus(() => update({ fontFamily: f }))}
                        style={{ fontFamily: f === 'jetbrains' ? "'JetBrains Mono', monospace" : undefined }}
                      >{f === 'inter' ? 'Inter' : 'Mono'}</button>
                    ))}
                  </div>
                  <div className="text-node__tb-menu-sizes">
                    {FONT_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={`text-node__tb-chip${data.fontSize === size ? ' text-node__tb-chip--active' : ''}`}
                        onMouseDown={keepFocus(() => update({ fontSize: size }))}
                        title={`${size}px`}
                      >{size}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-node__tb-sep" />

            <button
              type="button"
              className={`text-node__tb-btn${data.bold ? ' text-node__tb-btn--active' : ''}`}
              onMouseDown={keepFocus(() => update({ bold: !data.bold }))}
              title="Negrita"
            ><strong>B</strong></button>
            <button
              type="button"
              className={`text-node__tb-btn${data.italic ? ' text-node__tb-btn--active' : ''}`}
              onMouseDown={keepFocus(() => update({ italic: !data.italic }))}
              title="Cursiva"
            ><em>I</em></button>
            <button
              type="button"
              className={`text-node__tb-btn${data.underline ? ' text-node__tb-btn--active' : ''}`}
              onMouseDown={keepFocus(() => update({ underline: !data.underline }))}
              title="Subrayado"
            ><span style={{ textDecoration: 'underline' }}>U</span></button>

            <div className="text-node__tb-sep" />

            <div className="text-node__tb-seg" role="group" aria-label="Alineación">
              {ALIGNS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  className={`text-node__tb-btn text-node__tb-btn--seg${align === a.value ? ' text-node__tb-btn--active' : ''}`}
                  onMouseDown={keepFocus(() => update({ align: a.value }))}
                  title={a.title}
                  aria-pressed={align === a.value}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <path d={a.path} />
                  </svg>
                </button>
              ))}
            </div>

            <div className="text-node__tb-sep" />

            {/* Color */}
            <div className="text-node__tb-menu-wrap">
              <button
                type="button"
                className={`text-node__tb-swatch-btn${openMenu === 'color' ? ' text-node__tb-select--open' : ''}`}
                onMouseDown={keepFocus(() => toggleMenu('color'))}
                title={`Color: ${theme.colors[data.color]?.name ?? activeColor?.name ?? data.color}`}
                aria-haspopup="menu"
                aria-expanded={openMenu === 'color'}
              >
                <span className="text-node__tb-color text-node__tb-color--active" style={{ background: color }} />
                <span className="text-node__tb-chev" aria-hidden>▾</span>
              </button>
              {openMenu === 'color' && (
                <div className="text-node__tb-menu text-node__tb-menu--colors" role="menu">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={data.color === c.value}
                      className={`text-node__tb-menu-item${data.color === c.value ? ' text-node__tb-menu-item--active' : ''}`}
                      onMouseDown={keepFocus(() => { update({ color: c.value }); setOpenMenu(null); })}
                    >
                      <span className="text-node__tb-color" style={{ background: themeColor(theme, c.value) }} />
                      {theme.colors[c.value]?.name ?? c.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Highlight */}
            <div className="text-node__tb-menu-wrap">
              <button
                type="button"
                className={`text-node__tb-swatch-btn${openMenu === 'highlight' ? ' text-node__tb-select--open' : ''}`}
                onMouseDown={keepFocus(() => toggleMenu('highlight'))}
                title={`Resaltado: ${highlightName ?? 'ninguno'}`}
                aria-haspopup="menu"
                aria-expanded={openMenu === 'highlight'}
              >
                <Highlighter size={16} color={highlight ?? 'currentColor'} />
                <span className="text-node__tb-chev" aria-hidden>▾</span>
              </button>
              {openMenu === 'highlight' && (
                <div className="text-node__tb-menu text-node__tb-menu--colors" role="menu">
                  {[{ value: undefined, name: 'Ninguno' }, ...HIGHLIGHTS].map((h) => (
                    <button
                      key={h.name}
                      type="button"
                      role="menuitemradio"
                      aria-checked={data.highlight === h.value}
                      className={`text-node__tb-menu-item${data.highlight === h.value ? ' text-node__tb-menu-item--active' : ''}`}
                      onMouseDown={keepFocus(() => { update({ highlight: h.value }); setOpenMenu(null); })}
                    >
                      <span className="text-node__tb-color" style={{ background: themeHighlight(theme, h.value) ?? 'transparent' }} />
                      {h.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Icon */}
            <div className="text-node__tb-menu-wrap">
              <button
                type="button"
                className={`text-node__tb-swatch-btn${openMenu === 'icon' ? ' text-node__tb-select--open' : ''}`}
                onMouseDown={keepFocus(() => toggleMenu('icon'))}
                title="Icono junto al texto"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'icon'}
              >
                <Shapes size={16} />
                <span className="text-node__tb-chev" aria-hidden>▾</span>
              </button>
              {openMenu === 'icon' && (
                <div className="text-node__tb-menu text-node__tb-menu--icons nowheel" role="menu">
                  <button
                    type="button"
                    className="text-node__tb-menu-item text-node__tb-icon-none"
                    onMouseDown={keepFocus(() => { update({ icon: undefined }); setOpenMenu(null); })}
                  >Sin icono</button>
                  {PALETTE.map(({ type, label }) => {
                    const Icon = TEXT_ICONS[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        role="menuitemradio"
                        aria-checked={data.icon === type}
                        aria-label={label}
                        title={label}
                        className={`text-node__tb-icon-btn${data.icon === type ? ' text-node__tb-icon-btn--active' : ''}`}
                        onMouseDown={keepFocus(() => { update({ icon: type }); setOpenMenu(null); })}
                      ><Icon size={22} /></button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {TextIcon && <span className="text-node__icon" style={{ color, '--icon-paper': theme.iconPaper ?? highlight ?? theme.canvas } as React.CSSProperties}><TextIcon size="0.9em" /></span>}

        {editing && !isResized && (
          <span ref={sizerRef} className="text-node__sizer" style={textStyle} aria-hidden="true">
            {widestLine || 'Escribe aquí…'}
          </span>
        )}

        {editing ? (
          <textarea
            ref={ref}
            className="text-node__input"
            style={textStyle}
            value={draft}
            placeholder="Escribe aquí…"
            onChange={(e) => { setDraft(e.target.value); autoHeight(e.target); }}
            onBlur={commit}
            onKeyDown={(e) => {
              // Enter = new line (textarea default). Ctrl/Cmd+Enter or Esc = save and finish.
              if ((e.key === 'Enter' && (e.ctrlKey || e.metaKey)) || e.key === 'Escape') {
                e.preventDefault();
                commit();
              }
            }}
          />
        ) : (
          <span
            className={`text-node__text${!data.text ? ' text-node__text--placeholder' : ''}`}
            style={data.text ? textStyle : undefined}
            onDoubleClick={startEdit}
          >
            {data.text || 'Doble clic para escribir…'}
          </span>
        )}
      </div>
    </>
  );
}
