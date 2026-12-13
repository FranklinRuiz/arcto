import { NODE_KINDS, type InfographicTheme, type NodeKind, type Tint } from '../types/diagram.types';
import { KIND_CATEGORY, type NodeCategory } from './diagram.constants';

type FillTint = Exclude<Tint, 'none'>;

/** `badge` fills icon circles and status pills; `area` is the softer fill used by groups. */
type TintFill = { label: string; badge: string; area: string };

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
    title: 'Letra tipo cómic, colores pastel y conectores punteados',
    canvas: '#ffffff',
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
  corporate: {
    label: 'Corporativo',
    title: 'Letra limpia, fondo blanco, colores sobrios y conectores sólidos',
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
    highlights: { '#ffe15c': null, '#bfe6b4': null, '#c9d6ff': null, '#fcd3da': null },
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
    title: 'Letra limpia, fondo azul noche y colores vivos',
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
    highlights: { '#ffe15c': '#854d0e', '#bfe6b4': '#166534', '#c9d6ff': '#1d4ed8', '#fcd3da': '#9f1239' },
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

/** The theme's version of a text or connector color. */
export function themeColor(theme: InfographicThemeDef, color: string): string {
  return theme.colors[color.toLowerCase()]?.color ?? color;
}

export function themeHighlight(theme: InfographicThemeDef, highlight: string | undefined): string | undefined {
  if (!highlight) return undefined;
  const themed = theme.highlights[highlight.toLowerCase()];
  return themed === undefined ? highlight : themed ?? undefined;
}
