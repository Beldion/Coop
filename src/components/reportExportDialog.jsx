import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { exportToCSV } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

function flattenRow(value, prefix = "", result = {}) {
  for (const [key, item] of Object.entries(value)) {
    const column = prefix ? `${prefix}.${key}` : key;
    if (item && typeof item === "object" && !Array.isArray(item)) {
      flattenRow(item, column, result);
    } else {
      result[column] = Array.isArray(item) ? JSON.stringify(item) : (item ?? "");
    }
  }
  return result;
}

export default function ReportExportDialog({ filters, onClose }) {
  const [downloadError, setDownloadError] = useState("");
  const [excludedIds, setExcludedIds] = useState(() => new Set());
  const { data: rows = [], isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["reports", "csv-preview", filters],
    queryFn: async ({ signal }) => {
      const payments = [];
      const seen = new Set();
      let expectedTotal;
      for (let page = 1; ; page += 1) {
        const { data, error } = await supabase.rpc("get_filtered_loan_payments", {
          p_search_text: filters.search || null,
          p_start_date: filters.startDate || null,
          p_end_date: filters.endDate || null,
          p_payment_filter: filters.paymentFilter,
          p_page_number: page,
          p_page_size: 100,
        }).abortSignal(signal);
        if (error) throw error;
        const batch = data?.payments ?? [];
        const total = Number(data?.pagination?.total);
        if (!Number.isInteger(total) || total < 0) {
          throw new Error("Unable to verify the full report. Please try again.");
        }
        expectedTotal ??= total;
        if (total !== expectedTotal) {
          throw new Error("Payments changed while loading. Please reload the preview.");
        }
        for (const payment of batch) {
          if (seen.has(payment.id)) {
            throw new Error("Payments changed while loading. Please reload the preview.");
          }
          seen.add(payment.id);
          payments.push(flattenRow(payment));
        }
        if (payments.length === expectedTotal) break;
        if (!batch.length || payments.length > expectedTotal) {
          throw new Error("The full report could not be loaded. Please try again.");
        }
      }
      // Use one column set for both the preview and the downloaded CSV.
      const columns = [...new Set(payments.flatMap((row) => Object.keys(row)))];
      return payments.map((row) => Object.fromEntries(
        columns.map((column) => [column, row[column] ?? ""]),
      ));
    },
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const columns = Object.keys(rows[0] ?? {});
  const selectedRows = rows.filter((row) => !excludedIds.has(row.id));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;
  const partiallySelected = selectedRows.length > 0 && !allSelected;

  function toggleRow(id, checked) {
    setExcludedIds((current) => {
      const next = new Set(current);
      if (checked) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function confirmExport() {
    if (isPending || isFetching || isError || !selectedRows.length) return;
    try {
      exportToCSV(selectedRows, "loan_payments.csv");
      onClose();
    } catch {
      setDownloadError("Unable to download the CSV. Please try again.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent initialFocus={false} className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-[min(80rem,calc(100%-4rem))] [&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:size-11">
        <DialogHeader className="shrink-0 border-b px-5 py-5 pr-16 text-left sm:px-6 sm:pr-16">
          <DialogTitle className="text-xl font-semibold leading-snug tracking-tight">Review and confirm CSV export</DialogTitle>
          <DialogDescription className="max-w-3xl text-sm leading-relaxed">
            All payments matching your filters, across every page. Review all rows
            and columns below. Uncheck any payments to exclude them, then confirm
            to download loan_payments.csv.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        <dl className="mb-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          {[
            ["Search", filters.search || "All"],
            ["Status", filters.paymentFilter],
            ["Dates", `${filters.startDate || "Any"} to ${filters.endDate || "Any"}`],
          ].map(([label, value]) => (
            <div key={label} className={label === "Dates" ? "col-span-2 min-w-0 sm:col-span-1" : "min-w-0"}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-words font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {isPending || isFetching ? (
          <p role="status" className="rounded-xl border bg-muted/30 px-5 py-10 text-center text-sm text-muted-foreground">Loading all report data...</p>
        ) : isError ? (
          <div role="alert" className="space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
            <p className="text-destructive">{error.message}</p>
            <Button variant="outline" className="h-11" onClick={() => refetch()}>Retry</Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="rounded-xl border bg-muted/30 px-5 py-10 text-center text-sm text-muted-foreground">No payments match these filters.</p>
        ) : (
          <>
            <p className="mb-3 text-sm font-medium tabular-nums">{rows.length} payments · {columns.length} columns</p>
            <div className="max-h-[45dvh] overflow-auto overscroll-contain rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-slot=table-container]]:overflow-visible" tabIndex={0} aria-label="Complete CSV preview">
              <Table aria-label="CSV export preview" className="text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:h-12">
                <TableHeader className="sticky top-0 z-10 bg-muted [&_th]:text-muted-foreground">
                  <TableRow>
                    <TableHead className="sticky left-0 z-20 bg-muted">
                      <label className="flex size-11 cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        aria-label="Select all payments"
                        checked={allSelected}
                        ref={(element) => {
                          if (element) element.indeterminate = partiallySelected;
                        }}
                        onChange={(event) => setExcludedIds(
                          event.target.checked ? new Set() : new Set(rows.map((row) => row.id)),
                        )}
                        className="size-5 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                      />
                      </label>
                    </TableHead>
                    {columns.map((column) => <TableHead key={column}>{column}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id} className={excludedIds.has(row.id) ? "text-muted-foreground" : ""}>
                      <TableCell className="sticky left-0 bg-background">
                        <label className="flex size-11 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Include payment ${row.id} in CSV`}
                          checked={!excludedIds.has(row.id)}
                          onChange={(event) => toggleRow(row.id, event.target.checked)}
                          className="size-5 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                        />
                        </label>
                      </TableCell>
                      {columns.map((column) => <TableCell key={column}>{String(row[column])}</TableCell>)}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
        {downloadError && <p role="alert" className="mt-4 break-words text-sm text-destructive">{downloadError}</p>}
        </div>
        <DialogFooter className="m-0 shrink-0 flex-col gap-3 rounded-b-2xl px-5 py-4 sm:flex-col sm:px-6">
        {!isPending && !isFetching && !isError && rows.length > 0 && (
          <p role="status" className="break-words text-sm leading-relaxed text-muted-foreground">
            {selectedRows.length} of {rows.length} payments selected.
            {!selectedRows.length && " Select at least one payment to download."}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_button]:h-11 [&_button]:rounded-lg">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="hover:bg-primary/90 disabled:opacity-60" onClick={confirmExport} disabled={isPending || isFetching || isError || !selectedRows.length}>
            Confirm and download CSV
          </Button>
        </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
