-- Run once in the Supabase SQL Editor after setting the Edge Function secrets.
-- Store a random 32+ character value as CHECK_INCOMPLETE_CRON_SECRET in Edge Function Secrets,
-- then store the SAME value in Vault under the name check_incomplete_cron_secret.
-- Also store the function URL in Vault as check_incomplete_function_url.
-- Example:
-- select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co/functions/v1/check-incomplete-work', 'check_incomplete_function_url');
-- select vault.create_secret('YOUR_RANDOM_CRON_SECRET', 'check_incomplete_cron_secret');

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

select cron.unschedule(jobid)
from cron.job
where jobname = 'celik-ticaret-incomplete-work-check';

select cron.schedule(
  'celik-ticaret-incomplete-work-check',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'check_incomplete_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'check_incomplete_cron_secret')
    ),
    body := jsonb_build_object('trigger', 'cron', 'at', now()),
    timeout_milliseconds := 10000
  );
  $$
);
