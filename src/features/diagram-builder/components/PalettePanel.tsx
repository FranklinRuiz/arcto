import { useEffect, useRef, useState } from 'react';
import { getKindStyle } from '../constants/diagram.constants';
import { C4_COLORS, c4HasTechnology, formatC4Meta } from '../constants/c4.constants';
import { DEFAULT_CONNECTOR, getDefaultTint, themeColor } from '../constants/infographic.constants';
import { useInfographicTheme } from './InfographicThemeContext';
import type { CardLayout, CardTextSize, EdgeShape, FillTone, Tint, C4BoundaryData, C4NodeData, C4TitleData, GroupFormData, LabelFormData, NodeFormData, NodeKind, SoftwareEdge, SoftwareNode } from '../types/diagram.types';
import { buildNodeFormFromNode } from '../utils/diagramFactory';
import { getIconMap } from './icons/DiagramIcons';
import { KindPicker } from './KindPicker';
import { C4ShapeSvg } from './c4/C4ShapeSvg';

interface PalettePanelProps {
  infographic: boolean;
  selectedNode: SoftwareNode | null;
  selectedEdge: SoftwareEdge | null;
  toggleEdgeAsync: (edgeId: string) => void;
  liveUpdateNode: (nodeId: string, patch: Partial<NodeFormData>) => void;
  liveUpdateGroup: (nodeId: string, patch: Partial<GroupFormData>) => void;
  liveUpdateLabel: (nodeId: string, patch: Partial<LabelFormData>) => void;
  liveUpdateC4: (nodeId: string, patch: Partial<C4NodeData> | Partial<C4BoundaryData> | Partial<C4TitleData>) => void;
  liveUpdateEdge: (edgeId: string, patch: { label?: string; technology?: string; color?: string; strokeWidth?: number; shape?: EdgeShape }) => void;
}

const PRESET_COLORS = [
  { value: '#5B6472', label: 'Gris' },
  { value: '#1D5A96', label: 'Azul' },
  { value: '#0B6152', label: 'Teal' },
  { value: '#7A5A22', label: 'Ámbar' },
  { value: '#4A3F82', label: 'Púrpura' },
  { value: '#8C3B3B', label: 'Rojo' },
];

/** Tint swatches of the infographic theme in use, plus a "none" option. */
function TintField({ label, noneLabel, value, onChange }: { label: string; noneLabel: string; value: Tint; onChange: (tint: Tint) => void }) {
  const { tints } = useInfographicTheme();
  return (
    <div className="form-field">
      <span>{label}</span>
      <div className="group-color-grid">
        {(Object.entries(tints) as Array<[keyof typeof tints, (typeof tints)[keyof typeof tints]]>).map(([tint, { label: name, badge }]) => (
          <button
            key={tint}
            type="button"
            className={`group-color-swatch${value === tint ? ' group-color-swatch--active' : ''}`}
            style={{ background: badge }}
            title={name}
            aria-label={name}
            onClick={() => onChange(tint)}
          />
        ))}
        <button
          type="button"
          className={`group-color-swatch group-color-swatch--none${value === 'none' ? ' group-color-swatch--active' : ''}`}
          title={noneLabel}
          aria-label={noneLabel}
          onClick={() => onChange('none')}
        />
      </div>
    </div>
  );
}

const FILL_TONES: Array<{ value: FillTone; label: string; fill: 'area' | 'badge' | 'strong' }> = [
  { value: 'soft',   label: 'Suave',  fill: 'area' },
  { value: 'medium', label: 'Medio',  fill: 'badge' },
  { value: 'strong', label: 'Fuerte', fill: 'strong' },
];

