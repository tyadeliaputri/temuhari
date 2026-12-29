import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  Coffee,
  Compass,
  GraduationCap,
  Layers,
  Target,
  User,
  Users,
} from 'lucide-react';
import { AvatarStyle, ThemeId } from '../types';

export const SpaceIcon: React.FC<{
  icon?: string;
  className?: string;
}> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'user':
      return <User className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'calendar':
    default:
      return <Calendar className={className} />;
  }
};

interface AvatarProps {
  style: AvatarStyle | string;
  color?: string;
  name?: string;
  size?: number;
  className?: string;
}

function getInitials(name?: string): string {
  if (!name?.trim()) return 'TH';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const MemberAvatar: React.FC<AvatarProps> = ({
  style,
  color = '#3B49DF',
  name,
  size = 36,
  className = '',
}) => {
  if (style === 'group') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill="#E2F5EE" />
        <circle cx="17.5" cy="20" r="4" fill="#059669" opacity="0.7" />
        <circle cx="30.5" cy="20" r="4" fill="#059669" opacity="0.7" />
        <circle cx="24" cy="18" r="4.6" fill="#047857" />
        <path d="M11 35C12 30.5 14.5 28.5 18 28.5C21.5 28.5 23.5 30.5 24 35H11Z" fill="#10B981" opacity="0.75" />
        <path d="M24 35C24.5 30.5 26.5 28.5 30 28.5C33.5 28.5 36 30.5 37 35H24Z" fill="#10B981" opacity="0.75" />
        <path d="M16.5 36.5C17.5 31 20 29 24 29C28 29 30.5 31 31.5 36.5H16.5Z" fill="#047857" />
      </svg>
    );
  }

  if (style === 'minimal') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill={color} fillOpacity="0.14" />
        <circle cx="24" cy="19.5" r="7" fill={color} />
        <path
          d="M12 40C13.5 32.5 18 29.5 24 29.5C30 29.5 34.5 32.5 36 40H12Z"
          fill={color}
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (style === 'glasses') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill={color} fillOpacity="0.14" />
        <path d="M12 41C13.5 34 18 31.5 24 31.5C30 31.5 34.5 34 36 41H12Z" fill={color} />
        <circle cx="24" cy="22" r="8.5" fill="#F1F5F9" stroke={color} strokeWidth="2" />
        <rect x="17.2" y="19.5" width="5.5" height="4.2" rx="1.6" stroke="#1E293B" strokeWidth="1.6" fill="#FFFFFF" />
        <rect x="25.3" y="19.5" width="5.5" height="4.2" rx="1.6" stroke="#1E293B" strokeWidth="1.6" fill="#FFFFFF" />
        <line x1="22.7" y1="21.5" x2="25.3" y2="21.5" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M21.5 26.2C22.8 27.2 25.2 27.2 26.5 26.2" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (style === 'headphones') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill={color} fillOpacity="0.14" />
        <path d="M12 41C13.5 34 18 31.5 24 31.5C30 31.5 34.5 34 36 41H12Z" fill={color} />
        {/* Headphone arc */}
        <path d="M14 23V20C14 14.5 18.5 10.5 24 10.5C29.5 10.5 34 14.5 34 20V23" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="12" y="19.5" width="3.5" height="7" rx="1.75" fill={color} />
        <rect x="32.5" y="19.5" width="3.5" height="7" rx="1.75" fill={color} />
        <circle cx="24" cy="22.5" r="7.8" fill="#F8FAFC" stroke={color} strokeWidth="1.8" />
        <circle cx="21.3" cy="22" r="1.2" fill="#1E293B" />
        <circle cx="26.7" cy="22" r="1.2" fill="#1E293B" />
        <path d="M21.8 25.6C23 26.6 25 26.6 26.2 25.6" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (style === 'cap') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill={color} fillOpacity="0.14" />
        <path d="M12 41C13.5 34 18 31.5 24 31.5C30 31.5 34.5 34 36 41H12Z" fill={color} />
        <circle cx="24" cy="23.5" r="8.2" fill="#F8FAFC" stroke={color} strokeWidth="1.8" />
        {/* Clean baseball cap */}
        <path d="M15.5 20.5C15.5 15 19.2 12 24 12C28.8 12 32.5 15 32.5 20.5H15.5Z" fill={color} />
        <path d="M15 20H36C36 21.5 34.5 22.2 32.5 22.2H15V20Z" fill="#1E293B" />
        <circle cx="21.3" cy="24.3" r="1.2" fill="#1E293B" />
        <circle cx="26.7" cy="24.3" r="1.2" fill="#1E293B" />
        <path d="M21.8 27.6C23 28.5 25 28.5 26.2 27.6" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (style === 'geometric') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
        <circle cx="24" cy="24" r="24" fill={color} fillOpacity="0.15" />
        <rect x="13" y="13" width="22" height="22" rx="7" fill={color} fillOpacity="0.22" />
        <path d="M24 14L33 24L24 34L15 24L24 14Z" fill={color} />
        <circle cx="24" cy="24" r="3.5" fill="#FFFFFF" />
      </svg>
    );
  }

  // Default: 'initials' — clean modern monogram
  const letters = getInitials(name);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
      <circle cx="24" cy="24" r="24" fill={color} />
      <circle cx="24" cy="24" r="22" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
      <text
        x="24"
        y="25.5"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#FFFFFF"
        fontSize="16"
        fontWeight="700"
        fontFamily="DM Sans, Inter, sans-serif"
      >
        {letters}
      </text>
    </svg>
  );
};

