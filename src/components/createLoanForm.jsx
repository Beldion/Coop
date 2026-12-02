import { ArrowRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { money, exportToCSV } from "@/lib/utils";

export default function CreateLoanForm({ data, onChange, setData, dates, today, onSubmit, onConfirm, onCancel, pending }) {
  const principal = Number(data.loan_amount) || 0;
  const rate = Number(data.interest_rate) || 0;
  const interest = data.loan_type === "Associate" ? 0 : principal * rate / 100;
  const fee = principal * (Number(data.service_fee) || 0) / 100;
  const total = principal + interest;
  const terms = Math.max(0, Number(data.term_months) || 0);
  const schedule = data.loan_type === "Special" ? data.special_dates || [] : Array.isArray(dates) ? dates : [];
  const updateDate = (index, field, value) => setData((previous) => ({ ...previous, special_dates: previous.special_dates.map((item, i) => i === index ? { ...item, [field]: value } : item) }));
  return <>
    <DialogHeader className="shrink-0 border-b border-slate-100 px-5 py-5 pr-16 text-left sm:px-6 dark:border-slate-800">
      <DialogTitle className="text-xl font-semibold tracking-tight">Create Loan</DialogTitle>
      <DialogDescription className="text-sm leading-relaxed">Fill in loan parameters, terms, and configure the repayment schedule.</DialogDescription>
    </DialogHeader>
    <form id="loan-type-form" onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-background [&_input]:text-base [&_input]:caret-primary sm:[&_input]:text-sm [&_label]:text-sm [&_label]:font-medium">
          <div className="space-y-2"><Label htmlFor="loan-type">Loan Type</Label><Select value={data.loan_type} onValueChange={(value) => onChange("loan_type", value)}><SelectTrigger id="loan-type" name="loan_type" className="h-11 data-[size=default]:h-11 w-full rounded-lg bg-background text-base sm:text-sm"><SelectValue placeholder="Select loan type" /></SelectTrigger><SelectContent><SelectItem value="Member">Member</SelectItem><SelectItem value="Associate">Associate</SelectItem><SelectItem value="Special">Special</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="loan-name">Loan Name</Label><Input id="loan-name" name="loan_name" required placeholder="Enter package name" value={data.loan_name} onChange={(event) => onChange("loan_name", event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="loan-amount">Loan Amount (PHP)</Label><Input id="loan-amount" name="loan_amount" type="number" min="0" step="0.01" required placeholder="0.00" value={data.loan_amount} onChange={(event) => onChange("loan_amount", event.target.value)} /><div className="flex flex-wrap gap-1">{[20000, 50000, 100000].map((amount) => <button key={amount} type="button" aria-pressed={principal === amount} onClick={() => onChange("loan_amount", String(amount))} className={`min-h-11 rounded-lg border px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${principal === amount ? "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "border-transparent bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"}`}>{money(amount).replace(".00", "")}</button>)}</div></div>
          <div className="space-y-2"><Label htmlFor="loan-interest">Interest (%)</Label><Input id="loan-interest" name="interest_rate" type="number" min="0" step="0.01" required value={data.interest_rate} onChange={(event) => onChange("interest_rate", event.target.value)} /><p className="text-sm text-muted-foreground">Yields {money(interest)} total interest</p></div>
          <div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="loan-term">Term (cycles/months)</Label><span className="text-sm text-emerald-700 dark:text-emerald-400">{terms} installments</span></div><Input id="loan-term" name="term_months" type="number" min="1" step="1" required value={data.term_months} onChange={(event) => onChange("term_months", event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="loan-fee">Service Fee (%)</Label><Input id="loan-fee" name="service_fee" type="number" min="0" required value={data.service_fee} onChange={(event) => onChange("service_fee", event.target.value)} /><p className="text-sm text-muted-foreground">{money(fee)} upfront deduction from disbursement</p></div>
        </div>
        <section aria-label="Loan computation preview" className="rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"><div><h3 className="text-sm font-semibold text-muted-foreground">Total payable</h3><p className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground tabular-nums">{money(total)}</p></div><div className="min-w-0 sm:text-right"><p className="text-sm text-muted-foreground">Installment / term</p><p className="text-sm font-semibold tabular-nums">{terms ? money(total / terms) : "—"}</p></div></div>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{[["Principal", money(principal)], [`Interest (${data.loan_type === "Associate" ? 0 : rate}%)`, money(interest)], ["Net disbursed", money(principal - fee)]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold tabular-nums">{value}</dd></div>)}</dl>
        </section>
        <section><div className="mb-3 flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold">Payment Schedule</h3><span className="rounded-full bg-slate-100 px-2 py-0.5 text-sm text-muted-foreground dark:bg-slate-800">{schedule.length} Scheduled Terms</span></div><div className="divide-y divide-border">
          {schedule.map((item, index) => <div key={index} className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div className="space-y-1.5"><Label htmlFor={`date-${index}`} className="text-sm">Term {index + 1} - Payment Date</Label>{data.loan_type === "Special" ? <Input id={`date-${index}`} name={`date-${index}`} type="date" min={today} required className="h-11 min-w-0 rounded-lg bg-background text-base sm:text-sm" value={item.value} onChange={(event) => updateDate(index, "value", event.target.value)} /> : <p className="text-sm">{String(item).split(" - ")[0]}</p>}</div>
            <div className="space-y-1.5"><Label htmlFor={`amount-${index}`} className="text-sm text-muted-foreground">Amount (PHP)</Label>{data.loan_type === "Special" ? <Input id={`amount-${index}`} name={`amount-${index}`} type="number" min="0" step="any" required className="h-11 min-w-0 rounded-lg bg-background text-base sm:text-sm" value={item.amount} onChange={(event) => updateDate(index, "amount", event.target.value)} /> : <p className="break-words text-sm font-semibold tabular-nums">{String(item).split(" - ")[1]}</p>}</div>
          </div>)}{!schedule.length && <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">Enter the loan type, amount, and term to preview the schedule.</p>}
        </div></section>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t bg-muted/50 px-5 py-4 sm:px-6"><Button type="button" variant="ghost" className="h-11 px-0 text-sm text-muted-foreground" disabled={!schedule.length} onClick={() => exportToCSV(schedule.map((item, index) => ({ term: index + 1, date: data.loan_type === "Special" ? item.value : String(item).split(" - ")[0], amount: data.loan_type === "Special" ? item.amount : String(item).split(" - ")[1]?.trim() })), "loan-preview.csv")}><Download className="size-3" />Export Preview</Button><div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row"><Button type="button" variant="outline" className="h-11 rounded-lg" disabled={pending} onClick={onCancel}>Cancel</Button><Button type="button" className="h-11 rounded-lg bg-emerald-700 px-5 text-white hover:bg-emerald-800" disabled={pending} onClick={(event) => { if (event.currentTarget.form?.reportValidity()) onConfirm(); }}>{pending ? "Creating…" : "Create Loan"}<ArrowRight className="size-4" /></Button></div></div>
    </form>
  </>;
}
