import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useCSVLoanPayments } from "@/api/loans";
import { useAuthProfile } from "@/api/users";
import { supabase } from "@/lib/supabase";
import { fetchReportPayments, reportPaymentsKey } from "@/api/reportPayments";
import { exportToCSV } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const columns = [
  "Employee name",
  "Employee ID",
  "Employee account number",
  "Amount",
  "Due Date",
];

function exportRow(payment) {
  const member = payment.loan?.member;
  return {
    "Employee name": [
      member?.first_name,
      member?.middle_name,
      member?.last_name,
    ]
      .filter(Boolean)
      .join(" "),
    "Employee ID": member?.employee_id ?? "",
    // The report RPC does not currently supply employee account numbers.
    "Employee account number": "",
    Amount: payment.amount ?? "",
    "Due Date":
      new Date(payment.payment_date).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
      }) ?? "",
  };
}

export default function ReportExportDialog({ filters, onClose }) {
  const { data: auth } = useAuthProfile();
  const canConfirm = ["admin", "approver-2"].includes(auth?.profile?.role);
  const confirmPayments = useCSVLoanPayments();
  const submitting = useRef(false);
  const [savedRows, setSavedRows] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [excludedIds, setExcludedIds] = useState(() => new Set());
  const {
    data: rows = [],
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: reportPaymentsKey(filters),
    queryFn: ({ signal }) => fetchReportPayments(supabase, filters, signal),
    select: (data) => {
      return data
        .filter((payment) => {
          const status = String(payment.payment_category ?? "")
            .trim()
            .toLowerCase();
          return (
            status === "upcoming" ||
            status === "upcoming due" ||
            status === "overdue"
          );
        })
        .map((payment) => ({ id: payment.id, values: exportRow(payment) }));
    },
    retry: false,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  const selectedRows = rows.filter((row) => !excludedIds.has(row.id));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;
  const partiallySelected = selectedRows.length > 0 && !allSelected;
  console.log("savedRows", selectedRows);
  function toggleRow(id, checked) {
    setExcludedIds((current) => {
      const next = new Set(current);
      if (checked) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function confirmExport() {
    if (submitting.current || !canConfirm) return;
    if (
      !savedRows &&
      (isPending || isFetching || isError || !selectedRows.length)
    )
      return;

    submitting.current = true;

    setDownloadError("");
    const exportRows = savedRows ?? selectedRows;
    console.log("exportRows", exportRows);
    let saved = Boolean(savedRows);
    try {
      if (!saved) {
        console.log("confirming payments", exportRows);
        await confirmPayments.mutateAsync(
          exportRows.map((row) => ({
            id: row.id,
            amount: row.values.Amount,
          })),
        );
        saved = true;
        setSavedRows(exportRows);
      }

      exportToCSV(
        exportRows.map((row) => row.values),
        "loan_payments.csv",
      );
      onClose();
    } catch (error) {
      setConfirmationOpen(false);
      setDownloadError(
        saved
          ? "Payments saved. Download failed; retry the CSV download below."
          : error.message || "Unable to save payments. Please try again.",
      );
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) onClose();
      }}
    >
      <DialogContent
        initialFocus={false}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-[min(80rem,calc(100%-4rem))] [&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:size-11"
      >
        <DialogHeader className="shrink-0 border-b px-5 py-5 pr-16 text-left sm:px-6 sm:pr-16">
          <DialogTitle className="text-xl font-semibold leading-snug tracking-tight">
            Review and confirm CSV export
          </DialogTitle>
          <DialogDescription className="max-w-3xl text-sm leading-relaxed">
            Only Upcoming and Overdue payments matching your filters, across
            every page. Review all rows and columns below. Uncheck any payments
            to exclude them, then confirm to mark them paid by bank and download
            loan_payments.csv.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          <dl className="mb-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {[
              ["Search", filters.search || "All"],
              ["Status", filters.paymentFilter],
              [
                "Dates",
                `${filters.startDate || "Any"} to ${filters.endDate || "Any"}`,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className={
                  label === "Dates"
                    ? "col-span-2 min-w-0 sm:col-span-1"
                    : "min-w-0"
                }
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 break-words font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {isPending || isFetching ? (
            <p
              role="status"
              className="rounded-xl border bg-muted/30 px-5 py-10 text-center text-sm text-muted-foreground"
            >
              Loading all report data...
            </p>
          ) : isError ? (
            <div
              role="alert"
              className="space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5"
            >
              <p className="text-destructive">{error.message}</p>
              <Button
                variant="outline"
                className="h-11"
                onClick={() => refetch()}
              >
                Retry
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="rounded-xl border bg-muted/30 px-5 py-10 text-center text-sm text-muted-foreground">
              No Upcoming or Overdue payments match these filters. Paid payments
              cannot be exported.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm font-medium tabular-nums">
                {rows.length} payments · {columns.length} columns
              </p>
              <div
                className="max-h-[45dvh] overflow-auto overscroll-contain rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-slot=table-container]]:overflow-visible"
                tabIndex={0}
                aria-label="Complete CSV preview"
              >
                <Table
                  aria-label="CSV export preview"
                  className="text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:h-12"
                >
                  <TableHeader className="sticky top-0 z-10 bg-muted [&_th]:text-muted-foreground">
                    <TableRow>
                      <TableHead className="sticky left-0 z-20 bg-muted">
                        <label className="flex size-11 cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            aria-label="Select all payments"
                            checked={allSelected}
                            ref={(element) => {
                              if (element)
                                element.indeterminate = partiallySelected;
                            }}
                            onChange={(event) =>
                              setExcludedIds(
                                event.target.checked
                                  ? new Set()
                                  : new Set(rows.map((row) => row.id)),
                              )
                            }
                            className="size-5 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                          />
                        </label>
                      </TableHead>
                      {columns.map((column) => (
                        <TableHead key={column}>{column}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow
                        key={row.id}
                        className={
                          excludedIds.has(row.id) ? "text-muted-foreground" : ""
                        }
                      >
                        <TableCell className="sticky left-0 bg-background">
                          <label className="flex size-11 cursor-pointer items-center justify-center">
                            <input
                              type="checkbox"
                              aria-label={`Include payment ${row.id} in CSV`}
                              checked={!excludedIds.has(row.id)}
                              onChange={(event) =>
                                toggleRow(row.id, event.target.checked)
                              }
                              className="size-5 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                            />
                          </label>
                        </TableCell>
                        {columns.map((column) => (
                          <TableCell key={column}>
                            {String(row.values[column])}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
          {downloadError && (
            <p
              role="alert"
              className="mt-4 break-words text-sm text-destructive"
            >
              {downloadError}
            </p>
          )}
        </div>
        <DialogFooter className="m-0 shrink-0 flex-col gap-3 rounded-b-2xl px-5 py-4 sm:flex-col sm:px-6">
          {!isPending && !isFetching && !isError && rows.length > 0 && (
            <p
              role="status"
              className="break-words text-sm leading-relaxed text-muted-foreground"
            >
              {selectedRows.length} of {rows.length} payments selected.
              {!selectedRows.length &&
                " Select at least one payment to download."}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_button]:h-11 [&_button]:rounded-lg">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={confirmPayments.isPending}
            >
              Cancel
            </Button>
            <Button
              className="hover:bg-primary/90 disabled:opacity-60"
              onClick={() => {
                if (savedRows) {
                  confirmExport();
                  return;
                }
                setDownloadError("");
                setConfirmationOpen(true);
              }}
              disabled={
                !canConfirm ||
                confirmPayments.isPending ||
                (!savedRows &&
                  (isPending || isFetching || isError || !selectedRows.length))
              }
            >
              {savedRows ? "Retry CSV download" : "Confirm and download CSV"}
            </Button>
          </div>
        </DialogFooter>
        <AlertDialog
          open={confirmationOpen}
          onOpenChange={(open) => {
            if (!submitting.current) setConfirmationOpen(open);
          }}
        >
          <AlertDialogContent
            className="z-[70]"
            overlayProps={{
              forceRender: true,
              className: "z-[60] bg-black/50",
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Mark paid and download CSV?</AlertDialogTitle>
              <AlertDialogDescription>
                Download {selectedRows.length} selected{" "}
                {selectedRows.length === 1 ? "payment" : "payments"} as{" "}
                loan_payments.csv? This marks each selected payment paid by bank
                for its full amount, with today's paid date.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={confirmPayments.isPending}>
                Back
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmExport}
                disabled={
                  !canConfirm ||
                  confirmPayments.isPending ||
                  isPending ||
                  isFetching ||
                  isError ||
                  !selectedRows.length
                }
              >
                {confirmPayments.isPending
                  ? "Saving payments..."
                  : "Confirm and download CSV"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
