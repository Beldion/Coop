import { createElement, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  RotateCcw,
  Download,
  RefreshCw,
  Users,
  Wallet,
  FileClock,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpDown,
} from "lucide-react";
import Decimal from "decimal.js";
import { useDebounce } from "@/hooks/useDebounce";
import { useFetchAllLoans } from "@/api/loans";
import { money, exportToCSV } from "@/lib/utils";
import ScheduleReview from "@/components/restructuring/scheduleReview";
import LoanSummary from "@/components/restructuring/loanSummary";

const fullName = (loan) =>
  [loan.member?.first_name, loan.member?.middle_name, loan.member?.last_name]
    .filter(Boolean)
    .join(" ") || "Unnamed member";
const balance = (loan) =>
  (loan.loan_payments ?? [])
    .reduce(
      (sum, item) => sum.plus(item.amount || 0).minus(item.amount_paid || 0),
      new Decimal(0),
    )
    .toNumber();
const status = (loan) => loan.status || loan.loan?.status || "Unknown";

export default function Restructuring() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [type, setType] = useState("");
  const [state, setState] = useState("");
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState({ key: "", direction: 1 });
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const debouncedSearch = useDebounce(search, 500);
  const { data, isLoading, isFetching, isError, refetch } = useFetchAllLoans({
    search: debouncedSearch,
  });
  const loans = data?.loans ?? [];
  const filtered = loans.filter(
    (loan) =>
      (!type || loan.loan_type?.loan_name === type) &&
      (!state || status(loan) === state) &&
      (!term || String(loan.loan_type?.term_months) === term),
  );
  const sorted = [...filtered].sort((a, b) => {
    if (!sort.key) return 0;
    const value = (loan) =>
      sort.key === "member"
        ? fullName(loan)
        : sort.key === "balance"
          ? balance(loan)
          : Number(loan.loan_type?.loan_amount || 0);
    return (
      (sort.key === "member"
        ? value(a).localeCompare(value(b))
        : value(a) - value(b)) * sort.direction
    );
  });
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const visible = sorted.slice(start, start + pageSize);
  const totalBalance = filtered
    .reduce((sum, loan) => sum.plus(balance(loan)), new Decimal(0))
    .toNumber();
  const totalPrincipal = filtered
    .reduce(
      (sum, loan) => sum.plus(loan.loan_type?.loan_amount || 0),
      new Decimal(0),
    )
    .toNumber();
  const approved = filtered.filter(
    (loan) => status(loan).toLowerCase() === "approved",
  ).length;
  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };
  const toggleSort = (key) => {
    setSort({ key, direction: sort.key === key ? -sort.direction : 1 });
    setPage(1);
  };
  const selectClass =
    "h-11 min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  const openReview = (loan) => {
    setSelectedLoan(loan);
    setDetailsOpen(true);
  };
  const metrics = [
    {
      label: "Restructuring candidates",
      value: filtered.length,
      detail: "Loans in the filtered queue",
      Icon: Users,
      tone: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
    },
    {
      label: "Remaining queue balance",
      value: money(totalBalance),
      detail: "Across the filtered accounts",
      Icon: Wallet,
      tone: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300",
    },
    {
      label: "Approved accounts",
      value: `${approved} loans`,
      detail: "With approved loan status",
      Icon: BadgeCheck,
      tone: "text-teal-600 bg-teal-50 dark:bg-teal-950 dark:text-teal-300",
    },
    {
      label: "Original loan amounts",
      value: money(totalPrincipal),
      detail: "Total principal in this queue",
      Icon: FileClock,
      tone: "text-amber-700 bg-amber-50 dark:bg-amber-950 dark:text-amber-300",
    },
  ];

  return (
    <div className="min-w-0 w-full space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Loan Restructuring
            </h1>
            <span className="rounded-full border bg-slate-50 px-2 py-0.5 text-sm text-muted-foreground dark:bg-slate-900">
              Active Queue
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Review active loans for restructuring, term re-amortization, and
            revised repayment terms.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={isFetching || isError || !filtered.length}
          className="h-11 rounded-lg text-sm"
          onClick={() =>
            exportToCSV(
              sorted.map((loan) => ({
                loan_id: loan.id,
                member: fullName(loan),
                original_amount: loan.loan_type?.loan_amount,
                loan_type: loan.loan_type?.loan_name,
                remaining_balance: balance(loan),
                term: loan.loan_type?.term_months,
                status: status(loan),
              })),
              "restructuring-queue.csv",
            )
          }
        >
          <Download className="size-3.5" />
          Export Queue (CSV)
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, Icon, tone }) => (
          <section
            key={label}
            className="flex items-center justify-between gap-3 rounded-xl border bg-background p-5"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums">
                {isLoading || isError ? "—" : value}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
            </div>
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-lg border border-current/10 ${tone}`}
            >
              {createElement(Icon, {
                className: "size-4",
                "aria-hidden": true,
              })}
            </div>
          </section>
        ))}
      </div>
      <section className="overflow-hidden rounded-xl border bg-background">
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">
                  Restructuring List
                </h2>
                <span className="rounded-full border bg-slate-50 px-2 py-0.5 text-sm text-muted-foreground dark:bg-slate-900">
                  {filtered.length} candidates
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a member loan to review the schedule and prepare revised
                repayment terms.
              </p>
            </div>
            <Button
              variant="outline"
              className="h-11 rounded-lg text-sm"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw
                className={`size-3 ${isFetching ? "motion-safe:animate-spin" : ""}`}
              />
              Refresh Queue
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative min-w-0 sm:col-span-2 xl:col-span-4">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search member or loan ID"
                placeholder="Search member or loan ID..."
                value={search}
                onChange={changeFilter(setSearch)}
                className="h-11 rounded-lg pl-10 caret-primary text-sm"
              />
            </div>
            <select
              aria-label="Filter loan type"
              className={selectClass}
              value={type}
              onChange={changeFilter(setType)}
            >
              <option value="">All loan types</option>
              {[
                ...new Set(
                  loans
                    .map((loan) => loan.loan_type?.loan_name)
                    .filter(Boolean),
                ),
              ].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              className={selectClass}
              value={state}
              onChange={changeFilter(setState)}
            >
              <option value="">All statuses</option>
              {[...new Set(loans.map(status))].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <select
              aria-label="Filter term"
              className={selectClass}
              value={term}
              onChange={changeFilter(setTerm)}
            >
              <option value="">All terms</option>
              {[
                ...new Set(
                  loans
                    .map((loan) => loan.loan_type?.term_months)
                    .filter(Boolean),
                ),
              ]
                .sort((a, b) => a - b)
                .map((value) => (
                  <option key={value} value={value}>
                    {value} terms
                  </option>
                ))}
            </select>
            <Button
              variant="ghost"
              className="h-11 text-sm text-muted-foreground"
              onClick={() => {
                setSearch("");
                setType("");
                setState("");
                setTerm("");
                setSort({ key: "", direction: 1 });
                setPage(1);
              }}
            >
              <X className="size-3" />
              Reset
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto" aria-busy={isFetching}>
          <table
            aria-label="Restructuring candidates"
            className="w-full min-w-[950px] text-left text-sm"
          >
            <thead className="border-y bg-slate-50/80 dark:bg-slate-900/60">
              <tr>
                {[
                  ["Original amount", "amount"],
                  ["Member", "member"],
                  ["Loan type", ""],
                  ["Remaining balance", "balance"],
                  ["Term", ""],
                  ["Status", ""],
                  ["Action", ""],
                ].map(([label, key]) => (
                  <th
                    key={label}
                    className="px-5 py-4 text-sm font-medium text-muted-foreground"
                    aria-sort={
                      key && sort.key === key
                        ? sort.direction === 1
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {key ? (
                      <button
                        type="button"
                        className="flex min-h-11 items-center gap-2 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        onClick={() => toggleSort(key)}
                      >
                        {label}
                        <ArrowUpDown className="size-3" />
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading || isError ? (
                <tr>
                  <td
                    colSpan={7}
                    className="p-12 text-center text-muted-foreground"
                  >
                    {isError
                      ? "Unable to load the queue. Use Refresh Queue to try again."
                      : "Loading restructuring queue…"}
                  </td>
                </tr>
              ) : (
                visible.map((loan, index) => {
                  const remaining = balance(loan);
                  const original = Number(loan.loan_type?.loan_amount || 0);
                  const percent =
                    original > 0
                      ? Math.max(0, (remaining / original) * 100)
                      : 0;
                  const name = fullName(loan);
                  const initials = name
                    .split(" ")
                    .filter(Boolean)
                    .map((part) => part[0])
                    .filter((_, i, all) => i === 0 || i === all.length - 1)
                    .join("");
                  const colors = [
                    "bg-slate-900 text-white",
                    "border-indigo-200 bg-indigo-50 text-indigo-600",
                    "border-amber-200 bg-amber-50 text-amber-700",
                    "border-violet-200 bg-violet-50 text-violet-600",
                  ];
                  return (
                    <tr
                      key={loan.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                    >
                      <td className="px-5 py-5">
                        <p className="whitespace-nowrap text-sm font-semibold tabular-nums">
                          {money(original)}
                        </p>
                        <p
                          className="mt-1 max-w-36 truncate text-sm text-muted-foreground"
                          title={String(loan.id)}
                        >
                          ID: #{loan.id}
                        </p>
                      </td>
                      <td className="px-5 py-5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${colors[index % colors.length]}`}
                          >
                            {initials}
                          </span>
                          <div>
                            <p className="min-w-40 max-w-64 break-words font-medium">
                              {name}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {loan.member?.employee_id || "Member account"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-5">
                        <span className="inline-block whitespace-nowrap rounded border border-indigo-100 bg-indigo-50/60 px-2 py-1 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300">
                          {loan.loan_type?.loan_name || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-5">
                        <p className="font-semibold tabular-nums">
                          {money(remaining)}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${percent > 35 ? "bg-amber-400" : "bg-emerald-500"}`}
                              style={{ width: `${Math.min(100, percent)}%` }}
                            />
                          </div>
                          <span className="whitespace-nowrap text-sm text-muted-foreground">
                            {original > 0 ? `${percent.toFixed(1)}% rem.` : "—"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-5 text-center">
                        <p>{loan.loan_type?.term_months ?? "—"}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          terms
                        </p>
                      </td>
                      <td className="px-5 py-5">
                        <span className="rounded-full bg-muted px-2 py-1 text-sm capitalize text-muted-foreground">
                          {status(loan)}
                        </span>
                      </td>
                      <td className="px-5 py-5">
                        <Button
                          variant="outline"
                          className="h-11 rounded-lg text-sm"
                          aria-label={`Review restructuring for ${name}`}
                          onClick={() => openReview(loan)}
                        >
                          <RotateCcw className="size-3" />
                          Restructure
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
              {!isLoading && !isError && !visible.length && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-12 text-center text-muted-foreground"
                  >
                    No loans match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-slate-50/60 px-4 py-3 dark:bg-slate-900/40">
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <p>
              Showing{" "}
              <span className="font-medium text-foreground">
                {sorted.length ? start + 1 : 0}–
                {Math.min(start + pageSize, sorted.length)}
              </span>{" "}
              of {sorted.length} candidates
            </p>
            <label className="flex items-center gap-2">
              Rows per page
              <select
                className="h-11 rounded-lg border bg-background px-2 text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="h-11 text-sm"
              disabled={currentPage === 1 || isFetching}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft className="size-3" />
              Previous
            </Button>
            {Array.from(
              { length: Math.min(3, totalPages) },
              (_, i) =>
                Math.max(1, Math.min(currentPage - 1, totalPages - 2)) + i,
            ).map((number) => (
              <Button
                key={number}
                variant={number === currentPage ? "default" : "outline"}
                aria-current={number === currentPage ? "page" : undefined}
                className="size-11 rounded-lg text-sm"
                aria-label={`Go to page ${number}`}
                disabled={isFetching || isError}
                onClick={() => setPage(number)}
              >
                {number}
              </Button>
            ))}
            <Button
              variant="outline"
              className="h-11 text-sm"
              disabled={currentPage === totalPages || isFetching}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
              <ChevronRight className="size-3" />
            </Button>
          </div>
        </div>
      </section>
      <ScheduleReview
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        loan={selectedLoan}
        onContinue={() => {
          setDetailsOpen(false);
          setConfirmOpen(true);
        }}
      />
      <LoanSummary
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        loan={selectedLoan}
        onBack={() => setDetailsOpen(true)}
      />
    </div>
  );
}
