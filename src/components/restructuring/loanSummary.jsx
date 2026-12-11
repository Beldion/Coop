import SummaryView from "./summaryView";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
// import { Badge } from "@/components/ui/badge";
import { generateDates, money } from "@/lib/utils";
import {
  ArrowRight,
  CircleAlert,
  LoaderCircle,

  UserRound,
} from "lucide-react";
import Decimal from "decimal.js";
import { useMemo, useState } from "react";
import { useRestructureLoan } from "@/api/loans";
import { toast } from "sonner";

export default function LoanSummary({ open, onOpenChange, loan, onBack }) {
  const restructureLoan = useRestructureLoan();
  const [approveConfirm, setApproveConfirm] = useState(false);

  //     const res = await restructureLoan.mutateAsync({
  //   loanId: loan.id,

  // });

  const approveLoandata = loan?.loan_type?.loan_amount;
  const oldLoan = loan?.loan_payments
    .reduce(
      (sum, payment) =>
        sum.plus(payment.amount || 0).minus(payment.amount_paid || 0),
      new Decimal(0),
    )
    .toNumber();

  const netCash =
    loan?.loan_type?.loan_type == "Associate"
      ? approveLoandata -
        oldLoan -
        (approveLoandata * loan?.loan_type?.interest_rate) / 100 -
        (approveLoandata * loan?.loan_type?.service_fee) / 100
      : loan?.loan_type?.loan_type == "Member"
        ? approveLoandata - oldLoan
        : 0;

  const totalRepay =
    loan?.loan_type?.loan_type == "Member"
      ? approveLoandata -
        oldLoan +
        (approveLoandata * loan?.loan_type?.interest_rate) / 100 +
        (approveLoandata * loan?.loan_type?.service_fee) / 100
      : loan?.loan_type?.loan_type == "Associate"
        ? approveLoandata
        : 0;

  const monthlyPayment =
    loan?.loan_type?.loan_type == "Member"
      ? (approveLoandata +
          (approveLoandata * loan?.loan_type?.interest_rate) / 100 +
          (approveLoandata * loan?.loan_type?.service_fee) / 100) /
        loan?.loan_type?.term_months
      : loan?.loan_type?.loan_type == "Associate"
        ? approveLoandata / loan?.loan_type?.term_months
        : 0;

  // console.log("loan summary", loan.loan_type.loan_type);
  const loanData = {
    approvedLoan: approveLoandata,
    oldLoan: oldLoan,
    netCash: netCash,
    principal: approveLoandata,
    interest: loan?.loan_type?.interest_rate
      ? (approveLoandata * loan?.loan_type?.interest_rate) / 100
      : 0,

    serviceFee: loan?.loan_type?.service_fee
      ? (approveLoandata * loan?.loan_type?.service_fee) / 100
      : 0,
    totalRepay: totalRepay,
    monthlyPayment: monthlyPayment,
    term: Number(loan?.loan_type?.term_months) || 0,
  };

  const generatedDates = useMemo(() => {
    if (loan) {
      const {
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      } = loan?.loan_type || {};

      return generateDates(
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      );
    }
  }, [loan]);


  const handleApprove = async () => {
    if (!loan || restructureLoan.isPending) return;

    try {
      await restructureLoan.mutateAsync({
        loanId: loan.loan.id,
      });
      toast.success("Loan restructuring applied successfully.");
      setApproveConfirm(false);
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error?.message || "Unable to apply restructuring. Please try again.",
      );
    }
  };
  return (
    <>
      <SummaryView
        open={open}
        onOpenChange={onOpenChange}
        loan={loan}
        data={loanData}
        dates={generatedDates}
        onBack={onBack}
        onConfirm={() => setApproveConfirm(true)}
        pending={restructureLoan.isPending}
      />

      {/* ALERT DIALOG (OUTSIDE but controlled) */}
      <AlertDialog
        open={approveConfirm}
        onOpenChange={(nextOpen) => {
          if (!restructureLoan.isPending) setApproveConfirm(nextOpen);
        }}
      >
        <AlertDialogContent
          className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-xl"
          aria-busy={restructureLoan.isPending}
        >
          <AlertDialogHeader className="flex shrink-0 flex-col items-start gap-3 border-b px-5 py-6 text-left sm:px-7">
            <AlertDialogTitle className="text-xl font-semibold leading-snug tracking-tight">
              Apply loan restructuring?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              Confirm the proposal below to apply the revised repayment terms to
              this member’s loan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="flex items-center gap-3 border-b bg-slate-50/70 px-4 py-3 dark:bg-slate-900/60">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground">
                  <UserRound aria-hidden="true" className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="break-words text-base font-semibold">
                    {[
                      loan?.member?.first_name,
                      loan?.member?.middle_name,
                      loan?.member?.last_name,
                    ]
                      .filter(Boolean)
                      .join(" ") || "Member account"}
                  </p>
                  <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    Loan #{loan?.id ?? "—"}
                  </p>
                </div>
              </div>
              <dl className="divide-y divide-border px-4">
                {[
                  ["Approved loan", loanData.approvedLoan],
                  ["Old loan settlement", loanData.oldLoan],
                  ["Net cash released", loanData.netCash],
                  ["Total to repay", loanData.totalRepay],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                    <dt className="text-sm text-muted-foreground">
                      {label}
                    </dt>
                    <dd
                      className={`min-w-0 break-words text-base font-semibold tabular-nums sm:text-right ${label === "Net cash released" ? "text-emerald-700 dark:text-emerald-400" : ""}`}
                    >
                      {money(value ?? 0)}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t bg-muted/50 px-4 py-4 text-sm">
                <span className="text-muted-foreground">
                  Semi-monthly • {loanData.term} cutoffs
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {money(loanData.monthlyPayment)} / cutoff
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <p className="text-sm leading-relaxed">
                <span className="font-semibold">
                  This action cannot be undone.
                </span>{" "}
                Review the amounts and repayment schedule before applying the
                restructuring.
              </p>
            </div>
            {restructureLoan.isError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm leading-relaxed text-destructive"
              >
                Restructuring could not be applied. Please try again.
              </p>
            )}
          </div>
          <AlertDialogFooter className="m-0 shrink-0 gap-3 rounded-b-2xl bg-background px-5 py-4 sm:px-7 [&_button]:flex-1">
            <AlertDialogCancel
              disabled={restructureLoan.isPending}
              className="h-auto min-h-12 whitespace-normal rounded-lg px-4 py-3 text-sm"
            >
              Back to Summary
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={!loan || restructureLoan.isPending}
              onClick={handleApprove}
              className="h-auto min-h-12 whitespace-normal rounded-lg py-3 bg-emerald-700 px-4 text-sm text-white hover:bg-emerald-800"
            >
              {restructureLoan.isPending ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  Applying restructuring…
                </>
              ) : (
                <>
                  Confirm &amp; Apply
                  <ArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
