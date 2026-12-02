import { ApplyLoanSummary, ApplyLoanSchedule } from "@/components/applyLoanSummary";
import DashboardOverview from "@/components/dashboardOverview";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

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

import { generateDates } from "@/lib/utils";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import {
  useCreateUserLoan,
  useUserLoans,
  useUserLoanTypes,
} from "@/api/loans";
import UserSearch from "@/components/userSearch";
import { TableSkeleton } from "@/components/TableSkeleton";
export default function Dashboard() {
  const createUserLoan = useCreateUserLoan();
  const { data, isError, isLoading, refetch } = useUserLoanTypes();

  const {
    data: loans,
    isLoading: loansLoading,
    isError: loansError,
  } = useUserLoans();
  const [selectedLoanType, setSelectedLoanType] = useState(null);
  const [saveConfirm, setSaveConfirm] = useState(false);

  const handleCloseDialog = () => {
    if (createUserLoan.isPending) return;
    setSaveConfirm(false);
    setSelectedLoanType(null);
  };

  const handleOpenDialog = (item) => {
    setSelectedLoanType({
      loan_id: item.id,
      loan_name: item.loan_name,
      loan_type: item.loan_type,
      loan_amount: item.loan_amount,
      interest_rate: item.interest_rate,
      service_fee: item.service_fee,
      term_months: item.term_months,
      special_dates: item.special_payment_date,
    });
  };
  const generatedDates = useMemo(() => {
    if (selectedLoanType) {
      const {
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      } = selectedLoanType;

      return generateDates(
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      );
    }
  }, [selectedLoanType]);

  const handleApplyLoan = async () => {
    if (!selectedLoanType || createUserLoan.isPending) return;

    if (selectedLoanType.accepted !== true) {
      toast.error(
        "You must accept the terms and conditions to apply for this loan",
      );
      return;
    }
    try {
    const res = await createUserLoan.mutateAsync(selectedLoanType);

    if (res.error) {
      toast.error(res.error.message || "Failed to create loan");
      return;
    } else {
      toast.success("Loan created successfully");
      setSelectedLoanType(null);
      setSaveConfirm(false);
    }

    } catch (error) {
      toast.error(error?.message || "Unable to submit your application. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading dashboard" className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <TableSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <section role="alert" className="space-y-4 rounded-xl border p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Unable to load loan packages. Please try again.
        </p>
        <Button variant="outline" className="h-11" onClick={() => refetch()}>
          Try again
        </Button>
      </section>
    );
  }

  return (
    <div className="w-full">
      <DashboardOverview
        packages={data}
        loans={loans}
        loansLoading={loansLoading}
        loansError={loansError}
        onApply={handleOpenDialog}
      />

      <Dialog
        open={Boolean(selectedLoanType)}
        onOpenChange={(open) => {
          if (!open) handleCloseDialog();
        }}
      >
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-[min(52rem,calc(100%-3rem))] [&_[data-slot=dialog-close]]:size-11">
          <DialogHeader className="shrink-0 gap-2 border-b border-slate-100 px-5 py-5 pr-12 text-left sm:px-6 sm:pr-12 dark:border-slate-800">
            <DialogTitle className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
              Review your loan application
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Please review the loan terms, deduction breakdown, and payment schedule before proceeding.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
            <ApplyLoanSummary loan={selectedLoanType} />
            <div className="space-y-4">
              <Label htmlFor="coborrower-search" className="text-sm font-medium">
                Search for co-borrower (optional)
              </Label>

              <UserSearch setSelectedLoanType={setSelectedLoanType} />
            </div>
            <ApplyLoanSchedule loan={selectedLoanType} dates={generatedDates} />

            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4">
                <Checkbox
                  id="terms"
                  required
                  checked={selectedLoanType?.accepted || false}
                  onCheckedChange={(checked) =>
                    setSelectedLoanType((prev) => ({
                      ...prev,
                      accepted: checked,
                    }))
                  }
                />

                <div className="text-sm leading-relaxed text-muted-foreground"><label htmlFor="terms" className="cursor-pointer">
                  I agree to the</label>{" "}
                  <Dialog>
                    <DialogTrigger className="rounded-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary">
                      Terms and Conditions
                    </DialogTrigger>

                    <DialogContent className="max-h-[85dvh] overflow-y-auto md:max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Terms and Conditions</DialogTitle>
                        <DialogDescription>
                          Please read these terms carefully before continuing.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="max-h-[400px] overflow-y-auto text-sm text-muted-foreground space-y-3">
                        <p>
                          By using this service, you agree to comply with all
                          applicable rules and policies.
                        </p>
                        <p>
                          Your information will be handled according to our
                          privacy policy.
                        </p>
                        <p>
                          We may update these terms from time to time without
                          prior notice.
                        </p>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>

          </div>
            <DialogFooter className="m-0 shrink-0 gap-3 rounded-b-2xl border-t bg-background px-5 py-4 sm:px-7 [&_button]:min-h-12">
              <Button type="button" className="h-11 rounded-lg" variant="outline" disabled={createUserLoan.isPending} onClick={handleCloseDialog}>
                Cancel
              </Button>

              <Button
                onClick={() => {
                  if (selectedLoanType.accepted !== true) {
                    toast.error(
                      "You must accept the terms and conditions to apply for this loan",
                    );

                    return;
                  }
                  setSaveConfirm(true);
                }}
                disabled={createUserLoan.isPending}
                className="h-11 rounded-lg bg-emerald-700 px-6 text-white hover:bg-emerald-800"
              >
                {createUserLoan.isPending ? "Applying..." : "Apply this Loan"}
              </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={saveConfirm} onOpenChange={(open) => { if (!createUserLoan.isPending) setSaveConfirm(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit loan application?</AlertDialogTitle>
            <AlertDialogDescription>
              Submit your application for {selectedLoanType?.loan_name}?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="[&_button]:min-h-11">
            <AlertDialogAction
              disabled={createUserLoan.isPending}
              onClick={handleApplyLoan}
              className="h-11 bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {createUserLoan.isPending ? "Applying..." : "Submit application"}
            </AlertDialogAction>
            <AlertDialogCancel disabled={createUserLoan.isPending}>Back to review</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