/** How strong the fill is. Hidden in themes without a strong fill. */
function ToneField({ tint, value, onChange }: { tint: Tint; value: FillTone; onChange: (tone: FillTone) => void }) {
  const { tints } = useInfographicTheme();
  if (tint === 'none' || !tints[tint].strong) return null;
  return (
    <div className="form-field">
      <span>Tono</span>
      <div className="style-grid style-grid--3">
        {FILL_TONES.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`style-btn${value === option.value ? ' style-btn--active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            <svg width="32" height="18" viewBox="0 0 32 18" aria-hidden>
              <rect x="1" y="1" width="30" height="16" rx="4" fill={tints[tint][option.fill]} stroke={tints[tint].line} strokeWidth="1.5" />
            </svg>
            <span>{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const CARD_LAYOUTS: Array<{ value: CardLayout; label: string; icon: React.ReactNode }> = [
  { value: 'row',   label: 'Horizontal', icon: <><circle cx="8" cy="9" r="4" /><path d="M16 9h12" /></> },
  { value: 'stack', label: 'Vertical',   icon: <><circle cx="16" cy="6" r="4" /><path d="M10 15h12" /></> },
  { value: 'icon',  label: 'Solo icono', icon: <circle cx="16" cy="9" r="6" /> },
];

const CARD_TEXT_SIZES: Array<{ value: CardTextSize; label: string }> = [
  { value: 's', label: 'Pequeño' },
  { value: 'm', label: 'Mediano' },
  { value: 'l', label: 'Grande' },
];

function InfographicCardFields({ form, onChange }: { form: NodeFormData; onChange: (patch: Partial<NodeFormData>) => void }) {
  const layout = form.layout ?? 'row';
  return (
    <>
      <TintField label="Color del icono" noneLabel="Sin círculo" value={form.tint ?? getDefaultTint(form.kind)} onChange={(tint) => onChange({ tint })} />
      <div className="form-field">
        <span>Diseño</span>
        <div className="style-grid style-grid--3">
          {CARD_LAYOUTS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`style-btn${layout === option.value ? ' style-btn--active' : ''}`}
              onClick={() => onChange({ layout: option.value })}
            >
              <svg width="32" height="18" viewBox="0 0 32 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>{option.icon}</svg>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>
      {layout !== 'icon' && (
        <div className="form-field">
          <span>Tamaño</span>
          <div className="style-grid style-grid--3">
            {CARD_TEXT_SIZES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`style-btn${form.textSize === option.value ? ' style-btn--active' : ''}`}
                onClick={() => onChange({ textSize: option.value })}
              >
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function SyncPreview() {
  return (
    <svg width="44" height="12" viewBox="0 0 44 12" fill="none">
      <line x1="0" y1="6" x2="36" y2="6" stroke="currentColor" strokeWidth="2" />
      <path d="M36 2 L44 6 L36 10 Z" fill="currentColor" />
    </svg>
  );
}

function AsyncPreview() {
  return (
    <svg width="44" height="12" viewBox="0 0 44 12" fill="none">
      <line x1="0" y1="6" x2="36" y2="6" stroke="currentColor" strokeWidth="2" strokeDasharray="5 3" />
      <path d="M36 2 L44 6 L36 10 Z" fill="currentColor" />
    </svg>
  );
}

const EDGE_COLORS = [
  { value: '#94a3b8', label: 'Gris' },
  { value: '#0f172a', label: 'Negro' },
  { value: '#2563eb', label: 'Azul' },
  { value: '#15803d', label: 'Verde' },
  { value: '#b91c1c', label: 'Rojo' },
];

const EDGE_WEIGHTS = [
  { value: 1.9, label: 'Delgada' },
  { value: 2.4, label: 'Normal' },
  { value: 4,   label: 'Gruesa' },
];

function WeightLine({ width }: { width: number }) {
  return (
    <svg width="28" height="10" viewBox="0 0 28 10" fill="none">
      <line x1="0" y1="5" x2="28" y2="5" stroke="currentColor" strokeWidth={width} strokeLinecap="round" />
    </svg>
  );
}

const EDGE_SHAPES = [
  { value: 'smooth' as const, label: 'En ángulo',
    icon: (
      <svg width="44" height="16" viewBox="0 0 44 16" fill="none">
        <path d="M2 14 H18 Q22 14 22 10 V6 Q22 2 26 2 H42" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  { value: 'straight' as const, label: 'Recta',
    icon: (
      <svg width="44" height="16" viewBox="0 0 44 16" fill="none">
        <line x1="2" y1="14" x2="42" y2="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  { value: 'curve' as const, label: 'Curva',
    icon: (
      <svg width="44" height="16" viewBox="0 0 44 16" fill="none">
        <path d="M2 14 C24 14 20 2 42 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
];

function EdgePropertiesPanel({ infographic, edge, onToggleAsync, onLiveUpdate }: {
  infographic: boolean;
  edge: SoftwareEdge;
  onToggleAsync: () => void;
  onLiveUpdate: (patch: { label?: string; technology?: string; color?: string; strokeWidth?: number; shape?: EdgeShape }) => void;
}) {
  const isC4 = Boolean(edge.data?.c4);
  const drawInfographic = infographic && !isC4;
  const theme = useInfographicTheme();
  const isAsync = Boolean(edge.data?.dashed);
  const edgeLabel = typeof edge.label === 'string' ? edge.label : '';
  const edgeColor = (edge.style as { stroke?: string } | undefined)?.stroke ?? (drawInfographic ? DEFAULT_CONNECTOR : '#94a3b8');
  // What the theme actually draws for a stored color.
  const shown = (color: string) => (drawInfographic ? themeColor(theme, color) : color);
  const edgeWeight = (edge.style?.strokeWidth as number | undefined) ?? 1.9;
  const edgeShape = edge.data?.shape ?? 'smooth';

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon" style={{ background: shown(edgeColor) + '22', color: shown(edgeColor) }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <line x1="1" y1="7" x2="10" y2="7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M9 4.5 L13 7 L9 9.5 Z" fill="currentColor" />
          </svg>
        </div>
        <div className="props-header__text">
          <div className="props-header__title">Conexión</div>
          <div className="props-header__subtitle">{edgeLabel || 'Sin etiqueta'}</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          {isC4 && (
            <>
              <label className="form-field">
                <span>Descripción</span>
                <input
                  value={edgeLabel}
                  onChange={(e) => onLiveUpdate({ label: e.target.value })}
                  className="form-control"
                  placeholder="Ej: Makes API requests to"
                  maxLength={80}
                />
              </label>
              <label className="form-field">
                <span>Tecnología</span>
                <input
                  value={edge.data?.technology ?? ''}
                  onChange={(e) => onLiveUpdate({ technology: e.target.value })}
                  className="form-control"
                  placeholder="Ej: JSON/HTTPS"
                  maxLength={40}
                />
              </label>
            </>
          )}
          {/* In the infographic style the theme decides between dashed and solid, so the choice has no effect there. */}
          {!drawInfographic && <div className="form-field">
            <span>Tipo</span>
            <div className="edge-type-row">
              <button type="button" className={`edge-type-btn${!isAsync ? ' edge-type-btn--active' : ''}`} onClick={() => { if (isAsync) onToggleAsync(); }}>
                <SyncPreview /><span>Síncrona</span>
              </button>
              <button type="button" className={`edge-type-btn${isAsync ? ' edge-type-btn--active' : ''}`} onClick={() => { if (!isAsync) onToggleAsync(); }}>
                <AsyncPreview /><span>Asíncrona</span>
              </button>
            </div>
          </div>}

          <div className="form-field">
            <span>Color</span>
            <div className="edge-color-row">
              {(drawInfographic ? [{ value: DEFAULT_CONNECTOR, label: 'Óxido' }, ...EDGE_COLORS.slice(1)] : EDGE_COLORS).map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`edge-color-swatch${edgeColor === c.value ? ' edge-color-swatch--active' : ''}`}
                  style={{ background: shown(c.value) }}
                  title={(drawInfographic && theme.colors[c.value]?.name) || c.label}
                  onClick={() => onLiveUpdate({ color: c.value })}
                />
              ))}
              <input
                type="color"
                className="edge-color-custom"
                value={shown(edgeColor)}
                onChange={(e) => onLiveUpdate({ color: e.target.value })}
                title="Color personalizado"
              />
            </div>
          </div>

          <div className="form-field">
            <span>Grosor</span>
            <div className="edge-weight-row">
              {EDGE_WEIGHTS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  className={`edge-weight-btn${edgeWeight === w.value ? ' edge-weight-btn--active' : ''}`}
                  onClick={() => onLiveUpdate({ strokeWidth: w.value })}
                  title={w.label}
                >
                  <WeightLine width={w.value} />
                  <span>{w.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-field">
            <span>Forma</span>
            <div className="edge-shape-row">
              {EDGE_SHAPES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`edge-shape-btn${edgeShape === s.value ? ' edge-shape-btn--active' : ''}`}
                  onClick={() => onLiveUpdate({ shape: s.value })}
                  title={s.label}
                >
                  {s.icon}
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

        </div>
        <div className="edge-hint">Doble clic en la flecha para editar la etiqueta</div>
      </div>
    </div>
  );
}


function GroupPropertiesPanel({
  infographic,
  node,
  onLiveUpdate,
}: {
  infographic: boolean;
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<GroupFormData>) => void;
}) {
  const data = node.data as unknown as { label: string; color: string; dashed?: boolean; rounded?: boolean; filled?: boolean; labelAlign?: 'left' | 'center' | 'right'; tint?: Tint; tone?: FillTone };
  const [form, setForm] = useState<GroupFormData>({
    label: data.label,
    color: data.color,
    dashed: data.dashed !== false,
    rounded: data.rounded !== false,
    filled: data.filled === true,
    labelAlign: data.labelAlign ?? 'left',
    tint: data.tint,
    tone: data.tone,
  });
  const labelRef = useRef<HTMLInputElement>(null);
  const prevNodeIdRef = useRef(node.id);

  useEffect(() => {
    if (node.id === prevNodeIdRef.current) return;
    prevNodeIdRef.current = node.id;
    const d = node.data as unknown as { label: string; color: string; dashed?: boolean; rounded?: boolean; filled?: boolean; labelAlign?: 'left' | 'center' | 'right'; tint?: Tint; tone?: FillTone };
    setForm({ label: d.label, color: d.color, dashed: d.dashed !== false, rounded: d.rounded !== false, filled: d.filled === true, labelAlign: d.labelAlign ?? 'left', tint: d.tint, tone: d.tone });
  }, [node]);

  const update = <K extends keyof GroupFormData>(field: K, value: GroupFormData[K]) => {
    setForm((p) => ({ ...p, [field]: value }));
    onLiveUpdate(node.id, { [field]: value } as Partial<GroupFormData>);
  };

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon" style={{ background: form.color + '22', color: form.color }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="1" y="1" width="11" height="11" rx={form.rounded !== false ? '2.5' : '0.5'} stroke="currentColor" strokeWidth="1.5" strokeDasharray={form.dashed !== false ? '3 2' : undefined} />
          </svg>
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{form.label || 'Sin título'}</div>
          <div className="props-header__subtitle">Contenedor</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Título</span>
            <input
              ref={labelRef}
              value={form.label}
              onChange={(e) => update('label', e.target.value)}
              className="form-control"
              placeholder="Ej: Client Network…"
              maxLength={28}
            />
          </label>
          <div className="form-field">
            <span>Alineación del título</span>
            <div className="style-grid style-grid--3">
              <button
                type="button"
                className={`style-btn${form.labelAlign === 'left' ? ' style-btn--active' : ''}`}
                onClick={() => update('labelAlign', 'left')}
                title="Alinear a la izquierda"
              >
                <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
                  <line x1="1" y1="3" x2="15" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="1" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
                </svg>
                <span>Izquierda</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.labelAlign === 'center' ? ' style-btn--active' : ''}`}
                onClick={() => update('labelAlign', 'center')}
                title="Centrar"
              >
                <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
                  <line x1="3" y1="3" x2="17" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="1" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
                </svg>
                <span>Centro</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.labelAlign === 'right' ? ' style-btn--active' : ''}`}
                onClick={() => update('labelAlign', 'right')}
                title="Alinear a la derecha"
              >
                <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
                  <line x1="5" y1="3" x2="19" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="1" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
                </svg>
                <span>Derecha</span>
              </button>
            </div>
          </div>
          {infographic ? (
            <>
              <TintField label="Color de fondo" noneLabel="Sin fondo" value={form.tint ?? 'blue'} onChange={(tint) => update('tint', tint)} />
              <ToneField tint={form.tint ?? 'blue'} value={form.tone ?? 'soft'} onChange={(tone) => update('tone', tone)} />
            </>
          ) : (
          <div className="form-field">
            <span>Color</span>
            <div className="group-color-grid">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`group-color-swatch${form.color === c.value ? ' group-color-swatch--active' : ''}`}
                  style={{ background: c.value }}
                  title={c.label}
                  onClick={() => update('color', c.value)}
                />
              ))}
              <input
                type="color"
                className="group-color-custom"
                value={form.color}
                onChange={(e) => update('color', e.target.value)}
                title="Color personalizado"
              />
            </div>
          </div>
          )}
          <div className="form-field">
            <span>Estilo</span>
            <div className="style-grid">
              <button
                type="button"
                className={`style-btn${form.dashed === false ? ' style-btn--active' : ''}`}
                onClick={() => update('dashed', false)}
                title="Borde sólido"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="4" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>Sólido</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.dashed !== false ? ' style-btn--active' : ''}`}
                onClick={() => update('dashed', true)}
                title="Borde entrecortado"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="5 3" />
                </svg>
                <span>Entrecortado</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.rounded !== false ? ' style-btn--active' : ''}`}
                onClick={() => update('rounded', true)}
                title="Esquinas ovaladas"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="7" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>Ovaladas</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.rounded === false ? ' style-btn--active' : ''}`}
                onClick={() => update('rounded', false)}
                title="Esquinas rectas"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="1" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>Rectas</span>
              </button>
            </div>
          </div>
          {!infographic && (
          <div className="form-field">
            <span>Fondo</span>
            <div className="style-grid">
              <button
                type="button"
                className={`style-btn${!form.filled ? ' style-btn--active' : ''}`}
                onClick={() => update('filled', false)}
                title="Sin fondo"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="4" stroke="currentColor" strokeWidth="2" />
                  <line x1="5" y1="2" x2="27" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span>Sin fondo</span>
              </button>
              <button
                type="button"
                className={`style-btn${form.filled ? ' style-btn--active' : ''}`}
                onClick={() => update('filled', true)}
                title="Con fondo"
              >
                <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
                  <rect x="1.5" y="1.5" width="29" height="15" rx="4" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.15" />
                </svg>
                <span>Con fondo</span>
              </button>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NodePropertiesPanel({
  infographic,
  node,
  onLiveUpdate,
}: {
  infographic: boolean;
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<NodeFormData>) => void;
}) {
  const [form, setForm] = useState<NodeFormData>(() => buildNodeFormFromNode(node));
  const labelRef = useRef<HTMLInputElement>(null);
  const prevNodeIdRef = useRef(node.id);

  useEffect(() => {
    if (node.id === prevNodeIdRef.current) return;
    prevNodeIdRef.current = node.id;
    setForm(buildNodeFormFromNode(node));
  }, [node]);

  const patchForm = (patch: Partial<NodeFormData>) => {
    setForm((p) => ({ ...p, ...patch }));
    onLiveUpdate(node.id, patch);
  };
  const update = <K extends keyof NodeFormData>(field: K, value: NodeFormData[K]) => patchForm({ [field]: value } as Partial<NodeFormData>);

  const c = getKindStyle(form.kind);
  const KindIcon = getIconMap(infographic)[form.kind];

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon" style={{ color: c.color, background: c.bg }}>
          {KindIcon && <KindIcon size={14} />}
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{form.label || 'Sin nombre'}</div>
          <div className="props-header__subtitle">{form.subtitle || (infographic ? 'Tarjeta' : 'Sin tecnología')}</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Nombre</span>
            {infographic ? (
              <textarea
                value={form.label}
                onChange={(e) => update('label', e.target.value)}
                className="form-control"
                placeholder="Enter para pasar a otra línea"
                rows={2}
                maxLength={60}
              />
            ) : (
              <input
                ref={labelRef}
                value={form.label}
                onChange={(e) => update('label', e.target.value)}
                className="form-control"
                placeholder="Ej: API Gateway…"
                maxLength={28}
              />
            )}
          </label>
          <label className="form-field">
            <span>{infographic ? 'Subtítulo (opcional)' : 'Tecnología'}</span>
            <input
              value={form.subtitle}
              onChange={(e) => update('subtitle', e.target.value)}
              className="form-control"
              placeholder="Ej: React, Kafka…"
              maxLength={28}
            />
          </label>
          <div className="form-field">
            <span>Tipo</span>
            <KindPicker value={form.kind} infographic={infographic} onChange={(kind) => update('kind', kind)} />
          </div>
          {infographic && <InfographicCardFields form={form} onChange={patchForm} />}
        </div>
      </div>
    </div>
  );
}

