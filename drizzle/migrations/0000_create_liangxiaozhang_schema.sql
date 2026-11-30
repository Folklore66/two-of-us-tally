CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Ledgers table
CREATE TABLE public.ledgers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '两小账',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ledgers TO authenticated;
GRANT ALL ON public.ledgers TO service_role;
ALTER TABLE public.ledgers ENABLE ROW LEVEL SECURITY;

-- 2. Ledger members table (max 2 members enforced by color_slot in (1, 2) + unique(ledger_id, color_slot) + transactional RPC)
CREATE TABLE public.ledger_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_id uuid NOT NULL REFERENCES public.ledgers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  nickname text NOT NULL CHECK (char_length(trim(nickname)) BETWEEN 1 AND 20),
  color_slot smallint NOT NULL CHECK (color_slot IN (1, 2)),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ledger_id, user_id),
  UNIQUE (ledger_id, color_slot)
);

CREATE INDEX ledger_members_user_ledger_idx ON public.ledger_members (user_id, ledger_id);
CREATE INDEX ledger_members_ledger_idx ON public.ledger_members (ledger_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ledger_members TO authenticated;
GRANT ALL ON public.ledger_members TO service_role;
ALTER TABLE public.ledger_members ENABLE ROW LEVEL SECURITY;

-- 3. Ledger invites table (high-entropy one-time invite tokens)
CREATE TABLE public.ledger_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_id uuid NOT NULL REFERENCES public.ledgers(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  used_by uuid,
  used_at timestamptz
);

CREATE INDEX ledger_invites_ledger_idx ON public.ledger_invites (ledger_id);

GRANT SELECT ON public.ledger_invites TO authenticated;
GRANT ALL ON public.ledger_invites TO service_role;
ALTER TABLE public.ledger_invites ENABLE ROW LEVEL SECURITY;

-- 4. Expenses table (amount stored in integer cents)
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_id uuid NOT NULL REFERENCES public.ledgers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 60),
  amount_cents integer NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000000),
  category text NOT NULL CHECK (char_length(trim(category)) BETWEEN 1 AND 20),
  expense_date date NOT NULL,
  expense_time text NOT NULL CHECK (expense_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  sticker text,
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX expenses_ledger_date_time_idx ON public.expenses (ledger_id, expense_date, expense_time);
CREATE INDEX expenses_user_idx ON public.expenses (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- 5. Daily reviews table (per-person editable note, mutually visible to ledger members)
CREATE TABLE public.daily_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_id uuid NOT NULL REFERENCES public.ledgers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  review_date date NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 2000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ledger_id, user_id, review_date)
);

