import ApprovalsTable from "@/components/approvalsTable";
import ApprovalDetails from "@/components/approvalDetails";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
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

import { Check } from "lucide-react";

import { generateDates } from "@/lib/utils";
import { toast } from "sonner";

import { TableSkeleton } from "@/components/TableSkeleton";
import {
  useApproveAsApprover,
  useFetchLoansAsApprover,
  useRejectAsApprover,
} from "@/api/approver";
import { useAuthProfile } from "@/api/users";
export default function ApprovalsPage() {
  const { data: loans, isLoading, isError, refetch } = useFetchLoansAsApprover();
  const { data: auth } = useAuthProfile();
  const profile = auth?.profile;

  const approveLoan = useApproveAsApprover();
  const rejectLoan = useRejectAsApprover();
  const [selectedLoanType, setSelectedLoanType] = useState(null);
  const [rejectConfirm, setRejectConfirm] = useState(false);
  const [approveConfirm, setApproveConfirm] = useState(false);
  const [steps, setSteps] = useState(null);


  const handleOpenDialog = (item) => {
    setSelectedLoanType(item);

    setSteps([
      {
        step: 1,
        status: item.coborrowers == null ? "approved" : item.coborrower_status,
        date: item.coborrower_status_date,
        isCompleted: item.coborrower_status == "approved" || item.coborrowers,
      },
      {
        step: 2,
        status: item.approver_1_status,
        date: item.approver_1_status_date,
        isCompleted: item.approver_1_status == "approved",
      },
      {
        step: 3,
        status: item.approver_2_status,
        date: item.approver_2_status_date,
        isCompleted: item.approver_2_status == "approved",
      },
      {
        step: 4,
        status: item.status,
        date: item.status_date,
        isCompleted: item.status == "approved",
      },
    ]);

  };

  const generatedDates = useMemo(() => {
    if (selectedLoanType) {
      const {
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      } = selectedLoanType?.type || {};

      return generateDates(
        service_fee,
        loan_amount,
        interest_rate,
        term_months,
        loan_type,
      );
    }
  }, [selectedLoanType]);

  const pending = approveLoan.isPending || rejectLoan.isPending;

  const handleDecision = async (decision) => {
    if (!selectedLoanType || pending) return;
    try {
      const mutation = decision === "approved" ? approveLoan : rejectLoan;
      const result = await mutation.mutateAsync({
        loanId: selectedLoanType.id,
        status: decision,
      });
      if (result?.error || (!Array.isArray(result) && result?.message)) {
        throw result.error || result;
      }
      toast.success(decision === "approved"
        ? "Loan application approved successfully."
        : "Loan application rejected successfully.");
      setSelectedLoanType(null);
      setRejectConfirm(false);
      setApproveConfirm(false);
    } catch (error) {
      toast.error(error?.message || "Unable to update the application. Please try again.");
    }
  };
  if (isLoading) return <div role="status" aria-label="Loading applications" className="space-y-8"><h1 className="text-2xl font-semibold tracking-tight">Loan Approvals</h1><TableSkeleton /></div>;
  if (isError) return <section role="alert" className="space-y-4 rounded-xl border p-6"><h1 className="text-2xl font-semibold tracking-tight">Loan Approvals</h1><p className="text-sm text-muted-foreground">Unable to load applications. Please try again.</p><Button variant="outline" className="h-11" onClick={() => refetch()}>Try again</Button></section>;
  return (
    <div className="w-full">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Loan Approvals
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review loan applications and manage the approval process.
          </p>
        </div>

        <ApprovalsTable loans={loans} onReview={handleOpenDialog} />
      </div>

      <Dialog open={Boolean(selectedLoanType)} onOpenChange={(open) => { if (!open && !pending) setSelectedLoanType(null); }}>
        <DialogContent initialFocus={false} className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-[min(64rem,calc(100%-3rem))] [&>[data-slot=dialog-close]]:size-11 [&>[data-slot=dialog-close]]:rounded-lg [&>[data-slot=dialog-close]]:bg-background">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <ApprovalDetails loan={selectedLoanType} steps={steps} generatedDates={generatedDates} />
          </div>

          {((profile?.role === "approver-1" &&
            selectedLoanType?.approver_1_status === "pending") ||
            (profile?.role === "approver-2" &&
              selectedLoanType?.approver_1_status === "approved" &&
              selectedLoanType?.approver_2_status === "pending") ||
            (profile?.role === "admin" &&
              selectedLoanType?.approver_1_status === "approved" &&
              selectedLoanType?.approver_2_status === "approved" &&
              selectedLoanType?.status === "pending")) && (
            <DialogFooter className="m-0 shrink-0 gap-3 border-t bg-background px-5 py-4 sm:px-8 [&_button]:h-auto [&_button]:min-h-12 [&_button]:whitespace-normal [&_button]:px-5 [&_button]:py-3">
              <Button
                variant="destructive"
                size="lg"
                disabled={pending}
                onClick={() => setRejectConfirm(true)}
              >
                Reject Application
              </Button>

              <Button
                variant="default"
                className="bg-emerald-700 text-white hover:bg-emerald-800"
                size="lg"
                disabled={pending}
                onClick={() => setApproveConfirm(true)}
              >
                <Check className="mr-1 size-4" /> Approve Loan Application
              </Button>
            </DialogFooter>
          )}

          {/* Loan Details end*/}
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG (OUTSIDE but controlled) */}
      <AlertDialog open={rejectConfirm} onOpenChange={(open) => { if (!pending) setRejectConfirm(open); }}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle className="text-lg font-semibold">Confirm Reject?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reject this loan application? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="-mx-5 -mb-5 mt-2 rounded-b-2xl p-5 sm:-mx-6 sm:-mb-6 sm:px-6 [&_button]:h-11">
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              disabled={rejectLoan.isPending}
              onClick={() => handleDecision("rejected")}
              className="bg-red-700 text-white hover:bg-red-800"
            >
              {rejectLoan.isPending ? "Rejecting..." : "Reject application"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ALERT DIALOG (OUTSIDE but controlled) */}
      <AlertDialog open={approveConfirm} onOpenChange={(open) => { if (!pending) setApproveConfirm(open); }}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle className="text-lg font-semibold">Confirm Approval?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this loan application? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="-mx-5 -mb-5 mt-2 rounded-b-2xl p-5 sm:-mx-6 sm:-mb-6 sm:px-6 [&_button]:h-11">
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              disabled={approveLoan.isPending}
              onClick={() => handleDecision("approved")}
              className="bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {approveLoan.isPending ? "Approving..." : "Approve application"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
