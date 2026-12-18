import { NODE_KINDS, type FillTone, type InfographicTheme, type NodeKind, type Tint } from '../types/diagram.types';
import { KIND_CATEGORY, type NodeCategory } from './diagram.constants';

type FillTint = Exclude<Tint, 'none'>;

/** `badge` fills icon circles and status pills; `area` is the softer fill used by groups. */
/** `strong` carries white text and `line` outlines groups and cards; missing = the theme has no such variant. */
type TintFill = { label: string; badge: string; area: string; strong?: string; line?: string };

/** Color a connector gets until the user picks one. Each theme translates it like any other color. */
export const DEFAULT_CONNECTOR = '#9a4a20';
/** Distance between grid lines, in canvas pixels. */
export const GRID_GAP = 29.63;

export interface InfographicThemeDef {
  label: string;
  title: string;
  canvas: string;
  /** Same color as the canvas = no visible grid. */
  grid: string;
  /** Outline of cards and groups. */
  line: string;
  dashedConnectors: boolean;
  /** Text and icons drawn on top of a tint's `badge`. */
  badgeInk: string;
  /** Text on top of a highlight. Missing = keeps its own color. */
  highlightInk?: string;
  /** Pill without a tint. */
  plainPill: { fill: string; ink: string };
  /** Inner "paper" of the icons. Missing = whatever is behind the icon. */
  iconPaper?: string;
  tints: Record<FillTint, TintFill>;
  /** How the theme shows the colors offered by the text and connector menus. Others are kept as they are. */
  colors: Record<string, { color: string; name?: string }>;
  /** How it shows the text highlights; null = not drawn. */
  highlights: Record<string, string | null>;
  /** CSS variables read by the "Infografía" block of index.css. */
  vars: Record<`--ig-${string}`, string>;
}

const CLEAN_FONT = '"Segoe UI", Inter, ui-sans-serif, system-ui, sans-serif';

