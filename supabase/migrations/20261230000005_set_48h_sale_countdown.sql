-- Start a live 48-hour countdown timer on the current Festival Offer (id = 1).
-- Can be extended, changed, or cleared anytime inside Admin -> Festival Offers.

UPDATE public.festival_offers
SET ends_at = now() + interval '48 hours',
    updated_at = now()
WHERE id = 1;
