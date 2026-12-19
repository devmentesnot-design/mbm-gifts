-- ============================================================================
-- MBM GIFTS — DISCOUNT & PRICE ADJUSTMENT MIGRATION
-- ============================================================================
-- Run this script in the Supabase SQL Editor to enable persistent discounts,
-- crossed-out original prices, discount badges, and price adjustment history.
-- ============================================================================

DO $$
BEGIN
    -- ========================================================================
    -- 1. PREPARED PACKAGES — Original price & discount badge columns
    -- ========================================================================
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='prepared_packages' AND column_name='original_price') THEN
        ALTER TABLE public.prepared_packages ADD COLUMN original_price NUMERIC DEFAULT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='prepared_packages' AND column_name='original_price_usd') THEN
        ALTER TABLE public.prepared_packages ADD COLUMN original_price_usd NUMERIC DEFAULT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='prepared_packages' AND column_name='discount_label') THEN
        ALTER TABLE public.prepared_packages ADD COLUMN discount_label TEXT DEFAULT NULL;
    END IF;

    -- ========================================================================
    -- 2. CUSTOM BOX OPTIONS (SINGLE ITEMS) — Original price & discount badge
    -- ========================================================================
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='custom_box_options' AND column_name='original_price') THEN
        ALTER TABLE public.custom_box_options ADD COLUMN original_price NUMERIC DEFAULT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='custom_box_options' AND column_name='original_price_usd') THEN
        ALTER TABLE public.custom_box_options ADD COLUMN original_price_usd NUMERIC DEFAULT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='custom_box_options' AND column_name='discount_label') THEN
        ALTER TABLE public.custom_box_options ADD COLUMN discount_label TEXT DEFAULT NULL;
    END IF;
END $$;

-- ============================================================================
-- 3. PRICE ADJUSTMENTS HISTORY TABLE (for tracking & reverting campaigns)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.price_adjustments (
    id TEXT PRIMARY KEY,
    label TEXT,
    adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('discount', 'increase')),
    value_type TEXT NOT NULL CHECK (value_type IN ('percent', 'fixed')),
    amount NUMERIC NOT NULL,
    target_scope TEXT NOT NULL CHECK (target_scope IN ('both', 'packages', 'custom_items')),
    categories TEXT[] NOT NULL DEFAULT '{}',
    affected_count INTEGER NOT NULL DEFAULT 0,
    reverted BOOLEAN NOT NULL DEFAULT FALSE,
    snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reverted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

ALTER TABLE public.price_adjustments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view price adjustments" ON public.price_adjustments;
DROP POLICY IF EXISTS "Admins can insert price adjustments" ON public.price_adjustments;
DROP POLICY IF EXISTS "Admins can update price adjustments" ON public.price_adjustments;
DROP POLICY IF EXISTS "Admins can delete price adjustments" ON public.price_adjustments;

CREATE POLICY "Admins can view price adjustments" ON public.price_adjustments
    FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert price adjustments" ON public.price_adjustments
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update price adjustments" ON public.price_adjustments
    FOR UPDATE USING (public.is_admin());

CREATE POLICY "Admins can delete price adjustments" ON public.price_adjustments
    FOR DELETE USING (public.is_admin());

-- Reload PostgREST schema cache so new columns & table are immediately visible
NOTIFY pgrst, 'reload schema';

SELECT 'Discount & Price Adjustment migration complete!' AS message;
