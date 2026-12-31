alter table public.memories
  add column image_position_x smallint not null default 50
    check (image_position_x between 0 and 100),
  add column image_position_y smallint not null default 50
    check (image_position_y between 0 and 100);
