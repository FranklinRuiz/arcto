import { useContext } from 'react';
import { NodeResizer, useStore, type NodeProps } from '@xyflow/react';
import type { LabelNode } from '../types/diagram.types';
import { toneFill } from '../constants/infographic.constants';
import { EdgeEditContext } from './EdgeEditContext';
import { useInfographicTheme } from './InfographicThemeContext';

export function LabelNodeComponent({ id, data, selected }: NodeProps<LabelNode>) {
  const { infographic, presentationMode } = useContext(EdgeEditContext);
  const theme = useInfographicTheme();
  const isResized = useStore((s) => s.nodeLookup.get(id)?.width !== undefined);
  const rotation = data.rotation ?? 0;

  return (
    <>
      {infographic && (
        <NodeResizer
          isVisible={selected && !presentationMode && rotation === 0}
          minWidth={40}
          minHeight={22}
          handleStyle={{ width: 7, height: 7, borderRadius: 2, background: theme.line, border: '1.5px solid white' }}
          lineStyle={{ borderColor: 'transparent' }}
        />
      )}
      <div
        className={`label-node${infographic ? ' ig-pill' : ''}${isResized ? ' label-node--resized' : ''}${selected ? ' label-node--selected' : ''}`}
        style={{
          ...(infographic
            ? data.tint === 'none'
              ? { background: theme.plainPill.fill, color: theme.plainPill.ink }
              : (({ fill, ink }) => ({ background: fill, color: ink }))(toneFill(theme, data.tint ?? 'yellow', data.tone, 'medium'))
            : { borderColor: data.color, background: data.color + '15' }),
          transform: `rotate(${rotation}deg)`,
        }}
      >
        <span className="label-node__text" style={{ fontWeight: data.bold || infographic ? 700 : 600 }}>{data.text}</span>
      </div>
    </>
  );
}
