create table if not exists public.coco_scores (
  player uuid primary key,
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 1 and 9000000),
  stage int not null check (stage between 1 and 200),
  updated timestamptz not null default now()
);
create index if not exists coco_scores_top on public.coco_scores (score desc);
alter table public.coco_scores enable row level security;
revoke all on public.coco_scores from anon, authenticated;
grant select (name, score, stage) on public.coco_scores to anon;
drop policy if exists "everyone can read" on public.coco_scores;
create policy "everyone can read" on public.coco_scores for select to anon using (true);

create or replace function public.submit_coco(p_player uuid, p_name text, p_score int, p_stage int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_score > p_stage * 60000 then raise exception 'score not possible'; end if;
  if (select count(*) from public.coco_scores where updated > now() - interval '1 minute') > 300 then
    raise exception 'too busy';
  end if;
  insert into public.coco_scores as s (player, name, score, stage)
  values (p_player, left(trim(p_name), 12), p_score, p_stage)
  on conflict (player) do update set
    name = excluded.name,
    stage = greatest(s.stage, excluded.stage),
    score = greatest(s.score, excluded.score),
    updated = now();
end $$;
revoke all on function public.submit_coco from public, anon, authenticated;
grant execute on function public.submit_coco to anon;
