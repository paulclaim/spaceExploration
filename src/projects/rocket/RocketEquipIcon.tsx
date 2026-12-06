import React from 'react';

export interface RocketEquipIconProps {
  equipmentId: string;
  primaryColor?: string;
  accentColor?: string;
  size?: number;
}

/**
 * 航天装备具象微缩 SVG 图标，让 5 岁男孩不靠文字也能一眼辨认每件装备
 */
export function RocketEquipIcon({
  equipmentId,
  primaryColor = '#38BDF8',
  accentColor = '#FFB703',
  size = 32,
}: RocketEquipIconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="rocket-equip-svg"
    >
      {equipmentId === 'launch-rocket' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(249, 115, 22, 0.16)" />
          {/* 底部火焰 */}
          <path d="M14 25 L18 34 L22 25 Z" fill={primaryColor} />
          <path d="M15.8 25 L18 31.5 L20.2 25 Z" fill={accentColor} />
          {/* 两侧红色尾翼 */}
          <path d="M13 18 L8 25 L13 24 Z" fill="#EF4444" />
          <path d="M23 18 L28 25 L23 24 Z" fill="#EF4444" />
          {/* 主箭体 */}
          <path
            d="M18 3 C22.5 8 23.5 16 23 25 L13 25 C12.5 16 13.5 8 18 3 Z"
            fill="#F8FAFC"
          />
          {/* 红色鼻锥 */}
          <path d="M18 3 C20.4 5.8 21.7 8.5 22.3 11 L13.7 11 C14.3 8.5 15.6 5.8 18 3 Z" fill="#EF4444" />
          {/* 蓝色圆形舷窗 */}
          <circle cx="18" cy="16" r="3.1" fill="#38BDF8" stroke="#1E3A8A" strokeWidth="1.2" />
          <circle cx="17" cy="15" r="1" fill="#E0F2FE" />
        </>
      )}

      {equipmentId === 'spacesuit' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(56, 189, 248, 0.16)" />
          {/* 喷气背包 */}
          <rect x="8" y="13" width="4" height="11" rx="2" fill={accentColor} />
          <rect x="24" y="13" width="4" height="11" rx="2" fill={accentColor} />
          {/* 鼓鼓的白色宇航服身体 */}
          <rect x="11" y="16" width="14" height="13" rx="5" fill={primaryColor} />
          <rect x="12" y="27" width="4.5" height="5" rx="2" fill="#CBD5E1" />
          <rect x="19.5" y="27" width="4.5" height="5" rx="2" fill="#CBD5E1" />
          {/* 胸口控制盒 */}
          <rect x="14.5" y="19" width="7" height="5" rx="1.5" fill="#1E293B" />
          <circle cx="16.5" cy="21.5" r="1.1" fill="#EF4444" />
          <circle cx="19.5" cy="21.5" r="1.1" fill="#38BDF8" />
          {/* 头盔与金色面罩 */}
          <circle cx="18" cy="11" r="6.8" fill="#F8FAFC" />
          <ellipse cx="18" cy="11" rx="4.8" ry="3.8" fill="#F59E0B" />
          <ellipse cx="16.4" cy="9.7" rx="1.6" ry="0.9" fill="#FEF3C7" opacity="0.85" />
        </>
      )}

      {equipmentId === 'space-station' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(56, 189, 248, 0.15)" />
          {/* 左右巨大金色太阳翼 */}
          <rect x="3" y="8" width="9" height="4.8" rx="1.2" fill={accentColor} />
          <rect x="24" y="8" width="9" height="4.8" rx="1.2" fill={accentColor} />
          <rect x="3" y="22.5" width="9" height="4.8" rx="1.2" fill={accentColor} />
          <rect x="24" y="22.5" width="9" height="4.8" rx="1.2" fill={accentColor} />
          {/* 太阳翼支架横梁 */}
          <line x1="12" y1="10.4" x2="24" y2="10.4" stroke="#94A3B8" strokeWidth="1.6" />
          <line x1="12" y1="24.9" x2="24" y2="24.9" stroke="#94A3B8" strokeWidth="1.6" />
          {/* T 字形白色空间站核心舱与实验舱 */}
          <rect x="15.2" y="6" width="5.6" height="24" rx="2.8" fill="#F8FAFC" />
          <rect x="8.5" y="15.2" width="19" height="5.6" rx="2.8" fill={primaryColor} />
          <circle cx="18" cy="18" r="2.2" fill="#FFFBEB" />
        </>
      )}

      {equipmentId === 'satellite' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(96, 165, 250, 0.16)" />
          <g transform="rotate(-24 18 18)">
            {/* 蓝色太阳能翅膀 */}
            <rect x="3" y="13.5" width="9.5" height="7" rx="1.3" fill={primaryColor} stroke="#BAE6FD" strokeWidth="1" />
            <rect x="23.5" y="13.5" width="9.5" height="7" rx="1.3" fill={primaryColor} stroke="#BAE6FD" strokeWidth="1" />
            <line x1="12.5" y1="17" x2="23.5" y2="17" stroke="#E2E8F0" strokeWidth="1.8" />
            {/* 金色机身 */}
            <rect x="13.5" y="12.5" width="9" height="9" rx="2" fill={accentColor} />
            {/* 下方天线锅 */}
            <path d="M14 23.5 Q18 27 22 23.5" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="21.5" x2="18" y2="24.5" stroke="#F8FAFC" strokeWidth="1.5" />
          </g>
          {/* 电波弧线 */}
          <path d="M21.5 27.5 Q25.5 28.5 28 25" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23.5 30.2 Q28 31.2 31 27.5" stroke="#34D399" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

      {equipmentId === 'lunar-rover' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(203, 213, 225, 0.15)" />
          {/* 玉兔两片竖立“兔耳朵”太阳翼 */}
          <rect x="11" y="7" width="4.2" height="9" rx="1.2" transform="rotate(-12 13 11.5)" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
          <rect x="20.8" y="7" width="4.2" height="9" rx="1.2" transform="rotate(12 23 11.5)" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
          {/* 金银色小车体 */}
          <rect x="10" y="15.5" width="16" height="8" rx="2.5" fill={accentColor} />
          <rect x="12" y="17" width="12" height="4.5" rx="1.5" fill={primaryColor} />
          {/* 前伸机械臂 */}
          <path d="M25 19 L30.5 17 L32 20" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="20.5" r="1.4" fill="#FDE047" />
          {/* 三只大圆轮 */}
          <circle cx="11.5" cy="26" r="3" fill="#475569" stroke="#E2E8F0" strokeWidth="1.3" />
          <circle cx="18" cy="26" r="3" fill="#475569" stroke="#E2E8F0" strokeWidth="1.3" />
          <circle cx="24.5" cy="26" r="3" fill="#475569" stroke="#E2E8F0" strokeWidth="1.3" />
        </>
      )}

      {equipmentId === 'mars-rover' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(251, 113, 133, 0.16)" />
          {/* 蓝色蝴蝶太阳翼翅膀 */}
          <path d="M14 18 L5 13 L7 22 L14 21 Z" fill={accentColor} stroke="#BAE6FD" strokeWidth="0.9" />
          <path d="M22 18 L31 13 L29 22 L22 21 Z" fill={accentColor} stroke="#BAE6FD" strokeWidth="0.9" />
          {/* 车体底盘 */}
          <rect x="12.5" y="16.5" width="11" height="7" rx="2.2" fill={primaryColor} />
          {/* 高耸相机脑袋与双眼 */}
          <line x1="18" y1="16.5" x2="18" y2="11" stroke="#F8FAFC" strokeWidth="2.2" />
          <rect x="14" y="7.5" width="8" height="4.5" rx="1.5" fill="#F8FAFC" />
          <circle cx="16.2" cy="9.8" r="1.1" fill="#0F172A" />
          <circle cx="19.8" cy="9.8" r="1.1" fill="#0F172A" />
          {/* 轮子 */}
          <circle cx="13" cy="26" r="2.8" fill="#7C2D12" stroke="#FDBA74" strokeWidth="1.3" />
          <circle cx="18" cy="26" r="2.8" fill="#7C2D12" stroke="#FDBA74" strokeWidth="1.3" />
          <circle cx="23" cy="26" r="2.8" fill="#7C2D12" stroke="#FDBA74" strokeWidth="1.3" />
        </>
      )}

      {equipmentId === 'space-telescope' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(250, 204, 21, 0.15)" />
          {/* 下方紫银遮阳底座 */}
          <path d="M7 26.5 L18 22.5 L29 26.5 L25 30.5 L11 30.5 Z" fill={accentColor} opacity="0.9" />
          {/* 金色蜂巢主镜花朵 */}
          {[
            { cx: 18, cy: 14.5 },
            { cx: 18, cy: 8.8 },
            { cx: 18, cy: 20.2 },
            { cx: 13.1, cy: 11.7 },
            { cx: 22.9, cy: 11.7 },
            { cx: 13.1, cy: 17.3 },
            { cx: 22.9, cy: 17.3 },
          ].map((hex, index) => (
            <circle
              key={index}
              cx={hex.cx}
              cy={hex.cy}
              r="2.6"
              fill={primaryColor}
              stroke="#78350F"
              strokeWidth="0.9"
            />
          ))}
          <circle cx="18" cy="14.5" r="1.4" fill="#1E293B" />
        </>
      )}

      {equipmentId === 'return-capsule' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(244, 63, 94, 0.16)" />
          {/* 巨大的红白条纹降落伞伞盖 */}
          <path d="M6.5 16.5 A11.5 10.5 0 0 1 29.5 16.5 Z" fill={accentColor} />
          <path d="M12.5 16.5 C12.5 9.5 15.5 6.2 18 6 C20.5 6.2 23.5 9.5 23.5 16.5 Z" fill={primaryColor} />
          <path d="M6.5 16.5 A11.5 10.5 0 0 1 11 8.5 L12.5 16.5 Z" fill={primaryColor} />
          <path d="M29.5 16.5 A11.5 10.5 0 0 0 25 8.5 L23.5 16.5 Z" fill={primaryColor} />
          {/* 伞绳 */}
          <line x1="8.5" y1="16.5" x2="15.5" y2="24" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="18" y1="16.5" x2="18" y2="24" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="27.5" y1="16.5" x2="20.5" y2="24" stroke="#CBD5E1" strokeWidth="1.2" />
          {/* 返回舱小铃铛 */}
          <path d="M14.5 24 L21.5 24 L23 30.5 Q18 32 13 30.5 Z" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
          <rect x="15.5" y="25.8" width="5" height="2" rx="1" fill="#38BDF8" />
        </>
      )}

      {equipmentId !== 'launch-rocket' &&
        equipmentId !== 'spacesuit' &&
        equipmentId !== 'space-station' &&
        equipmentId !== 'satellite' &&
        equipmentId !== 'lunar-rover' &&
        equipmentId !== 'mars-rover' &&
        equipmentId !== 'space-telescope' &&
        equipmentId !== 'return-capsule' && (
          <>
            <circle cx="18" cy="18" r="14" fill={primaryColor} opacity="0.25" />
            <circle cx="18" cy="18" r="8" fill={accentColor} />
          </>
        )}
    </svg>
  );
}
