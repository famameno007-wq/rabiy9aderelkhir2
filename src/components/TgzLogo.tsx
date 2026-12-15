import React from 'react';

interface TgzLogoProps {
  compact?: boolean;
}

export const TgzLogo: React.FC<TgzLogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="fikr-green-carve" x1="8" y1="7" x2="32" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="48%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>
        </defs>

        {/* Deep green medallion base */}
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="9"
          fill="#091a11"
          stroke="#1f4230"
          strokeWidth="1.2"
        />

        {/* Subtle geometric Arabesque / Naqsh octagonal inlay frame */}
        <rect
          x="5.5"
          y="5.5"
          width="29"
          height="29"
          rx="5"
          stroke="#16a34a"
          strokeOpacity="0.28"
          strokeWidth="0.9"
        />
        <path
          d="M20 3.8L36.2 20L20 36.2L3.8 20L20 3.8Z"
          stroke="#1f4230"
          strokeOpacity="0.75"
          strokeWidth="0.85"
        />

        {/* Calligraphic engraved letter ف (Fa) in Tunisian Emerald Green */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M26.8 13.4C29.8 13.4 32.1 15.7 32.1 18.9C32.1 21.1 31.3 23.8 29.9 26.2C28.2 29.2 24.4 31.2 18.2 31.2C12.3 31.2 8.2 28.9 7.2 24.5C7.0 23.6 7.8 22.9 8.6 23.4C9.8 24.1 10.6 26.5 14.1 27.1C17.4 27.7 21.9 27.3 24.8 25.9C26.4 25.1 27.4 23.7 27.7 22.1C26.7 22.5 25.5 22.6 24.3 22.2C22.2 21.5 21.2 19.6 21.6 17.4C22.0 15.1 24.1 13.4 26.8 13.4ZM26.8 16.0C25.5 16.0 24.5 17.0 24.5 18.3C24.5 19.6 25.5 20.5 26.8 20.5C28.1 20.5 29.1 19.5 29.1 18.2C29.1 16.9 28.1 16.0 26.8 16.0Z"
          fill="url(#fikr-green-carve)"
        />
        {/* Crisp engraved rim highlight */}
        <path
          d="M26.8 13.8C29.4 13.8 31.5 15.8 31.6 18.6M8.1 24.2C9.6 27.8 13.2 29.6 18.4 29.6"
          stroke="#bbf7d0"
          strokeOpacity="0.45"
          strokeWidth="0.7"
          strokeLinecap="round"
        />

        {/* Classic calligraphic diamond Nuqta dot above ف */}
        <path
          d="M26.8 6.4L29.5 9.1L26.8 11.8L24.1 9.1L26.8 6.4Z"
          fill="#22c55e"
          stroke="#dcfce7"
          strokeOpacity="0.45"
          strokeWidth="0.5"
        />

        {/* Tunisian Flag Red small corner accent dot */}
        <circle cx="9" cy="9.2" r="2" fill="#e70013" />
      </svg>
      {!compact && (
        <span
          dir="rtl"
          className="font-naqsh text-xl sm:text-[22px] font-bold tracking-normal text-white leading-none whitespace-nowrap"
        >
          فكر الأحرار
        </span>
      )}
    </span>
  );
};
