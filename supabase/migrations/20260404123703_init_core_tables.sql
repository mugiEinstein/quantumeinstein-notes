create table if not exists public.lab_runs (
	id bigint generated always as identity primary key,
	created_at timestamptz not null default now(),
	cell_id text not null,
	language text not null,
	engine text not null check (engine in ('session', 'remote')),
	exit_code integer,
	runtime_sec double precision,
	memory_bytes bigint,
	output_preview text
);

create index if not exists idx_lab_runs_created_at on public.lab_runs (created_at desc);
create index if not exists idx_lab_runs_language on public.lab_runs (language);

create table if not exists public.content_reactions (
	id bigint generated always as identity primary key,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	target_type text not null check (target_type in ('notes', 'blog', 'research')),
	target_slug text not null,
	likes integer not null default 0 check (likes >= 0),
	unique (target_type, target_slug)
);

create index if not exists idx_content_reactions_target on public.content_reactions (target_type, target_slug);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

drop trigger if exists trg_content_reactions_updated_at on public.content_reactions;

create trigger trg_content_reactions_updated_at
before update on public.content_reactions
for each row
execute function public.set_updated_at();