function LabelPropertiesPanel({
  infographic,
  node,
  onLiveUpdate,
}: {
  infographic: boolean;
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<LabelFormData>) => void;
}) {
  const data = node.data as unknown as { text: string; color: string; rotation: number; bold?: boolean; tint?: Tint; tone?: FillTone };
  const [form, setForm] = useState<LabelFormData>({ text: data.text, color: data.color, rotation: data.rotation ?? 0, bold: data.bold ?? false, tint: data.tint, tone: data.tone });
  const prevNodeIdRef = useRef(node.id);

  useEffect(() => {
    if (node.id === prevNodeIdRef.current) return;
    prevNodeIdRef.current = node.id;
    const d = node.data as unknown as { text: string; color: string; rotation: number; bold?: boolean; tint?: Tint; tone?: FillTone };
    setForm({ text: d.text, color: d.color, rotation: d.rotation ?? 0, bold: d.bold ?? false, tint: d.tint, tone: d.tone });
  }, [node]);

  const update = <K extends keyof LabelFormData>(field: K, value: LabelFormData[K]) => {
    setForm((p) => ({ ...p, [field]: value }));
    onLiveUpdate(node.id, { [field]: value } as Partial<LabelFormData>);
  };

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon" style={{ background: form.color + '22', color: form.color }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="1" y="3" width="11" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{form.text || 'Etiqueta'}</div>
          <div className="props-header__subtitle">Caja de texto</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Texto</span>
            <div className="label-text-row">
              <input
                value={form.text}
                onChange={(e) => update('text', e.target.value)}
                className="form-control"
                placeholder="Ej: Validar usuario…"
                maxLength={40}
              />
              <button
                type="button"
                className={`label-bold-btn${form.bold ? ' label-bold-btn--active' : ''}`}
                onClick={() => update('bold', !form.bold)}
                title="Negrita"
              >
                <b>B</b>
              </button>
            </div>
          </label>
          {infographic ? (
            <>
              <TintField label="Color" noneLabel="Blanco" value={form.tint ?? 'yellow'} onChange={(tint) => update('tint', tint)} />
              <ToneField tint={form.tint ?? 'yellow'} value={form.tone ?? 'medium'} onChange={(tone) => update('tone', tone)} />
            </>
          ) : (
          <div className="form-field">
            <span>Color</span>
            <div className="group-color-grid">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`group-color-swatch${form.color === c.value ? ' group-color-swatch--active' : ''}`}
                  style={{ background: c.value }}
                  title={c.label}
                  onClick={() => update('color', c.value)}
                />
              ))}
              <input
                type="color"
                className="group-color-custom"
                value={form.color}
                onChange={(e) => update('color', e.target.value)}
                title="Color personalizado"
              />
            </div>
          </div>
          )}
          <div className="form-field">
            <span>Rotación</span>
            <div className="rotation-presets">
              {[-90, -45, 0, 45, 90].map((angle) => (
                <button
                  key={angle}
                  type="button"
                  className={`rotation-preset-btn${form.rotation === angle ? ' rotation-preset-btn--active' : ''}`}
                  onClick={() => update('rotation', angle)}
                >
                  {angle}°
                </button>
              ))}
            </div>
            <div className="rotation-slider-row">
              <input
                type="range"
                min="-180"
                max="180"
                step="1"
                value={form.rotation}
                onChange={(e) => update('rotation', Number(e.target.value))}
                className="rotation-slider"
              />
              <input
                type="number"
                min="-180"
                max="180"
                value={form.rotation}
                onChange={(e) => update('rotation', Math.min(180, Math.max(-180, Number(e.target.value))))}
                className="rotation-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function C4ColorField({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  return (
    <div className="form-field">
      <span>Color</span>
      <div className="group-color-grid">
        {C4_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            className={`group-color-swatch${color === c.value ? ' group-color-swatch--active' : ''}`}
            style={{ background: c.value }}
            title={c.label}
            onClick={() => onChange(c.value)}
          />
        ))}
        <input
          type="color"
          className="group-color-custom"
          value={color}
          onChange={(e) => onChange(e.target.value)}
          title="Color personalizado"
        />
      </div>
    </div>
  );
}

