import { MarkerType } from '@xyflow/react';
import { NODE_KINDS, type CardTextSize, type DiagramNode, type DiagramPayload, type EdgeShape, type NodeKind, type SoftwareEdge, type SoftwareNodeData, type TextNodeData, type Tint } from '../types/diagram.types';

type Box = [x: number, y: number, width: number, height: number];

const INK = '#22223b';
const RUST = '#9a4a20';

const place = ([x, y, width, height]: Box) => ({ position: { x, y }, width, height });

function card(id: string, box: Box, kind: NodeKind, label: string, tint: Tint, textSize: CardTextSize, extra: Partial<SoftwareNodeData> = {}): DiagramNode {
  return {
    id, type: 'softwareNode', ...place(box),
    data: { label, subtitle: '', description: '', kind, icon: kind, tint, textSize, ...extra },
  };
}

const icon = (id: string, x: number, y: number, size: number, kind: NodeKind, label: string, tint: Tint = 'none') =>
  card(id, [x, y, size, size], kind, label, tint, 'm', { layout: 'icon' });

function group(id: string, box: Box, label: string, tint: Tint): DiagramNode {
  return { id, type: 'groupNode', ...place(box), zIndex: -1, data: { label, color: '#1D5A96', dashed: true, rounded: true, tint } };
}

function pill(id: string, y: number, text: string, color: string, tint: Tint): DiagramNode {
  return { id, type: 'labelNode', ...place([629, y, 127, 27]), data: { text, color, rotation: 0, bold: true, tint } };
}

function text(id: string, x: number, y: number, content: string, fontSize: number, extra: Partial<TextNodeData> = {}): DiagramNode {
  return {
    id, type: 'textNode', position: { x, y },
    data: { text: content, bold: false, italic: false, underline: false, fontSize, color: INK, fontFamily: 'inter', ...extra },
  };
}

function link(
  [source, sourceHandle]: [string, string],
  [target, targetHandle]: [string, string],
  label = '',
  { labelOffset, shape = 'smooth' }: { labelOffset?: { x: number; y: number }; shape?: EdgeShape } = {},
): SoftwareEdge {
  return {
    id: `pod-${source}-${target}`,
    source, sourceHandle, target, targetHandle,
    type: 'smoothstep',
    animated: false,
    label,
    markerEnd: { type: MarkerType.ArrowClosed, color: RUST },
    style: { stroke: RUST, strokeWidth: 1.7 },
    data: { dashed: true, shape, ...(labelOffset && { labelOffset }) },
  };
}

