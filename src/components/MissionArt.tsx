import { memo } from 'react';
import type { SpaceModuleId } from '../types/space';

// 固定星位，更新进度时星空不会闪烁。
function Stars({ count, width, height }: { count: number; width: number; height: number }) {
  return (
    <g fill="#fff">
      {Array.from({ length: count }, (_, i) => {
        const x = ((i * 0.75487766) % 1) * width;
        const y = ((i * 0.56984029) % 1) * height;
        return i % 17 === 3
          ? <path key={i} transform={`translate(${x} ${y}) scale(${0.55 + i % 5 / 5})`}
              d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8" />
          : <circle key={i} cx={x} cy={y} r={0.6 + i % 5 * 0.33} opacity={0.25 + i % 6 * 0.13} />;
      })}
    </g>
  );
}

export const MissionSky = memo(function MissionSky() {
  return (
    <svg className="mission-sky" aria-hidden="true" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="meteor" x2="1" y2="0">
          <stop stopColor="#6bafff" stopOpacity="0" /><stop offset="1" stopColor="#acdcff" />
        </linearGradient>
      </defs>
      <Stars count={260} width={1440} height={860} />
      <g fill="url(#meteor)">
        <path d="M0 0h164l-2 4Z" transform="translate(82 175) rotate(-28)" />
        <path d="M0 0h110l-2 3Z" transform="translate(1095 133) rotate(-28)" />
      </g>
      <g fill="none" stroke="#88acff" opacity=".32">
        <path d="M1250 118l43 27 37-60 57 22 21-52M27 571l64 64-52 85 108 27" />
        <path strokeDasharray="7 12" strokeWidth="2" d="M-60 696Q628 1010 1540 317M-100 347Q530 -34 1580 278" />
      </g>
      <g fill="#bccfff">
        {[[1250,118],[1293,145],[1330,85],[1387,107],[1408,55],[27,571],[91,635],[39,720],[147,747]].map(([x,y]) =>
          <circle key={x} cx={x} cy={y} r="3" />)}
      </g>
    </svg>
  );
});

function RocketScene() {
  return (
    <>
      <defs>
        <linearGradient id="horizon" x2="0" y2="1">
          <stop stopColor="#30338b" /><stop offset=".46" stopColor="#9366c6" />
          <stop offset=".8" stopColor="#ff947f" /><stop offset="1" stopColor="#ffcd82" />
        </linearGradient>
        <linearGradient id="hull">
          <stop stopColor="#ffdda3" /><stop offset=".24" stopColor="#fffbe8" />
          <stop offset=".55" stopColor="#fff" /><stop offset="1" stopColor="#9badea" />
        </linearGradient>
        <linearGradient id="red">
          <stop stopColor="#ffa052" /><stop offset=".4" stopColor="#ff503e" /><stop offset="1" stopColor="#b62655" />
        </linearGradient>
        <linearGradient id="glass" x2=".5" y2="1">
          <stop stopColor="#a4ffff" /><stop offset=".48" stopColor="#25b4ff" /><stop offset="1" stopColor="#1650cb" />
        </linearGradient>
        <linearGradient id="smoke" x2="0" y2="1">
          <stop stopColor="#fff0b7" /><stop offset=".4" stopColor="#ffb896" /><stop offset="1" stopColor="#ab6299" />
        </linearGradient>
      </defs>
      <rect width="480" height="320" fill="url(#horizon)" />
      <Stars count={85} width={480} height={240} />
      <circle cx="78" cy="95" r="30" fill="#ffd3b4" />
      <path d="M64 69a30 30 0 0 0 42 35A30 30 0 1 1 64 69" fill="#ffac91" />
      <path d="M23 169l94-48-90 52Zm283-55 136-69-127 68Zm8 62 91-45-87 48Z" fill="#ffebd1" opacity=".65" />
      <path fill="url(#smoke)" d="M0 191q29-18 47 11 43-36 73 12 30-8 43 23h144q10-38 46-38 4-43 48-34 28-41 79-35v190H0Z" />
      <g className="portal-rocket" transform="translate(245 143) rotate(32)">
        <path fill="#ff8634" d="M-28 78Q-39 146-5 223 40 121 25 78" />
        <path fill="#ffde46" d="M-23 81Q-24 144 0 199 26 133 23 81" />
        <path fill="#fffece" d="M-17 86Q-19 119 0 161 23 112 17 86" />
        <path fill="#202850" d="M-21 55h42l10 29q-31 10-62 0Z" />
        <path fill="url(#red)" d="M-36-3Q-90 30-76 94L-31 57H31L76 94Q90 30 36-3Z" />
        <path fill="url(#hull)" d="M0-135C-29-116-67-36-32 64Q0 76 32 64 67-36 0-135" />
        <path fill="url(#red)" d="M0-135Q-22-116-35-75Q0-87 35-75 21-119 0-135M-39 41q39 12 78 0l-6 23q-33 11-66 0Z" />
        <path fill="#ffecbc" d="M-22-90Q-17-109-3-125Q-12-106-14-93Z" />
        <circle cy="-25" r="32" fill="#849ad2" />
        <circle cy="-27" r="31" fill="#303469" stroke="#f9fbff" strokeWidth="3" />
        <circle cy="-27" r="24" fill="url(#glass)" />
        <path d="M-16-30q2-10 14-13" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" />
        <path d="M-8 76q-6-36 8-55 14 19 8 55L0 100Z" fill="url(#red)" />
      </g>
      <path fill="url(#smoke)" d="M0 233q48-29 76 21 31-14 52 13 19-12 35 4 21-21 43-9 42-30 68 15 16-51 69-33 35-56 78-29 24-41 59-33v138H0Z" />
      <path fill="#895194" d="M0 258q24-13 62 11 37-4 59 27 20-12 55 7l111 6q38-52 69-33 32-30 61-13 26-33 63-30v87H0Z" />
    </>
  );
}

