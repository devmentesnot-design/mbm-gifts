-- =============================================================================
-- MBM GIFTS - Comprehensive SEO Schema Migration
-- Run this in your Supabase SQL Editor to enable full dynamic SEO management
-- for Categories and Products without code redeployment.
-- =============================================================================

-- 1. EXTEND CATEGORIES TABLE WITH SEO ARCHITECTURE
ALTER TABLE IF EXISTS categories
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS primary_keyword TEXT,
  ADD COLUMN IF NOT EXISTS related_keywords TEXT,
  ADD COLUMN IF NOT EXISTS h1_heading TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS banner_image TEXT,
  ADD COLUMN IF NOT EXISTS image_alt TEXT,
  ADD COLUMN IF NOT EXISTS faqs JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_indexed BOOLEAN DEFAULT TRUE;

-- Create index on category slug for fast lookups
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);

-- 2. EXTEND PREPARED PACKAGES TABLE WITH PRODUCT SEO ARCHITECTURE
ALTER TABLE IF EXISTS prepared_packages
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS primary_keyword TEXT,
  ADD COLUMN IF NOT EXISTS related_keywords TEXT,
  ADD COLUMN IF NOT EXISTS h1_heading TEXT,
  ADD COLUMN IF NOT EXISTS image_alt TEXT,
  ADD COLUMN IF NOT EXISTS is_indexed BOOLEAN DEFAULT TRUE;

-- Create index on package slug for fast lookups
CREATE INDEX IF NOT EXISTS idx_prepared_packages_slug ON prepared_packages(slug);

