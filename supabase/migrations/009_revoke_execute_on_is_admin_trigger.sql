-- Samarthya: Revoke direct RPC execution on the is_admin trigger function
-- Migration 009: The function only needs to fire as a BEFORE UPDATE trigger,
-- not be callable via /rest/v1/rpc by anon/authenticated/public.
revoke execute on function public.prevent_non_admin_is_admin_write() from anon, authenticated, public;
