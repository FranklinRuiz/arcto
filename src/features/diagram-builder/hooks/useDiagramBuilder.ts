import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { addEdge, getNodesBounds, getViewportForBounds, MarkerType, reconnectEdge, useEdgesState, useNodesState, type Connection, type Edge, type NodeChange, type ReactFlowInstance, type XYPosition } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { INITIAL_EDGES, INITIAL_NODES } from '../constants/diagram.constants';
import { INFOGRAPHIC_THEMES } from '../constants/infographic.constants';
import { SoftwareNodeComponent } from '../components/SoftwareNode';
import { TextNodeComponent } from '../components/TextNode';
import { IconNodeComponent } from '../components/IconNode';
import { GroupNodeComponent } from '../components/GroupNode';
import { LabelNodeComponent } from '../components/LabelNode';
import { AnnotationNodeComponent } from '../components/AnnotationNode';
import { C4NodeComponent } from '../components/C4Node';
import { C4BoundaryNodeComponent } from '../components/C4BoundaryNode';
import { C4TitleNodeComponent } from '../components/C4TitleNode';
import { findC4Entry, getC4NodeSize } from '../constants/c4.constants';
import { type AlignAxis, type C4BoundaryData, type C4NodeData, type C4TitleData, type C4PalettePayload, type DiagramPayload, type DiagramStyle, type InfographicTheme, type EdgeFormData, type EdgeShape, type GroupFormData, type LabelFormData, type NodeFormData, type PaletteItem, type Scene, type SoftwareEdge, type SoftwareNode, type TextNodeData } from '../types/diagram.types';
import { createAnimatedEdge, createAnnotationNode, createC4Boundary, createC4Edge, createC4Node, createC4Title, createGroupNode, createIconNode, createLabelNode, createNode, normalizeNodeData, uid } from '../utils/diagramFactory';
import { isValidDiagramPayload } from '../utils/diagramValidation';
import { paintInfographicBackground } from '../utils/pngBackground';

const STORAGE_KEY = 'arcto-diagram';
const HISTORY_LIMIT = 60;

type HistorySnapshot = { nodes: SoftwareNode[]; edges: SoftwareEdge[]; style: DiagramStyle };

function readStyle(value: unknown): DiagramStyle {
  return typeof value === 'string' && Object.hasOwn(INFOGRAPHIC_THEMES, value) ? (value as InfographicTheme) : 'classic';
}

/**
 * C4 nodes aren't user-resizable — always re-apply the current default size so
 * diagrams saved (or exported) before a size tweak pick it up when loaded.
 */
function applyC4Sizes<T extends { type?: string; data?: unknown }>(nodes: T[]): T[] {
  return nodes.map((node) => {
    if (node.type !== 'c4Node') return node;
    const size = getC4NodeSize((node.data as C4NodeData).shape);
    // `measured` is what React Flow actually renders at — it's cached from
    // the last session and must be overwritten too, not just width/height.
    return { ...node, width: size.width, height: size.height, measured: size };
  });
}

/**
 * The diagram's content, ignoring UI-only state (selection, dragging, cached
 * measurements). Undo history compares these so that clicking around doesn't
 * create history steps.
 */
function contentSignature(nodes: SoftwareNode[], edges: SoftwareEdge[], style: DiagramStyle): string {
  return JSON.stringify({
    s: style,
    n: nodes.map(({ selected: _s, dragging: _d, measured: _m, ...rest }) => rest),
    e: edges.map(({ selected: _s, ...rest }) => rest),
  });
}

function loadFromStorage(): { nodes: SoftwareNode[]; edges: SoftwareEdge[]; scenes: Scene[]; style: DiagramStyle } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidDiagramPayload(parsed)) return null;
    const nodes = applyC4Sizes(parsed.nodes as Array<{ type?: string; data?: unknown }>);
    return {
      nodes: nodes as SoftwareNode[],
      edges: parsed.edges as SoftwareEdge[],
      scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
      style: readStyle(parsed.style),
    };
  } catch {
    return null;
  }
}

