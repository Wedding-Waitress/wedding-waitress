-- Widen only the code character set; preserve records, uniqueness and eligibility.
BEGIN;
ALTER TABLE public.promotion_campaigns DROP CONSTRAINT promotion_campaigns_code_check;
ALTER TABLE public.promotion_campaigns ADD CONSTRAINT promotion_campaigns_code_check
 CHECK (code=upper(btrim(code)) AND code ~ '^[A-Z0-9][A-Z0-9 &%_-]{0,63}$');
COMMIT;
