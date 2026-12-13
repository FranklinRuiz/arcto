// Icons for the "Infografía" visual style: dark outline (currentColor) with a small
// color accent, drawn on the same 60x60 grid as the System Design Kit.
import type { PropsWithChildren, ReactElement } from 'react';
import { NODE_KINDS, type NodeKind } from '../../types/diagram.types';

type IconProps = { size?: number | string };
type IconComponent = (props: IconProps) => ReactElement;

const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.8 } as const;
/** Themes set --icon-paper so the inside of an icon matches what is behind it. */
const PAPER = { fill: 'var(--icon-paper, #ffffff)', stroke: 'currentColor', strokeWidth: 2.8 } as const;
const YELLOW = '#ffc94d';
const RED = '#e5393f';

function Glyph({ children, size = 22 }: PropsWithChildren<IconProps>) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none" strokeLinecap="round" strokeLinejoin="round" overflow="visible" aria-hidden="true">
      {children}
    </svg>
  );
}

const SPOKES = Array.from({ length: 7 }, (_, i) => (i * 2 * Math.PI) / 7);
const polar = (radius: number, angle: number) => [30 + radius * Math.sin(angle), 30 - radius * Math.cos(angle)] as const;

/** Kubernetes' seven-spoke helm. */
function Helm({ width, ring, hub, reach }: { width: number; ring: number; hub: number; reach: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={width}>
      <circle cx="30" cy="30" r={ring} />
      <circle cx="30" cy="30" r={hub} />
      {SPOKES.map((angle) => {
        const [x1, y1] = polar(hub, angle);
        const [x2, y2] = polar(reach, angle);
        return <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
  );
}

function Cube() {
  return <path d="M30 7 50 18.5V41.5L30 53 10 41.5V18.5Z M10 18.5 30 30 50 18.5 M30 30V53" {...LINE} />;
}

function Cylinder() {
  return (
    <>
      <ellipse cx="30" cy="14" rx="18" ry="7" {...LINE} />
      <path d="M12 14V46C12 50 20 53 30 53S48 50 48 46V14" {...LINE} />
    </>
  );
}

function Network() {
  return (
    <>
      <path d="M30 20V33 M30 33 17 42 M30 33 43 42" {...LINE} />
      <circle cx="30" cy="13" r="6.5" {...PAPER} fill="#ffe08a" />
      <circle cx="12" cy="46" r="6.5" {...PAPER} />
      <circle cx="48" cy="46" r="6.5" {...PAPER} />
    </>
  );
}

function RemoveMark({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x} cy={y} r="11" fill={RED} stroke="#ffffff" strokeWidth="2" />
      <path d={`M${x - 4} ${y - 4}l8 8m0-8l-8 8`} stroke="#ffffff" strokeWidth="3" />
    </>
  );
}

const UserIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <circle cx="21" cy="17" r="9" {...PAPER} />
    <path d="M5 50C5 37 11 31 21 31c5 0 8 1 10 3M5 50H24" {...LINE} />
    <path d="M30 29H56L52 48H26Z" {...PAPER} fill="#a9bdff" />
    <path d="M20 53H54" {...LINE} />
  </Glyph>
);

const ApiIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <rect x="6" y="9" width="48" height="42" rx="5" {...PAPER} />
    <path d="M6 20H54 M21 28 14 35 21 42 M39 28 46 35 39 42 M33 27 27 43" {...LINE} />
    <path d="M13 14.5h.1M20 14.5h.1M27 14.5h.1" stroke="currentColor" strokeWidth="3.4" />
  </Glyph>
);

const EtcdIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <Cylinder />
    <path d="M30 25l3.5 2.6 4.3-.4 1 4.2 3.7 2.3-1.7 4 1.7 4-3.7 2.3-1 4.2-4.3-.4L30 50.4l-3.5-2.6-4.3.4-1-4.2-3.7-2.3 1.7-4-1.7-4 3.7-2.3 1-4.2 4.3.4Z" fill="#419eda" />
    <circle cx="25.5" cy="37" r="2.6" fill="#ffffff" />
    <circle cx="34.5" cy="37" r="2.6" fill="#ffffff" />
    <path d="M25 43.5h10" stroke="#ffffff" strokeWidth="2.4" />
  </Glyph>
);

const SchedulerIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <rect x="6" y="11" width="42" height="40" rx="5" {...PAPER} />
    <path d="M6 16a5 5 0 0 1 5-5H43a5 5 0 0 1 5 5V22H6Z" {...PAPER} fill="#ffd166" />
    <path d="M17 6V15M37 6V15" {...LINE} />
    <path d="M15 31h.1M24 31h.1M33 31h.1M15 40h.1M24 40h.1" stroke="currentColor" strokeWidth="5" />
    <circle cx="44" cy="44" r="11.5" {...PAPER} />
    <path d="M44 37.5V44.5L48.5 47" {...LINE} />
  </Glyph>
);

const KubernetesIcon: IconComponent = ({ size }) => (
  <Glyph size={size}><Helm width={2.6} ring={17} hub={4} reach={25} /></Glyph>
);

/** Full-color logo, for titles and other texts. */
const KubernetesLogo: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <polygon points={SPOKES.map((angle) => polar(27, angle).join()).join(' ')} fill="#326ce5" stroke="#326ce5" strokeWidth="6" />
    <g color="#ffffff"><Helm width={2.8} ring={12.5} hub={3.2} reach={20} /></g>
  </Glyph>
);

const ImageRegistryIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <path d="M19 20V10a3 3 0 0 1 3-3H38a3 3 0 0 1 3 3V20 M13 36V23a3 3 0 0 1 3-3H44a3 3 0 0 1 3 3V36 M7 36H53V49a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4Z M26 13.5H34 M25 28H35 M24 44.5H36" {...LINE} />
  </Glyph>
);

const ContainerIcon: IconComponent = ({ size }) => <Glyph size={size}><Cube /></Glyph>;

const DatabaseIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <Cylinder />
    <path d="M12 25C12 29 20 32 30 32S48 29 48 25M12 36C12 40 20 43 30 43S48 40 48 36" {...LINE} />
  </Glyph>
);

const NetworkIcon: IconComponent = ({ size }) => <Glyph size={size}><Network /></Glyph>;

const IpAddressIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <path d="M30 55C20 43 12 34 12 24a18 18 0 0 1 36 0C48 34 40 43 30 55Z" {...PAPER} fill={YELLOW} />
    <circle cx="30" cy="24" r="6.5" {...PAPER} />
  </Glyph>
);

const StopIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <path d="M30 42V58" stroke="currentColor" strokeWidth="4" />
    <path d="M20 4H40L52 16V34L40 46H20L8 34V16Z" {...PAPER} fill={RED} />
    <path d="M19 25H41" stroke="#ffffff" strokeWidth="6.5" />
  </Glyph>
);

const CleanupIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <path d="M54 6 35 25" stroke="currentColor" strokeWidth="4" />
    <path d="M28 22 38 32 34 37 23 26Z" {...PAPER} />
    <path d="M23 26 34 37C32 46 27 53 20 55L5 40C12 38 18 33 23 26Z M13 47 20 40 M20 55 27 45 M6 40 17 35" {...PAPER} fill={YELLOW} />
  </Glyph>
);

const DockerIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <g fill="#2496ed">
      {[[8, 23], [15.5, 23], [23, 23], [30.5, 23], [15.5, 15.5], [23, 15.5], [23, 8]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="6.5" height="6.5" />
      ))}
      <path d="M2 31H42C46 31 48 29 47 24c-.3-2 .5-4 2-5.5C52 21 53 23 53 25.5c2-.4 4-.1 6 1C57.5 30.5 54 32 50.5 32 46 43.5 37 50 23 50 9 50 2 43 2 31Z" />
    </g>
  </Glyph>
);

const ServerNodeIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <rect x="4" y="8" width="52" height="19" rx="4" {...PAPER} strokeWidth="3.2" />
    <rect x="4" y="33" width="52" height="19" rx="4" {...PAPER} strokeWidth="3.2" />
    <path d="M13 17.5h.1M13 42.5h.1" stroke="#4caf50" strokeWidth="5" />
    <path d="M29 17.5H47M29 42.5H47" {...LINE} />
  </Glyph>
);

const RemoveContainerIcon: IconComponent = ({ size }) => <Glyph size={size}><Cube /><RemoveMark x={45} y={45} /></Glyph>;

const ReleaseVolumeIcon: IconComponent = ({ size }) => (
  <Glyph size={size}>
    <Cylinder />
    <circle cx="46" cy="14" r="11" fill="#bfe6b4" stroke="currentColor" strokeWidth="2.4" />
    <path d="M46 19.5V9M41.5 13 46 8.5 50.5 13" {...LINE} />
  </Glyph>
);

const NetworkCleanupIcon: IconComponent = ({ size }) => <Glyph size={size}><Network /><RemoveMark x={30} y={46} /></Glyph>;

/** Elements that only exist with this drawing — used by both visual styles. */
export const sharedInfographicIcons: Partial<Record<NodeKind, IconComponent>> = {
  [NODE_KINDS.API]: ApiIcon,
  [NODE_KINDS.ETCD]: EtcdIcon,
  [NODE_KINDS.DOCKER]: DockerIcon,
  [NODE_KINDS.SERVER_NODE]: ServerNodeIcon,
  [NODE_KINDS.IMAGE_REGISTRY]: ImageRegistryIcon,
  [NODE_KINDS.NETWORK]: NetworkIcon,
  [NODE_KINDS.IP_ADDRESS]: IpAddressIcon,
  [NODE_KINDS.STOP]: StopIcon,
  [NODE_KINDS.CLEANUP]: CleanupIcon,
  [NODE_KINDS.REMOVE_CONTAINER]: RemoveContainerIcon,
  [NODE_KINDS.RELEASE_VOLUME]: ReleaseVolumeIcon,
  [NODE_KINDS.NETWORK_CLEANUP]: NetworkCleanupIcon,
};

/** Elements that already had an icon but are drawn differently in the infographic style. */
export const infographicOverrides: Partial<Record<NodeKind, IconComponent>> = {
  [NODE_KINDS.USER]: UserIcon,
  [NODE_KINDS.SCHEDULER]: SchedulerIcon,
  [NODE_KINDS.KUBERNETES]: KubernetesIcon,
  [NODE_KINDS.CONTAINER]: ContainerIcon,
  [NODE_KINDS.DATABASE]: DatabaseIcon,
};

/** Drawings used when an icon sits inside a text: brand logos keep their color. */
export const textIconOverrides: Partial<Record<NodeKind, IconComponent>> = {
  [NODE_KINDS.KUBERNETES]: KubernetesLogo,
};
