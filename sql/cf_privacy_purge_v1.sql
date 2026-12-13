-- coverfo 🔒 탈퇴하면 게시판 글 · 사진도 함께 지우기 — v700 (2026-12-13)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--
-- 왜 필요한가
--   개인정보 처리방침에 "입력한 글: 이용자가 지우거나 탈퇴할 때까지"라고 적혀 있는데,
--   아래 게시판 표들은 계정(auth.users)과 이어져 있지 않아서 탈퇴해도 글 · 닉네임이 남아 있었습니다.
--     · cf_ticket_comments (+ likes · reports) — 🎟️ 티켓팅 · 덕질 · 🌐 World Task · World Shop · World Learn 친구 찾기 등 모든 게시판 글 · 댓글
--     · cf_wbattle (+ votes · reports) — 🏆 World Battle
--     · cf_trip_* — 누리트립 글 · 댓글 · 좋아요 · 저장 · 신고 · 차단 · 팔로우 · 지도 · 계획, 게시판 닉네임(cf_trip_profile)
--
-- 하는 일
--   1) cf_purge_user(사용자 id) 함수: 그 사람의 글 · 댓글 · 좋아요 · 투표 · 신고 · 닉네임을 지우고,
--      남의 글에 눌렀던 ♥ · 투표 · 저장 숫자는 1씩 줄여서 맞춥니다.
--   2) 계정이 지워질 때(auth.users 삭제 = 설정 → 계정 탈퇴) 자동으로 1)을 실행합니다.
--      여기서 오류가 나도 탈퇴(계정 삭제)는 막지 않습니다.
--   3) 이미 탈퇴한 사람의 남은 글도 지금 한 번 지웁니다 (맨 아래).
--   4) 사진 파일: 지울 사진을 cf_media_trash 표에 적어 두면, 게시판 · 누리트립 화면이 열릴 때 서버(functions/api/ticket.js 의
--      sweepMediaTrash)가 R2 에서 자동으로 지웁니다 — 그 사람이 올린 사진 전부(tk/<id>/ · trip/<id>/) + 그 사람 글에 남이 단 댓글 사진.
--      이메일로 요청받아 손으로 지울 일이 없습니다.
--   5) 📷 Lens(cf_lens) 결과에서 그 사람이 만들었다는 기록(user_id · video_user)을 지웁니다.
--   · 없는 표는 건너뜁니다. 결제 · 크레딧 표(cf_credits · cf_orders · cf_refunds 등)는 건드리지 않습니다.

-- 지울 사진 목록 (서버만 읽고 씀 · RLS 켜고 정책 없음 = 브라우저에서 못 건드림)
create table if not exists public.cf_media_trash (
  item       text primary key,          -- 'prefix:tk/<id>/' · 'prefix:trip/<id>/' · 'key:tk/<id>/<파일>'
  created_at timestamptz not null default now()
);
alter table public.cf_media_trash enable row level security;

