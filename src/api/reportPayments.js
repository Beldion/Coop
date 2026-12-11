// The RPC's pagination total can disagree with its payment categories. Read
// through the actual rows so the report and CSV share one complete result set.
export async function fetchReportPayments(client, filters, signal) {
  const payments = [];
  const seen = new Set();
  for (let page = 1; ; page += 1) {
    const { data, error } = await client
      .rpc("get_filtered_loan_payments", {
        p_search_text: filters.search || null,
        p_start_date: filters.startDate || null,
        p_end_date: filters.endDate || null,
        p_payment_filter: filters.paymentFilter,
        p_page_number: page,
        p_page_size: 100,
      })
      .abortSignal(signal);
    if (error) throw error;
    const batch = data?.payments ?? [];
    if (!batch.length) return payments;
    for (const payment of batch) {
      if (seen.has(payment.id)) {
        throw new Error("Payments changed while loading. Please try again.");
      }
      seen.add(payment.id);
      payments.push(payment);
    }
  }
}

export function reportPaymentsKey(filters) {
  return ["reports", "payments", filters];
}
