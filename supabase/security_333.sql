-- הדברה 360 — גרסה 333. להריץ פעם אחת: Supabase → SQL Editor → New query → להדביק → Run
-- לא מוחק ולא משנה שום נתון. אפשר להריץ שוב בלי נזק.

-- 1) דיווחי תשלום של לקוחות: רק משתמשי המערכת קוראים ומעדכנים (עד היום: כל מי שפתח חשבון).
--    הלקוח ממשיך לשלוח דיווח מדף התשלום כרגיל.
drop policy if exists pay_reports_staff_read on public.pay_reports;
create policy pay_reports_staff_read on public.pay_reports
  for select to authenticated using (public.is_crm_user());
drop policy if exists pay_reports_staff_update on public.pay_reports;
create policy pay_reports_staff_update on public.pay_reports
  for update to authenticated using (public.is_crm_user()) with check (public.is_crm_user());

-- 2) מספור חשבוניות: לכל בקשה מזהה. אותה בקשה פעמיים = אותו מספר, ולכן אין חור כשהקליטה נופלת באמצע.
create table if not exists public.doc_seq_requests (
  req_id     text primary key,
  doc_type   text not null,
  seq        integer not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
alter table public.doc_seq_requests enable row level security;
drop policy if exists doc_seq_requests_read on public.doc_seq_requests;
create policy doc_seq_requests_read on public.doc_seq_requests for select to authenticated using (public.is_crm_user());
revoke all on public.doc_seq_requests from anon, authenticated;
grant select on public.doc_seq_requests to authenticated;

create or replace function public.next_doc_seq_once(p_type text, p_min integer, p_req text)
returns integer
language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  if not public.is_crm_user() then raise exception 'not allowed'; end if;
  if coalesce(length(p_req),0) < 8 then raise exception 'bad request id'; end if;
  perform pg_advisory_xact_lock(hashtext('h360:' || p_req));
  select seq into v from public.doc_seq_requests where req_id = p_req and doc_type = p_type;
  if found then return v; end if;
  v := public.next_doc_seq(p_type, p_min);
  insert into public.doc_seq_requests(req_id, doc_type, seq) values (p_req, p_type, v);
  return v;
end $$;
revoke all on function public.next_doc_seq_once(text, integer, text) from public, anon;
grant execute on function public.next_doc_seq_once(text, integer, text) to authenticated;

notify pgrst, 'reload schema';

-- 3) בדיקה בלבד: הרשאות שלא מוגבלות למשתמשי המערכת. לשלוח לקלוד צילום של התוצאה.
select schemaname || '.' || tablename as "טבלה", policyname as "כלל", cmd as "פעולה", roles::text as "למי",
       coalesce(qual,'') as "תנאי קריאה", coalesce(with_check,'') as "תנאי כתיבה"
from pg_policies
where schemaname in ('public','storage')
  and coalesce(qual,'') || coalesce(with_check,'') not like '%is_crm_user%'
order by 1, 2;