function SolarScene() {
  return (
    <>
      <defs>
        <radialGradient id="sunlight" cx="0" cy=".32" r=".85">
          <stop stopColor="#fffcca" /><stop offset=".16" stopColor="#ffb841" />
          <stop offset=".34" stopColor="#e36a77" /><stop offset=".62" stopColor="#3559af" /><stop offset="1" stopColor="#123371" />
        </radialGradient>
        <radialGradient id="saturn" cx=".16" cy=".29" r=".86">
          <stop stopColor="#fffbc5" /><stop offset=".47" stopColor="#ffc657" />
          <stop offset=".8" stopColor="#ec7252" /><stop offset="1" stopColor="#9a3857" />
        </radialGradient>
        <radialGradient id="ocean" cx=".22" cy=".16" r=".9">
          <stop stopColor="#affaff" /><stop offset=".45" stopColor="#42c6ff" /><stop offset="1" stopColor="#2641bc" />
        </radialGradient>
        <clipPath id="bands"><circle r="84" /></clipPath>
      </defs>
      <rect width="480" height="320" fill="url(#sunlight)" />
      <Stars count={116} width={480} height={320} />
      <g fill="none" stroke="#ffebac" strokeWidth="1.5" opacity=".46" transform="translate(-28 97) rotate(-21)">
        {[165, 312, 480].map(r => <ellipse key={r} rx={r} ry={r * 0.7} />)}
      </g>
      <circle cx="-23" cy="104" r="83" fill="#fff4a1" stroke="#ffda56" strokeWidth="9" />
      <circle cx="121" cy="68" r="19" fill="url(#saturn)" />
      <circle cx="400" cy="56" r="30" fill="url(#ocean)" />
      <g transform="translate(259 162) rotate(-22)">
        <ellipse rx="167" ry="33" fill="none" stroke="#f6a05c" strokeWidth="18" />
        <circle r="84" fill="url(#saturn)" />
        <g clipPath="url(#bands)" fill="none">
          <path d="M-80-66Q0-40 80-66M-94-29Q0-2 94-29M-88 41Q0 70 88 41" stroke="#fff1ac" strokeWidth="12" opacity=".4" />
          <path d="M-90-45Q0-21 90-45M-88 2Q0 28 88 2M-90 61Q0 84 90 61" stroke="#c54554" strokeWidth="6" opacity=".38" />
          <path d="M-88 15Q0 41 88 15" stroke="#9c2955" strokeWidth="22" opacity=".28" />
        </g>
        <g fill="none" strokeLinecap="round">
          <path d="M-107-25C-249 1-113 35 0 34S250 2 109-25" stroke="#ffdb83" strokeWidth="17" />
          <path d="M-113-25C-243 2-113 28 0 28S243 2 113-25" stroke="#fff6c2" strokeWidth="5" />
          <path d="M-107-33C-284-3-126 49 0 48S284-3 107-33" stroke="#ffd795" strokeWidth="3" />
        </g>
      </g>
      <g transform="translate(77 250)">
        <circle r="51" fill="url(#ocean)" stroke="#a4faff" strokeWidth="2" />
        <path fill="#60e5af" d="M-46-18Q-32-54 0-49l-6 15-13 5-2 12 11 8L1 4l-5 12-6 1-4 18-9-13 2-14-18-10ZM11-25l18-11 12 17-11 3-5 12-14-10Z" />
        <path d="M-37-25q11-17 27-17M0 18l25-5" stroke="white" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      </g>
      <circle cx="423" cy="248" r="21" fill="url(#saturn)" />
    </>
  );
}

