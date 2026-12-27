-- Allow manual admin test alerts ('test_alert') to be recorded in notification_logs.
-- Safe and idempotent to re-run.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'notification_logs_alert_type_check'
      AND conrelid = 'public.notification_logs'::regclass
  ) THEN
    ALTER TABLE public.notification_logs DROP CONSTRAINT notification_logs_alert_type_check;
  END IF;
END $$;

ALTER TABLE public.notification_logs
  ADD CONSTRAINT notification_logs_alert_type_check
  CHECK (alert_type IN ('order_paid', 'order_needs_review', 'order_refunded', 'test_alert'));
