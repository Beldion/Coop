import { createElement, useEffect, useState } from "react";
import { CalendarDays, Check, CircleAlert, Eye, Search, X } from "lucide-react";
import ReportExportDialog from "@/components/reportExportDialog";
import { useLoans } from "@/api/loans";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TableSkeleton } from "@/components/TableSkeleton";
import PaymentDialog from "@/components/paymentDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "@/lib/utils";
const PAGE_SIZE = 10;

const summaryCards = [
  {
    status: "paid",
    title: "Paid Loans",
    icon: Check,
    accent:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
    description: "Settled payments",
  },
  {
    status: "upcoming",
    title: "Upcoming Due",
    icon: CalendarDays,
    accent: "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400",
    description: "Scheduled payments",
  },
  {
    status: "overdue",
    title: "Overdue Loans",
    icon: CircleAlert,
    accent: "bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400",
    description: "Requires collection follow-up",
  },
];

export default function ReportsPage() {
  const [page, setPage] = useState(1);
  const pageSize = PAGE_SIZE;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [viewedPayment, setViewedPayment] = useState(null);
  const [exportFilters, setExportFilters] = useState(null);

  // Debounce search
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);


  const { data, error, isError, isLoading, isFetching, isPlaceholderData, refetch } =
    useLoans({
      page,
      pageSize,
      search,
      startDate,
      endDate,
      paymentFilter: statusFilter,
    });

  const payments = data?.payments ?? [];
  const allPayments = data?.allPayments ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 0;

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setPage(1);
    setStatusFilter("all");
  }

  const hasFilters =
    statusFilter !== "all" ||
    searchInput !== "" ||
    startDate !== "" ||
    endDate !== "";

  if (isLoading) {
    return <div role="status" aria-label="Loading reports" className="space-y-6"><h1 className="text-2xl font-semibold tracking-tight">Reports</h1><TableSkeleton /></div>;
  }

  if (isError) {
    return <section role="alert" className="space-y-4 rounded-xl border p-6"><h1 className="text-2xl font-semibold tracking-tight">Reports</h1><p className="text-sm text-muted-foreground">{error?.message || "Unable to load reports. Please try again."}</p><Button className="h-11" variant="outline" onClick={() => refetch()}>Try again</Button></section>;
  }

  return (
    <div className="min-w-0 w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Track loan payment reports and statuses
          </p>
        </div>

        <Button disabled={isFetching || searchInput.trim() !== search} className="h-11 shrink-0 hover:bg-primary/90" onClick={() => setExportFilters({
          search, startDate, endDate, paymentFilter: statusFilter,
        })}>
          <Printer className="h-4 w-4 mr-2" />
          Print CSV
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {summaryCards.map(
            ({ status, title, icon, accent, description }) => {
              const matchingPayments = allPayments.filter((payment) => {
                const category = String(payment.payment_category ?? "")
                  .trim()
                  .toLowerCase();
                return (
                  category === status ||
                  (status === "upcoming" && category === "upcoming due")
                );
              });
              const amount = matchingPayments.reduce((sum, payment) => {
                const value = Number(payment.amount ?? 0);
                return sum + (Number.isFinite(value) ? value : 0);
              }, 0);

              return (
                <Card
                  key={status}
                  className="min-w-0 gap-4 rounded-2xl border border-slate-200/80 py-5 ring-0 dark:border-slate-800"
                >
                  <CardHeader className="flex flex-row items-center justify-between gap-3 px-5">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {title}
                    </CardTitle>
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full ${accent}`}
                    >
                      {createElement(icon, { className: "size-4", "aria-hidden": true })}
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-2 px-5">
                    <p className="break-words text-[clamp(1.25rem,2.2vw,1.875rem)] font-bold leading-tight tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
                      {money(amount)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-sm leading-relaxed">
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-medium tabular-nums ${accent}`}
                      >
                        {matchingPayments.length}{" "}
                        {matchingPayments.length === 1 ? "item" : "items"}
                      </span>
                      <span className="pt-0.5 text-muted-foreground dark:text-muted-foreground">
                        {description}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            },
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Totals for all payments matching your filters, across every page.
        </p>
      </div>

      <section
        aria-label="Loan payments"
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card dark:border-slate-800"
      >
        <div className="flex flex-col gap-4 px-5 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Loan Payments
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {total} result{total !== 1 ? "s" : ""} found across repayment
              schedules
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!hasFilters}
            onClick={clearFilters}
            className="h-11 rounded-lg bg-slate-50 px-3 text-sm font-normal text-muted-foreground dark:bg-slate-900 dark:text-muted-foreground"
          >
            <X className="size-3" />
            Clear Filters
          </Button>
        </div>

        <div className="grid gap-4 px-5 py-6 sm:grid-cols-2 [&_input]:h-11 [&_input]:rounded-lg [&_input]:caret-primary">
          <div className="space-y-2"><Label htmlFor="report-search">Search payments</Label><div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="report-search"
              type="search"
              aria-label="Search loan payments"
              className="pl-9"
              placeholder="Search member, employee ID, loan type..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          </div>
          <div className="space-y-2"><Label htmlFor="report-status">Payment status</Label>
          <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setPage(1); }}>
            <SelectTrigger
              id="report-status"
              aria-label="Filter payment status"
              className="h-11 w-full rounded-lg bg-background text-sm"
            >
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="upcoming">Upcoming Due</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="report-start">Start date</Label>
            <Input id="report-start" type="date" value={startDate} max={endDate || undefined}
              onChange={(event) => { setStartDate(event.target.value); setPage(1); }} />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="report-end">End date</Label>
            <Input id="report-end" type="date" value={endDate} min={startDate || undefined}
              onChange={(event) => { setEndDate(event.target.value); setPage(1); }} />
          </div>
        </div>

        <div>
          <Table aria-label="Loan payment reports" aria-busy={isFetching} className="min-w-[760px] text-sm">
            <TableHeader className="bg-slate-50/80 dark:bg-slate-900/50 [&_th]:h-11 [&_th]:px-5 [&_th]:text-sm [&_th]:font-semibold [&_th]:text-muted-foreground">
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Loan Type</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody className="[&_td]:px-5 [&_td]:py-4 [&_tr]:border-slate-100 dark:[&_tr]:border-slate-800">
              {payments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-28 text-center text-muted-foreground"
                  >
                    <p>No loan payments found.</p>
                    {hasFilters && <Button variant="link" className="mt-2 h-11" onClick={clearFilters}>Clear filters</Button>}
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((payment) => {
                  const member = payment.loan?.member;
                  const loanType = payment.loan?.loan_type;
                  const status = String(payment.payment_category ?? "")
                    .trim()
                    .toLowerCase();
                  const statusClass =
                    status === "paid"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                      : status === "overdue"
                        ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
                        : status === "upcoming" || status === "upcoming due"
                          ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
                          : "border-slate-200 bg-slate-50 text-muted-foreground dark:border-slate-800 dark:bg-slate-900";

                  return (
                    <TableRow key={payment.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {[member?.first_name, member?.last_name]
                              .filter(Boolean)
                              .map((name) => name.charAt(0))
                              .join("")
                              .toUpperCase() || "?"}
                          </span>
                          <div>
                            <p className="max-w-64 whitespace-normal break-words font-semibold">
                              {[
                                member?.first_name,
                                member?.middle_name,
                                member?.last_name,
                              ]
                                .filter(Boolean)
                                .join(" ")}
                            </p>

                            <p className="mt-1 text-sm text-muted-foreground">
                              {member?.employee_id ?? "No employee ID"}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400">
                          {loanType?.loan_name ?? loanType?.loan_type ?? "N/A"}
                        </span>
                      </TableCell>

                      <TableCell className="text-sm tabular-nums text-muted-foreground">
                        {payment.payment_date
                          ? new Date(payment.payment_date).toLocaleDateString(
                              "en-US",
                              {
                                month: "2-digit",
                                day: "2-digit",
                                year: "numeric",
                              },
                            )
                          : "N/A"}
                      </TableCell>

                      <TableCell className="text-right font-semibold tabular-nums">
                        {money(Number(payment.amount ?? 0))}
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-sm leading-none ${statusClass}`}
                        >
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-current"
                          />
                          <span className="capitalize">
                            {status === "upcoming due"
                              ? "Upcoming"
                              : status || "Unknown"}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {status !== "paid" && (
                            <Button
                              size="sm"
                              type="button"
                              variant="ghost"
                              className="h-11 rounded-lg bg-emerald-700 px-3 text-sm font-medium text-white hover:bg-emerald-800 hover:text-white"
                              onClick={() => setSelectedPayment(payment)}
                            >
                              Add Payment
                            </Button>
                          )}

                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="View payment"
                              onClick={() => setViewedPayment(payment)}
                              className="size-11 rounded-lg text-muted-foreground"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            Showing {payments.length ? (page - 1) * pageSize + 1 : 0} to{" "}
            {Math.min((page - 1) * pageSize + payments.length, total)} of{" "}
            {total} results
            {isFetching ? " — Updating..." : ""}
          </p>

          <nav
            aria-label="Payments pagination"
            className="flex flex-wrap gap-2 [&_button]:h-11 [&_button]:rounded-lg [&_button]:text-sm [&_button]:font-normal"
          >
            <Button
              variant="outline"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
            >
              Previous
            </Button>
            {Array.from(
              { length: Math.min(5, totalPages) },
              (_, index) =>
                Math.max(1, Math.min(page - 2, totalPages - 4)) + index,
            ).map((pageNumber) => (
              <Button
                key={pageNumber}
                variant="ghost"
                aria-label={`Go to page ${pageNumber}`}
                aria-current={page === pageNumber ? "page" : undefined}
                disabled={isFetching}
                onClick={() => setPage(pageNumber)}
                className={`w-11 p-0 ${page === pageNumber ? "bg-slate-900 text-white hover:bg-slate-800 hover:text-white dark:bg-slate-100 dark:text-slate-900" : ""}`}
              >
                {pageNumber}
              </Button>
            ))}

            <Button
              variant="outline"
              disabled={
                totalPages === 0 ||
                page >= totalPages ||
                isPlaceholderData ||
                isFetching
              }
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </nav>
        </div>
      </section>
      {exportFilters && (
        <ReportExportDialog filters={exportFilters} onClose={() => setExportFilters(null)} />
      )}
      {selectedPayment && (
        <PaymentDialog
          key={selectedPayment.id}
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
        />
      )}
      {viewedPayment && (
        <PaymentDialog
          key={`view-${viewedPayment.id}`}
          payment={viewedPayment}
          readOnly
          onClose={() => setViewedPayment(null)}
        />
      )}
    </div>
  );
}
