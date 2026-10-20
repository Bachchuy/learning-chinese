import React from "react";

export interface BrandLogoProps {
  size?: number;
  className?: string;
  variant?: "A" | "B";
  showWordmark?: boolean;
  wordmarkVariant?: "two-tone" | "single";
  subtitle?: string;
}

export function BrandLogoIcon({
  size = 28,
  variant = "A",
  className = "",
}: {
  size?: number;
  variant?: "A" | "B";
  className?: string;
}) {
  if (variant === "B") {
    // Phương án B: Giao Điểm Văn–Học (Chữ 文 + Dấu Sắc & Tâm Chữ V)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="nunepaho logo - Phương án B"
        className={`flex-shrink-0 ${className}`}
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="6"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="2"
        />
        <path
          d="M14.5 7.5L19.5 4.5"
          stroke="#0369A1"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M7 11.5H25"
          stroke="#1D4ED8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M20.5 11.5C19 17.5 14.5 22.5 7.5 25.5"
          stroke="#1D4ED8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M11.5 13C14 18 18.5 22.5 24.5 25.5"
          stroke="#1D4ED8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Phương án A (Mặc định): Ô Điền 4 Âm Tiết (2x2 Radical & FSRS Card Grid)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="nunepaho logo - Phương án A"
      className={`flex-shrink-0 ${className}`}
    >
      <path
        d="M6 4H12.5C13.3284 4 14 4.67157 14 5.5V14.5C14 15.3284 13.3284 16 12.5 16H3.5C2.67157 16 2 15.3284 2 14.5V8C2 5.79086 3.79086 4 6 4Z"
        fill="#1D4ED8"
      />
      <path
        d="M3.5 18H12.5C13.3284 18 14 18.6716 14 19.5V28.5C14 29.3284 13.3284 30 12.5 30H6C3.79086 30 2 28.2091 2 26V19.5C2 18.6716 2.67157 18 3.5 18Z"
        fill="#1D4ED8"
      />
      <path
        d="M17.5 18H26.5C27.3284 18 28 18.6716 28 19.5V26C28 28.2091 26.2091 30 24 30H17.5C16.6716 30 16 29.3284 16 28.5V19.5C16 18.6716 16.6716 18 17.5 18Z"
        fill="#1D4ED8"
      />
      <rect x="18" y="2" width="12" height="12" rx="3.5" fill="#0369A1" />
      <rect x="21.5" y="5.5" width="5" height="5" rx="1" fill="#FFFFFF" />
    </svg>
  );
}

export function BrandLogo({
  size = 28,
  variant = "A",
  showWordmark = true,
  wordmarkVariant = "two-tone",
  subtitle,
  className = "",
}: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandLogoIcon size={size} variant={variant} />
      {showWordmark && (
        <div className="flex flex-col justify-center">
          <div className="text-[19px] font-bold tracking-tight text-[#0F172A] leading-tight select-none">
            {wordmarkVariant === "two-tone" ? (
              <>
                <span>nune</span>
                <span className="text-[#1D4ED8]">paho</span>
              </>
            ) : (
              <span>nunepaho</span>
            )}
          </div>
          {subtitle && (
            <div className="text-[11px] font-medium text-[#64748B] tracking-tight leading-none mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