export function useDiagramBuilder() {
  const saved = useMemo(() => loadFromStorage(), []);
  const [nodes, setNodes, onNodesChangeBase] = useNodesState<SoftwareNode>(saved?.nodes ?? INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<SoftwareEdge>(saved?.edges ?? INITIAL_EDGES);
  const [diagramStyle, setDiagramStyle] = useState<DiagramStyle>(saved?.style ?? 'classic');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance<SoftwareNode, SoftwareEdge> | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  // Free-text node being typed into. Lives here (not in the node's data) so it's
  // never persisted and only one text can be in edit mode at a time.
  const [editingTextNodeId, setEditingTextNodeId] = useState<string | null>(null);
  const startEditingText = useCallback((nodeId: string) => setEditingTextNodeId(nodeId), []);
  const stopEditingText = useCallback(() => setEditingTextNodeId(null), []);
  const [presentationMode, setPresentationMode] = useState(false);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // ── Scenes: user-defined, ordered node-to-node animated sequences ──
  const [scenes, setScenes] = useState<Scene[]>(saved?.scenes ?? []);
  const [recordingSceneId, setRecordingSceneId] = useState<string | null>(null);
  // Short-lived message shown over the canvas (scene warnings, import/export errors).
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showNotice = useCallback((message: string, durationMs = 2200) => {
    setNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), durationMs);
  }, []);
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null);
  const [scenePlaybackIndex, setScenePlaybackIndex] = useState(0);
  const [isScenePlaying, setIsScenePlaying] = useState(false);
  const [sceneLoop, setSceneLoop] = useState(false);

  const togglePresentationMode = useCallback(() => {
    setPresentationMode((v) => {
      const next = !v;
      // Presentation and Scene are mutually exclusive — turning one on always
      // turns the other off, regardless of which one was on first.
      if (next) {
        setRecordingSceneId(null);
        setIsScenePlaying(false);
        setPlayingSceneId(null);
        setScenePlaybackIndex(0);
      }
      return next;
    });
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, []);

  const pruneScenesForNodes = useCallback((nodeIds: Set<string>) => {
    setScenes((current) =>
      current.map((scene) => ({ ...scene, steps: scene.steps.filter((id) => !nodeIds.has(id)) })),
    );
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange<SoftwareNode>[]) => {
      const removedIds = changes.filter((c) => c.type === 'remove').map((c) => c.id);
      if (removedIds.length > 0) pruneScenesForNodes(new Set(removedIds));
      onNodesChangeBase(changes);
    },
    [onNodesChangeBase, pruneScenesForNodes],
  );

  const selectedNode = useMemo(() => nodes.find((node) => node.id === selectedNodeId) || null, [nodes, selectedNodeId]);
  const selectedEdge = useMemo(() => edges.find((edge) => edge.id === selectedEdgeId) || null, [edges, selectedEdgeId]);
  const editingEdge = useMemo(() => edges.find((edge) => edge.id === editingEdgeId) || null, [edges, editingEdgeId]);
  const hasSelection = useMemo(
    () => nodes.some((n) => n.selected) || edges.some((e) => e.selected) || !!selectedNodeId || !!selectedEdgeId,
    [nodes, edges, selectedNodeId, selectedEdgeId],
  );

  const selectedNodesCount = useMemo(
    () => nodes.filter((n) => n.selected).length,
    [nodes],
  );

  const nodeTypes = useMemo(() => ({
    softwareNode: SoftwareNodeComponent,
    textNode: TextNodeComponent,
    iconNode: IconNodeComponent,
    groupNode: GroupNodeComponent,
    labelNode: LabelNodeComponent,
    annotationNode: AnnotationNodeComponent,
    c4Node: C4NodeComponent,
    c4Boundary: C4BoundaryNodeComponent,
    c4Title: C4TitleNodeComponent,
  }), []);

  // ── Historial para deshacer / rehacer ──
  const historyRef = useRef<HistorySnapshot[]>([]);
  const historyIndexRef = useRef(-1);
  // Signature of the snapshot at historyIndexRef — a change only becomes a new
  // history step when the content differs from it (selection doesn't count).
  const historySignatureRef = useRef<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const signature = contentSignature(nodes, edges, diagramStyle);
      if (signature === historySignatureRef.current) return;
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push({ nodes, edges, style: diagramStyle });
      if (historyRef.current.length > HISTORY_LIMIT) historyRef.current.shift();
      historyIndexRef.current = historyRef.current.length - 1;
      historySignatureRef.current = signature;
      syncHistoryFlags();
    }, 500);
    return () => clearTimeout(timer);
  }, [nodes, edges, diagramStyle, syncHistoryFlags]);

  // ── Guardar en localStorage ──
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const isFirstSave = useRef(true);

  useEffect(() => {
    if (!isFirstSave.current) setSaveStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      isFirstSave.current = false;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges, scenes, style: diagramStyle }));
        setSaveStatus('saved');
      } catch {
        // Quota exceeded or storage disabled (e.g. private mode).
        setSaveStatus('error');
      }
    }, 600);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [nodes, edges, scenes, diagramStyle]);

  /** Adds an empty free-text node and puts it straight into edit mode, ready to type. */
  const addTextNode = useCallback((position: XYPosition) => {
    const newNode = {
      id: `text-${uid()}`,
      type: 'textNode',
      position,
      data: { text: '', bold: false, italic: false, underline: false, fontSize: 16, color: '#0f172a', fontFamily: 'inter' },
    } as unknown as SoftwareNode;
    setNodes((current) => current.concat(newNode));
    setSelectedNodeId(newNode.id);
    setEditingTextNodeId(newNode.id);
  }, [setNodes]);

  /** Double-click on empty canvas: create a text right under the cursor. */
  const addTextAtScreenPoint = useCallback((clientX: number, clientY: number) => {
    if (!rfInstance || presentationMode || recordingSceneId) return;
    const position = rfInstance.screenToFlowPosition({ x: clientX, y: clientY });
    // Nudge so the caret lands roughly where the user clicked, not the box's corner.
    addTextNode({ x: position.x - 4, y: position.y - 12 });
  }, [rfInstance, presentationMode, recordingSceneId, addTextNode]);

  const selectNode = useCallback((node: SoftwareNode) => {
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  }, []);

  const selectEdge = useCallback((edge: SoftwareEdge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, []);

  const startEditingEdge = useCallback((edgeId: string) => {
    if (presentationMode) return;
    setEditingEdgeId(edgeId);
  }, [presentationMode]);
  const openEdgeEditor = useCallback((edge: Edge) => startEditingEdge(edge.id), [startEditingEdge]);

  const closeEdgeEditor = useCallback(() => {
    setEditingEdgeId(null);
  }, []);

  const toggleEdgeAsync = useCallback(
    (edgeId: string) => {
      setEdges((current) =>
        current.map((edge) => {
          if (edge.id !== edgeId) return edge;
          const nowAsync = !edge.data?.dashed;
          return {
            ...edge,
            animated: false,
            data: { ...edge.data, dashed: nowAsync },
          };
        }),
      );
    },
    [setEdges],
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (presentationMode) return;
      const sourceNode = nodes.find((n) => n.id === params.source);
      const targetNode = nodes.find((n) => n.id === params.target);
      const sourceKind = sourceNode?.type === 'softwareNode' || sourceNode?.type === 'iconNode' ? sourceNode.data.kind : undefined;
      const targetKind = targetNode?.type === 'softwareNode' || targetNode?.type === 'iconNode' ? targetNode.data.kind : undefined;

      // Any connection touching a C4 element is a C4 relationship.
      const isC4 = [sourceNode, targetNode].some((n) => (n?.type as string | undefined) === 'c4Node' || (n?.type as string | undefined) === 'c4Boundary');
      if (isC4) {
        const c4Edge = createC4Edge({
          source: params.source || '',
          target: params.target || '',
          sourceHandle: params.sourceHandle,
          targetHandle: params.targetHandle,
        });
        setEdges((current) => addEdge(c4Edge, current));
        return;
      }

      const newEdge = createAnimatedEdge({
        source: params.source || '',
        target: params.target || '',
        sourceHandle: params.sourceHandle,
        targetHandle: params.targetHandle,
        sourceKind,
        targetKind,
      });

      setEdges((current) => addEdge(newEdge, current));
    },
    [nodes, presentationMode, setEdges],
  );

  // Infographic cards read best with just the name, so they start without a subtitle.
  const createCard = useCallback((item: PaletteItem, position: XYPosition) => {
    const node = createNode({ item, position });
    if (diagramStyle !== 'classic') node.data.subtitle = '';
    return node;
  }, [diagramStyle]);

  const onDragStart = useCallback((event: DragEvent<HTMLButtonElement>, item: PaletteItem) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify(item));
    event.dataTransfer.effectAllowed = 'move';
    const ghost = document.createElement('div');
    ghost.style.cssText =
      'position:fixed;top:-200px;left:-200px;padding:6px 14px;background:#0f172a;color:white;' +
      'border-radius:10px;font:700 13px/1.4 Inter,sans-serif;white-space:nowrap;pointer-events:none;' +
      'box-shadow:0 8px 24px rgba(15,23,42,0.35);';
    ghost.textContent = item.label;
    document.body.appendChild(ghost);
    event.dataTransfer.setDragImage(ghost, ghost.offsetWidth / 2, 20);
    requestAnimationFrame(() => document.body.removeChild(ghost));
  }, []);

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      if (presentationMode) return;
      const rawData = event.dataTransfer.getData('application/reactflow');
      if (!rawData || !rfInstance) return;

      try {
        const payload = JSON.parse(rawData) as Record<string, unknown>;
        const position = rfInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });

        if (payload.__isText) {
          addTextNode(position);
        } else if (payload.__isGroup) {
          const newGroup = createGroupNode({ position: { x: position.x - 200, y: position.y - 140 } });
          setNodes((current) => [newGroup as unknown as SoftwareNode, ...current]);
          setSelectedNodeId(newGroup.id);
        } else if (payload.__isLabel) {
          const newNode = createLabelNode({ position });
          setNodes((current) => current.concat(newNode as unknown as SoftwareNode));
          setSelectedNodeId(newNode.id);
        } else if (payload.__isAnnotation) {
          // Dropping an annotation directly onto a connection attaches it as a
          // small inline indicator on that edge instead of creating a standalone node.
          const targetEl = event.target as HTMLElement | null;
          const edgeEl = targetEl?.closest?.('.react-flow__edge') as HTMLElement | null;
          const edgeId = edgeEl?.dataset.id;

          if (edgeId) {
            const newAnnotation = {
              id: `eanno-${uid()}`,
              icon: payload.icon as string,
              label: payload.label as string,
              color: payload.color as string,
              bg: payload.bg as string,
            };
            setEdges((current) =>
              current.map((edge) => {
                if (edge.id !== edgeId) return edge;
                const existing = edge.data?.annotations ?? [];
                return { ...edge, data: { ...edge.data, annotations: [...existing, newAnnotation] } };
              }),
            );
          } else {
            const newNode = createAnnotationNode({
              position,
              icon: payload.icon as string,
              label: payload.label as string,
              color: payload.color as string,
              bg: payload.bg as string,
            });
            setNodes((current) => current.concat(newNode as unknown as SoftwareNode));
            setSelectedNodeId(newNode.id);
          }
        } else if (payload.__isC4) {
          const entry = findC4Entry(payload.id);
          if (!entry) return;
          // Appended (not prepended like groups) so a boundary dropped inside another stays on top of it.
          const created = entry.boundary
            ? createC4Boundary({ entry, position: { x: position.x - 260, y: position.y - 180 } })
            : entry.title
              ? createC4Title({ entry, position: { x: position.x - 160, y: position.y - 20 } })
              : createC4Node({ entry, position: { x: position.x - 110, y: position.y - 75 } });
          if (!created) return;
          setNodes((current) => current.concat(created as unknown as SoftwareNode));
          setSelectedNodeId(created.id);
        } else if (payload.__isIcon) {
          const item = payload as unknown as PaletteItem;
          const newNode = createIconNode({ item, position });
          setNodes((current) => current.concat(newNode as unknown as SoftwareNode));
          setSelectedNodeId(newNode.id);
        } else {
          const item = payload as unknown as PaletteItem;
          const newNode = createCard(item, position);
          setNodes((current) => current.concat(newNode));
          setSelectedNodeId(newNode.id);
        }
      } catch {
        // invalid drop data, ignore
      }
    },
    [rfInstance, presentationMode, setNodes, setEdges, addTextNode, createCard],
  );

  const updateEdgeDataById = useCallback(
    (edgeId: string, formData: EdgeFormData) => {
      setEdges((current) =>
        current.map((edge) => {
          if (edge.id !== edgeId) return edge;
          return { ...edge, label: formData.label.trim() || 'conexión' };
        }),
      );
    },
    [setEdges],
  );

  const liveUpdateEdge = useCallback(
    (edgeId: string, patch: { label?: string; technology?: string; color?: string; strokeWidth?: number; shape?: EdgeShape }) => {
      setEdges((current) =>
        current.map((edge) => {
          if (edge.id !== edgeId) return edge;
          const next = { ...edge };
          if (patch.label !== undefined) next.label = patch.label;
          if (patch.color !== undefined || patch.strokeWidth !== undefined) {
            next.style = {
              ...edge.style,
              ...(patch.color !== undefined ? { stroke: patch.color } : {}),
              ...(patch.strokeWidth !== undefined ? { strokeWidth: patch.strokeWidth } : {}),
            };
          }
          if (patch.color !== undefined) {
            const prevMarker = typeof edge.markerEnd === 'object' && edge.markerEnd !== null ? edge.markerEnd : { type: MarkerType.ArrowClosed };
            next.markerEnd = { ...prevMarker, color: patch.color };
          }
          if (patch.shape !== undefined) {
            next.data = { ...next.data, shape: patch.shape };
          }
          if (patch.technology !== undefined) {
            next.data = { ...next.data, technology: patch.technology };
          }
          return next;
        }),
      );
    },
    [setEdges],
  );

  const liveUpdateGroup = useCallback(
    (nodeId: string, patch: Partial<GroupFormData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      );
    },
    [setNodes],
  );

  const liveUpdateC4 = useCallback(
    (nodeId: string, patch: Partial<C4NodeData> | Partial<C4BoundaryData> | Partial<C4TitleData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      );
    },
    [setNodes],
  );

  const liveUpdateLabel = useCallback(
    (nodeId: string, patch: Partial<LabelFormData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      );
    },
    [setNodes],
  );

  const liveUpdateNode = useCallback(
    (nodeId: string, patch: Partial<NodeFormData>) => {
      setNodes((current) =>
        current.map((node) => {
          if (node.id !== nodeId) return node;
          const data = { ...node.data, ...patch };
          if (patch.kind) data.icon = patch.kind;
          return { ...node, data };
        }),
      );
    },
    [setNodes],
  );

  const updateTextNodeData = useCallback(
    (nodeId: string, patch: Partial<TextNodeData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      );
    },
    [setNodes],
  );

  const commitInlineEdgeEdit = useCallback(
    (edgeId: string, label: string) => {
      updateEdgeDataById(edgeId, { label });
      setEditingEdgeId(null);
    },
    [updateEdgeDataById],
  );

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      if (presentationMode) return;
      setEdges((current) => reconnectEdge(oldEdge, newConnection, current));
    },
    [presentationMode, setEdges],
  );

  const alignNodes = useCallback((axis: AlignAxis) => {
    const selected = nodes.filter((n) => n.selected);
    if (selected.length < 2) return;

    const getW = (n: SoftwareNode) => (n as { measured?: { width?: number } }).measured?.width ?? 180;
    const getH = (n: SoftwareNode) => (n as { measured?: { height?: number } }).measured?.height ?? 80;

    const minX = Math.min(...selected.map((n) => n.position.x));
    const maxX = Math.max(...selected.map((n) => n.position.x + getW(n)));
    const minY = Math.min(...selected.map((n) => n.position.y));
    const maxY = Math.max(...selected.map((n) => n.position.y + getH(n)));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const idSet = new Set(selected.map((n) => n.id));
    setNodes((current) =>
      current.map((n) => {
        if (!idSet.has(n.id)) return n;
        const w = getW(n), h = getH(n);
        const x = axis === 'center-h' ? midX - w / 2 : n.position.x;
        const y = axis === 'center-v' ? midY - h / 2 : n.position.y;
        return { ...n, position: { x, y } };
      }),
    );
  }, [nodes, setNodes]);

  const deleteSelected = useCallback(() => {
    if (presentationMode) return;
    const multiNodes = nodes.filter((n) => n.selected);
    const multiEdges = edges.filter((e) => e.selected);

    if (multiNodes.length > 0 || multiEdges.length > 0) {
      const nodeIds = new Set(multiNodes.map((n) => n.id));
      const edgeIds = new Set(multiEdges.map((e) => e.id));
      setNodes((current) => current.filter((n) => !nodeIds.has(n.id) && !(n.parentId && nodeIds.has(n.parentId))));
      setEdges((current) => current.filter((e) => !nodeIds.has(e.source) && !nodeIds.has(e.target) && !edgeIds.has(e.id)));
      pruneScenesForNodes(nodeIds);
      setSelectedNodeId(null);
      setEditingEdgeId(null);
    } else if (selectedNodeId) {
      setNodes((current) => current.filter((node) => node.id !== selectedNodeId));
      setEdges((current) => current.filter((edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId));
      pruneScenesForNodes(new Set([selectedNodeId]));
      setSelectedNodeId(null);
      setEditingEdgeId(null);
    } else if (selectedEdgeId) {
      setEdges((current) => current.filter((edge) => edge.id !== selectedEdgeId));
      setSelectedEdgeId(null);
      setEditingEdgeId(null);
    }
  }, [nodes, edges, selectedNodeId, selectedEdgeId, presentationMode, setNodes, setEdges, pruneScenesForNodes]);

  const restoreHistoryStep = useCallback((index: number) => {
    const snapshot = historyRef.current[index];
    if (!snapshot) return;
    historyIndexRef.current = index;
    // Mark the restored content as current so the history effect doesn't
    // record it again (and so it doesn't wipe the redo steps).
    historySignatureRef.current = contentSignature(snapshot.nodes, snapshot.edges, snapshot.style);
    setDiagramStyle(snapshot.style);
    setNodes(snapshot.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)));
    setEdges(snapshot.edges.map((e) => (e.selected ? { ...e, selected: false } : e)));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setEditingEdgeId(null);
    syncHistoryFlags();
  }, [setNodes, setEdges, syncHistoryFlags]);

  const undo = useCallback(() => {
    if (presentationMode || historyIndexRef.current <= 0) return;
    restoreHistoryStep(historyIndexRef.current - 1);
  }, [presentationMode, restoreHistoryStep]);

  const redo = useCallback(() => {
    if (presentationMode || historyIndexRef.current >= historyRef.current.length - 1) return;
    restoreHistoryStep(historyIndexRef.current + 1);
  }, [presentationMode, restoreHistoryStep]);

  const deleteSelectedRef = useRef(deleteSelected);
  deleteSelectedRef.current = deleteSelected;
  const undoRef = useRef(undo);
  undoRef.current = undo;
  const redoRef = useRef(redo);
  redoRef.current = redo;
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const selectedNodeIdRef = useRef(selectedNodeId);
  selectedNodeIdRef.current = selectedNodeId;
  const presentationModeRef = useRef(presentationMode);
  presentationModeRef.current = presentationMode;

  // Single owner of the delete / undo / redo shortcuts — React Flow's own
  // deleteKeyCode is disabled in DiagramCanvas so Delete doesn't run twice.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || target.isContentEditable) return;

      // Enter / F2 on a single selected free text → start typing into it.
      if ((e.key === 'Enter' || e.key === 'F2') && !e.ctrlKey && !e.metaKey && !e.altKey && !presentationModeRef.current) {
        const selected = nodesRef.current.filter((n) => n.selected);
        const candidate = selected.length === 1
          ? selected[0]
          : selected.length === 0 ? nodesRef.current.find((n) => n.id === selectedNodeIdRef.current) : undefined;
        if ((candidate?.type as string | undefined) === 'textNode') {
          e.preventDefault();
          setEditingTextNodeId(candidate!.id);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelectedRef.current();
        return;
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undoRef.current();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redoRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const clearDiagram = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
    setEditingEdgeId(null);
    setScenes([]);
    setRecordingSceneId(null);
    setIsScenePlaying(false);
    setPlayingSceneId(null);
    setScenePlaybackIndex(0);
  }, [setNodes, setEdges]);

  // ── Scene CRUD ──
  const createScene = useCallback(() => {
    const id = `scene-${uid()}`;
    setScenes((current) => [...current, { id, name: `Escena ${current.length + 1}`, steps: [] }]);
    setPlayingSceneId(null);
    setIsScenePlaying(false);
    setRecordingSceneId(id);
    if (presentationMode) setPresentationMode(false);
    return id;
  }, [presentationMode]);

  const deleteScene = useCallback((sceneId: string) => {
    setScenes((current) => current.filter((s) => s.id !== sceneId));
    setRecordingSceneId((id) => (id === sceneId ? null : id));
    if (playingSceneId === sceneId) {
      setPlayingSceneId(null);
      setIsScenePlaying(false);
      setScenePlaybackIndex(0);
    }
  }, [playingSceneId]);

  const renameScene = useCallback((sceneId: string, name: string) => {
    const trimmed = name.trim() || 'Escena';
    setScenes((current) => current.map((s) => (s.id === sceneId ? { ...s, name: trimmed } : s)));
  }, []);

  // ── Scene recording (click-to-add-node) ──
  const startRecordingScene = useCallback((sceneId: string) => {
    setPlayingSceneId(null);
    setIsScenePlaying(false);
    setRecordingSceneId(sceneId);
    if (presentationMode) setPresentationMode(false);
  }, [presentationMode]);

  const stopRecordingScene = useCallback(() => setRecordingSceneId(null), []);

  const undoLastSceneStep = useCallback((sceneId: string) => {
    setScenes((current) => current.map((s) => (s.id === sceneId ? { ...s, steps: s.steps.slice(0, -1) } : s)));
  }, []);

  const recordSceneNode = useCallback(
    (nodeId: string) => {
      const scene = scenes.find((s) => s.id === recordingSceneId);
      if (!scene) return;
      const lastId = scene.steps[scene.steps.length - 1];
      if (lastId === nodeId) return;

      // Valid if ANY node already in the path connects directly to the one just
      // clicked — not just the last one. That's what lets one node branch out to
      // several targets (A -> B dead end, click C: A still connects to C, so
      // playback resolves the source for that hop back to A on its own, with no
      // need to store a "return to A" step) instead of forcing a single straight line.
      const hasSource = !lastId || scene.steps.some((stepId) => edges.some((e) => e.source === stepId && e.target === nodeId));
      if (!hasSource) {
        showNotice('No hay una conexión directa entre esos nodos');
        return;
      }

      setScenes((current) =>
        current.map((s) => (s.id === scene.id ? { ...s, steps: [...s.steps, nodeId] } : s)),
      );
    },
    [recordingSceneId, scenes, edges, showNotice],
  );

  // ── Scene playback ──
  const playingScene = useMemo(() => scenes.find((s) => s.id === playingSceneId) ?? null, [scenes, playingSceneId]);

  const playScene = useCallback(
    (sceneId: string) => {
      const scene = scenes.find((s) => s.id === sceneId);
      if (!scene || scene.steps.length < 2) return;
      setRecordingSceneId(null);
      setPlayingSceneId(sceneId);
      setScenePlaybackIndex(0);
      setIsScenePlaying(true);
      if (presentationMode) setPresentationMode(false);
    },
    [scenes, presentationMode],
  );

  const pauseScenePlayback = useCallback(() => setIsScenePlaying(false), []);
  const resumeScenePlayback = useCallback(() => {
    if (!playingSceneId) return;
    setScenePlaybackIndex((i) => (playingScene && i >= playingScene.steps.length - 1 ? 0 : i));
    setIsScenePlaying(true);
  }, [playingSceneId, playingScene]);

  const stopScenePlayback = useCallback(() => {
    setIsScenePlaying(false);
    setPlayingSceneId(null);
    setScenePlaybackIndex(0);
  }, []);

  const stepSceneForward = useCallback(() => {
    setIsScenePlaying(false);
    setScenePlaybackIndex((i) => (playingScene ? Math.min(i + 1, playingScene.steps.length - 1) : i));
  }, [playingScene]);

  const stepSceneBackward = useCallback(() => {
    setIsScenePlaying(false);
    setScenePlaybackIndex((i) => Math.max(i - 1, 0));
  }, []);

  useEffect(() => {
    if (!isScenePlaying || !playingScene) return;
    // Node beacon/arrival effects now start 0.5s into the step (see index.css) and take
    // up to another 1.8s to play out — a bit above that (0.5s + 1.8s) so everything has
    // time to fully complete before the step advances and unmounts it.
    const durationMs = 2350;
    const timer = setTimeout(() => {
      if (scenePlaybackIndex + 1 < playingScene.steps.length) {
        setScenePlaybackIndex(scenePlaybackIndex + 1);
        return;
      }
      setScenePlaybackIndex(0);
      if (sceneLoop) return;
      // Finished — go back to a clean "not playing" state (Reproducir button)
      // instead of sitting paused on the last step.
      setIsScenePlaying(false);
      setPlayingSceneId(null);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [isScenePlaying, scenePlaybackIndex, playingScene, sceneLoop]);

  const placeItem = useCallback(
    (payload: PaletteItem | { __isGroup: boolean } | { __isText: boolean } | { __isLabel: boolean } | { __isAnnotation: boolean; icon: string; label: string; color: string; bg: string } | C4PalettePayload) => {
      if (!rfInstance || presentationMode) return;
      const container = document.querySelector('.canvas-shell');
      const rect = container?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const base = rfInstance.screenToFlowPosition({ x: cx, y: cy });
      const jitter = () => (Math.random() - 0.5) * 40;
      const position = { x: base.x + jitter(), y: base.y + jitter() };

      if ('__isText' in payload) {
        addTextNode(position);
      } else if ('__isGroup' in payload) {
        const newGroup = createGroupNode({ position: { x: position.x - 200, y: position.y - 140 } });
        setNodes((current) => [newGroup as unknown as SoftwareNode, ...current]);
        setSelectedNodeId(newGroup.id);
      } else if ('__isLabel' in payload) {
        const newNode = createLabelNode({ position });
        setNodes((current) => current.concat(newNode as unknown as SoftwareNode));
        setSelectedNodeId(newNode.id);
      } else if ('__isC4' in payload) {
        const entry = findC4Entry(payload.id);
        if (!entry) return;
        const created = entry.boundary
          ? createC4Boundary({ entry, position: { x: position.x - 260, y: position.y - 180 } })
          : entry.title
            ? createC4Title({ entry, position: { x: position.x - 160, y: position.y - 20 } })
            : createC4Node({ entry, position: { x: position.x - 110, y: position.y - 75 } });
        if (!created) return;
        setNodes((current) => current.concat(created as unknown as SoftwareNode));
        setSelectedNodeId(created.id);
      } else if ('__isAnnotation' in payload) {
        const p = payload as { __isAnnotation: boolean; icon: string; label: string; color: string; bg: string };
        const newNode = createAnnotationNode({ position, icon: p.icon, label: p.label, color: p.color, bg: p.bg });
        setNodes((current) => current.concat(newNode as unknown as SoftwareNode));
        setSelectedNodeId(newNode.id);
      } else {
        const item = payload as PaletteItem;
        const newNode = createCard(item, position);
        setNodes((current) => current.concat(newNode));
        setSelectedNodeId(newNode.id);
      }
    },
    [rfInstance, presentationMode, setNodes, addTextNode, createCard],
  );

  const exportJson = useCallback((title = 'diagrama-software') => {
    const safeFilename = title.trim().replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '-') || 'diagrama-software';
    const data = JSON.stringify({ title, nodes, edges, scenes, style: diagramStyle }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeFilename}.arcto`;
    link.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges, scenes, diagramStyle]);

  /** Draws the whole diagram as a PNG data URL. Null when there is nothing to draw. */
  const renderPng = useCallback((): Promise<string> | null => {
    const viewportEl = document.querySelector('.react-flow__viewport') as HTMLElement | null;
    if (!viewportEl || nodes.length === 0) return null;

    const theme = diagramStyle === 'classic' ? null : INFOGRAPHIC_THEMES[diagramStyle];
    const PADDING = theme ? 28 : 64;
    const nodesBounds = getNodesBounds(nodes);
    const imageWidth = Math.round(nodesBounds.width + PADDING * 2);
    const imageHeight = Math.round(nodesBounds.height + PADDING * 2);
    const { x, y, zoom } = theme
      ? { x: PADDING - nodesBounds.x, y: PADDING - nodesBounds.y, zoom: 1 }
      : getViewportForBounds(nodesBounds, imageWidth, imageHeight, 0.5, 2, 0);

    // Arrowheads reference shared <marker> defs via `url('#id')`. That fragment
    // only resolves within the same SVG fragment — but html-to-image rasterizes
    // the cloned DOM through a foreignObject/data-URI pipeline where the shared
    // <defs> (a sibling <svg className="react-flow__marker">) ends up isolated
    // from the edges' own <svg> wrappers, so most arrowheads silently vanish.
    // Cloning the marker defs directly into every edge's <svg> makes each
    // reference resolve locally regardless of that pipeline's quirks.
    const markerDefs = viewportEl.querySelector('svg.react-flow__marker defs');
    const restoreMarkerDefs: Array<() => void> = [];
    if (markerDefs) {
      viewportEl.querySelectorAll('svg').forEach((svg) => {
        if (!svg.querySelector('[marker-end], [marker-start]')) return;
        const clone = markerDefs.cloneNode(true) as SVGDefsElement;
        svg.insertBefore(clone, svg.firstChild);
        restoreMarkerDefs.push(() => clone.remove());
      });
    }
    const restoreMarkers = () => restoreMarkerDefs.forEach((restore) => restore());

    // Edge line color comes from a CSS custom-property cascade
    // (`stroke: var(--xy-edge-stroke, var(--xy-edge-stroke-default))`), which
    // html-to-image's DOM clone doesn't carry over — so the lines render
    // transparent/invisible in the snapshot while their markers (defined with
    // explicit fill colors) still show up. Baking the resolved stroke/fill as
    // explicit inline styles before the snapshot sidesteps that cascade.
    const edgePaths = Array.from(viewportEl.querySelectorAll<SVGPathElement>('.react-flow__edge-path'));
    const restoreEdgePaths: Array<() => void> = edgePaths.map((path) => {
      const prevStroke = path.style.stroke;
      const prevFill = path.style.fill;
      const prevStrokeWidth = path.style.strokeWidth;
      const prevDashArray = path.style.strokeDasharray;
      const computed = window.getComputedStyle(path);
      path.style.stroke = computed.stroke;
      path.style.fill = computed.fill || 'none';
      path.style.strokeWidth = computed.strokeWidth;
      path.style.strokeDasharray = computed.strokeDasharray;
      return () => {
        path.style.stroke = prevStroke;
        path.style.fill = prevFill;
        path.style.strokeWidth = prevStrokeWidth;
        path.style.strokeDasharray = prevDashArray;
      };
    });
    const restoreEdgeStyles = () => restoreEdgePaths.forEach((restore) => restore());

    const pixelRatio = 2;
    return toPng(viewportEl, {
      width: imageWidth,
      height: imageHeight,
      backgroundColor: theme ? undefined : '#ffffff',
      pixelRatio,
      style: {
        width: `${imageWidth}px`,
        height: `${imageHeight}px`,
        transform: `translate(${x}px, ${y}px) scale(${zoom})`,
      },
    }).then((dataUrl) => (
      theme ? paintInfographicBackground(dataUrl, theme, { x, y }, pixelRatio) : dataUrl
    )).finally(() => {
      restoreMarkers();
      restoreEdgeStyles();
    });
  }, [nodes, diagramStyle]);

  const exportPng = useCallback((title = 'diagrama-software') => {
    const safeFilename = title.trim().replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '-') || 'diagrama-software';
    renderPng()?.then((dataUrl) => {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${safeFilename}.png`;
      link.click();
    }).catch(() => {
      showNotice('No se pudo exportar la imagen', 3500);
    });
  }, [renderPng, showNotice]);

  /** Puts the diagram on the clipboard, ready to paste in PowerPoint, Word, Teams… */
  const copyPng = useCallback(async () => {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      showNotice('Este navegador no permite copiar imágenes. Usa "Exportar como imagen (PNG)"', 4500);
      return;
    }
    const image = renderPng();
    if (!image) {
      showNotice('El diagrama está vacío: no hay nada que copiar', 3500);
      return;
    }
    try {
      // The clipboard gets the promise, not the finished image: browsers only accept
      // the write right after the click, and drawing a big diagram takes longer.
      const blob = image.then((dataUrl) => fetch(dataUrl)).then((response) => response.blob());
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showNotice('Imagen copiada. Pégala con Ctrl+V', 3000);
    } catch {
      showNotice('No se pudo copiar la imagen. Usa "Exportar como imagen (PNG)"', 4500);
    }
  }, [renderPng, showNotice]);

  /** Replaces the whole diagram — used by import and by the templates. */
  const loadDiagram = useCallback((payload: DiagramPayload) => {
    setNodes(applyC4Sizes(payload.nodes.map((node) => {
      if (node.type === 'textNode' || node.type === 'groupNode' || node.type === 'labelNode' || node.type === 'annotationNode' || node.type === 'c4Node' || node.type === 'c4Boundary' || node.type === 'c4Title') return node as unknown as SoftwareNode;
      return { ...node, data: normalizeNodeData(node.data) };
    }) as SoftwareNode[]));
    setEdges(payload.edges);
    setScenes(Array.isArray(payload.scenes) ? payload.scenes : []);
    setDiagramStyle(readStyle(payload.style));
    setRecordingSceneId(null);
    setIsScenePlaying(false);
    setPlayingSceneId(null);
    setScenePlaybackIndex(0);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setEditingEdgeId(null);
  }, [setNodes, setEdges]);

  const loadTemplate = useCallback((payload: DiagramPayload) => {
    if (presentationMode) return;
    loadDiagram(payload);
    // Wait for React Flow to measure the new nodes before framing them.
    setTimeout(() => rfInstance?.fitView({ padding: 0.04 }), 80);
  }, [presentationMode, loadDiagram, rfInstance]);

  const importJson = useCallback(
    (event: ChangeEvent<HTMLInputElement>, onTitleFound?: (title: string) => void) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!isValidDiagramPayload(parsed)) {
            showNotice('El archivo no es un diagrama válido', 3500);
            return;
          }

          if (typeof parsed.title === 'string' && parsed.title.trim()) {
            onTitleFound?.(parsed.title.trim());
          }

          loadDiagram(parsed);
        } catch {
          showNotice('No se pudo leer el archivo: no es JSON válido', 3500);
        } finally {
          event.target.value = '';
        }
      };
      reader.onerror = () => {
        showNotice('No se pudo leer el archivo', 3500);
        event.target.value = '';
      };
      reader.readAsText(file);
    },
    [loadDiagram, showNotice],
  );

  return {
    nodes,
    edges,
    nodeTypes,
    selectedNode,
    selectedEdge,
    hasSelection,
    selectedNodesCount,
    editingEdge,
    setRfInstance,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onDragStart,
    onDragOver,
    onDrop,
    openEdgeEditor,
    startEditingEdge,
    closeEdgeEditor,
    commitInlineEdgeEdit,
    toggleEdgeAsync,
    onReconnect,
    undo,
    redo,
    canUndo,
    canRedo,
    saveStatus,
    alignNodes,
    deleteSelected,
    clearDiagram,
    exportJson,
    exportPng,
    copyPng,
    importJson,
    loadTemplate,
    diagramStyle,
    setDiagramStyle,
    selectNode,
    selectEdge,
    clearSelection,
    liveUpdateEdge,
    liveUpdateGroup,
    liveUpdateLabel,
    liveUpdateC4,
    liveUpdateNode,
    updateTextNodeData,
    placeItem,
    addTextAtScreenPoint,
    editingTextNodeId,
    startEditingText,
    stopEditingText,
    presentationMode,
    togglePresentationMode,
    scenes,
    recordingSceneId,
    notice,
    createScene,
    deleteScene,
    renameScene,
    startRecordingScene,
    stopRecordingScene,
    undoLastSceneStep,
    recordSceneNode,
    playingSceneId,
    isScenePlaying,
    scenePlaybackIndex,
    sceneLoop,
    playScene,
    pauseScenePlayback,
    resumeScenePlayback,
    stopScenePlayback,
    stepSceneForward,
    stepSceneBackward,
    setSceneLoop,
  };
}
