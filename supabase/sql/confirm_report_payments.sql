CREATE OR REPLACE FUNCTION public.confirm_report_payments(p_payments JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_updated_count INTEGER;
    v_total_count INTEGER;
BEGIN
    -- Validate authenticated user
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    -- Only admin and approver-2 are allowed
    IF NOT EXISTS (
        SELECT 1
        FROM public.users
        WHERE id = v_user_id
        AND role IN ('admin', 'approver-2')
    ) THEN
        RAISE EXCEPTION
            'Only admin and approver-2 can process CSV payments'
            USING ERRCODE = '42501';
    END IF;

    -- Validate JSON array
    IF p_payments IS NULL
       OR jsonb_typeof(p_payments) <> 'array'
    THEN
        RAISE EXCEPTION 'Invalid payments array';
    END IF;

    v_total_count := jsonb_array_length(p_payments);

    IF v_total_count = 0 THEN
        RAISE EXCEPTION 'Payments cannot be empty';
    END IF;

    -- Validate payment IDs and amounts
    IF EXISTS (
        SELECT 1
        FROM jsonb_to_recordset(p_payments)
        AS p(id UUID, amount NUMERIC)
        WHERE p.id IS NULL
           OR p.amount IS NULL
           OR p.amount <= 0
           OR p.amount >= 'Infinity'::NUMERIC
    ) THEN
        RAISE EXCEPTION 'Invalid payment ID or amount';
    END IF;

    -- Prevent duplicate payment IDs
    IF (
        SELECT COUNT(DISTINCT p.id)
        FROM jsonb_to_recordset(p_payments)
        AS p(id UUID)
    ) <> v_total_count THEN
        RAISE EXCEPTION 'Duplicate payment IDs detected';
    END IF;

    -- Update multiple loan payments
    UPDATE public.loan_payments AS lp
    SET
        payment_method = 'Bank using CSV',
        processed_by = v_user_id,
        date = NOW(),
        amount_paid = p.amount
    FROM jsonb_to_recordset(p_payments)
    AS p(id UUID, amount NUMERIC)
    WHERE lp.id = p.id;

    -- Get total updated rows
    GET DIAGNOSTICS v_updated_count = ROW_COUNT;

    -- Roll back if any payment was not updated
    IF v_updated_count <> v_total_count THEN
        RAISE EXCEPTION
            'Some payment IDs were not found or are inaccessible. Expected %, updated %.',
            v_total_count,
            v_updated_count;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'CSV payments processed successfully',
        'total_updated', v_updated_count,
        'processed_by', v_user_id,
        'processed_at', NOW()
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.confirm_report_payments(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_report_payments(JSONB) TO authenticated;