-- 3. SEED DEFAULT SLUGS AND KEYWORDS FOR CORE CATEGORIES
UPDATE categories
SET slug = 'birthday-gifts',
    seo_title = COALESCE(seo_title, 'Birthday Gift Boxes in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Discover beautiful birthday gift boxes, personalized presents and surprise birthday packages at MBM Gifts. Thoughtful birthday gift delivery in Addis Ababa, Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Beautiful Birthday Gift Boxes & Surprise Packages in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Birthday gift boxes Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Birthday gifts Addis Ababa, Birthday surprise packages, Luxury birthday gifts, Birthday gifts for him, Birthday gifts for her, Birthday gift delivery Ethiopia'),
    image_alt = COALESCE(image_alt, 'Luxury birthday gift box with personalized items in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%birthday%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'fathers-day-gifts',
    seo_title = COALESCE(seo_title, 'Father''s Day Gift Boxes in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Honor dad with executive leather gift packages, luxury watches and personalized presents in Ethiopia. Fast delivery across Addis Ababa.'),
    h1_heading = COALESCE(h1_heading, 'Father''s Day Gift Boxes & Executive Presents in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Fathers day gifts Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Gifts for dad Addis Ababa, Executive gifts Ethiopia, Luxury gifts for father, Fathers day gift delivery'),
    image_alt = COALESCE(image_alt, 'Father''s day executive leather gift set in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%father%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'spiritual-gifts',
    seo_title = COALESCE(seo_title, 'Spiritual & Traditional Gift Sets in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Meaningful spiritual gifts, prayer essentials, traditional artisan items and sacred occasion packages in Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Spiritual & Traditional Gift Sets in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Spiritual gifts Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Religious gifts Addis Ababa, Traditional Ethiopian gifts, Prayer gift boxes, Sacred occasion packages'),
    image_alt = COALESCE(image_alt, 'Spiritual and traditional gift collection in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%spiritual%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'holiday-gifts',
    seo_title = COALESCE(seo_title, 'Holiday & Festive Gift Hampers in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Celebrate Enkutatash, Ganna, Fasika and festive holidays with luxury gift hampers and celebratory packages across Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Holiday & Festive Gift Hampers in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Holiday gifts Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Enkutatash gifts, Ethiopian Christmas gifts, Festive hampers Addis Ababa, Holiday gift boxes'),
    image_alt = COALESCE(image_alt, 'Festive holiday gift hamper in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%holiday%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'graduation-gifts',
    seo_title = COALESCE(seo_title, 'Graduation Gift Packages in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Celebrate university and college achievements with curated graduation gift packages, personalized keepsakes and congratulations hampers in Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Graduation Gift Packages & Presents in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Graduation gift packages Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Graduation gifts Addis Ababa, Graduation gift boxes, Graduation surprises, Gifts for graduates, Graduation gift delivery'),
    image_alt = COALESCE(image_alt, 'Graduation gift package with personalized keepsake in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%graduat%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'new-baby-gifts',
    seo_title = COALESCE(seo_title, 'New Baby & Mother Welcome Gift Sets in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Welcome newborns with premium baby hampers, gentle essentials and thoughtful gifts for new mothers in Addis Ababa, Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'New Baby & Mother Welcome Gift Sets in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'New baby gifts Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Baby shower gifts Addis Ababa, Newborn gift boxes, Gifts for new moms, Baby hampers Ethiopia'),
    image_alt = COALESCE(image_alt, 'New baby welcome gift box in Addis Ababa Ethiopia')
WHERE (LOWER(name) LIKE '%baby%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'mothers-day-gifts',
    seo_title = COALESCE(seo_title, 'Mother''s Day Gift Boxes in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Pamper mom with elegant spa sets, fine perfumes, personalized keepsakes and sweet delights delivered across Addis Ababa, Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Mother''s Day Gift Boxes & Pamper Packages in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Mothers day gifts Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Gifts for mom Addis Ababa, Spa gift sets Ethiopia, Luxury gifts for mother, Mothers day delivery'),
    image_alt = COALESCE(image_alt, 'Luxury mother''s day gift set with flowers and fragrances in Addis Ababa')
WHERE (LOWER(name) LIKE '%mother%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'gifts-for-women',
    seo_title = COALESCE(seo_title, 'Luxury Gifts for Women in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Exquisite jewelry, designer fragrances, skincare and pamper packages curated for her. Gift delivery across Addis Ababa, Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Curated Luxury Gifts & Pamper Packages for Women'),
    primary_keyword = COALESCE(primary_keyword, 'Gifts for women Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Gifts for girlfriend Addis Ababa, Romantic gifts for her, Birthday gifts for women, Women luxury hampers'),
    image_alt = COALESCE(image_alt, 'Luxury gift set for women with jewelry and fragrances in Addis Ababa')
WHERE (LOWER(name) LIKE '%women%') AND (slug IS NULL OR slug = '');

UPDATE categories
SET slug = 'gifts-for-men',
    seo_title = COALESCE(seo_title, 'Curated Gifts for Men in Ethiopia | MBM Gifts'),
    meta_description = COALESCE(meta_description, 'Executive men accessories, fine leather goods, timepieces and groom sets for husbands, brothers and boyfriends in Ethiopia.'),
    h1_heading = COALESCE(h1_heading, 'Executive & Modern Gift Packages for Men in Ethiopia'),
    primary_keyword = COALESCE(primary_keyword, 'Gifts for men Ethiopia'),
    related_keywords = COALESCE(related_keywords, 'Gifts for boyfriend Addis Ababa, Luxury gifts for men, Birthday gifts for him, Executive men hampers Ethiopia'),
    image_alt = COALESCE(image_alt, 'Executive men gift set with leather wallet and watch in Addis Ababa')
WHERE (LOWER(name) LIKE '%men%') AND (slug IS NULL OR slug = '');

-- Auto-generate slug for any remaining categories with missing slugs
UPDATE categories
SET slug = LOWER(REGEXP_REPLACE(TRIM(name), '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL OR slug = '';

-- Auto-generate slug for prepared packages with missing slugs
UPDATE prepared_packages
SET slug = LOWER(REGEXP_REPLACE(TRIM(name), '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL OR slug = '';

-- Auto-populate package SEO defaults
UPDATE prepared_packages
SET seo_title = COALESCE(seo_title, name || ' | Luxury Gift Package in Ethiopia | MBM Gifts'),
    h1_heading = COALESCE(h1_heading, name || ' - Luxury Gift Package'),
    meta_description = COALESCE(meta_description, 'Order ' || name || ' from MBM Gifts. Luxury packaging, personalized notes and reliable delivery in Addis Ababa, Ethiopia.'),
    image_alt = COALESCE(image_alt, name || ' gift package in Addis Ababa Ethiopia')
WHERE seo_title IS NULL OR seo_title = '';

-- Reload Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';

