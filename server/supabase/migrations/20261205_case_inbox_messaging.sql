-- Phase 8: Integrated Case Inbox & Secure Two-Way Messaging
-- Extends existing public.report_messages (no duplicate inbox table).
-- Ciphertext remains in message_body as AES-256-GCM envelope:
--   v1:<keyId>:<iv_b64>:<auth_tag_b64>:<ciphertext_b64>

ALTER TABLE public.report_messages
  ADD COLUMN IF NOT EXISTS is_internal_note boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS sender_role text;

UPDATE public.report_messages
SET sender_role = sender_type
WHERE sender_role IS NULL;

ALTER TABLE public.report_messages
  DROP CONSTRAINT IF EXISTS report_messages_sender_type_check;

ALTER TABLE public.report_messages
  ADD CONSTRAINT report_messages_sender_type_check
  CHECK (sender_type IN ('survivor', 'responder', 'system'));

ALTER TABLE public.report_messages
  DROP CONSTRAINT IF EXISTS chk_report_messages_sender;

ALTER TABLE public.report_messages
  ADD CONSTRAINT chk_report_messages_sender CHECK (
    (sender_type = 'survivor' AND responder_id IS NULL AND is_internal_note = false)
    OR (sender_type = 'responder' AND responder_id IS NOT NULL)
    OR (sender_type = 'system' AND is_internal_note = false)
  );

CREATE INDEX IF NOT EXISTS idx_report_messages_unread_survivor
  ON public.report_messages (report_id, created_at DESC)
  WHERE sender_type = 'survivor' AND is_read = false AND is_internal_note = false;

CREATE INDEX IF NOT EXISTS idx_report_messages_internal
  ON public.report_messages (report_id, created_at ASC)
  WHERE is_internal_note = true;

COMMENT ON COLUMN public.report_messages.message_body IS
  'Application-layer AES-256-GCM envelope (v1:keyId:iv:auth_tag:ciphertext). Never store plaintext.';
COMMENT ON COLUMN public.report_messages.is_internal_note IS
  'Caseworker-only notes. Must be excluded from every survivor/zero-login endpoint.';
COMMENT ON COLUMN public.report_messages.read_at IS
  'Timestamp of first authenticated read (delivery/read receipt).';
COMMENT ON COLUMN public.report_messages.sender_role IS
  'Mirrors sender_type for API envelopes (survivor | responder | system).';

-- Anon clients still have zero SELECT/INSERT policies on report_messages (RLS already enabled).
-- Internal notes are not readable via survivor PIN APIs (application filter); RLS remains responder-only.

DROP POLICY IF EXISTS report_messages_no_anon ON public.report_messages;
CREATE POLICY report_messages_no_anon
  ON public.report_messages
  AS RESTRICTIVE
  FOR ALL
  TO anon
  USING (false)
  WITH CHECK (false);
