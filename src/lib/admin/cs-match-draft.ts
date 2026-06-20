import type { CsMatchDraft, CsMatchTicket } from "@/types/admin/cs-match";
import { isValidHourlyRate } from "@/lib/tutor/hourly-rate-display";

export function buildMatchDraft(ticket: CsMatchTicket): CsMatchDraft {
  const req = ticket.related_request;
  let amount = "";
  if (ticket.match_amount != null) amount = String(ticket.match_amount);
  else if (req?.estimated_total_price != null) amount = String(req.estimated_total_price);
  else if (req?.budget_max != null) amount = String(req.budget_max);
  else if (req?.budget_min != null) amount = String(req.budget_min);
  else if (isValidHourlyRate(ticket.tutor_profile?.hourly_rate)) {
    amount = String(ticket.tutor_profile!.hourly_rate);
  }

  return {
    amount,
    schedule: ticket.match_schedule ?? req?.schedule ?? "",
    mode: ticket.match_teaching_mode ?? req?.teaching_mode ?? "both",
    lessons: String(ticket.match_lesson_count ?? 1),
  };
}

export function draftKey(ticketId: string, field: keyof CsMatchDraft) {
  return `${ticketId}:${field}`;
}
