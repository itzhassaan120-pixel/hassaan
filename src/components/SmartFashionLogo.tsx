import React from 'react';

interface LogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
  compact?: boolean;
  className?: string;
}

export const SmartFashionLogo: React.FC<LogoProps> = ({
  variant = 'dark',
  showTagline = false,
  compact = false,
  className = '',
}) => {
  const strokeColor = variant === 'light' ? '#FAF8F5' : '#111111';
  const accentColor = variant === 'light' ? '#D6C7B2' : '#8C7258';

  return (
    <span className={`inline-flex items-center ${compact ? 'gap-2.5' : 'gap-2.5 sm:gap-3'} whitespace-nowrap shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${compact ? 'w-7 h-7' : 'w-7 h-7 sm:w-[34px] sm:h-[34px]'}`}
      >
        <rect x="1.5" y="1.5" width="33" height="33" stroke={strokeColor} strokeWidth="1.25" />
        <rect x="4.5" y="4.5" width="27" height="27" stroke={accentColor} strokeWidth="0.75" strokeOpacity="0.65" />
        <path
          d="M14.5 12.2C14.5 10.9 13.4 10.1 11.9 10.1C10.3 10.1 9.2 11.0 9.2 12.3C9.2 13.7 10.4 14.3 12.2 14.9C14.3 15.6 15.5 16.5 15.5 18.4C15.5 20.4 13.9 21.8 11.7 21.8C9.6 21.8 8.2 20.6 8.0 18.9"
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        <path
          d="M19.5 25.8V10.2H27.2M19.5 17.6H25.4"
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold uppercase ${
            compact
              ? 'text-sm tracking-[0.11em]'
              : 'text-[15px] sm:text-lg md:text-xl tracking-[0.10em] sm:tracking-[0.14em]'
          } ${variant === 'light' ? 'text-[#FAF8F5]' : 'text-[#111111]'}`}
        >
          SMART FASHION
        </span>
        {showTagline && (
          <span
            className={`text-[9px] tracking-[0.22em] uppercase mt-1 ${
              variant === 'light' ? 'text-[#D6C7B2]' : 'text-[#78716C]'
            }`}
          >
            Karachi Atelier
          </span>
        )}
      </span>
    </span>
  );
};
