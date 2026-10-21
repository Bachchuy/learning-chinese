import React from "react";

export interface BrandLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  wordmarkVariant?: "two-tone" | "single";
  subtitle?: string;
}

/**
 * Biểu tượng nhận diện chính thức của nunepaho
 * Ý nghĩa: Ô Điền 4 tầng tương ứng phương pháp độc quyền (Hán tự ➔ Pinyin ➔ Hán-Việt ➔ Nghĩa)
 */
export function BrandLogoIcon({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="nunepaho logo"
      className={`shrink-0 ${className}`}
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

/**
 * Component BrandLogo chính thức cho nunepaho
 */
export function BrandLogo({
  size = 28,
  showWordmark = true,
  wordmarkVariant = "two-tone",
  subtitle,
  className = "",
}: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandLogoIcon size={size} />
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
