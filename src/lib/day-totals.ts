import type { ExpenseRecord, LedgerMember } from "./demo-data";

// Always use the complete selected day's records, never the filtered timeline.
export function getDayTotals(expenses: ExpenseRecord[], members: LedgerMember[]) {
  const memberA = members.find((m) => m.color_slot === 1);
  const memberB = members.find((m) => m.color_slot === 2);
  const totalFor = (member: LedgerMember | undefined) => member
    ? expenses.reduce((sum, expense) => sum + (expense.user_id === member.user_id ? expense.amount_cents : 0), 0)
    : 0;
  return {
    memberA, memberB,
    totalA: totalFor(memberA), totalB: totalFor(memberB),
    totalCents: expenses.reduce((sum, expense) => sum + expense.amount_cents, 0),
  };
}