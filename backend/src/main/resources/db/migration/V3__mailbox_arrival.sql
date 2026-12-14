-- 썰매 도착 시각. 배달 시각(12월 25일 0시)에서 몇 초 뒤에 도착하는지를 편지함마다 한 번 정해 둔다 (1~5분).
alter table mailboxes add column arrival_offset_seconds integer;
update mailboxes set arrival_offset_seconds = 60 + floor(random() * 241)::integer;
alter table mailboxes
    alter column arrival_offset_seconds set not null,
    add constraint mailboxes_arrival_offset_range check (arrival_offset_seconds between 60 and 300);
