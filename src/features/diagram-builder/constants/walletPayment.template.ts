import { MarkerType } from '@xyflow/react';
import { NODE_KINDS, type CardTextSize, type DiagramNode, type DiagramPayload, type NodeKind, type SoftwareEdge, type SoftwareNodeData, type TextNodeData, type Tint } from '../types/diagram.types';

type Box = [x: number, y: number, width: number, height: number];

const INK = '#22223b';
const RUST = '#9a4a20';
const GREEN = '#15803d';

const place = ([x, y, width, height]: Box) => ({ position: { x, y }, width, height });

function card(id: string, box: Box, kind: NodeKind, label: string, tint: Tint, textSize: CardTextSize, extra: Partial<SoftwareNodeData> = {}): DiagramNode {
  return {
    id, type: 'softwareNode', ...place(box),
    data: { label, subtitle: '', description: '', kind, icon: kind, tint, textSize, ...extra },
  };
}

function group(id: string, box: Box, label: string, tint: Tint): DiagramNode {
  return { id, type: 'groupNode', ...place(box), zIndex: -1, data: { label, color: '#1D5A96', dashed: true, rounded: true, tint } };
}

function pill(id: string, box: Box, text: string, color: string, tint: Tint): DiagramNode {
  return { id, type: 'labelNode', ...place(box), data: { text, color, rotation: 0, bold: true, tint } };
}

function text(id: string, x: number, y: number, content: string, fontSize: number, extra: Partial<TextNodeData> = {}): DiagramNode {
  return {
    id, type: 'textNode', position: { x, y },
    data: { text: content, bold: false, italic: false, underline: false, fontSize, color: INK, fontFamily: 'inter', ...extra },
  };
}

function link(source: [string, string], target: [string, string], label = '', color = RUST): SoftwareEdge {
  return {
    id: `pay-${source[0]}-${target[0]}`,
    source: source[0], sourceHandle: source[1],
    target: target[0], targetHandle: target[1],
    type: 'smoothstep',
    animated: false,
    label,
    markerEnd: { type: MarkerType.ArrowClosed, color },
    style: { stroke: color, strokeWidth: 1.7 },
    data: { dashed: true, shape: 'smooth' },
  };
}

const sub = (subtitle: string) => ({ subtitle });

/**
 * Editable infographic: a payment between two wallets in Peru and how the money goes
 * from one bank to the other. Follows the steps of Circular 0017-2026-BCRP; the
 * wallets and banks are generic on purpose.
 */
export const WALLET_PAYMENT_TEMPLATE: DiagramPayload & { title: string } = {
  title: 'Pago entre billeteras en Perú',
  style: 'infographic',
  scenes: [],
  nodes: [
    // Groups first, so everything else is drawn on top.
    group('payer-side', [28, 150, 270, 440], 'Lado que paga', 'blue'),
    group('network-side', [442, 300, 236, 290], 'Entre los dos bancos', 'yellow'),
    group('payee-side', [822, 150, 270, 440], 'Lado que recibe', 'green'),
    group('settlement', [28, 668, 1064, 122], 'Por detrás, los bancos arreglan cuentas', 'peach'),

    text('title', 21, 17, 'Pago entre', 38, { bold: true }),
    text('title-highlight', 238, 18, 'billeteras en Perú', 38, { bold: true, highlight: '#ffe15c', icon: NODE_KINDS.MOBILE }),
    text('subtitle', 21, 78, 'Cómo llega el dinero de un banco a otro, paso a paso.', 21, { color: RUST }),

    card('payer', [50, 186, 226, 76], NODE_KINDS.USER, 'Quien paga', 'pink', 'm', sub('Elige a quién enviar')),
    card('wallet-a', [50, 338, 226, 76], NODE_KINDS.MOBILE, 'Billetera A', 'blue', 'm', sub('Muestra el nombre')),
    card('bank-1', [50, 490, 226, 76], NODE_KINDS.BANK, 'Banco 1', 'lilac', 'm', sub('Valida y descuenta')),

    pill('always-on', [460, 190, 200, 30], '24 horas, todo el año', '#0B6152', 'green'),
    pill('limit', [460, 232, 200, 30], 'Hasta S/ 30 000 por pago', '#1D5A96', 'blue'),
    card('directory', [460, 338, 200, 76], NODE_KINDS.DATABASE, 'Directorio', 'teal', 'm', sub('Celular → cuenta')),
    card('network', [460, 490, 200, 76], NODE_KINDS.PAYMENT_NETWORK, 'Red de pagos', 'peach', 'm', sub('Lleva la orden')),

    card('payee', [844, 186, 226, 76], NODE_KINDS.USER, 'Quien recibe', 'pink', 'm', sub('Ya puede usarlo')),
    card('wallet-b', [844, 338, 226, 76], NODE_KINDS.MOBILE, 'Billetera B', 'green', 'm', sub('Actualiza el saldo')),
    card('bank-2', [844, 490, 226, 76], NODE_KINDS.BANK, 'Banco 2', 'lilac', 'm', sub('Abona en la cuenta')),

    card('funds', [50, 698, 290, 72], NODE_KINDS.KEY_VAULT, 'Fondos reservados', 'yellow', 'm', sub('Garantizan cada pago')),
    card('settle', [415, 698, 290, 72], NODE_KINDS.PAYMENT_NETWORK, 'Liquidación', 'peach', 'm', sub('Se paga lo que se debe')),
    card('balanced', [780, 698, 290, 72], NODE_KINDS.BANK, 'Cuentas al día', 'lilac', 'm', sub('Banco 1 paga, Banco 2 cobra')),

    text('fail-title', 21, 819, 'Si algo falla', 19, { bold: true, color: '#b91c1c' }),
    pill('wrong-name', [176, 816, 290, 32], 'Otro nombre: no confirmes', '#8C3B3B', 'pink'),
    pill('no-balance', [489, 816, 290, 32], 'Sin saldo: el pago no sale', '#7A5A22', 'yellow'),
    pill('claim', [802, 816, 290, 32], 'Reclamo: hasta 15 días hábiles', '#1D5A96', 'blue'),

    card('brand', [21, 878, 32, 32], NODE_KINDS.USER, 'Tu marca', 'lilac', 'm', { layout: 'icon' }),
    text('brand-name', 62, 875, 'Tu nombre o marca', 15, { bold: true }),
    text('brand-site', 62, 894, 'tu-sitio.com', 12, { color: '#64748b' }),
    text('source', 880, 888, 'Según la Circular 0017-2026-BCRP', 13, { color: '#64748b' }),
  ],
  edges: [
    link(['payer', 'bottom-3'], ['wallet-a', 'top-3'], '1. Celular o QR'),
    link(['wallet-a', 'right-1'], ['directory', 'left-1'], '2. ¿Quién es?'),
    link(['directory', 'left-3'], ['wallet-a', 'right-3'], '3. Su nombre', GREEN),
    link(['wallet-a', 'bottom-3'], ['bank-1', 'top-3'], '4. Confirma'),
    link(['bank-1', 'right-2'], ['network', 'left-2'], '5. Orden'),
    link(['network', 'right-2'], ['bank-2', 'left-2'], '6. Abono'),
    link(['bank-2', 'top-3'], ['wallet-b', 'bottom-3'], '7. Al instante', GREEN),
    link(['wallet-b', 'top-3'], ['payee', 'bottom-3'], '8. Aviso', GREEN),
    link(['network', 'bottom-3'], ['settle', 'top-3']),
    link(['funds', 'right-2'], ['settle', 'left-2']),
    link(['settle', 'right-2'], ['balanced', 'left-2']),
  ],
};