CREATE INDEX daily_reviews_ledger_date_idx ON public.daily_reviews (ledger_id, review_date);
CREATE INDEX daily_reviews_user_idx ON public.daily_reviews (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_reviews TO authenticated;
GRANT ALL ON public.daily_reviews TO service_role;
ALTER TABLE public.daily_reviews ENABLE ROW LEVEL SECURITY;

-- Helper function to avoid recursive RLS on ledger_members
CREATE OR REPLACE FUNCTION public.user_ledger_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ledger_id
  FROM public.ledger_members
  WHERE user_id = (SELECT auth.uid())
$$;

REVOKE EXECUTE ON FUNCTION public.user_ledger_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_ledger_ids() TO authenticated, service_role;

-- RLS Policies: ledgers
CREATE POLICY "Members can view their ledgers"
ON public.ledgers
FOR SELECT
TO authenticated
USING (id IN (SELECT public.user_ledger_ids()));

CREATE POLICY "Members can update their ledger name"
ON public.ledgers
FOR UPDATE
TO authenticated
USING (id IN (SELECT public.user_ledger_ids()))
WITH CHECK (id IN (SELECT public.user_ledger_ids()));

-- RLS Policies: ledger_members
CREATE POLICY "Members can view fellow ledger members"
ON public.ledger_members
FOR SELECT
TO authenticated
USING (ledger_id IN (SELECT public.user_ledger_ids()));

CREATE POLICY "Members can update their own nickname"
ON public.ledger_members
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- RLS Policies: ledger_invites
CREATE POLICY "Members can view invites for their ledger"
ON public.ledger_invites
FOR SELECT
TO authenticated
USING (ledger_id IN (SELECT public.user_ledger_ids()));

-- RLS Policies: expenses
CREATE POLICY "Members can view ledger expenses"
ON public.expenses
FOR SELECT
TO authenticated
USING (ledger_id IN (SELECT public.user_ledger_ids()));

CREATE POLICY "Members can create their own expenses"
ON public.expenses
FOR INSERT
TO authenticated
WITH CHECK (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

CREATE POLICY "Creators can update their own expenses"
ON public.expenses
FOR UPDATE
TO authenticated
USING (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
)
WITH CHECK (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

CREATE POLICY "Creators can delete their own expenses"
ON public.expenses
FOR DELETE
TO authenticated
USING (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

-- RLS Policies: daily_reviews
CREATE POLICY "Members can view ledger daily reviews"
ON public.daily_reviews
FOR SELECT
TO authenticated
USING (ledger_id IN (SELECT public.user_ledger_ids()));

CREATE POLICY "Members can insert their own daily review"
ON public.daily_reviews
FOR INSERT
TO authenticated
WITH CHECK (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

CREATE POLICY "Members can update their own daily review"
ON public.daily_reviews
FOR UPDATE
TO authenticated
USING (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
)
WITH CHECK (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

CREATE POLICY "Members can delete their own daily review"
ON public.daily_reviews
FOR DELETE
TO authenticated
USING (
  ledger_id IN (SELECT public.user_ledger_ids())
  AND user_id = (SELECT auth.uid())
);

-- Storage RLS Policies for private bucket 'expense-photos'
-- Object path format: <ledger_id>/<user_id>/<filename>
CREATE POLICY "Ledger members can read expense photos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'expense-photos'
  AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  AND ((storage.foldername(name))[1])::uuid IN (SELECT public.user_ledger_ids())
);

CREATE POLICY "Ledger members can upload their own expense photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'expense-photos'
  AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  AND ((storage.foldername(name))[1])::uuid IN (SELECT public.user_ledger_ids())
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
);

CREATE POLICY "Ledger members can delete their own expense photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'expense-photos'
  AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  AND ((storage.foldername(name))[1])::uuid IN (SELECT public.user_ledger_ids())
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
);

-- Transactional RPC 1: Create ledger + first member + high-entropy one-time invite
CREATE OR REPLACE FUNCTION public.create_ledger_with_invite(
  p_nickname text,
  p_ledger_name text DEFAULT '两小账'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_nick text := trim(coalesce(p_nickname, ''));
  v_name text := trim(coalesce(p_ledger_name, '两小账'));
  v_ledger_id uuid;
  v_token text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF char_length(v_nick) < 1 OR char_length(v_nick) > 20 THEN
    RAISE EXCEPTION 'INVALID_NICKNAME';
  END IF;

  IF char_length(v_name) < 1 THEN
    v_name := '两小账';
  END IF;

  INSERT INTO public.ledgers (name, created_by)
  VALUES (v_name, v_uid)
  RETURNING id INTO v_ledger_id;

  INSERT INTO public.ledger_members (ledger_id, user_id, nickname, color_slot)
  VALUES (v_ledger_id, v_uid, v_nick, 1);

  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  INSERT INTO public.ledger_invites (ledger_id, token, created_by)
  VALUES (v_ledger_id, v_token, v_uid);

  RETURN jsonb_build_object(
    'ledger_id', v_ledger_id,
    'invite_token', v_token
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_ledger_with_invite(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_ledger_with_invite(text, text) TO authenticated, service_role;

-- Transactional RPC 2: Join ledger by one-time invite (concurrency-safe, max 2 members)
CREATE OR REPLACE FUNCTION public.join_ledger_by_invite(
  p_token text,
  p_nickname text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_nick text := trim(coalesce(p_nickname, ''));
  v_clean_token text := trim(coalesce(p_token, ''));
  v_invite record;
  v_member_count integer;
  v_already boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF char_length(v_nick) < 1 OR char_length(v_nick) > 20 THEN
    RAISE EXCEPTION 'INVALID_NICKNAME';
  END IF;

  IF char_length(v_clean_token) < 16 THEN
    RAISE EXCEPTION 'INVITE_NOT_FOUND';
  END IF;

  SELECT *
  INTO v_invite
  FROM public.ledger_invites
  WHERE token = v_clean_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVITE_NOT_FOUND';
  END IF;

  -- Lock parent ledger row to serialize concurrent joins
  PERFORM 1 FROM public.ledgers WHERE id = v_invite.ledger_id FOR UPDATE;

  SELECT EXISTS (
    SELECT 1 FROM public.ledger_members
    WHERE ledger_id = v_invite.ledger_id AND user_id = v_uid
  ) INTO v_already;

  IF v_already THEN
    RETURN jsonb_build_object(
      'ledger_id', v_invite.ledger_id,
      'already_member', true
    );
  END IF;

  IF v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'INVITE_ALREADY_USED';
  END IF;

  IF v_invite.expires_at < now() THEN
    RAISE EXCEPTION 'INVITE_EXPIRED';
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.ledger_members
  WHERE ledger_id = v_invite.ledger_id;

  IF v_member_count >= 2 THEN
    RAISE EXCEPTION 'LEDGER_FULL';
  END IF;

  INSERT INTO public.ledger_members (ledger_id, user_id, nickname, color_slot)
  VALUES (v_invite.ledger_id, v_uid, v_nick, 2);

  UPDATE public.ledger_invites
  SET used_by = v_uid, used_at = now()
  WHERE id = v_invite.id;

  RETURN jsonb_build_object(
    'ledger_id', v_invite.ledger_id,
    'already_member', false
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.join_ledger_by_invite(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_ledger_by_invite(text, text) TO authenticated, service_role;

-- Transactional RPC 3: Regenerate one-time invite if ledger has < 2 members
CREATE OR REPLACE FUNCTION public.regenerate_ledger_invite(p_ledger_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_member boolean;
  v_member_count integer;
  v_token text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  PERFORM 1 FROM public.ledgers WHERE id = p_ledger_id FOR UPDATE;

  SELECT EXISTS (
    SELECT 1 FROM public.ledger_members
    WHERE ledger_id = p_ledger_id AND user_id = v_uid
  ) INTO v_is_member;

  IF NOT v_is_member THEN
    RAISE EXCEPTION 'NOT_A_MEMBER';
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.ledger_members
  WHERE ledger_id = p_ledger_id;

  IF v_member_count >= 2 THEN
    RAISE EXCEPTION 'LEDGER_FULL';
  END IF;

  UPDATE public.ledger_invites
  SET expires_at = now()
  WHERE ledger_id = p_ledger_id AND used_at IS NULL AND expires_at > now();

  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  INSERT INTO public.ledger_invites (ledger_id, token, created_by)
  VALUES (p_ledger_id, v_token, v_uid);

  RETURN v_token;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.regenerate_ledger_invite(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.regenerate_ledger_invite(uuid) TO authenticated, service_role;

-- Enable realtime for cross-device live sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ledger_members;
