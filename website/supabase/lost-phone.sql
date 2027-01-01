-- Only if the phone AND the saved setup key are both gone.
-- Run in Supabase > SQL Editor, with the person's own address. It removes the second step and ends their sign-ins.
-- The sealed records are not touched. They still open only with the passphrase or the recovery key.
delete from auth.mfa_factors where user_id = (select id from auth.users where email = lower('PUT-THE-EMAIL-HERE'));
delete from auth.sessions where user_id = (select id from auth.users where email = lower('PUT-THE-EMAIL-HERE'));