export const INFOGRAPHIC_THEMES: Record<InfographicTheme, InfographicThemeDef> = {
  infographic: {
    label: 'Cómic',
    title: 'Letra tipo cómic y colores pastel',
    canvas: '#f6f6f6',
    grid: '#e7e7e7',
    line: '#8d8fa3',
    dashedConnectors: true,
    badgeInk: '#22223b',
    plainPill: { fill: '#ffffff', ink: '#22223b' },
    iconPaper: '#ffffff',
    tints: {
      pink:   { label: 'Rosa',     badge: '#fcd3da', area: '#fdecef' },
      lilac:  { label: 'Lila',     badge: '#dcd6f7', area: '#eeebf9' },
      blue:   { label: 'Azul',     badge: '#c9d6ff', area: '#e8ecfa' },
      teal:   { label: 'Turquesa', badge: '#c3e8ea', area: '#e2f3f4' },
      green:  { label: 'Verde',    badge: '#bfe6b4', area: '#e4f1df' },
      yellow: { label: 'Amarillo', badge: '#ffe08a', area: '#fdf4d8' },
      peach:  { label: 'Durazno',  badge: '#ffdfc8', area: '#fbeee3' },
      grey:   { label: 'Gris',     badge: '#e4e4ea', area: '#ededf1' },
    },
    colors: {},
    highlights: {},
    vars: {
      '--ig-font': '"Comic Sans MS", "Shantell Sans", "Comic Neue", cursive',
      '--ig-ink': '#22223b',
      '--ig-muted': '#6b6b7b',
      '--ig-line': '#8d8fa3',
      '--ig-card': '#ffffff',
      '--ig-radius': '14px',
      '--ig-badge-line': '#8d8fa3',
      '--ig-badge-ink': '#22223b',
      '--ig-bare-ink': '#22223b',
      '--ig-title-fill': '#ffffff',
      '--ig-title-ink': '#22223b',
      '--ig-title-line': '#22223b',
      '--ig-title-radius': '15px',
      '--ig-pill-line': '#22223b',
      '--ig-pill-radius': '999px',
      '--ig-link-label': '#fff3ea',
    },
  },
  vivid: {
    label: 'Vivo',
    title: 'Fondo blanco y colores intensos',
    canvas: '#ffffff',
    grid: '#ffffff',
    line: '#94a3b8',
    dashedConnectors: true,
    badgeInk: '#111827',
    highlightInk: '#ffffff',
    plainPill: { fill: '#ffffff', ink: '#111827' },
    iconPaper: '#ffffff',
    tints: {
      pink:   { label: 'Rosa',     badge: '#ffc2d4', area: '#fff2f6', strong: '#be185d', line: '#d6336c' },
      lilac:  { label: 'Morado',   badge: '#d3c4fa', area: '#f8f5ff', strong: '#6d4bc4', line: '#7c5fd0' },
      blue:   { label: 'Azul',     badge: '#c7d0ff', area: '#f0f3ff', strong: '#3f4fd0', line: '#4b5bd6' },
      teal:   { label: 'Celeste',  badge: '#93e5fb', area: '#effcff', strong: '#0e6f9e', line: '#1482ad' },
      green:  { label: 'Verde',    badge: '#b5f5a5', area: '#f0fdf1', strong: '#15803d', line: '#1f9d4d' },
      yellow: { label: 'Amarillo', badge: '#ffe27a', area: '#fffbea', strong: '#a16207', line: '#ca9a04' },
      peach:  { label: 'Naranja',  badge: '#ffd0a6', area: '#fff6ed', strong: '#c2410c', line: '#ea7a2f' },
      grey:   { label: 'Gris',     badge: '#dde1e8', area: '#f7f8fa', strong: '#475569', line: '#94a3b8' },
    },
    colors: {},
    highlights: { '#ffe15c': '#b7791f', '#bfe6b4': '#1aa34a', '#c9d6ff': '#4b5bd6', '#fcd3da': '#d6336c', '#c3e8ea': '#0a8fc4', '#dcd6f7': '#6670f5' },
    vars: {
      '--ig-font': 'Inter, "Segoe UI", ui-sans-serif, system-ui, sans-serif',
      '--ig-ink': '#111827',
      '--ig-muted': '#4b5563',
      '--ig-line': '#94a3b8',
      '--ig-card': '#ffffff',
      '--ig-radius': '10px',
      '--ig-badge-line': 'transparent',
      '--ig-badge-ink': '#111827',
      '--ig-bare-ink': '#111827',
      '--ig-title-fill': '#111827',
      '--ig-title-ink': '#ffffff',
      '--ig-title-line': 'transparent',
      '--ig-title-radius': '15px',
      '--ig-pill-line': 'transparent',
      '--ig-pill-radius': '999px',
      '--ig-link-label': '#ffffff',
    },
  },
  corporate: {
    label: 'Corporativo',
    title: 'Fondo blanco y colores sobrios',
    canvas: '#ffffff',
    grid: '#ffffff',
    line: '#cbd5e1',
    dashedConnectors: false,
    badgeInk: '#ffffff',
    plainPill: { fill: '#e0e7ff', ink: '#1e3a8a' },
    tints: {
      pink:   { label: 'Rojo',     badge: '#b4233c', area: '#fdf3f5' },
      lilac:  { label: 'Índigo',   badge: '#4f46e5', area: '#f4f3fd' },
      blue:   { label: 'Azul',     badge: '#1d4ed8', area: '#f1f5fd' },
      teal:   { label: 'Turquesa', badge: '#0f766e', area: '#eff8f7' },
      green:  { label: 'Verde',    badge: '#15803d', area: '#eff8f2' },
      yellow: { label: 'Petróleo', badge: '#0e7490', area: '#f1f5f9' },
      peach:  { label: 'Marino',   badge: '#1e3a8a', area: '#f8fafc' },
      grey:   { label: 'Gris',     badge: '#475569', area: '#f8fafc' },
    },
    colors: {
      '#0f172a': { color: '#1e3a8a', name: 'Marino' },
      '#22223b': { color: '#1e3a8a' },
      '#9a4a20': { color: '#1d4ed8', name: 'Azul principal' },
      '#64748b': { color: '#526077' },
      '#6366f1': { color: '#1d4ed8', name: 'Azul principal' },
      '#16a34a': { color: '#15803d' },
      '#0ea5e9': { color: '#0369a1' },
      '#ea580c': { color: '#c2410c' },
      '#f59e0b': { color: '#b45309' },
    },
    highlights: { '#ffe15c': null, '#bfe6b4': null, '#c9d6ff': null, '#fcd3da': null, '#c3e8ea': null, '#dcd6f7': null },
    vars: {
      '--ig-font': CLEAN_FONT,
      '--ig-ink': '#0f172a',
      '--ig-muted': '#526077',
      '--ig-line': '#cbd5e1',
      '--ig-card': '#ffffff',
      '--ig-radius': '8px',
      '--ig-badge-line': 'transparent',
      '--ig-badge-ink': '#ffffff',
      '--ig-bare-ink': '#1d4ed8',
      '--ig-title-fill': '#1e3a8a',
      '--ig-title-ink': '#ffffff',
      '--ig-title-line': '#1e3a8a',
      '--ig-title-radius': '6px',
      '--ig-pill-line': 'transparent',
      '--ig-pill-radius': '6px',
      '--ig-link-label': '#ffffff',
    },
  },
  dark: {
    label: 'Oscuro',
    title: 'Fondo azul noche y colores vivos',
    canvas: '#0b1020',
    grid: '#141c33',
    line: '#3a4876',
    dashedConnectors: true,
    badgeInk: '#0b1020',
    plainPill: { fill: '#22305a', ink: '#f1f5ff' },
    tints: {
      pink:   { label: 'Rosa',     badge: '#fb7185', area: '#25162c' },
      lilac:  { label: 'Lila',     badge: '#a78bfa', area: '#19183a' },
      blue:   { label: 'Azul',     badge: '#60a5fa', area: '#101a36' },
      teal:   { label: 'Turquesa', badge: '#2dd4bf', area: '#0e2232' },
      green:  { label: 'Verde',    badge: '#4ade80', area: '#0f2230' },
      yellow: { label: 'Amarillo', badge: '#fbbf24', area: '#1d1b2a' },
      peach:  { label: 'Naranja',  badge: '#fb923c', area: '#22192a' },
      grey:   { label: 'Gris',     badge: '#94a3b8', area: '#141b30' },
    },
    colors: {
      '#0f172a': { color: '#f1f5ff', name: 'Blanco' },
      '#22223b': { color: '#f1f5ff' },
      '#9a4a20': { color: '#fdba74', name: 'Durazno' },
      '#94a3b8': { color: '#a9b8dc' },
      '#64748b': { color: '#a9b8dc' },
      '#6366f1': { color: '#7dd3fc', name: 'Celeste' },
      '#0ea5e9': { color: '#38bdf8' },
      '#2563eb': { color: '#60a5fa' },
      '#16a34a': { color: '#4ade80' },
      '#15803d': { color: '#4ade80' },
      '#dc2626': { color: '#fb7185' },
      '#b91c1c': { color: '#fb7185' },
      '#ea580c': { color: '#fb923c' },
      '#f59e0b': { color: '#fbbf24' },
    },
    highlights: { '#ffe15c': '#854d0e', '#bfe6b4': '#166534', '#c9d6ff': '#1d4ed8', '#fcd3da': '#9f1239', '#c3e8ea': '#115e59', '#dcd6f7': '#5b21b6' },
    vars: {
      '--ig-font': CLEAN_FONT,
      '--ig-ink': '#f1f5ff',
      '--ig-muted': '#a9b8dc',
      '--ig-line': '#3a4876',
      '--ig-card': '#172140',
      '--ig-radius': '14px',
      '--ig-badge-line': 'transparent',
      '--ig-badge-ink': '#0b1020',
      '--ig-bare-ink': '#7dd3fc',
      '--ig-title-fill': '#0b1020',
      '--ig-title-ink': '#f1f5ff',
      '--ig-title-line': '#7dd3fc',
      '--ig-title-radius': '15px',
      '--ig-pill-line': 'transparent',
      '--ig-pill-radius': '999px',
      '--ig-link-label': '#0b1020',
      // Classic icons and C4 titles sit directly on the canvas, so they need a light color too.
      '--ig-on-canvas': '#f1f5ff',
    },
  },
};

