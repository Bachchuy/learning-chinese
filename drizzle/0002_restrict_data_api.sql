-- All application data is accessed through server-side Drizzle.
-- No browser Data API access is needed. Supabase Auth is unaffected.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.words ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.deck_cards ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.card_states ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.review_logs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.users, public.words, public.decks, public.deck_cards, public.card_states, public.review_logs FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON SEQUENCE public.words_id_seq, public.deck_cards_id_seq, public.card_states_id_seq, public.review_logs_id_seq FROM PUBLIC, anon, authenticated;