// 用两条对称的旋臂和散落的恒星表现银河盘面。
function GalaxyScene() {
  return (
    <>
      <defs>
        <radialGradient id="nebula">
          <stop stopColor="#f589de" /><stop offset=".5" stopColor="#8b49c9" />
          <stop offset="1" stopColor="#311f76" />
        </radialGradient>
        <radialGradient id="core">
          <stop stopColor="#fff" /><stop offset=".17" stopColor="#fffbd9" />
          <stop offset=".38" stopColor="#ffbcbe" /><stop offset="1" stopColor="#ff92c9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="arm" x2=".6" y2="1">
          <stop stopColor="#6667ff" /><stop offset=".46" stopColor="#8eeaff" />
          <stop offset=".82" stopColor="#fff8ff" /><stop offset="1" stopColor="#ffcbf5" />
        </linearGradient>
        <radialGradient id="moon" cx=".7" cy="0" r=".85">
          <stop stopColor="#ffd1ff" /><stop offset=".4" stopColor="#be7dff" /><stop offset="1" stopColor="#36248a" />
        </radialGradient>
      </defs>
      <rect width="480" height="320" fill="url(#nebula)" />
      <Stars count={240} width={480} height={320} />
      <g transform="translate(240 155) rotate(-22)">
        {[0, 180].map(angle => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path fill="#4026a3" opacity=".58" d="M-120-115C215-195 331 61 25 76 293 37 185-142-120-115Z" />
            <path fill="url(#arm)" d="M-45-132C330-150 286 86 61 53 0 46-10 18 0 0 7 42 117 47 160 19 264-47 132-131-45-132Z" />
            <path fill="#ffb3ee" d="M-6-87C221-62 137 36 10 8 119 12 194-56-6-87Z" />
            <path fill="none" stroke="#f4e1ff" strokeWidth="3" d="M92-120C339-47 213 96 47 71" opacity=".68" />
            {Array.from({length: 175}, (_, i) => {
              const t = i / 174;
              const radius = 18 + t * 222 + 22 * Math.sin(i * 37);
              const a = 3 - t * 5;
              return <circle key={i} cx={radius * Math.cos(a)} cy={radius * Math.sin(a) * .56 + Math.sin(i * 12) * 16}
                r={i % 9 === 0 ? 3 : 1.5} fill={i % 3 ? '#fefeff' : '#ffdbc5'} opacity={.4 + i % 6 * .12} />;
            })}
          </g>
        ))}
        <ellipse rx="124" ry="79" fill="url(#core)" />
        <path d="M0-62Q4-3 87 0Q4 3 0 62Q-4 3-87 0Q-4-3 0-62" fill="white" />
      </g>
      <circle cx="76" cy="62" r="24" fill="url(#moon)" />
      <circle cx="395" cy="274" r="58" fill="url(#moon)" />
      <circle cx="313" cy="260" r="11" fill="url(#moon)" />
    </>
  );
}

interface MissionArtProps {
  project: SpaceModuleId;
}

export const MissionArt = memo(function MissionArt({ project }: MissionArtProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice">
      {project === 'rocket' ? <RocketScene /> : project === 'solar' ? <SolarScene /> : <GalaxyScene />}
    </svg>
  );
});