create or replace function public.cf_purge_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then return; end if;

  /* ── 그 사람이 올린 사진 파일 전부 (게시판 tk/<id>/ · 누리트립 trip/<id>/) ── */
  insert into public.cf_media_trash(item) values ('prefix:tk/' || p_user::text || '/'), ('prefix:trip/' || p_user::text || '/')
    on conflict (item) do nothing;

  /* ── 게시판 (cf_ticket_*) ── */
  begin
    update public.cf_ticket_comments c set likes = greatest(0, c.likes - 1)
      where c.id in (select l.comment_id from public.cf_ticket_likes l where l.user_id = p_user) and c.user_id <> p_user;
    update public.cf_ticket_comments c set reports = greatest(0, c.reports - 1)
      where c.id in (select r.comment_id from public.cf_ticket_reports r where r.user_id = p_user) and c.user_id <> p_user;
    delete from public.cf_ticket_likes where user_id = p_user;
    delete from public.cf_ticket_reports where user_id = p_user;
    begin
      -- 그 사람 글에 남이 단 댓글의 사진도 지울 목록에
      insert into public.cf_media_trash(item)
        select 'key:' || substr(m, 8)
        from public.cf_ticket_comments c, jsonb_array_elements_text(case when jsonb_typeof(c.media) = 'array' then c.media else '[]'::jsonb end) m
        where c.parent_id in (select id from public.cf_ticket_comments where user_id = p_user and parent_id is null)
          and c.user_id <> p_user and m like '/media/tk/%'
        on conflict (item) do nothing;
    exception when undefined_column then null; when others then raise warning 'media list: %', sqlerrm;
    end;
    begin
      -- 그 사람이 쓴 글에 달린 다른 사람의 댓글 · 답글도 함께 (글이 없어지면 볼 곳이 없음)
      delete from public.cf_ticket_comments
        where parent_id in (select id from public.cf_ticket_comments where user_id = p_user and parent_id is null);
    exception when undefined_column then null;
    end;
    delete from public.cf_ticket_comments where user_id = p_user;
  exception when undefined_table then null;
  end;

  /* ── 🏆 World Battle (cf_wbattle_*) ── */
  begin
    update public.cf_wbattle b set va = greatest(0, b.va - 1)
      where b.id in (select v.battle_id from public.cf_wbattle_votes v where v.user_id = p_user and v.side = 'a') and b.user_id <> p_user;
    update public.cf_wbattle b set vb = greatest(0, b.vb - 1)
      where b.id in (select v.battle_id from public.cf_wbattle_votes v where v.user_id = p_user and v.side = 'b') and b.user_id <> p_user;
    update public.cf_wbattle b set reports = greatest(0, b.reports - 1)
      where b.id in (select r.battle_id from public.cf_wbattle_reports r where r.user_id = p_user) and b.user_id <> p_user;
    delete from public.cf_wbattle_votes where user_id = p_user;
    delete from public.cf_wbattle_reports where user_id = p_user;
    delete from public.cf_wbattle where user_id = p_user;
  exception when undefined_table then null;
  end;

  /* ── 누리트립 (cf_trip_*) · 게시판 닉네임 ── */
  begin
    update public.cf_trip_posts p set likes = greatest(0, p.likes - 1)
      where p.id in (select l.post_id from public.cf_trip_likes l where l.user_id = p_user) and p.user_id <> p_user;
    update public.cf_trip_posts p set saves = greatest(0, p.saves - 1)
      where p.id in (select s.post_id from public.cf_trip_saves s where s.user_id = p_user) and p.user_id <> p_user;
    update public.cf_trip_posts p set comments = greatest(0, p.comments - x.n)
      from (select post_id, count(*)::int n from public.cf_trip_comments where user_id = p_user group by post_id) x
      where p.id = x.post_id and p.user_id <> p_user;
    delete from public.cf_trip_likes where user_id = p_user;
    delete from public.cf_trip_saves where user_id = p_user;
    delete from public.cf_trip_reports where user_id = p_user;
    delete from public.cf_trip_comments where user_id = p_user;
    delete from public.cf_trip_blocks where user_id = p_user or blocked = p_user;
    delete from public.cf_trip_posts where user_id = p_user;   -- 그 글의 댓글 · 좋아요 · 저장 · 길안내 숫자는 표 규칙(on delete cascade)으로 함께
  exception when undefined_table then null;
  end;
  begin delete from public.cf_trip_follows where user_id = p_user or target = p_user; exception when undefined_table then null; end;
  begin delete from public.cf_trip_maps where user_id = p_user; exception when undefined_table then null; end;
  begin delete from public.cf_trip_plans where user_id = p_user; exception when undefined_table then null; end;
  begin delete from public.cf_trip_profile where user_id = p_user; exception when undefined_table then null; end;

  /* ── 📷 Lens(LifeMovie · WorkTok) 결과: 같은 사진을 올린 다른 사람도 함께 보는 결과라 줄은 남기고, 누가 만들었는지만 지움
        (결과 · 사진 · 영상은 처음 만든 날부터 90일 뒤 서버가 자동 삭제 — functions/api/ticket.js sweepLens) ── */
  begin update public.cf_lens set user_id = null where user_id = p_user; exception when undefined_table or undefined_column then null; end;
  begin update public.cf_lens set video_user = null where video_user = p_user; exception when undefined_table or undefined_column then null; end;
end;
$$;

revoke all on function public.cf_purge_user(uuid) from public, anon, authenticated;

-- 계정이 지워지면(탈퇴) 자동 실행 — 오류가 나도 탈퇴는 막지 않음
create or replace function public.cf_on_user_deleted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform public.cf_purge_user(old.id);
  exception when others then
    raise warning 'cf_purge_user failed for %: %', old.id, sqlerrm;
  end;
  return old;
end;
$$;

drop trigger if exists cf_purge_on_user_delete on auth.users;
create trigger cf_purge_on_user_delete
  after delete on auth.users
  for each row execute function public.cf_on_user_deleted();

-- 이미 탈퇴한 사람(계정은 없는데 글만 남은 경우)의 글을 지금 한 번 지우기
do $$
declare u uuid;
begin
  for u in
    select distinct x.user_id from (
      select user_id from public.cf_ticket_comments
      union select user_id from public.cf_ticket_likes
      union select user_id from public.cf_ticket_reports
    ) x where not exists (select 1 from auth.users a where a.id = x.user_id)
  loop perform public.cf_purge_user(u); end loop;
exception when undefined_table then null;
end $$;

do $$
declare u uuid;
begin
  for u in
    select distinct x.user_id from (
      select user_id from public.cf_wbattle
      union select user_id from public.cf_wbattle_votes
      union select user_id from public.cf_wbattle_reports
    ) x where not exists (select 1 from auth.users a where a.id = x.user_id)
  loop perform public.cf_purge_user(u); end loop;
exception when undefined_table then null;
end $$;

do $$
declare u uuid;
begin
  for u in
    select distinct x.user_id from (
      select user_id from public.cf_trip_profile
      union select user_id from public.cf_trip_posts
      union select user_id from public.cf_trip_comments
      union select user_id from public.cf_trip_likes
      union select user_id from public.cf_trip_saves
    ) x where not exists (select 1 from auth.users a where a.id = x.user_id)
  loop perform public.cf_purge_user(u); end loop;
exception when undefined_table then null;
end $$;