function C4NodePropertiesPanel({
  node,
  onLiveUpdate,
}: {
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<C4NodeData>) => void;
}) {
  const data = node.data as unknown as C4NodeData;
  const update = (patch: Partial<C4NodeData>) => onLiveUpdate(node.id, patch);

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon c4-props-icon">
          <C4ShapeSvg shape={data.shape} width={24} height={data.shape === 'person' ? 24 : 16} color={data.color} strokeWidth={1.6} detail={0.12} />
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{data.label || 'Sin nombre'}</div>
          <div className="props-header__subtitle">{formatC4Meta(data.c4Type, c4HasTechnology(data.shape, data.c4Type) ? data.technology : '') || 'Elemento C4'}</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Nombre</span>
            <input value={data.label} onChange={(e) => update({ label: e.target.value })} className="form-control" placeholder="Ej: Internet Banking System" maxLength={60} />
          </label>
          <label className="form-field">
            <span>Tipo</span>
            <input value={data.c4Type} onChange={(e) => update({ c4Type: e.target.value })} className="form-control" placeholder="Ej: Software System, Container" maxLength={40} />
          </label>
          {c4HasTechnology(data.shape, data.c4Type) && (
            <label className="form-field">
              <span>Tecnología</span>
              <input value={data.technology} onChange={(e) => update({ technology: e.target.value })} className="form-control" placeholder="Ej: Java y Spring Boot" maxLength={60} />
            </label>
          )}
          <label className="form-field">
            <span>Descripción</span>
            <textarea value={data.description} onChange={(e) => update({ description: e.target.value })} className="form-control" placeholder="Qué hace este elemento" rows={3} maxLength={200} />
          </label>
          <C4ColorField color={data.color} onChange={(color) => update({ color })} />
        </div>
      </div>
    </div>
  );
}

