import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  UserRound,
  CircleDollarSign,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { money, exportToCSV } from "@/lib/utils";
import { useFetchSingleLoan } from "@/api/loans";
import { TableSkeleton } from "@/components/TableSkeleton";

const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const fullName = (person) =>
  [person?.first_name, person?.middle_name, person?.last_name]
    .filter(Boolean)
    .join(" ") || "N/A";
const date = (value) =>
  value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
const panel =
  "overflow-hidden rounded-2xl border border-slate-200/80 bg-card dark:border-slate-800";
function Status({ value }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium capitalize whitespace-nowrap ${["approved", "paid"].includes(value) ? "border-emerald-100 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900" : ["pending", "next due", "partial"].includes(value) ? "border-amber-100 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900" : ["rejected", "overdue"].includes(value) ? "border-rose-100 bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-900" : "border-slate-200 bg-slate-100 text-muted-foreground dark:border-slate-700 dark:bg-slate-800"}`}
    >
      {value || "Unknown"}
    </span>
  );
}

export function LoanDetailsPage() {
  const { id } = useParams();
  const { data: loan, isLoading, isError } = useFetchSingleLoan(id);
  const [showAll, setShowAll] = useState(false);
  if (isLoading) return <TableSkeleton />;
  if (isError || !loan)
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">
          {isError ? "Unable to load loan details" : "Loan not found"}
        </h1>
        <Link to="/loans" className="text-sm underline">
          Back to Loans
        </Link>
      </div>
    );
  const type = loan.loan_type || {};
  const principal = number(type.loan_amount);
  const fee = (principal * number(type.service_fee)) / 100;
  const payments = [...(loan.loan_payments || [])].sort((a, b) =>
    String(a.payment_date || "").localeCompare(String(b.payment_date || "")),
  );
  const total = payments.reduce(
    (sum, payment) => sum + number(payment.amount),
    0,
  );
  const paid = payments.reduce(
    (sum, payment) => sum + number(payment.amount_paid),
    0,
  );
  const remaining = Math.max(0, total - paid);
  const progress =
    total > 0 ? Math.min(100, Math.max(0, (paid / total) * 100)) : 0;
  const next = payments.find(
    (payment) => number(payment.amount) > number(payment.amount_paid),
  );
  const visible = showAll ? payments : payments.slice(0, 6);
  const details = [
    ["Member", fullName(loan.member)],
    ["Loan Amount", money(principal)],
    ["Loan Type", type.loan_type || "N/A"],
    ["Interest Rate", `${type.interest_rate ?? 0}%`],
    ["Service Fee", `${type.service_fee ?? 0}% (${money(fee)} upfront)`],
    ["Term", type.term_months ?? "N/A"],
    ["Co-borrower", loan.coborrower ? fullName(loan.coborrower) : "None"],
    [
      "Co-borrower Status",
      loan.coborrower ? (
        <Status key="co" value={loan.coborrower_status} />
      ) : (
        "—"
      ),
    ],
    ["Application Date", date(loan.created_at)],
    ["Status", <Status key="status" value={loan.status} />],
  ];
  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Loan Details
            </h1>
            <Status value={loan.status} />
          </div>
          <p className="mt-2 break-all text-sm text-muted-foreground">
            Loan ID: {loan.id}
          </p>
        </div>
        <Link
          to="/loans"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to Loans
        </Link>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <UserRound
                aria-hidden="true"
                className="size-5 shrink-0 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900"
              />
              Loan Information
            </h2>
            <span className="text-sm text-muted-foreground">
              {type.loan_name}
            </span>
          </div>
          <dl className="divide-y divide-border/60 px-5 py-2 dark:divide-slate-800">
            {details.map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-4"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words font-medium sm:text-right">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={`${panel} flex flex-col`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CircleDollarSign
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
              Payment Summary
            </h2>
            <span className="text-xs text-muted-foreground">
              Currency: PHP (₱)
            </span>
          </div>
          <div className="space-y-6 p-5 sm:p-6">
            <dl className="space-y-4 text-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4">
                <dt className="text-muted-foreground">Principal Amount</dt>
                <dd className="font-semibold tabular-nums">
                  {money(principal)}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4">
                <dt className="text-muted-foreground">
                  Scheduled Interest / Adjustments
                </dt>
                <dd className="font-semibold tabular-nums">
                  {payments.length ? money(total - principal) : "—"}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-t pt-4">
                <dt>Total Scheduled Obligation</dt>
                <dd className="font-semibold tabular-nums">
                  {payments.length ? money(total) : "—"}
                </dd>
              </div>
            </dl>
            <div className="border-y border-border bg-muted/40 -mx-5 px-5 py-5 sm:-mx-6 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Remaining balance
                </h3>
                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  {progress.toFixed(0)}% settled
                </span>
              </div>
              <p className="my-3 break-all text-3xl font-semibold tabular-nums">
                {payments.length ? money(remaining) : "—"}
              </p>
              <div
                role="progressbar"
                aria-label="Loan repayment progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
              >
                <div
                  style={{ width: `${progress}%` }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
                <span>
                  Total paid:{" "}
                  <strong className="text-foreground">{money(paid)}</strong>
                </span>
                <span>
                  Last scheduled: {date(payments.at(-1)?.payment_date)}
                </span>
              </div>
            </div>
            {!payments.length && (
              <p className="text-xs text-muted-foreground">
                The payment schedule has not been created yet.
              </p>
            )}
          </div>
          <p className="mt-auto flex items-start gap-2 p-5 text-sm text-muted-foreground">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
            />
            <span>
              Estimated net proceeds: <strong>{money(principal - fee)}</strong>{" "}
              after the {money(fee)} service fee.
            </span>
          </p>
        </section>
      </div>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="text-base font-semibold">Payment Schedule</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Scheduled installments and recorded payment details
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-sm text-muted-foreground dark:bg-slate-800">
              {payments.length} Cutoffs Total
            </span>
            <Button
              variant="outline"
              className="h-11 rounded-lg px-4 text-sm disabled:opacity-60"
              disabled={!payments.length}
              onClick={() =>
                exportToCSV(payments, `loan-${loan.id}-schedule.csv`)
              }
            >
              <Download aria-hidden="true" className="size-3" />
              Export CSV
            </Button>
          </div>
        </div>
        <div
          role="region"
          aria-label="Payment schedule"
          tabIndex={0}
          className="overflow-x-auto [&_[data-slot=table-container]]:overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Table
            aria-label="Scheduled installments and recorded payments"
            className="min-w-[960px] text-sm [&_th]:h-12 [&_th]:px-4 [&_th]:text-xs [&_th]:text-muted-foreground [&_td]:px-4 [&_td]:py-4 [&_tr]:border-slate-100 dark:[&_tr]:border-slate-800"
          >
            <TableHeader className="bg-slate-50/70 dark:bg-slate-900/50">
              <TableRow>
                {[
                  "#",
                  "Amount",
                  "Amount Paid",
                  "Payment Method",
                  "Payment Reference",
                  "Paid Date",
                  "Due Date",
                  "Status",
                ].map((label) => (
                  <TableHead
                    key={label}
                    scope="col"
                    className={
                      ["Amount", "Amount Paid"].includes(label)
                        ? "text-right"
                        : undefined
                    }
                  >
                    {label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((payment, index) => (
                <TableRow key={payment.id}>
                  <TableCell className="text-sm text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {money(number(payment.amount))}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {money(number(payment.amount_paid))}
                  </TableCell>
                  <TableCell>
                    {{ cash: "Cash", gcash: "GCash", bank: "Bank Transfer" }[
                      payment.payment_method
                    ] ||
                      payment.payment_method ||
                      "—"}
                  </TableCell>
                  <TableCell>{payment.reference || "—"}</TableCell>
                  <TableCell className="text-sm">
                    {date(payment.paid_date)}
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {date(payment.payment_date)}
                  </TableCell>
                  <TableCell>
                    <Status
                      value={
                        number(payment.amount) > 0 &&
                        number(payment.amount_paid) >= number(payment.amount)
                          ? "paid"
                          : number(payment.amount_paid) > 0
                            ? "partial"
                            : payment.payment_category ||
                              (next?.id === payment.id ? "next due" : "pending")
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
              {!payments.length && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-28 text-center text-muted-foreground"
                  >
                    No payment schedule yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-slate-50/60 px-5 py-4 text-sm tabular-nums dark:bg-slate-900/30">
          <div className="flex flex-wrap gap-5">
            <span className="font-semibold">Total: {money(total)}</span>
            <span className="text-emerald-700 dark:text-emerald-300">
              Paid: {money(paid)}
            </span>
          </div>
          <span className="text-muted-foreground">
            Remaining:{" "}
            <strong className="ml-2 text-foreground">{money(remaining)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4">
          <p className="text-sm text-muted-foreground">
            Showing {visible.length} of {payments.length} scheduled cutoffs
          </p>
          {payments.length > 6 && (
            <Button
              variant="outline"
              className="h-11 rounded-lg px-4 text-sm"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "Show Less" : `View All ${payments.length} Cutoffs`}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
