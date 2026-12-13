import { memo, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, getSmoothStepPath, getStraightPath, Position, useReactFlow, type EdgeProps } from '@xyflow/react';
import { EdgeEditContext } from './EdgeEditContext';
import { ANNOTATION_ICON_MAP } from './AnnotationNode';
import { DEFAULT_CONNECTOR, themeColor } from '../constants/infographic.constants';
import { useInfographicTheme } from './InfographicThemeContext';
import type { EdgeAnnotationData } from '../types/diagram.types';

const INSET = 4;
/** Infographic style: ends that are almost aligned are drawn perfectly straight. */
const SNAP = 12;
/** Arrowhead size for a connector `width` px thick, so thick lines never swallow it. */
const getArrow = (width: number) => {
  const length = Math.max(11, width * 5.5);
  return { length, half: length * 0.45 };
};
/** Moves the end of a path (its last point) without touching the rest of the route. */
const withPathEnd = (path: string, x: number, y: number) => path.replace(/(-?[\d.e-]+)([ ,])(-?[\d.e-]+)$/, (_, _x, separator) => `${x}${separator}${y}`);
const ARROW_ANGLE = { [Position.Left]: 0, [Position.Right]: 180, [Position.Top]: 90, [Position.Bottom]: -90 };

const isVertical = (position: Position) => position === Position.Top || position === Position.Bottom;

