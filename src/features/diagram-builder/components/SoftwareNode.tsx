import { useContext } from 'react';
import { Check } from 'lucide-react';
import { Handle, NodeResizer, Position, useStore, type NodeProps } from '@xyflow/react';
import type { SoftwareNode } from '../types/diagram.types';
import { getIconMap, ServerIcon } from './icons/DiagramIcons';
import { getKindStyle } from '../constants/diagram.constants';
import { getDefaultTint, tintColor, tintLine } from '../constants/infographic.constants';
import { EdgeEditContext } from './EdgeEditContext';
import { useInfographicTheme } from './InfographicThemeContext';

type CSSVarProps = React.CSSProperties & { '--cat-border'?: string; '--cat-bg'?: string; '--icon-bg'?: string; '--icon-paper'?: string };

export function SoftwareNodeComponent({ id, data, selected }: NodeProps<SoftwareNode>) {
  const style = getKindStyle(data.kind);
  const { activeNodeIds, arrivalNodeIds, scenePlaybackActive, completedNodeIds, infographic, presentationMode } = useContext(EdgeEditContext);
  const theme = useInfographicTheme();
  const Icon = getIconMap(infographic)[data.icon] ?? ServerIcon;
  const isBeacon = activeNodeIds.has(id);
  const isArrival = arrivalNodeIds.has(id);
  const isCompleted = completedNodeIds.has(id);

  // Only a hand-resized card has its own width/height (the props always carry the measured ones).
  const fixedHeight = useStore((s) => s.nodeLookup.get(id)?.height);
  const isResized = useStore((s) => s.nodeLookup.get(id)?.width !== undefined);

  const layout = data.layout ?? 'row';
  const tint = data.tint ?? getDefaultTint(data.kind);
  // A low card shrinks its icon so it never touches the border.
  const iconSize = layout === 'row' && fixedHeight !== undefined ? `min(var(--ig-icon), ${fixedHeight - 14}px)` : 'var(--ig-icon)';
  const infographicClass = infographic
    ? ` ig-card ig-card--${layout}${data.textSize ? ` ig-card--${data.textSize}` : ''}${tint === 'none' ? ' ig-card--bare' : ''}`
    : '';

  return (
    <>
    {infographic && (
      <NodeResizer
        isVisible={selected && !presentationMode}
        minWidth={30}
        minHeight={30}
        handleStyle={{ width: 7, height: 7, borderRadius: 2, background: theme.line, border: '1.5px solid white' }}
        lineStyle={{ borderColor: 'transparent' }}
      />
    )}
    <div
      className={`software-node${infographicClass}${isResized ? ' software-node--resized' : ''}${selected ? ' software-node--selected' : ''}${isBeacon ? ' software-node--beacon' : ''}${isBeacon && scenePlaybackActive ? ' software-node--beacon-once' : ''}${isArrival ? ' software-node--arrival' : ''}${isArrival && scenePlaybackActive ? ' software-node--arrival-once' : ''}`}
      style={{ '--cat-border': style.border, '--cat-bg': style.bg, ...(infographic && { '--ig-line': tintLine(theme, tint) }) } as CSSVarProps}
    >
      {isCompleted && (
        <span className="software-node__check-badge">
          <Check size={13} strokeWidth={3} />
        </span>
      )}
      <Handle id="top-1" type="source" position={Position.Top}    style={{ left: '10%' }} className="software-node__handle" />
      <Handle id="top-2" type="source" position={Position.Top}    style={{ left: '30%' }} className="software-node__handle" />
      <Handle id="top-3" type="source" position={Position.Top}    style={{ left: '50%' }} className="software-node__handle" />
      <Handle id="top-4" type="source" position={Position.Top}    style={{ left: '70%' }} className="software-node__handle" />
      <Handle id="top-5" type="source" position={Position.Top}    style={{ left: '90%' }} className="software-node__handle" />

      <Handle id="right-1" type="source" position={Position.Right} style={{ top: '25%' }} className="software-node__handle" />
      <Handle id="right-2" type="source" position={Position.Right} style={{ top: '50%' }} className="software-node__handle" />
      <Handle id="right-3" type="source" position={Position.Right} style={{ top: '75%' }} className="software-node__handle" />

      <Handle id="bottom-1" type="source" position={Position.Bottom} style={{ left: '10%' }} className="software-node__handle" />
      <Handle id="bottom-2" type="source" position={Position.Bottom} style={{ left: '30%' }} className="software-node__handle" />
      <Handle id="bottom-3" type="source" position={Position.Bottom} style={{ left: '50%' }} className="software-node__handle" />
      <Handle id="bottom-4" type="source" position={Position.Bottom} style={{ left: '70%' }} className="software-node__handle" />
      <Handle id="bottom-5" type="source" position={Position.Bottom} style={{ left: '90%' }} className="software-node__handle" />

      <Handle id="left-1" type="source" position={Position.Left} style={{ top: '25%' }} className="software-node__handle" />
      <Handle id="left-2" type="source" position={Position.Left} style={{ top: '50%' }} className="software-node__handle" />
      <Handle id="left-3" type="source" position={Position.Left} style={{ top: '75%' }} className="software-node__handle" />
      <div className="software-node__content">
        <div
          className="software-node__icon"
          style={infographic
            ? {
                background: tintColor(theme, tint, 'badge'),
                '--icon-paper': theme.iconPaper ?? (tint !== 'none' ? tintColor(theme, tint, 'badge') : layout === 'icon' ? theme.canvas : theme.vars['--ig-card']),
                ...(layout !== 'icon' && { width: iconSize, height: iconSize }),
              } as CSSVarProps
            : { '--icon-bg': style.bg, color: style.color } as CSSVarProps}
        >
          <Icon size="100%" />
        </div>
        {!(infographic && layout === 'icon') && (
          <div className="software-node__text">
            <div className="software-node__title">{data.label}</div>
            {data.subtitle && <div className="software-node__subtitle">{data.subtitle}</div>}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
