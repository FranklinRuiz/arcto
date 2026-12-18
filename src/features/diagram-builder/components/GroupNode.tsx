import { useContext } from 'react';
import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react';
import type { GroupNode } from '../types/diagram.types';
import { tintLine, toneFill } from '../constants/infographic.constants';
import { EdgeEditContext } from './EdgeEditContext';
import { useInfographicTheme } from './InfographicThemeContext';

const LABEL_ALIGN_STYLE: Record<'left' | 'center' | 'right', React.CSSProperties> = {
  left:   { left: 10, right: 'auto', textAlign: 'left' },
  center: { left: '50%', right: 'auto', transform: 'translateX(-50%)', textAlign: 'center' },
  right:  { left: 'auto', right: 10, textAlign: 'right' },
};

export function GroupNodeComponent({ data, selected }: NodeProps<GroupNode>) {
  const { presentationMode, infographic } = useContext(EdgeEditContext);
  const theme = useInfographicTheme();
  const isDashed = data.dashed !== false;
  const borderRadius = data.rounded !== false ? 12 : 4;
  const color = infographic ? tintLine(theme, data.tint ?? 'blue') : data.color;
  const bg = infographic
    ? toneFill(theme, data.tint ?? 'blue', data.tone, 'soft').fill
    : data.filled ? data.color + '14' : 'transparent';
  // In themes with strong fills the title takes the group's own color.
  const strongTitle = infographic && data.tint !== 'none' ? theme.tints[data.tint ?? 'blue'].strong : undefined;
  const labelAlign = data.labelAlign ?? 'left';

  return (
    <div className="group-node-outer" style={{ '--resize-color': color } as React.CSSProperties}>
      <NodeResizer
        isVisible={selected && !presentationMode}
        minWidth={180}
        minHeight={infographic ? 60 : 120}
        handleStyle={{ width: 6, height: 6, borderRadius: 2, background: color, border: '1.5px solid white' }}
      />
      <Handle id="top"    type="source" position={Position.Top}    className="group-node__handle" />
      {/* Extra points near the corners, so a connection can enter a wide group off-center. */}
      {(['top', 'bottom'] as const).flatMap((side) => (['start', 'end'] as const).map((end) => (
        <Handle
          key={`${side}-${end}`}
          id={`${side}-${end}`}
          type="source"
          position={side === 'top' ? Position.Top : Position.Bottom}
          style={{ left: end === 'start' ? '10%' : '90%' }}
          className="group-node__handle"
        />
      )))}
      <Handle id="right"  type="source" position={Position.Right}  className="group-node__handle" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="group-node__handle" />
      <Handle id="left"   type="source" position={Position.Left}   className="group-node__handle" />
      <div
        className={`group-node${selected ? ' group-node--selected' : ''}`}
        style={{
          borderColor: color,
          borderStyle: infographic ? 'none' : isDashed ? 'dashed' : 'solid',
          borderRadius,
          background: infographic ? undefined : bg,
        }}
      >
        {infographic && (
          <svg className="ig-group-frame" aria-hidden>
            <rect
              x="0.75" y="0.75"
              style={{ width: 'calc(100% - 1.5px)', height: 'calc(100% - 1.5px)' }}
              rx={data.rounded !== false ? 14 : 4}
              fill={bg} stroke={color} strokeWidth="1.5"
              strokeDasharray={isDashed ? '9 5' : undefined}
            />
          </svg>
        )}
        {data.label && (
          <div className="group-node__label" style={{ color, ...(strongTitle && { background: strongTitle }), ...LABEL_ALIGN_STYLE[labelAlign] }}>
            {data.label}
          </div>
        )}
      </div>
    </div>
  );
}
