import { useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRecordLoanPayment } from "@/api/loans";
import { toast } from "sonner";

import { money } from "@/lib/utils";

export default function PaymentDialog({ payment, onClose, readOnly = false }) {
  const { recordPayment } = useRecordLoanPayment();
  const [pendingPayment, setPendingPayment] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);
  const [paymentFields, setPaymentFields] = useState({
    method: "",
    reference: "",
    amount: Number(payment.amount ?? 0),
  });

  const member = payment.loan?.member;
  const loanType = payment.loan?.loan_type;
  const dueDate = payment.payment_date ? new Date(payment.payment_date) : null;
  const details = [
    [
      "Member",
      [member?.first_name, member?.middle_name, member?.last_name]
        .filter(Boolean)
        .join(" ") || "N/A",
    ],
    ["Employee ID", member?.employee_id ?? "N/A"],
    ["Loan type", loanType?.loan_name ?? loanType?.loan_type ?? "N/A"],
    ["Status", payment.payment_category ?? "N/A"],
    [
      "Due date",
      dueDate && !Number.isNaN(dueDate.getTime())
        ? dueDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "N/A",
    ],
    ["Scheduled amount", money(Number(payment.amount ?? 0))],
    ["Previously paid", money(Number(payment.amount_paid ?? 0))],
    [
      "Payment method",
      { cash: "Cash", gcash: "GCash", bank: "Bank Transfer" }[
        payment.payment_method
      ] ??
        payment.payment_method ??
        "N/A",
    ],
    ["Reference", payment.reference || "N/A"],
    ["Payment ID", payment.id ?? "N/A"],
    ["Loan ID", payment.loan?.id ?? payment.loan_id ?? "N/A"],
  ];

  const status = String(payment.payment_category ?? "").trim().toLowerCase();
  const statusClass =
    status === "paid"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
      : status === "overdue"
        ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
        : status === "upcoming" || status === "upcoming due"
          ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
          : "border-border bg-muted text-muted-foreground";

  const handleSubmit = (event) => {
    event.preventDefault();
    if (readOnly || saving.current || pendingPayment) return;
    const fields = new FormData(event.currentTarget);
    setPendingPayment({
      installmentId: payment.id,
      method: fields.get("method"),
      reference: fields.get("reference"),
      amount: fields.get("amount_paid").trim(),
    });
  };

  const confirmPayment = async () => {
    if (!pendingPayment || saving.current || readOnly) return;
    saving.current = true;
    setIsSaving(true);
    try {
      await recordPayment.mutateAsync(pendingPayment);

      toast.success("Payment recorded successfully!");
      setPendingPayment(null);
      onClose();
    } catch (error) {
      toast.error(error.message);
      console.log("Error recording payment:", error);
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !saving.current && !pendingPayment) onClose();
        }}
      >
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-xl [&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:size-11">
          <DialogHeader className="shrink-0 border-b px-5 py-5 pr-16 sm:px-6 sm:pr-16">
            <DialogTitle className="text-xl font-semibold">
              {readOnly ? "Payment Details" : "Add Payment"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              {readOnly
                ? "Member, loan, and recorded payment information."
                : "Review the loan details and enter the payment information."}
            </DialogDescription>
          </DialogHeader>

          {readOnly ? (
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-5">
                <div className="col-span-2 min-w-0">
                  <dt className="text-sm text-muted-foreground">Member</dt>
                  <dd className="mt-1 break-words text-lg font-semibold leading-snug">{details[0][1]}</dd>
                </div>
                {details.slice(1, 3).map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <dl className="space-y-4 border-y py-5 text-sm">
                {details.slice(3, 9).map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-baseline gap-4">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words text-right font-medium tabular-nums">
                      {label === "Status" ? (
                        <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm ${statusClass}`}>
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
                          <span className="min-w-0 break-words capitalize">{value}</span>
                        </span>
                      ) : value}
                    </dd>
                  </div>
                ))}
              </dl>
              <dl className="space-y-3 py-5">
                {details.slice(9).map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words text-sm text-muted-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-5">
            {details.slice(0, 7).map(([label, value]) => (
              <div key={label} className={label === "Member" ? "col-span-2 min-w-0" : "min-w-0"}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className={label === "Member" ? "mt-1 break-words text-lg font-semibold leading-snug" : "mt-1 break-words text-sm font-medium tabular-nums"}>
                  {label === "Status" ? (
                    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm ${statusClass}`}>
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
                      <span className="min-w-0 break-words capitalize">{value}</span>
                    </span>
                  ) : value}
                </dd>
              </div>
            ))}
          </dl>
          <details className="border-t border-b">
            <summary className="cursor-pointer py-3 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">More payment details</summary>
            <dl className="grid gap-4 pb-5 sm:grid-cols-2">
              {details.slice(7).map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </details>

            <form
              id="payment-form"
              className="space-y-4 py-5 [&_input]:h-11 [&_input]:caret-primary [&_input]:text-base sm:[&_input]:text-sm"
              onSubmit={handleSubmit}
            >
              <h2 className="text-base font-semibold">Payment information</h2>
              <div className="space-y-2">
                <Label htmlFor="report-payment-method">Payment method</Label>
                <Input
                  id="report-payment-method"
                  name="method"
                  className="rounded-lg"
                  type="text"
                  required
                  placeholder="Payment method (cash, gcash, bank)"
                  value={paymentFields.method}
                  onChange={(event) =>
                    setPaymentFields({
                      ...paymentFields,
                      method: event.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="report-payment-reference">Reference</Label>
                <Input
                  id="report-payment-reference"
                  name="reference"
                  className="rounded-lg"
                  required
                  type="text"
                  placeholder="Receipt or transaction number"
                  value={paymentFields.reference}
                  onChange={(event) =>
                    setPaymentFields({
                      ...paymentFields,
                      reference: event.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="report-payment-amount">Amount paid (PHP)</Label>
                <Input
                  id="report-payment-amount"
                  name="amount_paid"
                  className="rounded-lg"
                  type="number"
                  required
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={paymentFields.amount}
                  onChange={(event) =>
                    setPaymentFields({
                      ...paymentFields,
                      amount: event.target.value,
                    })
                  }
                />
              </div>
            </form>
            </div>
          )}
          <DialogFooter className="m-0 shrink-0 rounded-b-2xl px-5 py-4 sm:px-6">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-lg sm:min-w-24"
              onClick={onClose}
              disabled={isSaving}
            >
              Close
            </Button>
            {!readOnly && (
              <Button
                type="submit"
                form="payment-form"
                className="h-11 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                disabled={isSaving || Boolean(pendingPayment)}
              >
                Save payment
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={Boolean(pendingPayment)}
        onOpenChange={(open) => {
          if (!open && !saving.current) setPendingPayment(null);
        }}
      >
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle className="text-lg font-semibold">Confirm payment</AlertDialogTitle>
            <AlertDialogDescription>
              Review these details before recording this payment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="space-y-4 py-2 text-sm">
            {[
              ["Member", details[0][1]],
              ["Amount", money(Number(pendingPayment?.amount ?? 0))],
              ["Payment method", pendingPayment?.method],
              ["Reference", pendingPayment?.reference],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 break-words font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <AlertDialogFooter className="-mx-5 -mb-5 rounded-b-2xl p-5 sm:-mx-6 sm:-mb-6 sm:px-6 [&_button]:h-11">
            <AlertDialogCancel disabled={isSaving}>Back</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              onClick={confirmPayment}
              disabled={isSaving}
              className="bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {isSaving ? "Saving..." : "Confirm payment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
