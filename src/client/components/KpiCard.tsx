import type { ReactNode } from "react";

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  tone = "default",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "primary";
}) {
  const toneClasses: Record<typeof tone, string> = {
    default: "bg-[#EFF4FF] text-[#0B3D91]",
    primary: "bg-[#DAE2FF] text-[#0B3D91]",
    success: "bg-[#DCFCE7] text-[#166534]",
    warning: "bg-[#FEF3C7] text-[#92400E]",
    danger: "bg-[#FEE2E2] text-[#991B1B]",
  };

  return (
    <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#434652]">{title}</p>
        <p className="tabular-mono mt-2 text-2xl sm:text-3xl font-bold text-[#0B1C30]">{value}</p>
        {subtitle ? <p className="mt-1 text-xs text-[#434652]">{subtitle}</p> : null}
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        {icon}
      </div>
    </div>
  );
}
