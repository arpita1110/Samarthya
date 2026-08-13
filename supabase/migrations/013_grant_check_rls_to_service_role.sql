-- Samarthya: re-grant check_rls EXECUTE to service_role
-- Migration 013: The rls-verify route calls check_rls() via the service role.
-- Migration 009's EXECUTE revoke also stripped it from service_role, breaking
-- the admin RLS check ("permission denied for function check_rls"). Re-grant to
-- service_role only; the function stays non-callable by anon/authenticated.
grant execute on function public.check_rls(text) to service_role;
