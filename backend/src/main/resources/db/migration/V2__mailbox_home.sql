-- 받는 사람 위치. 썰매 경로를 그리는 데만 쓴다. 0.1도(약 10km) 단위로 반올림한 값만 넣는다.
alter table mailboxes
    add column home_lat double precision,
    add column home_lon double precision,
    add constraint mailboxes_home_both check ((home_lat is null) = (home_lon is null)),
    add constraint mailboxes_home_lat_range check (home_lat between -90 and 90),
    add constraint mailboxes_home_lon_range check (home_lon between -180 and 180);
