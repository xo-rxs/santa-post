-- 썰매가 나는 시간을 2~5분으로 바꾼다 (2026-12-14 결정. 앞서는 1~5분이었다).
-- 도착이 2분 미만으로 정해져 있던 편지함만 2~5분 사이로 다시 정하고, 나머지는 그대로 둔다.
update mailboxes
   set arrival_offset_seconds = 120 + floor(random() * 181)::integer
 where arrival_offset_seconds < 120;

alter table mailboxes
    drop constraint mailboxes_arrival_offset_range,
    add constraint mailboxes_arrival_offset_range check (arrival_offset_seconds between 120 and 300);