export const HeroCalendarIllustration: React.FC<{
  theme: ThemeId;
  isPersonal: boolean;
}> = ({ theme, isPersonal }) => {
  const accentPrimary = theme === 'sky' ? '#3B49DF' : '#8C4A32';
  const accentSecondary = theme === 'sky' ? '#F59E0B' : '#5F7A52';
  const softFill = theme === 'sky' ? '#E0E7FF' : '#DFE8DA';
  const lineTint = theme === 'sky' ? '#CBD5E1' : '#D6CFC2';

  return (
    <svg
      viewBox="0 0 260 148"
      fill="none"
      className="w-full max-w-[232px] h-auto select-none"
      aria-hidden="true"
    >
      {/* Subtle geometric dot pattern */}
      <g fill={accentPrimary} opacity="0.16">
        <circle cx="28" cy="30" r="2" />
        <circle cx="42" cy="30" r="2" />
        <circle cx="56" cy="30" r="2" />
        <circle cx="28" cy="44" r="2" />
        <circle cx="42" cy="44" r="2" />
        <circle cx="212" cy="108" r="2" />
        <circle cx="226" cy="108" r="2" />
        <circle cx="240" cy="108" r="2" />
        <circle cx="226" cy="122" r="2" />
        <circle cx="240" cy="122" r="2" />
      </g>

      {/* Clean background shape */}
      <rect x="46" y="34" width="168" height="90" rx="22" fill={softFill} opacity="0.65" />

      {/* Main Clean Floating Calendar Card */}
      <g className="animate-float-slow">
        <rect
          x="64"
          y="18"
          width="130"
          height="102"
          rx="16"
          fill="#FFFFFF"
          stroke={accentPrimary}
          strokeWidth="2"
        />

        {/* Top header bar */}
        <path
          d="M64 34C64 25.1634 71.1634 18 80 18H178C186.837 18 194 25.1634 194 34V43H64V34Z"
          fill={accentPrimary}
        />

        {/* Minimal rings */}
        <rect x="92" y="11" width="6" height="14" rx="3" fill="#0F172A" />
        <rect x="126" y="11" width="6" height="14" rx="3" fill="#0F172A" />
        <rect x="160" y="11" width="6" height="14" rx="3" fill="#0F172A" />

        {/* Clean checklist row 1 */}
        <rect x="80" y="56" width="14" height="14" rx="4" fill="#DCFCE7" />
        <path
          d="M83.8 63L86.3 65.5L90.8 60.8"
          stroke="#15803D"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="102" y="59" width="62" height="7" rx="3.5" fill={lineTint} />

        {/* Clean checklist row 2 */}
        <rect x="80" y="78" width="14" height="14" rx="4" fill="#DCFCE7" />
        <path
          d="M83.8 85L86.3 87.5L90.8 82.8"
          stroke="#15803D"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="102" y="81" width="48" height="7" rx="3.5" fill={lineTint} />

        {/* Clean checklist row 3 (pending) */}
        <rect
          x="80"
          y="100"
          width="14"
          height="14"
          rx="4"
          stroke={lineTint}
          strokeWidth="1.8"
          fill="#FFFFFF"
        />
        <rect x="102" y="103" width="38" height="7" rx="3.5" fill="#E2E8F0" />

        {/* Corner status emblem */}
        <g transform="translate(168, 86)">
          <circle cx="18" cy="18" r="18" fill={accentSecondary} />
          {isPersonal ? (
            <path
              d="M12.5 18.5L16.2 22.2L24 14.4"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <>
              <circle cx="14.5" cy="15.5" r="2.8" fill="#FFFFFF" />
              <circle cx="22.5" cy="15.5" r="2.8" fill="#FFFFFF" opacity="0.88" />
              <path d="M10.5 23.5C11.2 20.8 12.8 19.6 14.5 19.6C16.2 19.6 17.8 20.8 18.5 23.5H10.5Z" fill="#FFFFFF" />
              <path d="M18.5 23.5C19.2 20.8 20.8 19.6 22.5 19.6C24.2 19.6 25.8 20.8 26.5 23.5H18.5Z" fill="#FFFFFF" opacity="0.88" />
            </>
          )}
        </g>
      </g>

      {/* Clean mini floating pill on left */}
      <g transform="translate(22, 74)">
        <rect
          x="0"
          y="0"
          width="54"
          height="32"
          rx="10"
          fill="#FFFFFF"
          stroke={lineTint}
          strokeWidth="1.5"
        />
        <circle cx="15" cy="16" r="5" fill={accentPrimary} />
        <rect x="26" y="12" width="18" height="3.5" rx="1.75" fill="#94A3B8" />
        <rect x="26" y="18" width="12" height="3" rx="1.5" fill="#CBD5E1" />
      </g>
    </svg>
  );
};

export const EmptyDayIllustration: React.FC = () => (
  <svg viewBox="0 0 120 84" fill="none" className="w-24 h-16 mx-auto" aria-hidden="true">
    <rect
      x="30"
      y="14"
      width="60"
      height="54"
      rx="12"
      fill="#FFFFFF"
      fillOpacity="0.16"
      stroke="#FFFFFF"
      strokeOpacity="0.45"
      strokeWidth="1.8"
    />
    <line x1="30" y1="30" x2="90" y2="30" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.8" />
    <rect x="44" y="9" width="4" height="10" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
    <rect x="72" y="9" width="4" height="10" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
    <rect x="42" y="40" width="24" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.65" />
    <rect x="42" y="50" width="36" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.4" />
  </svg>
);
