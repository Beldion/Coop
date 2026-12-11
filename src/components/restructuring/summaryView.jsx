import { ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/utils";

function Row({ label, value, accent = "" }) {
  return (
    <div className="grid grid-cols-1 gap-1 text-sm leading-relaxed sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:items-start sm:gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`min-w-0 break-words font-medium tabular-nums sm:text-right ${accent}`}
      >
        {value}
      </span>
    </div>
  );
}

export default function SummaryView({
  open,
  onOpenChange,
  loan,
  data,
  dates,
  onBack,
  onConfirm,
  pending,
}) {
  const schedule = Array.isArray(dates) ? dates : [];
  const member = loan?.loan_type?.loan_type === "Member";
  const associate = loan?.loan_type?.loan_type === "Associate";
  const panel = "flex min-w-0 flex-col";
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!pending) onOpenChange(nextOpen); }}>
      <DialogContent className="restructure-summary flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-[min(64rem,calc(100%-3rem))] [&_[data-slot=dialog-close]]:size-11">
        <DialogHeader className="shrink-0 gap-2 border-b px-5 py-6 pr-14 text-left sm:pl-7 sm:pr-16">
          <DialogTitle className="text-xl font-semibold leading-snug tracking-tight">
            Loan Restructuring Summary
          </DialogTitle>
          <DialogDescription className="max-w-3xl text-sm leading-relaxed">
            Review the updated capital terms, cash-out offset adjustments,
            deduction breakdowns, and proposed semi-monthly amortization
            schedule.
          </DialogDescription>
          <div className="flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-5">
            <span className="break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
              Note Ref: {loan?.id ?? "—"}
            </span>
            <span className="order-first break-words font-medium text-foreground">
              Member:{" "}
              {[
                loan?.member?.first_name,
                loan?.member?.middle_name,
                loan?.member?.last_name,
              ]
                .filter(Boolean)
                .join(" ") || "—"}
            </span>
          </div>
        </DialogHeader>
        <div className="summary-scroll min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain bg-muted/20 p-5 sm:p-7">
          <dl aria-label="Restructuring amounts" className="grid gap-5 rounded-xl border bg-background p-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Approved loan", data.approvedLoan],
              ["Net cash released", data.netCash],
              ["Semi-monthly payment", data.monthlyPayment],
              ["Total to repay", data.totalRepay],
            ].map(([title, value]) => (
              <div key={title} className="min-w-0">
                <dt className="text-sm text-muted-foreground">{title}</dt>
                <dd className={"mt-2 break-words text-xl font-semibold tracking-tight tabular-nums " + (title === "Net cash released" ? "text-emerald-700 dark:text-emerald-300" : "text-foreground")}>
                  {money(value ?? 0)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-8 rounded-xl border bg-background p-5 lg:grid-cols-2 lg:gap-10">
            <section className={panel}>
              <div className="mb-5 border-b pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold tracking-tight">
                    Cash Out
                    Deductions
                  </h3>
                  <span className="rounded bg-muted px-2 py-0.5 text-sm text-muted-foreground">
                    Disbursement Offset
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  These deductions reduce the amount released to you.
                </p>
              </div>
              <div className="space-y-4 pb-5">
                <Row
                  label="Approved Loan Amount"
                  value={money(data.approvedLoan)}
                />
                <div className="py-1">
                  <Row
                    label="Old Loan Settlement (Principal Rollover)"
                    value={`− ${money(data.oldLoan)}`}
                    accent="text-rose-700 dark:text-rose-300"
                  />
                </div>
                {associate && (
                  <>
                    <Row
                      label="Interest Charge"
                      value={`− ${money(data.interest)}`}
                      accent="text-rose-700 dark:text-rose-300"
                    />
                    <Row
                      label="Documentation & Service Fee"
                      value={`− ${money(data.serviceFee)}`}
                      accent="text-rose-700 dark:text-rose-300"
                    />
                  </>
                )}
              </div>
              <div className="mt-auto pt-6">
                <div className="border-t pt-4">
                  <Row
                    label="Net Cash Released"
                    value={money(data.netCash)}
                    accent="text-lg font-semibold text-emerald-700 dark:text-emerald-300"
                  />
                  <p className="mt-1 text-sm text-muted-foreground">
                    Amount available after cash-out deductions.
                  </p>
                </div>
              </div>
            </section>
            <section className={panel}>
              <div className="mb-5 border-b pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold tracking-tight">
                    Amount to
                    Repay
                  </h3>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-sm text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                    {data.term} Terms
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Capital and charges used in the repayment calculation.
                </p>
              </div>
              <div className="space-y-4 pb-5">
                <Row label="Principal Amount" value={money(data.principal)} />
                {member && (
                  <>
                    <Row
                      label="Old Loan Settlement Offset"
                      value={`− ${money(data.oldLoan)}`}
                    />
                    <Row
                      label="Restructured Interest Charge"
                      value={`+ ${money(data.interest)}`}
                    />
                    <Row
                      label="Documentation & Service Fee"
                      value={`+ ${money(data.serviceFee)}`}
                    />
                  </>
                )}
              </div>
              <div className="mt-5 border-t pt-4">
                <Row
                  label="Total Amount to Repay"
                  value={money(data.totalRepay)}
                  accent="text-lg"
                />
              </div>
              <div className="mt-4 border-t pt-4">
                <Row
                  label={`Semi-Monthly Payment (${data.term} Cutoffs)`}
                  value={`${money(data.monthlyPayment)} / cutoff`}
                  accent="text-indigo-600 dark:text-indigo-400"
                />
              </div>
            </section>
          </div>
          <section className="overflow-hidden rounded-xl border bg-background">
            <div className="border-b bg-slate-50/70 p-4 dark:bg-slate-900/60">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">
                  New Restructured Payment Schedule
                </h3>
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {schedule.length} Semi-Monthly Cycles
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Proposed amortization calendar with revised due dates and
                installment obligations.
              </p>
            </div>
            <div className="max-h-80 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary" tabIndex={0} role="region" aria-label="Scrollable proposed repayment schedule">
              <table aria-label="Proposed repayment schedule" className="w-full min-w-[540px] text-left text-sm">
                <thead className="sticky top-0 z-10 border-b bg-slate-50 text-sm text-muted-foreground dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Due date</th>
                    <th className="px-4 py-3 text-right">Installment due</th>
                    <th className="px-4 py-3 text-right">Cutoff status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {schedule.map((entry, index) => {
                    const [date, amount] = String(entry).split(" - ");
                    return (
                      <tr key={index} className="hover:bg-muted/40">
                        <td className="px-4 py-3 text-muted-foreground">
                          {String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3">{date}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {amount?.trim() || "—"}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <span className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                            Scheduled Term
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!schedule.length && (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No proposed schedule available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <div className="summary-actions flex shrink-0 flex-wrap items-center justify-between gap-3 border-t bg-background px-5 py-4 sm:px-7">
          <div className="flex w-full flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:flex-wrap">
            <Button
              variant="outline"
              disabled={pending}
              className="h-auto min-h-12 whitespace-normal rounded-lg px-5 py-3 text-sm"
              onClick={() => {
                onOpenChange(false);
                onBack?.();
              }}
            >
              Back to Review
            </Button>
            <Button
              disabled={!loan || pending}
              className="h-auto min-h-12 whitespace-normal rounded-lg px-5 py-3 bg-emerald-700 text-sm text-white hover:bg-emerald-800"
              onClick={onConfirm}
            >
              Confirm &amp; Apply Restructuring
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
        <style>{`@media print { body:has(.restructure-summary) * { visibility: hidden; } body:has(.restructure-summary) .restructure-summary, body:has(.restructure-summary) .restructure-summary * { visibility: visible; } .restructure-summary { position: absolute !important; inset: 0 !important; transform: none !important; width: 100% !important; max-width: none !important; max-height: none !important; overflow: visible !important; } .restructure-summary .summary-scroll { overflow: visible !important; } .restructure-summary [role="region"] { max-height: none !important; overflow: visible !important; } .restructure-summary .summary-actions, .restructure-summary [data-slot="dialog-close"] { display: none !important; } }`}</style>
      </DialogContent>
    </Dialog>
  );
}