/** Editable infographic: what happens to a Kubernetes Pod from its manifest to its cleanup. */
export const POD_LIFECYCLE_TEMPLATE: DiagramPayload & { title: string } = {
  title: 'Ciclo de vida de un Pod',
  style: 'infographic',
  scenes: [],
  nodes: [
    // Groups first, so everything else is drawn on top.
    group('nodes', [28, 242, 182, 85], 'Nodes', 'blue'),
    group('sandbox', [240, 461, 320, 193], 'Pod sandbox', 'peach'),
    group('stages', [613, 461, 159, 193], 'Pod stages', 'lilac'),
    group('cleanup-steps', [28, 827, 744, 104], '', 'green'),

    text('title', 21, 17, 'The Lifecycle of a', 38, { bold: true }),
    text('title-highlight', 374, 18, 'Kubernetes Pod', 38, { bold: true, highlight: '#ffe15c', icon: NODE_KINDS.KUBERNETES }),
    text('subtitle', 21, 78, 'From manifest to cleanup, step by step.', 21, { color: RUST }),

    card('user', [28, 128, 141, 67], NODE_KINDS.USER, 'User', 'pink', 'l'),
    card('api', [313, 128, 175, 67], NODE_KINDS.API, 'API Server', 'lilac', 'l'),
    card('etcd', [639, 128, 133, 67], NODE_KINDS.ETCD, 'etcd', 'teal', 'l'),
    card('scheduler', [313, 251, 175, 67], NODE_KINDS.SCHEDULER, 'Scheduler', 'peach', 'l'),
    icon('node-1', 49, 267, 36, NODE_KINDS.SERVER_NODE, 'Node 1'),
    icon('node-2', 101, 267, 36, NODE_KINDS.SERVER_NODE, 'Node 2'),
    icon('node-3', 153, 267, 36, NODE_KINDS.SERVER_NODE, 'Node 3'),
    card('kubelet', [337, 355, 126, 47], NODE_KINDS.KUBERNETES, 'Kubelet', 'blue', 'm'),

    card('registry', [28, 506, 104, 104], NODE_KINDS.IMAGE_REGISTRY, 'Image\nregistry', 'peach', 'm', { layout: 'stack' }),
    card('runtime', [250, 491, 145, 68], NODE_KINDS.CONTAINER, 'Container\nruntime', 'blue', 's'),
    card('volumes', [404, 491, 146, 68], NODE_KINDS.DATABASE, 'Prepare\nvolumes', 'teal', 's'),
    card('namespace', [250, 571, 145, 68], NODE_KINDS.NETWORK, 'Network\nnamespace', 'lilac', 's'),
    card('ip', [404, 571, 146, 68], NODE_KINDS.IP_ADDRESS, 'IP address\nallocation', 'peach', 's'),

    pill('pending', 484, 'Pending', '#7A5A22', 'yellow'),
    pill('running', 516.5, 'Running', '#1D5A96', 'blue'),
    pill('succeeded', 549, 'Succeeded', '#0B6152', 'green'),
    pill('failed', 581.5, 'Failed', '#8C3B3B', 'pink'),
    pill('unknown', 614, 'Unknown', '#5B6472', 'grey'),

    card('container-1', [28, 664, 153, 47], NODE_KINDS.DOCKER, 'Container', 'none', 'm'),
    card('container-2', [28, 768, 153, 47], NODE_KINDS.DOCKER, 'Container', 'none', 'm'),
    card('termination', [305, 706, 190, 67], NODE_KINDS.STOP, 'Termination', 'pink', 'l'),
    card('cleanup', [609, 706, 163, 67], NODE_KINDS.CLEANUP, 'Clean up\nresources', 'yellow', 'm'),

    card('remove-containers', [46, 845, 222, 68], NODE_KINDS.REMOVE_CONTAINER, 'Remove\ncontainers', 'blue', 's'),
    card('release-volumes', [289, 845, 222, 68], NODE_KINDS.RELEASE_VOLUME, 'Release\nvolumes', 'teal', 's'),
    card('clean-network', [532, 845, 222, 68], NODE_KINDS.NETWORK_CLEANUP, 'Clean up network\ninterface', 'lilac', 's'),

    icon('brand', 21, 957, 32, NODE_KINDS.USER, 'Tu marca', 'lilac'),
    text('brand-name', 62, 954, 'Tu nombre o marca', 15, { bold: true }),
    text('brand-site', 62, 973, 'tu-sitio.com', 12, { color: '#64748b' }),
  ],
  edges: [
    link(['user', 'right-2'], ['api', 'left-2'], 'Pod manifest'),
    link(['api', 'right-2'], ['etcd', 'left-2'], 'Store'),
    link(['api', 'bottom-3'], ['scheduler', 'top-3']),
    link(['scheduler', 'left-2'], ['nodes', 'right'], 'Select node'),
    link(['scheduler', 'right-2'], ['etcd', 'bottom-3'], 'Fetch pod details'),
    link(['scheduler', 'bottom-3'], ['kubelet', 'top-3']),
    link(['kubelet', 'bottom-3'], ['sandbox', 'top'], 'Create pod sandbox on node'),
    link(['sandbox', 'left'], ['registry', 'right-2'], 'Fetch images'),
    link(['sandbox', 'right'], ['stages', 'left']),
    link(['sandbox', 'bottom'], ['termination', 'top-3'], 'Delete a pod'),
    link(['termination', 'left-1'], ['container-1', 'right-2'], 'SIGTERM', { shape: 'curve', labelOffset: { x: 0, y: 53 } }),
    link(['termination', 'left-3'], ['container-2', 'right-2'], '', { shape: 'curve' }),
    link(['termination', 'right-2'], ['cleanup', 'left-2']),
    link(['cleanup', 'bottom-3'], ['cleanup-steps', 'top-end']),
  ],
};
