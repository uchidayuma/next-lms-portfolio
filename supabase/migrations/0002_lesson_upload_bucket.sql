-- Bucket for staging lesson video uploads before Bunny transfer
insert into storage.buckets (id, name, public)
values ('lesson-uploads', 'lesson-uploads', false)
on conflict (id) do nothing;