const C4_BOUNDARY_TITLES: Record<C4BoundaryData['variant'], string> = {
  boundary: 'Límite C4',
  deployment: 'Nodo de despliegue',
  group: 'Grupo C4',
};

function C4TitlePropertiesPanel({
  node,
  onLiveUpdate,
}: {
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<C4TitleData>) => void;
}) {
  const data = node.data as unknown as C4TitleData;
  const update = (patch: Partial<C4TitleData>) => onLiveUpdate(node.id, patch);

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon c4-props-icon">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#444444" strokeLinecap="round">
            <path d="M1.5 4.5h11" strokeWidth="1.8" />
            <path d="M1.5 9h8" strokeWidth="1.2" />
          </svg>
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{data.label || 'Sin título'}</div>
          <div className="props-header__subtitle">Título del diagrama</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Título</span>
            <input value={data.label} onChange={(e) => update({ label: e.target.value })} className="form-control" placeholder="Ej: System Context View: Internet Banking System" maxLength={120} />
          </label>
          <label className="form-field">
            <span>Descripción</span>
            <textarea value={data.description} onChange={(e) => update({ description: e.target.value })} className="form-control" placeholder="Ej: The system context diagram for a fictional Internet Banking System" rows={3} maxLength={240} />
          </label>
        </div>
      </div>
    </div>
  );
}

