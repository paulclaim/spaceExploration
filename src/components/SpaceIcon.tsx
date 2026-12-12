import type { ProjectId } from '../types/space';

interface SpaceIconProps {
  name: ProjectId | 'sound' | 'muted' | 'medal' | 'play' | 'pause' | 'next' | 'star';
  size?: number;
}

export function SpaceIcon({ name, size = 22 }: SpaceIconProps): React.JSX.Element {
  const paths = {
    home: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2Z',
    rocket: 'M6 13Q10 3 21 3q0 11-10 15ZM7 11H2l4-4h4m3 10v5l4-4v-4M3 21l4-4M16 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    solar: 'M5 14a7 7 0 1 1 3 4M5 12C-8 24 30 9 18 8M8 18a7 7 0 0 0 11-6',
    galaxy: 'M2 12C4 3 17 2 17 9c0 4-6 5-6 2m11 1c-2 9-15 10-15 3 0-4 6-5 6-2M5 3h.01M19 21h.01',
    sound: 'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q5 6 0 12',
    muted: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
    next: 'M4 12h15m-6-6 6 6-6 6',
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {name === 'medal' ? (
        <>
          <path fill="#749aff" d="M3 1h6l4 8H7zM21 1h-6l-4 8h6z" />
          <circle cx="12" cy="14.5" r="8" fill="#ffad39" stroke="#ffda65" strokeWidth="2" />
          <path fill="#fff6b7" d="m12 9 1.7 3.5 3.9.6-2.8 2.7.7 3.9L12 18l-3.5 1.7.7-3.9-2.8-2.7 3.9-.6Z" />
        </>
      ) : name === 'star' ? (
        <path d="M12 1 15.4 8l7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.6L5.2 22l1.3-7.5L1 9.1 8.6 8Z" stroke="currentColor" strokeLinejoin="round" />
      ) : name === 'play' ? (
        <path d="M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1Z" />
      ) : name === 'pause' ? (
        <path d="M5 4h5v16H5zm9 0h5v16h-5z" />
      ) : (
        <path d={paths[name]} stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function BrandPlanet(): React.JSX.Element {
  return (
    <svg viewBox="0 0 60 52" width="52" aria-hidden="true">
      <g transform="rotate(-28 30 26)">
        <circle cx="30" cy="26" r="18" fill="#ffb245" />
        <path d="M14 18q16-2 30-2a18 18 0 0 0-30 2M12 24h36v-4H13Z" fill="#ffdf75" />
        <path d="M14 34q15 2 30 0a18 18 0 0 1-30 0" fill="#ff785a" />
        <path d="M12 21C-25 34 81 34 48 21" fill="none" stroke="#94edff" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="m50 0 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff5bc" />
    </svg>
  );
}

export function GuideRobot(): React.JSX.Element {
  return (
    <svg viewBox="0 0 72 72" width="62" aria-hidden="true">
      <path stroke="#b9eaff" strokeWidth="4" d="M36 9v9" />
      <circle cx="36" cy="7" r="5" fill="#ffcd52" />
      <rect x="1" y="29" width="70" height="20" rx="8" fill="#5dcfff" />
      <rect x="16" y="50" width="40" height="19" rx="10" fill="#b4d9ff" />
      <rect x="7" y="14" width="58" height="46" rx="21" fill="#88acff" />
      <rect x="7" y="12" width="58" height="44" rx="21" fill="#f4fcff" />
      <rect x="13" y="21" width="46" height="30" rx="14" fill="#132553" />
      <path d="M24 31v6m24-6v6" stroke="#69f5ff" strokeWidth="5" strokeLinecap="round" />
      <path d="M32 40q4 5 8 0" stroke="#69f5ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M19 41h5m24 0h5" stroke="#ff96ac" strokeWidth="3" strokeLinecap="round" />
      <path d="M31 64h10" stroke="#2466db" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
