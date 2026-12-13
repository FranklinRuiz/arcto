import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  Activity, AlertTriangle, BrushCleaning, CheckCheck, ChevronRight,
  Download, FileImage, FileJson, Layers, LayoutGrid, Loader2,
  LayoutTemplate, MoreHorizontal, Redo2, Trash2, Undo2, Upload, Video,
} from 'lucide-react';
import { INFOGRAPHIC_THEMES } from '../constants/infographic.constants';
import type { AlignAxis, DiagramStyle, InfographicTheme } from '../types/diagram.types';
import type { SizeMode } from './DiagramCanvas';

const ALIGN_ACTIONS: { axis: AlignAxis; title: string; icon: React.ReactNode }[] = [
  {
    axis: 'center-h', title: 'Centrar horizontalmente',
    icon: (
      <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
        <line x1="7.5" y1="1" x2="7.5" y2="14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="2" y="3" width="11" height="3" rx="1" fill="currentColor" />
        <rect x="4" y="9" width="7" height="3" rx="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    axis: 'center-v', title: 'Centrar verticalmente',
    icon: (
      <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
        <line x1="1" y1="7.5" x2="14" y2="7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="2" y="2" width="3" height="11" rx="1" fill="currentColor" />
        <rect x="9" y="4" width="3" height="7" rx="1" fill="currentColor" />
      </svg>
    ),
  },
];

const SIZE_MODES: { key: SizeMode; label: string; title: string }[] = [
  { key: 'compact',      label: 'S', title: 'Vista compacta' },
  { key: 'standard',     label: 'M', title: 'Vista estándar' },
  { key: 'presentation', label: 'L', title: 'Vista presentación' },
];

const THEME_KEYS = Object.keys(INFOGRAPHIC_THEMES) as InfographicTheme[];

interface AppToolbarProps {
  isLibraryOpen: boolean;
  hasSelection: boolean;
  selectedNodesCount: number;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: 'saved' | 'saving' | 'error';
  diagramTitle: string;
  onTitleChange: (title: string) => void;
  onToggleLibrary: () => void;
  undo: () => void;
  redo: () => void;
  deleteSelected: () => void;
  alignNodes: (axis: AlignAxis) => void;
  clearDiagram: () => void;
  exportJson: (title?: string) => void;
  exportPng: (title?: string) => void;
  importJson: (event: ChangeEvent<HTMLInputElement>) => void;
  sizeMode: SizeMode;
  onSizeModeChange: (mode: SizeMode) => void;
  diagramStyle: DiagramStyle;
  onDiagramStyleChange: (style: DiagramStyle) => void;
  onLoadTemplate: () => void;
  presentationMode: boolean;
  onTogglePresentationMode: () => void;
  isSceneOpen: boolean;
  onToggleScene: () => void;
}

export function AppToolbar({
  isLibraryOpen,
  hasSelection,
  selectedNodesCount,
  canUndo,
  canRedo,
  saveStatus,
  diagramTitle,
  onTitleChange,
  onToggleLibrary,
  undo,
  redo,
  deleteSelected,
  alignNodes,
  clearDiagram,
  exportJson,
  exportPng,
  importJson,
  sizeMode,
  onSizeModeChange,
  diagramStyle,
  onDiagramStyleChange,
  onLoadTemplate,
  presentationMode,
  onTogglePresentationMode,
  isSceneOpen,
  onToggleScene,
}: AppToolbarProps) {
  const isInfographic = diagramStyle !== 'classic';
  // Going to Clásico and back returns to the theme that was in use.
  const lastThemeRef = useRef<InfographicTheme>('infographic');
  if (diagramStyle !== 'classic') lastThemeRef.current = diagramStyle;
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(diagramTitle);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  // Both menu actions replace the diagram, so each asks for a second click.
  const [confirming, setConfirming] = useState<'clear' | 'template' | null>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moreWrapRef = useRef<HTMLDivElement>(null);
  const exportWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditingTitle) titleInputRef.current?.select();
  }, [isEditingTitle]);

  useEffect(() => {
    if (!showMoreMenu) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (!moreWrapRef.current?.contains(e.target as Node)) {
        setShowMoreMenu(false);
        setConfirming(null);
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [showMoreMenu]);

  useEffect(() => {
    if (!showExportMenu) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (!exportWrapRef.current?.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [showExportMenu]);

  const commitTitle = () => {
    const trimmed = titleDraft.trim() || 'Arquitectura sin título';
    onTitleChange(trimmed);
    setTitleDraft(trimmed);
    setIsEditingTitle(false);
  };

  const cancelTitle = () => {
    setTitleDraft(diagramTitle);
    setIsEditingTitle(false);
  };

  const onTitleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitTitle();
    if (e.key === 'Escape') cancelTitle();
  };

  const confirmThen = (key: 'clear' | 'template', action: () => void) => {
    if (presentationMode) return;
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    if (confirming === key) {
      setConfirming(null);
      setShowMoreMenu(false);
      action();
    } else {
      setConfirming(key);
      confirmTimerRef.current = setTimeout(() => setConfirming(null), 3000);
    }
  };

  return (
    <header className="app-header">
      {/* ── Left: Brand + Breadcrumb ── */}
      <div className="app-header__left">
        <div className="app-header__brand">
          <Layers size={15} className="app-header__logo" strokeWidth={2.2} />
          <span className="app-header__brand-name">Arcto</span>
        </div>

        <span className="app-header__slash" aria-hidden>/</span>
        <span className="app-header__workspace">Mi Proyecto</span>
        <ChevronRight size={13} className="app-header__chevron" strokeWidth={2} aria-hidden />

        {isEditingTitle ? (
          <input
            ref={titleInputRef}
            className="app-header__title-input"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={onTitleKeyDown}
            maxLength={60}
            style={{ width: `${Math.max(180, titleDraft.length * 7.2 + 24)}px` }}
            aria-label="Nombre del diagrama"
          />
        ) : (
          <button
            className="app-header__title-btn"
            onClick={() => { if (presentationMode) return; setTitleDraft(diagramTitle); setIsEditingTitle(true); }}
            title={presentationMode ? diagramTitle : `${diagramTitle} · Haz clic para renombrar`}
          >
            {diagramTitle}
          </button>
        )}
      </div>

      <div className="app-header__spacer" />

      {/* ── Right: Status + Actions ── */}
      <div className="app-header__right">
        {/* Save status */}
        <div
          className={`app-header__save-status app-header__save-status--${saveStatus}`}
          title={saveStatus === 'error' ? 'El navegador no tiene espacio o bloquea el almacenamiento. Exporta el diagrama para no perder cambios.' : undefined}
        >
          {saveStatus === 'saving' && <><Loader2 size={12} className="app-header__spin" /><span>Guardando…</span></>}
          {saveStatus === 'saved' && <><CheckCheck size={12} /><span>Guardado</span></>}
          {saveStatus === 'error' && <><AlertTriangle size={12} /><span>No se pudo guardar</span></>}
        </div>

        <div className="app-header__div" />

        {/* History */}
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo || presentationMode}
          className="header-btn"
          title="Deshacer (Ctrl+Z)"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo || presentationMode}
          className="header-btn"
          title="Rehacer (Ctrl+Y)"
        >
          <Redo2 size={15} />
        </button>
        <button
          type="button"
          onClick={deleteSelected}
          disabled={!hasSelection || presentationMode}
          className="header-btn header-btn--delete"
          title="Eliminar selección (Supr)"
        >
          <Trash2 size={15} />
        </button>

        {selectedNodesCount >= 2 && !presentationMode && (
          <>
            <div className="app-header__div" />
            <div className="align-group" title="Alinear nodos seleccionados">
              {ALIGN_ACTIONS.map(({ axis, title, icon }) => (
                <button
                  key={axis}
                  type="button"
                  className="header-btn align-btn"
                  title={title}
                  onClick={() => alignNodes(axis)}
                >
                  {icon}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="app-header__div" />

        {/* Presentation / demo mode */}
        <button
          type="button"
          onClick={onTogglePresentationMode}
          className={`header-btn${presentationMode ? ' header-btn--active' : ''}`}
          title={presentationMode
            ? 'Salir del modo presentación'
            : 'Modo presentación: al hacer clic en un elemento anima sus conexiones (bloquea la edición)'}
        >
          <Activity size={15} />
        </button>

        {/* Scenes */}
        <button
          type="button"
          onClick={onToggleScene}
          className={`header-btn${isSceneOpen ? ' header-btn--active' : ''}`}
          title={isSceneOpen ? 'Ocultar escenas' : 'Escenas: anima una secuencia de nodos en el orden que definas'}
        >
          <Video size={15} />
        </button>

        <div className="app-header__div" />

        {/* Visual style */}
        <div className="size-mode-group" role="group" aria-label="Estilo del diagrama">
          <button
            type="button"
            className={`size-mode-btn size-mode-btn--text${!isInfographic ? ' size-mode-btn--active' : ''}`}
            title="Estilo clásico: tarjetas técnicas con icono y tecnología"
            aria-pressed={!isInfographic}
            onClick={() => onDiagramStyleChange('classic')}
          >
            Clásico
          </button>
          <button
            type="button"
            className={`size-mode-btn size-mode-btn--text${isInfographic ? ' size-mode-btn--active' : ''}`}
            title="Estilo infografía: tarjetas con icono de color, grupos y conectores con etiqueta"
            aria-pressed={isInfographic}
            onClick={() => onDiagramStyleChange(lastThemeRef.current)}
          >
            Infografía
          </button>
          {isInfographic && (
            <select
              className="theme-select"
              aria-label="Tema de la infografía"
              title={`Tema: ${INFOGRAPHIC_THEMES[diagramStyle].title}`}
              value={diagramStyle}
              onChange={(e) => onDiagramStyleChange(e.target.value as InfographicTheme)}
            >
              {THEME_KEYS.map((key) => <option key={key} value={key}>{INFOGRAPHIC_THEMES[key].label}</option>)}
            </select>
          )}
        </div>

        {/* Size mode */}
        <div className="size-mode-group" role="group" aria-label="Tamaño de vista">
          {SIZE_MODES.map(({ key, label, title }) => (
            <button
              key={key}
              type="button"
              className={`size-mode-btn${sizeMode === key ? ' size-mode-btn--active' : ''}`}
              title={title}
              onClick={() => onSizeModeChange(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="app-header__div" />

        {/* File actions */}
        <label
          className="header-btn-label"
          title={presentationMode ? 'Importar deshabilitado en modo presentación' : 'Importar diagrama (.arcto)'}
          style={presentationMode ? { opacity: 0.45, pointerEvents: 'none' } : undefined}
        >
          <Upload size={14} />
          <span>Importar</span>
          <input type="file" accept=".arcto,.json,application/json" className="visually-hidden" onChange={importJson} disabled={presentationMode} />
        </label>
        <div className="app-header__more-wrap" ref={exportWrapRef}>
          <button
            type="button"
            onClick={() => setShowExportMenu((v) => !v)}
            className={`header-btn-label header-btn-label--primary${showExportMenu ? ' header-btn--active' : ''}`}
            title="Exportar diagrama"
          >
            <Download size={14} />
            <span>Exportar</span>
          </button>

          {showExportMenu && (
            <div className="app-header__more-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => { exportJson(diagramTitle); setShowExportMenu(false); }}
                className="more-menu-item"
              >
                <FileJson size={14} />
                <span>Exportar como .arcto</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { exportPng(diagramTitle); setShowExportMenu(false); }}
                className="more-menu-item"
              >
                <FileImage size={14} />
                <span>Exportar como imagen (PNG)</span>
              </button>
            </div>
          )}
        </div>

        <div className="app-header__div" />

        {/* More menu */}
        <div className="app-header__more-wrap" ref={moreWrapRef}>
          <button
            type="button"
            onClick={() => setShowMoreMenu((v) => !v)}
            className={`header-btn${showMoreMenu ? ' header-btn--active' : ''}`}
            title="Más opciones"
          >
            <MoreHorizontal size={15} />
          </button>

          {showMoreMenu && (
            <div className="app-header__more-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => confirmThen('template', onLoadTemplate)}
                disabled={presentationMode}
                className={`more-menu-item${confirming === 'template' ? ' more-menu-item--confirm' : ''}`}
                title="Infografía editable: ciclo de vida de un Pod de Kubernetes"
              >
                {confirming === 'template'
                  ? <><AlertTriangle size={14} /><span>Reemplaza el diagrama. ¿Confirmar?</span></>
                  : <><LayoutTemplate size={14} /><span>Plantilla: Pod de Kubernetes</span></>}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => confirmThen('clear', clearDiagram)}
                disabled={presentationMode}
                className={`more-menu-item${confirming === 'clear' ? ' more-menu-item--confirm' : ' more-menu-item--danger'}`}
              >
                {confirming === 'clear'
                  ? <><AlertTriangle size={14} /><span>¿Confirmar? Haz clic de nuevo</span></>
                  : <><BrushCleaning size={14} /><span>Limpiar diagrama</span></>}
              </button>
            </div>
          )}
        </div>

        <div className="app-header__div" />

        {/* Library toggle */}
        <button
          type="button"
          onClick={onToggleLibrary}
          disabled={presentationMode}
          className={`header-btn${isLibraryOpen ? ' header-btn--active' : ''}`}
          title={presentationMode ? 'Elementos deshabilitado en modo presentación' : (isLibraryOpen ? 'Cerrar elementos' : 'Abrir elementos')}
        >
          <LayoutGrid size={15} />
        </button>
      </div>
    </header>
  );
}
