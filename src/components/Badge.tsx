import React from "react";

export type BadgeVariant =
  | "primary"     // Cobalt (#1D4ED8)
  | "success"     // Green (#15803D)
  | "warning"     // Amber (#D97706)
  | "danger"      // Red (#DC2626)
  | "neutral"     // Slate (#475569)
  | "hanviet"     // Sky (#0369A1) - Dành riêng cho Âm Hán-Việt
  | "streak";     // Orange (#EA580C) - Dành riêng cho Chuỗi học

export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  primary: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]",
  success: "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]",
  warning: "bg-[#FFFBEB] border-[#FDE68A] text-[#D97706]",
  danger: "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]",
  neutral: "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]",
  hanviet: "bg-[#F0F9FF] border-[#BAE6FD] text-[#0369A1] font-bold tracking-wide",
  streak: "bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C] font-semibold",
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  sm: "text-[11px] px-2 py-0.5 gap-1",
  md: "text-[12px] px-2.5 py-1 gap-1.5",
  lg: "text-[14px] px-3 py-1.5 gap-2",
};

/**
 * Component Badge quy chuẩn cho toàn ứng dụng
 * Tuân thủ AI_MENTOR_GUIDE.md:
 * - Không bao giờ truncate chữ Hán/Pinyin/Hán-Việt (break-words)
 * - Line-height an toàn cho dấu tiếng Việt
 * - Theme Focused Studio
 */
export function Badge({
  variant = "neutral",
  size = "md",
  icon,
  children,
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium select-none break-words leading-tight transition-colors ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0 flex items-center justify-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
