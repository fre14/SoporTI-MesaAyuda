import {
  PRIORITY_LABELS,
  PRIORITY_SLA_HOURS,
  SLA_STATE_LABELS,
  STATUS_LABELS,
  type SlaState,
  type TicketPriority,
  type TicketStatus,
} from "../types/index.ts";

export function CodePill({ code }: { code: string }) {
  return (
    <span className="tabular-mono inline-flex items-center rounded-md bg-[#EFF4FF] px-2.5 py-1 text-xs font-semibold text-[#0B3D91] border border-[#DAE2FF]">
      {code}
    </span>
  );
}

const SLA_STYLES: Record<SlaState, { bg: string; text: string; dot: string }> = {
  en_tiempo: { bg: "bg-[#DCFCE7]", text: "text-[#166534]", dot: "bg-[#16A34A]" },
  en_riesgo: { bg: "bg-[#FEF3C7]", text: "text-[#92400E]", dot: "bg-[#D97706]" },
  vencido: { bg: "bg-[#FEE2E2]", text: "text-[#991B1B]", dot: "bg-[#DC2626]" },
};

export function SlaBadge({
  state,
  extra,
}: {
  state: SlaState;
  extra?: string;
}) {
  const style = SLA_STYLES[state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      <span>{SLA_STATE_LABELS[state]}</span>
      {extra ? <span className="font-medium opacity-90">· {extra}</span> : null}
    </span>
  );
}

const STATUS_STYLES: Record<TicketStatus, string> = {
  abierto: "bg-[#DBEAFE] text-[#1E40AF]",
  en_progreso: "bg-[#E0E7FF] text-[#3730A3]",
  en_espera: "bg-[#FEF3C7] text-[#92400E]",
  resuelto: "bg-[#DCFCE7] text-[#166534]",
  cerrado: "bg-[#F1F5F9] text-[#475569]",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  critica: "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]",
  alta: "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]",
  media: "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]",
  baja: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
};

export function PriorityBadge({
  priority,
  showHours = false,
}: {
  priority: TicketPriority;
  showHours?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_STYLES[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
      {showHours ? ` (${PRIORITY_SLA_HOURS[priority]} h)` : ""}
    </span>
  );
}
