/** 品牌标志:珊瑚渐变圆角方块 + 两道节律波 + 一颗圆点(与 PWA 图标一致) */
export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="zhishen-mark" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6A57A" />
          <stop offset="1" stopColor="#C94F33" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#zhishen-mark)" />
      <circle cx="14.5" cy="14.5" r="2.6" fill="#FFFCF8" />
      <path
        d="M2 28 C 7 24, 11 22, 16 27 S 26 33, 31 27 S 41 21, 46 25"
        fill="none"
        stroke="#FFFCF8"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M2 33 C 8 37, 13 38, 18 34 S 28 30, 33 34 S 41 38, 46 34"
        fill="none"
        stroke="#FFFCF8"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