function C4BoundaryPropertiesPanel({
  node,
  onLiveUpdate,
}: {
  node: SoftwareNode;
  onLiveUpdate: (nodeId: string, patch: Partial<C4BoundaryData>) => void;
}) {
  const data = node.data as unknown as C4BoundaryData;
  const update = (patch: Partial<C4BoundaryData>) => onLiveUpdate(node.id, patch);

  return (
    <div className="node-props-panel">
      <div className="props-header">
        <div className="props-header__icon" style={{ background: data.color + '22', color: data.color }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="1" y="1" width="11" height="11" rx={data.variant === 'group' ? '0.5' : '2.5'} stroke="currentColor" strokeWidth="1.5" strokeDasharray={data.variant === 'group' ? '1 2' : undefined} />
          </svg>
        </div>
        <div className="props-header__text">
          <div className="props-header__title">{data.label || 'Sin nombre'}</div>
          <div className="props-header__subtitle">{C4_BOUNDARY_TITLES[data.variant]}</div>
        </div>
      </div>
      <div className="props-body">
        <div className="form-grid">
          <label className="form-field">
            <span>Nombre</span>
            <input value={data.label} onChange={(e) => update({ label: e.target.value })} className="form-control" placeholder="Ej: Internet Banking System" maxLength={60} />
          </label>
          {data.variant === 'boundary' && (
            <label className="form-field">
              <span>Tipo</span>
              <input value={data.c4Type} onChange={(e) => update({ c4Type: e.target.value })} className="form-control" placeholder="Ej: Software System, Container" maxLength={40} />
            </label>
          )}
          {data.variant === 'deployment' && (
            <>
              <label className="form-field">
                <span>Tecnología</span>
                <input value={data.technology} onChange={(e) => update({ technology: e.target.value })} className="form-control" placeholder="Ej: Docker, AWS Region" maxLength={60} />
              </label>
              <label className="form-field">
                <span>Instancias</span>
                <input value={data.instances} onChange={(e) => update({ instances: e.target.value })} className="form-control" placeholder="Ej: x1..10" maxLength={12} />
              </label>
            </>
          )}
          <C4ColorField color={data.color} onChange={(color) => update({ color })} />
        </div>
      </div>
    </div>
  );
}

export function PalettePanel({ infographic, selectedNode, selectedEdge, toggleEdgeAsync, liveUpdateNode, liveUpdateGroup, liveUpdateLabel, liveUpdateC4, liveUpdateEdge }: PalettePanelProps) {
  const nodeType = selectedNode?.type as string | undefined;
  const isSoftwareSelected = nodeType === 'softwareNode' || nodeType === 'iconNode';
  const isGroupSelected = nodeType === 'groupNode';
  const isLabelSelected = nodeType === 'labelNode';

  if (nodeType === 'c4Node' && selectedNode) {
    return (
      <section className="palette-section">
        <C4NodePropertiesPanel node={selectedNode} onLiveUpdate={liveUpdateC4} />
      </section>
    );
  }

  if (nodeType === 'c4Title' && selectedNode) {
    return (
      <section className="palette-section">
        <C4TitlePropertiesPanel node={selectedNode} onLiveUpdate={liveUpdateC4} />
      </section>
    );
  }

  if (nodeType === 'c4Boundary' && selectedNode) {
    return (
      <section className="palette-section">
        <C4BoundaryPropertiesPanel node={selectedNode} onLiveUpdate={liveUpdateC4} />
      </section>
    );
  }

  if (isLabelSelected && selectedNode) {
    return (
      <section className="palette-section">
        <LabelPropertiesPanel infographic={infographic} node={selectedNode} onLiveUpdate={liveUpdateLabel} />
      </section>
    );
  }

  if (isGroupSelected && selectedNode) {
    return (
      <section className="palette-section">
        <GroupPropertiesPanel infographic={infographic} node={selectedNode} onLiveUpdate={liveUpdateGroup} />
      </section>
    );
  }

  if (isSoftwareSelected && selectedNode) {
    return (
      <section className="palette-section">
        <NodePropertiesPanel infographic={infographic} node={selectedNode} onLiveUpdate={liveUpdateNode} />
      </section>
    );
  }

  if (selectedEdge) {
    return (
      <section className="palette-section">
        <EdgePropertiesPanel
          infographic={infographic}
          edge={selectedEdge}
          onToggleAsync={() => toggleEdgeAsync(selectedEdge.id)}
          onLiveUpdate={(patch) => liveUpdateEdge(selectedEdge.id, patch)}
        />
      </section>
    );
  }

  return null;
}
