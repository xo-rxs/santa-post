-- 산타 우편 첫 스키마.
-- 결정 근거는 docs/01-brief.md 결정 표 (2026-12-13).

-- 카카오 계정. 카카오에서는 회원번호만 받는다 (닉네임 등 동의 항목 없음).
create table users (
    id         bigint generated always as identity primary key,
    kakao_id   bigint      not null unique,
    created_at timestamptz not null default now()
);

-- 편지함. 계정 하나에 하나.
create table mailboxes (
    id         bigint generated always as identity primary key,
    user_id    bigint      not null unique references users (id),
    -- 링크 /to/<code>에 쓰는 무작위 코드
    code       varchar(8)  not null unique,
    -- 랜딩에서 입력한 닉네임. 겹쳐도 된다.
    nickname   varchar(12) not null,
    created_at timestamptz not null default now()
);

create table letters (
    id           bigint generated always as identity primary key,
    -- 보낸 사람이 접수증을 다시 볼 때 쓰는 추측 불가능한 번호
    receipt_id   uuid        not null unique,
    mailbox_id   bigint      not null references mailboxes (id),
    anonymous    boolean     not null,
    -- 닉네임으로 보낸 편지의 이름이자 추리 정답. 익명이면 null.
    sender_name  varchar(12),
    hint1        varchar(20) not null,
    hint2        varchar(20) not null,
    hint3        varchar(20) not null,
    -- jingle | silent | joy | wish | custom
    music_song   varchar(10) not null,
    -- 직접 만든 멜로디. MIDI 음을 쉼표로 이은 문자열 (최대 16음)
    music_melody varchar(80) not null,
    -- 획 데이터 JSON (Stroke[]). 서버는 검증만 하고 안을 들여다보지 않는다.
    strokes      text        not null,
    -- none(익명이라 추리 없음) | guessing | revealed | secret
    guess_status varchar(10) not null,
    guess_tries  integer     not null default 0,
    created_at   timestamptz not null default now(),
    constraint letters_sender_name_matches_anonymous check (anonymous = (sender_name is null)),
    constraint letters_guess_status_valid check (guess_status in ('none', 'guessing', 'revealed', 'secret')),
    constraint letters_guess_tries_valid check (guess_tries between 0 and 3)
);

create index letters_mailbox_id_idx on letters (mailbox_id, id);