export const InlineEditableEdge = memo((props: EdgeProps) => {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, label, markerEnd, style, data } = props;
  const { setEdges, getZoom } = useReactFlow();
  const dashed = Boolean((data as Record<string, unknown>)?.dashed);
  const annotations = ((data as Record<string, unknown>)?.annotations ?? []) as EdgeAnnotationData[];
  const isC4 = Boolean((data as Record<string, unknown>)?.c4);
  const technology = isC4 ? String((data as Record<string, unknown>)?.technology ?? '').trim() : '';

  const removeAnnotation = (annotationId: string) => {
    setEdges((current) =>
      current.map((edge) => {
        if (edge.id !== id) return edge;
        const existing = ((edge.data as Record<string, unknown> | undefined)?.annotations ?? []) as EdgeAnnotationData[];
        return { ...edge, data: { ...edge.data, annotations: existing.filter((a) => a.id !== annotationId) } };
      }),
    );
  };

  const { editingEdgeId, onCommit, onCancel, activeEdgeIds, scenePlaybackActive, infographic, startEditingEdge, presentationMode } = useContext(EdgeEditContext);
  const theme = useInfographicTheme();
  const flowAnimated = activeEdgeIds.has(id);
  const dotAnimRef = useRef<SVGAnimateMotionElement>(null);
  const [dotFinished, setDotFinished] = useState(false);
  const wasAnimatedRef = useRef(false);

  // Reset synchronously, during render, whenever a new activation begins — resetting
  // this in an effect instead would render one frame too late: the circle stays
  // unmounted under the still-`true` dotFinished from the last lap, so the ref the
  // effect below needs is still null and beginElement() silently never gets called
  // (this is exactly what made the dot vanish on a second Play).
  if (flowAnimated && !wasAnimatedRef.current && dotFinished) {
    setDotFinished(false);
  }
  wasAnimatedRef.current = flowAnimated;

  useLayoutEffect(() => {
    if (!flowAnimated) return;
    const el = dotAnimRef.current;
    if (!el) return;
    // Scene playback plays the dot once (repeatCount="1") and freezes it at the
    // target so it doesn't disappear mid-path — but that leaves it visibly sitting
    // on the destination node for the rest of the step (the node effects now start
    // 0.5s later and take a while to play out). Hide it as soon as it actually
    // finishes instead of waiting for the whole step to end.
    const handleEnd = () => setDotFinished(true);
    el.addEventListener('endEvent', handleEnd);
    // Declarative begin="0s" (the default) is relative to the SVG document's own
    // timeline, not to when this <animateMotion> was actually inserted — a dot
    // mounted well after page load can start mid-path, or even mid-loop, instead
    // of at the source. beginElement() forces a clean start at offset 0% the
    // moment this hop actually becomes active.
    el.beginElement();
    return () => el.removeEventListener('endEvent', handleEnd);
  }, [flowAnimated]);

  // C4 relationships keep their own notation in both styles.
  const drawInfographic = infographic && !isC4;
  const edgeStyle = drawInfographic
    ? { ...style, stroke: themeColor(theme, style?.stroke ?? DEFAULT_CONNECTOR), strokeDasharray: theme.dashedConnectors || flowAnimated ? '6 4' : 'none', animation: flowAnimated ? 'edge-flow-dash 0.6s linear infinite' : 'none' }
    : dashed
    ? { ...style, strokeDasharray: '8 5', animation: flowAnimated ? 'edge-flow-dash 0.6s linear infinite' : 'none' }
    : style;
  const strokeColor = drawInfographic ? edgeStyle?.stroke : style?.stroke ?? '#94a3b8';
  const isEditing = editingEdgeId === id;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(String(label ?? ''));
  const isCancelledRef = useRef(false);

  // Snap endpoints to node border
  const sX = sourcePosition === Position.Right  ? sourceX - INSET
           : sourcePosition === Position.Left   ? sourceX + INSET
           : sourceX;
  const sY = sourcePosition === Position.Bottom ? sourceY - INSET
           : sourcePosition === Position.Top    ? sourceY + INSET
           : sourceY;
  let tX = targetPosition === Position.Left   ? targetX + INSET
         : targetPosition === Position.Right  ? targetX - INSET
         : targetX;
  let tY = targetPosition === Position.Top    ? targetY + INSET
         : targetPosition === Position.Bottom ? targetY - INSET
         : targetY;
  if (drawInfographic) {
    // No inset at the target: the arrowhead stops just short of the card.
    tX = targetX;
    tY = targetY;
    const bothVertical = isVertical(sourcePosition) && isVertical(targetPosition);
    const bothHorizontal = !isVertical(sourcePosition) && !isVertical(targetPosition);
    if (bothVertical && Math.abs(tX - sX) <= SNAP) tX = sX;
    if (bothHorizontal && Math.abs(tY - sY) <= SNAP) tY = sY;
  }

  const shape = (data as Record<string, unknown>)?.shape as string | undefined;
  const [edgePath, labelX, labelY] = shape === 'straight'
    ? getStraightPath({ sourceX: sX, sourceY: sY, targetX: tX, targetY: tY })
    : shape === 'curve'
    ? getBezierPath({ sourceX: sX, sourceY: sY, targetX: tX, targetY: tY, sourcePosition, targetPosition })
    : getSmoothStepPath({
        sourceX: sX, sourceY: sY,
        targetX: tX, targetY: tY,
        sourcePosition, targetPosition,
        borderRadius: shape === 'step' ? 0 : drawInfographic ? 12 : 8,
      });

  // Drawn here instead of with the shared <marker>, so it follows the infographic color.
  const arrowAngle = shape === 'straight'
    ? (Math.atan2(tY - sY, tX - sX) * 180) / Math.PI
    : ARROW_ANGLE[targetPosition];
  const arrow = getArrow(Number(style?.strokeWidth) || 1.9);
  // The line stops at the base of the arrowhead: running to the tip would blunt it.
  const arrowRadians = (arrowAngle * Math.PI) / 180;
  const linePath = drawInfographic
    ? withPathEnd(edgePath, tX - Math.cos(arrowRadians) * (arrow.length - 1), tY - Math.sin(arrowRadians) * (arrow.length - 1))
    : edgePath;

  // Infographic labels sit above horizontal lines and to the right of vertical ones,
  // and can be dragged from there.
  const labelOffset = ((data as Record<string, unknown>)?.labelOffset ?? { x: 0, y: 0 }) as { x: number; y: number };
  const labelTransform = isVertical(sourcePosition)
    ? `translate(0, -50%) translate(${labelX + 6 + labelOffset.x}px, ${labelY + labelOffset.y}px)`
    : `translate(-50%, -50%) translate(${labelX + labelOffset.x}px, ${labelY - 20 + labelOffset.y}px)`;

  const startLabelDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (presentationMode || e.button !== 0) return;
    e.stopPropagation();
    const el = e.currentTarget;
    const start = { x: e.clientX, y: e.clientY };
    const zoom = getZoom();
    el.setPointerCapture(e.pointerId);
    const onMove = (move: PointerEvent) => {
      const next = {
        x: Math.round(labelOffset.x + (move.clientX - start.x) / zoom),
        y: Math.round(labelOffset.y + (move.clientY - start.y) / zoom),
      };
      setEdges((current) => current.map((edge) => (edge.id === id ? { ...edge, data: { ...edge.data, labelOffset: next } } : edge)));
    };
    const onEnd = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onEnd);
      el.removeEventListener('pointercancel', onEnd);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onEnd);
    el.addEventListener('pointercancel', onEnd);
  };

  // Sync value and focus when editing begins
  useEffect(() => {
    if (!isEditing) return;
    setValue(String(label ?? ''));
    isCancelledRef.current = false;
    const t = setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing]);

  const handleBlur = () => {
    if (isCancelledRef.current) { isCancelledRef.current = false; return; }
    onCommit(id, value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); onCommit(id, value); }
    if (e.key === 'Escape') { e.preventDefault(); isCancelledRef.current = true; onCancel(); }
  };

  const inputWidth = Math.max(60, value.length * 9 + 24);

  return (
    <>
      <BaseEdge id={id} path={linePath} markerEnd={drawInfographic ? undefined : markerEnd} style={edgeStyle} />
      {drawInfographic && (
        <path
          d={`M0 0 ${-arrow.length} ${-arrow.half} ${-arrow.length} ${arrow.half}Z`}
          transform={`translate(${tX} ${tY}) rotate(${arrowAngle})`}
          style={{ fill: strokeColor }}
        />
      )}
      {flowAnimated && !dotFinished && (
        <circle r="3.5" fill={strokeColor} className="edge-flow-dot">
          <animateMotion
            ref={dotAnimRef}
            dur="1.8s"
            begin="indefinite"
            repeatCount={scenePlaybackActive ? '1' : 'indefinite'}
            fill={scenePlaybackActive ? 'freeze' : 'remove'}
          >
            <mpath href={`#${id}`} />
          </animateMotion>
        </circle>
      )}
      <EdgeLabelRenderer>
        {isEditing ? (
          <div
            className="nodrag nopan"
            style={{
              position: 'absolute',
              transform: drawInfographic ? labelTransform : `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
          >
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              className="edge-label-input"
              style={{ width: inputWidth }}
            />
          </div>
        ) : drawInfographic && label ? (
          <div
            className="ig-edge-label nodrag nopan"
            style={{ position: 'absolute', transform: labelTransform, color: strokeColor, pointerEvents: presentationMode ? 'none' : 'all' }}
            title={presentationMode ? undefined : 'Arrastra para mover · Doble clic para editar'}
            onPointerDown={startLabelDrag}
            onDoubleClick={(e) => { e.stopPropagation(); startEditingEdge(id); }}
          >
            {String(label)}
          </div>
        ) : label || technology ? (
          <div
            className={`edge-label-display${isC4 ? ' edge-label-display--c4' : ''}`}
            style={{
              position: 'absolute',
              transform: isC4
                ? `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`
                : `translate(-50%, calc(-50% - 10px)) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
            }}
          >
            {label ? String(label) : null}
            {technology && <span className="edge-label-display__tech">[{technology}]</span>}
          </div>
        ) : null}

        {annotations.length > 0 && (
          <div
            className="edge-annotations nodrag nopan"
            style={{
              position: 'absolute',
              transform: `translate(-50%, calc(-50% + 16px)) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
          >
            {annotations.map((annotation) => {
              const Icon = ANNOTATION_ICON_MAP[annotation.icon];
              return (
                <div
                  key={annotation.id}
                  className="edge-annotation"
                  style={{ '--anno-bg': annotation.bg, '--anno-color': annotation.color, '--anno-border': annotation.color } as React.CSSProperties}
                >
                  {Icon && <Icon size={12} strokeWidth={2.25} />}
                  <button
                    type="button"
                    className="edge-annotation__remove"
                    title="Quitar anotación"
                    onClick={(e) => { e.stopPropagation(); removeAnnotation(annotation.id); }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  );
});

InlineEditableEdge.displayName = 'InlineEditableEdge';