const CATEGORY_TINT: Record<NodeCategory, FillTint> = {
  compute: 'blue',
  data: 'teal',
  messaging: 'lilac',
  observability: 'peach',
  security: 'pink',
  ai: 'yellow',
};

/** Tint an element gets until the user picks one. Docker's logo reads better without a circle. */
export function getDefaultTint(kind: NodeKind): Tint {
  return kind === NODE_KINDS.DOCKER ? 'none' : CATEGORY_TINT[KIND_CATEGORY[kind] ?? 'compute'];
}

export function tintColor(theme: InfographicThemeDef, tint: Tint, use: 'badge' | 'area'): string {
  return tint === 'none' ? 'transparent' : theme.tints[tint][use];
}

export function tintLine(theme: InfographicThemeDef, tint: Tint): string {
  return (tint !== 'none' && theme.tints[tint].line) || theme.line;
}

/** Fill of a group or pill, and the text color that reads on it. */
export function toneFill(theme: InfographicThemeDef, tint: Tint, tone: FillTone | undefined, usual: FillTone): { fill: string; ink: string } {
  if (tint === 'none') return { fill: 'transparent', ink: theme.vars['--ig-ink'] };
  const { area, badge, strong } = theme.tints[tint];
  // Only themes with a strong fill offer tones; the rest keep each element's usual one.
  const used = strong ? tone ?? usual : usual;
  if (used === 'soft') return { fill: area, ink: theme.vars['--ig-ink'] };
  if (used === 'strong' && strong) return { fill: strong, ink: '#ffffff' };
  return { fill: badge, ink: theme.badgeInk };
}

/** The theme's version of a text or connector color. */
export function themeColor(theme: InfographicThemeDef, color: string): string {
  return theme.colors[color.toLowerCase()]?.color ?? color;
}

export function themeHighlight(theme: InfographicThemeDef, highlight: string | undefined): string | undefined {
  if (!highlight) return undefined;
  const themed = theme.highlights[highlight.toLowerCase()];
  return themed === undefined ? highlight : themed ?? undefined;
}
