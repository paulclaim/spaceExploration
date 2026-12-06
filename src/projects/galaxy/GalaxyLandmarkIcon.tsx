import React from 'react';

export interface GalaxyLandmarkIconProps {
  landmarkId: string;
  color?: string;
  size?: number;
}

/**
 * 银河系八大奇观具象矢量 SVG 图标，让 5 岁儿童不用识字也能一眼认出。
 */
export function GalaxyLandmarkIcon({
  landmarkId,
  color = '#38BDF8',
  size = 28,
}: GalaxyLandmarkIconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="galaxy-landmark-icon-svg"
    >
      {landmarkId === 'black-hole' && (
        <>
          <circle cx="18" cy="18" r="15" fill={color} opacity="0.22" />
          <ellipse
            cx="18"
            cy="18"
            rx="15"
            ry="6.5"
            transform="rotate(-22 18 18)"
            stroke="#FFB703"
            strokeWidth="2.8"
          />
          <ellipse
            cx="18"
            cy="18"
            rx="11.5"
            ry="4.8"
            transform="rotate(-22 18 18)"
            stroke={color}
            strokeWidth="1.6"
          />
          <circle cx="18" cy="18" r="6.8" fill="#03060F" stroke="#FDE68A" strokeWidth="1.4" />
          <path
            d="M5.5 22.8 A15 6.5 -22 0 0 30.5 13.2"
            stroke="#FFFBEB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {landmarkId === 'orion-arm' && (
        <>
          <circle
            cx="18"
            cy="18"
            r="14.5"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="3.5 3"
            opacity="0.75"
          />
          <path
            d="M5 24 Q18 11 31 14"
            stroke="#FDE68A"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.38"
          />
          <circle cx="16.5" cy="18" r="6.2" fill={color} />
          <circle cx="15" cy="16.5" r="2.5" fill="#FFFBEB" opacity="0.85" />
          <circle
            cx="16.5"
            cy="18"
            r="10.2"
            stroke="#7DD3FC"
            strokeWidth="1.3"
            opacity="0.75"
          />
          <circle cx="25.2" cy="12.8" r="3.2" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
        </>
      )}

      {landmarkId === 'nebula' && (
        <>
          <circle cx="13.5" cy="16" r="8.2" fill={color} opacity="0.78" />
          <circle cx="22.5" cy="15.5" r="7.5" fill="#38BDF8" opacity="0.68" />
          <circle cx="18.5" cy="22" r="8" fill="#C084FC" opacity="0.78" />
          <circle cx="16" cy="17.5" r="6.2" fill="#FBCFE8" opacity="0.58" />
          <path
            d="M13.5 10.5 L14.5 13.3 L17.3 14.3 L14.5 15.3 L13.5 18.1 L12.5 15.3 L9.7 14.3 L12.5 13.3 Z"
            fill="#FFFBEB"
          />
          <circle cx="23.5" cy="14" r="2" fill="#FFFBEB" />
          <circle cx="19" cy="24" r="1.6" fill="#E0F2FE" />
        </>
      )}

      {landmarkId === 'spiral-arms' && (
        <>
          <circle cx="18" cy="18" r="14.5" fill={color} opacity="0.14" />
          <path
            d="M18 18 C18 11 24 7 30 9"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 18 C25 18 29 24 27 30"
            stroke="#7DD3FC"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 18 C18 25 12 29 6 27"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 18 C11 18 7 12 9 6"
            stroke="#BAE6FD"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="18" cy="18" r="4.2" fill="#FEF08A" />
          <circle cx="18" cy="18" r="2" fill="#FFFFFF" />
        </>
      )}

      {landmarkId === 'star-cluster' && (
        <>
          <circle cx="18" cy="18" r="14" fill={color} opacity="0.22" />
          <circle cx="18" cy="18" r="9.2" fill={color} opacity="0.38" />
          <circle cx="18" cy="18" r="4.5" fill="#FFFBEB" />
          <circle cx="18" cy="7" r="1.8" fill={color} />
          <circle cx="26.5" cy="10.5" r="1.7" fill="#FEF08A" />
          <circle cx="29" cy="18.5" r="1.8" fill={color} />
          <circle cx="25.5" cy="26.5" r="1.7" fill="#FEF08A" />
          <circle cx="17.5" cy="29" r="1.8" fill={color} />
          <circle cx="10" cy="26" r="1.7" fill="#FEF08A" />
          <circle cx="7" cy="18" r="1.8" fill={color} />
          <circle cx="10.5" cy="10" r="1.7" fill="#FEF08A" />
          <circle cx="14" cy="13.5" r="1.6" fill="#FFFFFF" />
          <circle cx="22.5" cy="14" r="1.6" fill="#FFFFFF" />
          <circle cx="21.5" cy="22.5" r="1.6" fill="#FFFFFF" />
          <circle cx="13.5" cy="22" r="1.6" fill="#FFFFFF" />
        </>
      )}

      {landmarkId === 'supernova' && (
        <>
          <circle
            cx="18"
            cy="18"
            r="13.5"
            stroke="#38BDF8"
            strokeWidth="1.6"
            strokeDasharray="3 2.5"
            opacity="0.85"
          />
          <path
            d="M18 3.5 L20.4 13.8 L30.5 10 L22.2 17 L32.5 19.5 L22 21.6 L27 30 L18.5 23 L13 31.5 L14.5 21.4 L4.5 20.5 L13.8 16.5 L7.5 8.5 L16 13.8 Z"
            fill={color}
            opacity="0.92"
          />
          <circle cx="18" cy="18" r="5" fill="#FFF1F2" />
          <circle cx="18" cy="18" r="2.5" fill="#FDE047" />
          <circle cx="29" cy="6.5" r="1.5" fill="#FDE047" />
          <circle cx="6.5" cy="29" r="1.5" fill="#38BDF8" />
        </>
      )}

      {landmarkId === 'pulsar' && (
        <>
          <polygon points="18,18 4,6.5 9.5,3" fill={color} opacity="0.58" />
          <polygon points="18,18 32,29.5 26.5,33" fill={color} opacity="0.58" />
          <line
            x1="7.5"
            y1="5.2"
            x2="28.5"
            y2="30.8"
            stroke="#CCFBF1"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M11 23 A9 9 0 0 1 13 11"
            stroke="#5EEAD4"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M25 13 A9 9 0 0 1 23 25"
            stroke="#5EEAD4"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="18" cy="18" r="5.5" fill={color} />
          <circle cx="18" cy="18" r="3" fill="#FFFFFF" />
        </>
      )}

      {landmarkId === 'andromeda' && (
        <>
          <ellipse
            cx="18"
            cy="18"
            rx="15"
            ry="7"
            transform="rotate(-28 18 18)"
            fill={color}
            opacity="0.34"
          />
          <ellipse
            cx="18"
            cy="18"
            rx="12.5"
            ry="4.8"
            transform="rotate(-28 18 18)"
            stroke="#C7D2FE"
            strokeWidth="2"
          />
          <ellipse
            cx="18"
            cy="18"
            rx="7.5"
            ry="2.8"
            transform="rotate(-28 18 18)"
            fill="#E0E7FF"
            opacity="0.82"
          />
          <circle cx="18" cy="18" r="3.4" fill="#FFFFFF" />
          <circle cx="9.5" cy="9.5" r="1.8" fill="#E0E7FF" />
          <circle cx="27.5" cy="25.5" r="1.5" fill="#FDE68A" />
        </>
      )}

      {landmarkId !== 'black-hole' &&
        landmarkId !== 'orion-arm' &&
        landmarkId !== 'nebula' &&
        landmarkId !== 'spiral-arms' &&
        landmarkId !== 'star-cluster' &&
        landmarkId !== 'supernova' &&
        landmarkId !== 'pulsar' &&
        landmarkId !== 'andromeda' && (
          <>
            <circle cx="18" cy="18" r="12" fill={color} opacity="0.28" />
            <circle cx="18" cy="18" r="7" fill={color} />
            <circle cx="18" cy="18" r="3.2" fill="#FFFFFF" />
          </>
        )}
    </svg>
  );
}
