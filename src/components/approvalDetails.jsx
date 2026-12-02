import { Check, X } from "lucide-react";
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { money } from "@/lib/utils";

const name = (member) =>
  [member?.first_name, member?.middle_name, member?.last_name]
    .filter(Boolean)
    .join(" ") || "N/A";
const date = (value) =>
  value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleDateString("en-US")
    : "N/A";

function Status({ value }) {
  return (
    <span
      className={`inline-flex max-w-full break-words rounded-full border px-2.5 py-1 text-sm font-medium capitalize ${value === "approved" ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300" : value === "rejected" ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300" : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"}`}
    >
      {value || "pending"}
    </span>
  );
}

function Information({ title, status, rows }) {
  return (
    <section className="min-w-0">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <h3 className="text-base font-semibold">
          {title}
        </h3>
        <Status value={status} />
      </div>
      <dl className="divide-y divide-slate-50 dark:divide-slate-800">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 py-3 text-sm leading-relaxed"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words text-right font-medium tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ApprovalDetails({ loan, steps, generatedDates }) {
  const type = loan?.type ?? {};
  const principal = Number(type.loan_amount ?? 0);
  const fee = (principal * Number(type.service_fee ?? 0)) / 100;
  const interest =
    type.loan_type === "Member"
      ? (principal * Number(type.interest_rate ?? 0)) / 100
      : 0;
  const special = type.special_payment_date ?? [];
  const schedule = special.length
    ? special.map((item) => ({
        date: item.term_date,
        amount: money(item.amount),
      }))
    : (Array.isArray(generatedDates) ? generatedDates : []).map((item) => {
        const [due, amount] = String(item).split(" - ");
        return { date: due, amount: amount?.trim() ?? "N/A" };
      });
  const total = special.length
    ? special.reduce((sum, item) => sum + Number(item.amount || 0), 0)
    : principal + interest;

  return (
    <>

      <div className="px-5 pb-6 sm:px-8">
        <DialogHeader className="flex-col gap-5 border-b border-border pb-6 pt-7 pr-10 text-left sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <DialogTitle className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
                {type.loan_name || "Loan Application"}
              </DialogTitle>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {type.loan_type || "Loan"}
              </span>
            </div>
            <DialogDescription className="break-words text-sm leading-relaxed [overflow-wrap:anywhere]">
              Loan Type: {type.loan_type || "N/A"} · Ref ID: {loan?.id}
            </DialogDescription>
          </div>
          <div className="min-w-0 shrink-0 sm:max-w-[45%] sm:text-right">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                Net proceeds
              </p>
              <p className="mt-1 break-words text-xl font-semibold tracking-tight tabular-nums">
                {money(principal - fee)}
              </p>
            </div>
          </div>
        </DialogHeader>
      <ol
        aria-label="Approval progress"
        className="grid grid-cols-2 gap-x-3 gap-y-5 border-b border-border py-6 sm:grid-cols-4"
      >
        {(steps ?? []).map((step, index) => (
          <li
            key={step.step}
            className="relative flex flex-col items-center gap-2 text-center"
          >
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-1/2 top-4 hidden sm:block h-px w-full ${step.status === "approved" ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"}`}
              />
            )}
            <span
              className={`relative flex size-8 items-center justify-center rounded-full border-[3px] text-sm font-semibold ${step.status === "approved" ? "border-emerald-100 bg-emerald-700 text-white" : step.status === "rejected" ? "border-rose-100 bg-rose-700 text-white" : "border-amber-100 bg-amber-700 text-white"}`}
            >
              {step.status === "approved" ? (
                <Check aria-hidden="true" className="size-4" />
              ) : step.status === "rejected" ? (
                <X aria-hidden="true" className="size-4" />
              ) : (
                step.step
              )}
            </span>
            <span className="text-sm text-slate-600 dark:text-muted-foreground">
              {
                ["Co-Borrower", "Approver 1", "Approver 2", "Final Approval"][
                  index
                ]
              }
            </span>
            <span className="text-xs capitalize text-muted-foreground">{step.status || "pending"}</span>
          </li>
        ))}
      </ol>
        <div className="grid items-start gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="min-w-0 space-y-6">
            <Information
              title="Loan Information"
              status={loan?.status}
              rows={[
                ["Member", name(loan?.member)],
                ["Loan Amount", money(principal)],
                ["Interest Rate", `${type.interest_rate ?? 0}%`],
                ["Service Fee", `${type.service_fee ?? 0}% (${money(fee)})`],
                [
                  "Term",
                  `${type.term_months ?? "N/A"} · ${schedule.length} scheduled payments`,
                ],
                ["Apply Date", date(loan?.created_at)],
                [
                  "Approval Status",
                  <Status key="status" value={loan?.status} />,
                ],
              ]}
            />
            {loan?.coborrowers ? (
              <Information
                title="Co-borrower Information"
                status={loan.coborrower_status}
                rows={[
                  ["Full Name", name(loan.coborrowers)],
                  ["Employee ID", loan.coborrowers.employee_id || "N/A"],
                  [
                    "Approved / Rejected Date",
                    date(loan.coborrower_status_date),
                  ],
                  [
                    "Verification Status",
                    <Status key="status" value={loan.coborrower_status} />,
                  ],
                ]}
              />
            ) : (
              <div className="rounded-xl border p-4 text-sm text-muted-foreground">
                No co-borrower required for this application.
              </div>
            )}
          </div>
          <section className="flex min-w-0 flex-col border-t pt-6 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <h3 className="text-base font-semibold">
                  Payment Sample Computation
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Estimated amortization breakdown
                </p>
              </div>
              {!special.length && schedule.length > 0 && (
                <span className="rounded border border-emerald-100 bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {schedule[0].amount} / cutoff
                </span>
              )}
            </div>
            <div className="my-4 max-h-80 overflow-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" tabIndex={0} role="region" aria-label="Scrollable repayment schedule">
              <table aria-label="Application repayment schedule" className="w-full text-sm tabular-nums [&_th]:px-2 [&_td]:px-2 sm:[&_th]:px-3 sm:[&_td]:px-3">
                <thead className="sticky top-0 z-10 bg-muted text-sm text-muted-foreground">
                  <tr>
                    <th className="py-3 text-left font-medium">No.</th>
                    <th className="py-3 text-left font-medium">Due date</th>
                    <th className="break-words py-3 text-right font-medium">
                      Amortization
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((item, index) => (
                    <tr
                      key={index}
                      className="border-t border-border hover:bg-muted/40"
                    >
                      <td className="py-2.5 text-muted-foreground">
                        #{String(index + 1).padStart(2, "0")}
                      </td>
                      <td className="px-2 py-2.5">{item.date}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        {item.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!schedule.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No payment schedule available.
                </p>
              )}
            </div>
            <dl className="space-y-3 rounded-lg bg-muted/60 p-4 text-sm leading-relaxed [&_dd]:min-w-0 [&_dd]:break-words [&_dd]:text-right">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">Principal + interest:</dt>
                <dd className="tabular-nums">{money(principal + interest)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">Total deductions (fee):</dt>
                <dd className="text-rose-700 tabular-nums dark:text-rose-300">−{money(fee)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t pt-2 font-semibold">
                <dt>Total amortization payable:</dt>
                <dd className="text-emerald-700 tabular-nums dark:text-emerald-400">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
