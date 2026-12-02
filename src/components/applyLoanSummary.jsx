import { money } from "@/lib/utils";

export function ApplyLoanSummary({ loan }) {
  const principal = Number(loan?.loan_amount) || 0;
  const fee = (principal * (Number(loan?.service_fee) || 0)) / 100;
  const interest =
    loan?.loan_type === "Associate"
      ? 0
      : (principal * (Number(loan?.interest_rate) || 0)) / 100;
  return (
    <section className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/30">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 pb-4 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{loan?.loan_name}</h3>
            <span className="rounded border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-sm text-emerald-800">
              {loan?.loan_type}
            </span>
          </div>
          <p className="mt-1 break-all text-sm text-muted-foreground">
            Package ID: {loan?.loan_id}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-sm font-semibold text-muted-foreground">
            Principal amount
          </p>
          <p className="break-words text-2xl font-semibold tracking-tight tabular-nums">{money(principal)}</p>
        </div>
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3 [&_dd]:mt-1 [&_dd]:break-words [&_dd]:tabular-nums">
        <div className="min-w-0 py-2">
          <dt className="text-sm text-muted-foreground">Interest Rate</dt>
          <dd className="text-sm font-semibold">{loan?.interest_rate}%</dd>
          <p className="mt-1 text-sm text-muted-foreground">
            {money(interest)} total interest
          </p>
        </div>
        <div className="min-w-0 py-2">
          <dt className="text-sm text-muted-foreground">
            Service Fee ({loan?.service_fee}%)
          </dt>
          <dd className="text-sm font-semibold">{money(fee)}</dd>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">Upfront deduction</p>
        </div>
        <div className="min-w-0 py-2">
          <dt className="text-sm text-emerald-700 dark:text-emerald-400">
            Estimated net proceeds
          </dt>
          <dd className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            {money(principal - fee)}
          </dd>
          <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">After service fee</p>
        </div>
      </dl>
    </section>
  );
}

export function ApplyLoanSchedule({ loan, dates }) {
  const special = loan?.special_dates || [];
  const rows = special.length
    ? special.map((item) => [item.term_date, money(item.amount)])
    : Array.isArray(dates)
      ? dates.map((item) => String(item).split(" - "))
      : [];
  const principal = Number(loan?.loan_amount) || 0;
  const total = special.length
    ? special.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
    : principal *
      (loan?.loan_type === "Member"
        ? 1 + (Number(loan?.interest_rate) || 0) / 100
        : 1);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            Sample computations &amp; schedule
          </h3>
          <span className="rounded border bg-muted/40 px-2 py-1 text-sm text-muted-foreground">
            {rows.length} Cutoffs
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Contract total:{" "}
          <strong className="text-foreground">{money(total)}</strong>
        </p>
      </div>
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/30">
        <div className="max-h-72 overflow-auto rounded-lg focus-visible:outline-2 focus-visible:outline-primary" tabIndex={0} role="region" aria-label="Scrollable payment schedule">
          <table className="w-full min-w-[300px] text-sm" aria-label="Loan payment schedule">
            <thead className="sticky top-0 bg-background text-muted-foreground">
              <tr><th className="px-3 py-3 text-left font-medium">Cutoff</th><th className="px-3 py-3 text-left font-medium">Payment date</th><th className="px-3 py-3 text-right font-medium">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(([date, amount], index) => (
                <tr key={index} className="hover:bg-muted/50">
                  <td className="px-3 py-3 text-muted-foreground tabular-nums">{index + 1}</td>
                  <td className="px-3 py-3">{date}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums">{amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="p-4 text-center text-sm text-muted-foreground">
            No schedule available.
          </p>
        )}
        <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
          {special.length
            ? "Custom payment schedule for this package."
            : "Estimated payment dates based on the current loan terms."}
        </p>
      </div>
    </section>
  );
}
