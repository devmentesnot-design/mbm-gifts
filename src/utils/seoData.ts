/**
 * MBM GIFTS - SEO Architecture, Metadata, and Schema Generator
 * Comprehensive keyword mappings and landing page content for Ethiopia / Addis Ababa
 */

export interface FAQItem {
  question: string;
  answer: string;
}

export interface CategorySEOMetadata {
  slug: string;
  name: string;
  seoTitle: string;
  metaDescription: string;
  h1Heading: string;
  primaryKeyword: string;
  relatedKeywords: string[];
  seoDescription: string;
  bannerImage?: string;
  imageAlt: string;
  faqs: FAQItem[];
  isIndexed: boolean;
  relatedCategorySlugs: string[];
}

export interface ProductSEOMetadata {
  slug: string;
  name: string;
  seoTitle: string;
  metaDescription: string;
  h1Heading: string;
  primaryKeyword: string;
  relatedKeywords: string[];
  imageAlt: string;
  isIndexed: boolean;
}

export const SITE_URL = 'https://www.mbmgifts.app';
export const SITE_NAME = 'MBM Luxury Gifts';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/logo-social.png`;

/**
 * Clean slug generator helper
 */
export const createSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Researched SEO content & keyword groups for all core categories in Ethiopia
 */
export const CORE_CATEGORY_SEO: Record<string, CategorySEOMetadata> = {
  'all': {
    slug: 'gifts',
    name: 'All Gifts',
    seoTitle: 'MBM Gifts: Luxury Gift Boxes & Curated Gift Packages in Ethiopia',
    metaDescription: 'Shop Christmas (ገና), holiday, birthday, anniversary, and luxury gift boxes in Ethiopia. Handcrafted surprise hampers & custom gift packages with delivery in Addis Ababa.',
    h1Heading: 'Luxury Curated Gift Packages & Surprise Gift Boxes in Ethiopia',
    primaryKeyword: 'Gift shop Ethiopia',
    relatedKeywords: [
      'Christmas gifts Ethiopia',
      'Genna gifts Addis Ababa',
      'Luxury gifts Ethiopia',
      'Online gift shop Addis Ababa',
      'Gift delivery Addis Ababa',
      'Birthday gifts Ethiopia',
      'Custom gift hampers Ethiopia',
      'Send gifts to Ethiopia',
      'Premium gift boxes Addis Ababa'
    ],
    seoDescription: 'Welcome to MBM Gifts, Ethiopia’s premier online luxury gifting destination for Christmas (ገና), Holidays, New Year, Birthdays, Anniversaries, Graduations, Mother’s Day, Father’s Day, and Corporate gifting. Whether you are shopping locally in Addis Ababa or sending heartfelt surprises from the diaspora abroad, our hand-assembled gift boxes blend artisanal chocolates, designer accessories, custom-engraved keepsakes, and scented candles. Every package is sealed with elegant satin ribbons and includes a handwritten calligraphy greeting card, guaranteeing a breathtaking unboxing experience.',
    imageAlt: 'MBM Gifts luxury curated gift boxes and hampers in Addis Ababa, Ethiopia',
    faqs: [
      {
        question: 'What types of gift packages does MBM Gifts provide in Ethiopia?',
        answer: 'MBM Gifts offers luxury curated gift packages for birthdays, graduations, anniversaries, corporate events, new babies, Mother’s Day, and Father’s Day, as well as a Build Your Own Custom Box service.'
      },
      {
        question: 'Do you deliver gift boxes anywhere in Addis Ababa?',
        answer: 'Yes! We provide reliable, white-glove hand delivery across all sub-cities of Addis Ababa (Bole, Kazanchis, Old Airport, Sarbet, CMC, Ayat, and more) and can arrange delivery throughout Ethiopia.'
      },
      {
        question: 'Can Ethiopians living abroad order gifts for family in Ethiopia?',
        answer: 'Yes, our secure checkout accepts international cards and payments. Diaspora families worldwide can order gifts delivered directly to their loved ones’ doorsteps in Addis Ababa.'
      },
      {
        question: 'Can I customize the contents of a gift package?',
        answer: 'Every ready-made package allows custom calligraphy notes and personalized engraving options. You can also use our interactive Custom Gift Builder to hand-pick every item.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['birthday-gifts', 'gifts-for-women', 'gifts-for-men', 'graduation-gifts']
  },

  'birthday': {
    slug: 'birthday-gifts',
    name: 'Birthday',
    seoTitle: 'Birthday Gift Boxes in Ethiopia | MBM Gifts',
    metaDescription: 'Discover beautiful birthday gift boxes, personalized presents and surprise birthday packages at MBM Gifts. Explore thoughtful birthday gifts and delivery options in Addis Ababa.',
    h1Heading: 'Beautiful Birthday Gift Boxes & Surprise Packages in Ethiopia',
    primaryKeyword: 'Birthday gift boxes Ethiopia',
    relatedKeywords: [
      'Birthday gifts Addis Ababa',
      'Birthday surprise packages',
      'Luxury birthday gifts',
      'Birthday gifts for him',
      'Birthday gifts for her',
      'Birthday gift delivery Ethiopia'
    ],
    seoDescription: 'Celebrate another fabulous year with MBM Gifts’ luxury birthday gift collections in Ethiopia. Our birthday surprise hampers are curated to delight every personality—from gourmet chocolate lovers and fragrance aficionados to sophisticated professionals. Each birthday gift box features festive packaging, artisan confections, premium accessories, and customizable keepsake items that make the recipient feel truly cherished. Whether delivering a birthday surprise to their office in Bole or their home in Addis Ababa, MBM Gifts ensures an unforgettable celebration.',
    imageAlt: 'Luxury birthday gift boxes and surprise packages in Addis Ababa Ethiopia',
    faqs: [
      {
        question: 'What birthday gift packages are available at MBM Gifts?',
        answer: 'We offer curated birthday celebration boxes, gourmet chocolate hampers, engraved perfume sets, designer accessories, and custom combination boxes tailored for him or her.'
      },
      {
        question: 'Can I customize a birthday gift box?',
        answer: 'Yes! You can add custom name engraving, select special ribbon colors, include printed photos, and write a heartfelt birthday card with custom calligraphy.'
      },
      {
        question: 'Do you offer birthday gift delivery in Addis Ababa?',
        answer: 'Yes, we provide scheduled birthday delivery right to your recipient’s home or office in Addis Ababa, including surprise doorstep handoffs.'
      },
      {
        question: 'Can I order a birthday gift for someone else from abroad?',
        answer: 'Yes, you can order from anywhere in the world and specify the recipient’s name, phone number, and delivery address in Addis Ababa.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['gifts-for-women', 'gifts-for-men', 'spiritual-gifts', 'holiday-gifts']
  },

  'fathers-day': {
    slug: 'fathers-day-gifts',
    name: "Father's Day",
    seoTitle: "Father's Day Gifts & Packages in Ethiopia | MBM Gifts",
    metaDescription: "Celebrate dad with premium Father's Day gift boxes and luxury hampers from MBM Gifts. Handcrafted presents, leather accessories, and gift delivery in Addis Ababa.",
    h1Heading: "Father's Day Gift Packages & Luxury Men's Hampers in Ethiopia",
    primaryKeyword: "Father's Day gifts Ethiopia",
    relatedKeywords: [
      "Father's day gifts Addis Ababa",
      'Gifts for dad Ethiopia',
      'Executive gifts for father',
      "Men's luxury gift boxes",
      "Father's day delivery Addis Ababa",
      'Presents for dad in Ethiopia'
    ],
    seoDescription: "Honor the fathers and father figures in your life with MBM Gifts’ prestigious Father’s Day gift collection in Ethiopia. Specially curated for fathers, grandfathers, and mentors, our packages feature premium leather wallets, executive desk sets, fine grooming essentials, imported watches, and personalized keepsake items. Express your deepest gratitude with a gift that blends rugged refinement with genuine sentimental warmth, delivered right to his hands in Addis Ababa.",
    imageAlt: "Executive Father's Day gift boxes and luxury hampers in Ethiopia",
    faqs: [
      {
        question: "What are the best Father's Day gifts available in Ethiopia?",
        answer: "Our top Father's Day gifts include executive leather collections, stylish watches, personalized journals, grooming sets, and gourmet treat boxes."
      },
      {
        question: "Can I engrave dad's name or a personal message on the gift?",
        answer: "Yes, many of our executive accessories, wallets, and keepsakes support personalized name engraving or custom messaging."
      },
      {
        question: "How quickly can Father's Day gifts be delivered in Addis Ababa?",
        answer: "We offer scheduled same-day and next-day delivery across Addis Ababa. We recommend ordering in advance to ensure preferred delivery time slots."
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['gifts-for-men', 'birthday-gifts', 'spiritual-gifts']
  },

  'mothers-day': {
    slug: 'mothers-day-gifts',
    name: "Mother's Day",
    seoTitle: "Mother's Day Gifts & Luxury Gift Boxes in Ethiopia | MBM Gifts",
    metaDescription: "Show mom your love with elegant Mother's Day gift baskets, artisanal chocolates, scented candles, and floral hampers delivered across Addis Ababa, Ethiopia.",
    h1Heading: "Thoughtful Mother's Day Gift Boxes & Hampers in Ethiopia",
    primaryKeyword: "Mother's Day gifts Ethiopia",
    relatedKeywords: [
      "Mother's day gifts Addis Ababa",
      'Gifts for mom Ethiopia',
      'Luxury gift boxes for her',
      "Mother's day gift delivery",
      'Mom appreciation gifts Ethiopia'
    ],
    seoDescription: "Show your mother how much she means to you with a magnificent Mother’s Day gift package from MBM Gifts. Designed with grace and warmth, our Mother’s Day hampers feature botanical scented candles, artisan chocolates, plush spa treats, elegant scarves, and personalized message frames. Perfect for biological mothers, mothers-in-law, and new mothers across Addis Ababa, our packages convey love and gratitude in every delicate detail.",
    imageAlt: "Mother's Day gift hampers and luxury pamper boxes in Addis Ababa Ethiopia",
    faqs: [
      {
        question: "What is included in MBM Gifts' Mother's Day packages?",
        answer: "Our Mother's Day boxes include aromatic soy candles, artisan Swiss chocolates, pampering bath salts, elegant mugs, and personalized heartfelt greeting cards."
      },
      {
        question: "Can I send a Mother's Day gift to Addis Ababa from the United States or Europe?",
        answer: "Yes, we specialize in helping diaspora families send surprise Mother's Day packages to their mothers in Addis Ababa with seamless online payment."
      },
      {
        question: "Can I write a personalized message in Amharic or English?",
        answer: "Yes! Our calligraphy team can transcribe your custom note in either Amharic or English on luxury textured cardstock."
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['gifts-for-women', 'birthday-gifts', 'spiritual-gifts']
  },

  'graduation': {
    slug: 'graduation-gifts',
    name: 'Graduation',
    seoTitle: 'Graduation Gift Packages in Ethiopia | MBM Gifts',
    metaDescription: 'Celebrate achievements with beautiful graduation gift packages from MBM Gifts. Discover thoughtful graduation presents and personalized gifts in Ethiopia.',
    h1Heading: 'Graduation Gift Packages & Presents in Ethiopia',
    primaryKeyword: 'Graduation gift packages Ethiopia',
    relatedKeywords: [
      'Graduation gifts Addis Ababa',
      'Graduation gift boxes',
      'Graduation surprises',
      'Gifts for graduates',
      'Graduation gift delivery',
      'University graduation gifts Ethiopia'
    ],
    seoDescription: "Commemorate academic excellence and milestones with MBM Gifts’ graduation gift hampers in Ethiopia. Graduating from university or high school is a monumental achievement, and our curated gift boxes provide the perfect congratulations. Featuring executive pens, leather-bound career journals, celebratory chocolates, personalized graduation keepsakes, and inspirational decor, each package honors the graduate’s hard work and sets them up for future success.",
    imageAlt: 'Graduation gift packages and congratulations presents in Ethiopia',
    faqs: [
      {
        question: 'What are popular graduation gift ideas at MBM Gifts?',
        answer: 'Popular graduation gifts include executive career starter sets, engraved metal pens, leather journals, graduation celebratory hampers, and personalized keepsake frames.'
      },
      {
        question: 'Can I include graduation photos or the graduate’s degree title?',
        answer: 'Yes, we offer customization options where you can provide the graduate’s name, university degree, graduation year, or personal photograph.'
      },
      {
        question: 'Can gifts be delivered directly to the graduation ceremony or home?',
        answer: 'Yes, we coordinate delivery with the recipient or family to ensure the gift arrives right on time for graduation festivities in Addis Ababa.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['gifts-for-men', 'gifts-for-women', 'birthday-gifts']
  },

  'new-baby': {
    slug: 'new-baby-gifts',
    name: 'New Baby',
    seoTitle: 'New Baby Gift Baskets & Welcome Hampers in Ethiopia | MBM Gifts',
    metaDescription: 'Welcome newborns with luxury baby gift hampers and new mom care packages in Ethiopia. Thoughtful baby shower and newborn gift boxes delivered in Addis Ababa.',
    h1Heading: 'New Baby & Newborn Welcome Gift Packages in Ethiopia',
    primaryKeyword: 'New baby gifts Ethiopia',
    relatedKeywords: [
      'Newborn gift baskets Addis Ababa',
      'Baby shower gifts Ethiopia',
      'New mom gift boxes',
      'Baby welcome packages',
      'Baby gifts Ethiopia delivery'
    ],
    seoDescription: 'Welcome the newest bundle of joy into the world with MBM Gifts’ sweet and tender newborn gift hampers in Ethiopia. Perfect for baby showers, hospital arrivals, and christening celebrations, our new baby boxes contain ultra-soft organic textiles, plush keepsake toys, milestone accessories, and pampering treats for the new mother. Each box is styled in soft pastel tones with champagne satin ribbon, celebrating the arrival of baby boys and girls with timeless elegance.',
    imageAlt: 'New baby gift hampers and newborn welcome boxes in Addis Ababa Ethiopia',
    faqs: [
      {
        question: 'What items are included in your new baby gift hampers?',
        answer: 'Our new baby hampers feature soft baby swaddles, organic plush toys, milestone cards, baby grooming essentials, and relaxation treats for the new mom.'
      },
      {
        question: 'Are the baby products safe and hypoallergenic?',
        answer: 'Yes, all textiles and baby items in our packages are carefully selected for safety, softness, and gentle contact with newborn skin.'
      },
      {
        question: 'Can you deliver a new baby gift box to a hospital or home in Addis Ababa?',
        answer: 'Yes, we deliver to private homes, maternity clinics, and hospitals throughout Addis Ababa.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['mothers-day-gifts', 'gifts-for-women', 'holiday-gifts']
  },

  'spiritual': {
    slug: 'spiritual-gifts',
    name: 'Spiritual',
    seoTitle: 'Spiritual & Faith-Inspired Gift Packages in Ethiopia | MBM Gifts',
    metaDescription: 'Thoughtfully curated spiritual gift packages and faith-inspired keepsakes for Christian and Muslim occasions in Ethiopia. Fast delivery in Addis Ababa.',
    h1Heading: 'Spiritual & Faith Gift Packages in Ethiopia',
    primaryKeyword: 'Spiritual gifts Ethiopia',
    relatedKeywords: [
      'Islamic gifts Ethiopia',
      'Christian gifts Addis Ababa',
      'Religious holiday gifts',
      'Faith keepsake gift boxes',
      'Spiritual presents Ethiopia'
    ],
    seoDescription: 'Celebrate faith, devotion, and sacred traditions with MBM Gifts’ spiritual gift collections in Ethiopia. We offer dedicated Christian and Islamic subcategories featuring prayer beads (mequteria / tasbih), sacred texts, artisanal frankincense, hand-poured candles, and traditional handcrafted keepsakes. These packages provide meaningful, respectful, and heartwarming gifts for holidays, baptisms, Eid, Ramadan, fasting seasons, and spiritual celebrations.',
    imageAlt: 'Spiritual and faith-inspired gift boxes in Ethiopia for Christian and Muslim occasions',
    faqs: [
      {
        question: 'What spiritual gift subcategories are available at MBM Gifts?',
        answer: 'We provide specialized spiritual gift packages for both Christian (Orthodox, Protestant) and Muslim traditions, tailored to their respective sacred practices and aesthetics.'
      },
      {
        question: 'Can I customize a spiritual gift package for a baptism or wedding?',
        answer: 'Yes, we can customize prayer items, engraved religious verses, scented incense, and commemorative cards for baptisms, weddings, and holidays.'
      },
      {
        question: 'Are religious gifts respectfully packaged and handled?',
        answer: 'All spiritual and faith items are treated with the highest reverence, assembled cleanly, and delivered with white-glove care.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['holiday-gifts', 'fathers-day-gifts', 'mothers-day-gifts']
  },

  'holiday': {
    slug: 'holiday-gifts',
    name: 'Holiday',
    seoTitle: 'Holiday Gift Hampers & Festive Packages in Ethiopia | MBM Gifts',
    metaDescription: 'Celebrate Ethiopian New Year, Christmas (Genna), Easter (Fasika), Eid and festive seasons with luxury holiday gift hampers and surprise baskets in Addis Ababa.',
    h1Heading: 'Festive Holiday Gift Boxes & Seasonal Hampers in Ethiopia',
    primaryKeyword: 'Holiday gifts Ethiopia',
    relatedKeywords: [
      'Enkutatash gift hampers',
      'Genna Christmas gifts Ethiopia',
      'Fasika Easter gifts Addis Ababa',
      'Eid gifts Ethiopia',
      'Holiday hampers Addis Ababa'
    ],
    seoDescription: 'Bring joy to family and friends during festive times with MBM Gifts’ seasonal holiday hampers in Ethiopia. From Enkutatash (Ethiopian New Year) and Genna (Christmas) to Fasika (Easter) and Eid al-Fitr, our holiday gift packages capture the celebratory spirit of Ethiopia. Filled with traditional treats, luxury confectionery, premium beverages, decorative candles, and festive keepsakes, our holiday collections bring families closer together regardless of distance.',
    imageAlt: 'Holiday gift hampers and festive seasonal boxes in Addis Ababa Ethiopia',
    faqs: [
      {
        question: 'Which Ethiopian holidays do you provide seasonal gift boxes for?',
        answer: 'We offer curated gift hampers for Enkutatash (Ethiopian New Year), Genna (Ethiopian Christmas), Fasika (Ethiopian Easter), Eid al-Fitr, Eid al-Adha, and New Year celebrations.'
      },
      {
        question: 'When should I place my holiday gift order?',
        answer: 'Holiday demand in Addis Ababa is high, so we recommend ordering 3 to 7 days before the holiday to secure your preferred delivery slot.'
      },
      {
        question: 'Can companies order corporate holiday gift hampers for their staff or clients?',
        answer: 'Yes, we specialize in bulk corporate holiday orders with custom brand ribbons, corporate logos, and customized appreciation cards.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['spiritual-gifts', 'birthday-gifts', 'gifts-for-women', 'gifts-for-men']
  },

  'gifts-for-women': {
    slug: 'gifts-for-women',
    name: "Women's Package",
    seoTitle: 'Luxury Gifts for Women & Hampers for Her in Ethiopia | MBM Gifts',
    metaDescription: 'Discover enchanting gifts for women in Ethiopia. Luxury pampering boxes, beauty sets, perfumes, and romantic presents delivered across Addis Ababa.',
    h1Heading: 'Luxury Gifts for Women & Pamper Packages in Ethiopia',
    primaryKeyword: 'Gifts for women Ethiopia',
    relatedKeywords: [
      'Gifts for her Addis Ababa',
      'Gifts for girlfriend',
      'Romantic gifts for her',
      "Women's birthday hampers Ethiopia",
      'Pampering gift sets for women'
    ],
    seoDescription: 'Make the extraordinary women in your life feel treasured with MBM Gifts’ exquisite gifts for women in Ethiopia. Ideal for birthdays, anniversaries, promotions, or just because, our women’s gift packages blend delicate jewelry, designer perfumes, velvety hand creams, aromatic candles, and Belgian chocolates. Each hamper is an indulgent retreat that radiates elegance and affection, hand-delivered with care anywhere in Addis Ababa.',
    imageAlt: 'Luxury gifts for women and pampering hampers in Addis Ababa Ethiopia',
    faqs: [
      {
        question: 'What are the most popular gifts for women at MBM Gifts?',
        answer: 'Our most popular gifts for her include luxury perfume boxes, rose bath & body pamper sets, gold-trimmed jewelry organizers, and sweet chocolate indulgence hampers.'
      },
      {
        question: 'Can I send a romantic surprise gift to my girlfriend or wife in Addis Ababa?',
        answer: 'Yes, you can include romantic greeting messages, rose petal accents, and schedule exact surprise delivery to her workplace or home.'
      },
      {
        question: 'Can I build a customized gift box for her with specific items?',
        answer: 'Yes, visit our Build Your Own box section to hand-pick every item, box color, and ribbon style to suit her personal taste.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['birthday-gifts', 'mothers-day-gifts', 'gifts-for-men']
  },

  'gifts-for-men': {
    slug: 'gifts-for-men',
    name: "Men's Package",
    seoTitle: 'Luxury Gifts for Men & Executive Gift Boxes in Ethiopia | MBM Gifts',
    metaDescription: 'Shop curated luxury gifts for men in Ethiopia. Executive accessories, leather wallets, grooming sets, and stylish watches delivered in Addis Ababa.',
    h1Heading: 'Premium Gifts for Men & Executive Packages in Ethiopia',
    primaryKeyword: 'Gifts for men Ethiopia',
    relatedKeywords: [
      'Luxury gifts for men',
      'Gifts for boyfriend Addis Ababa',
      'Executive gifts Ethiopia',
      "Men's gift hampers",
      'Gifts for husband Ethiopia'
    ],
    seoDescription: 'Find the ideal balance of style, utility, and prestige with MBM Gifts’ luxury gift packages for men in Ethiopia. Finding the right gift for men is effortless with our curated selection of genuine leather wallets, sleek wristwatches, wireless earbuds, luxury cufflink sets, executive pens, and masculine fragrances. Packaged in our handsome matte black and gold gift boxes, these presents leave an enduring impression for birthdays, anniversaries, and corporate milestones.',
    imageAlt: 'Executive luxury gift boxes and hampers for men in Addis Ababa Ethiopia',
    faqs: [
      {
        question: 'What are top gift ideas for men in Addis Ababa?',
        answer: 'Top gifts for men include genuine leather wallet sets, luxury watches, executive desk journals, designer sunglasses, and premium grooming accessories.'
      },
      {
        question: 'Are men’s gift boxes suitable for corporate gifting in Ethiopia?',
        answer: 'Yes, our executive men’s packages are widely used by Ethiopian businesses, embassies, and NGOs for executive rewards and VIP gifts.'
      },
      {
        question: 'Can items like wallets and notebooks be personalized with his initials?',
        answer: 'Yes, we provide personalized foil stamping and engraving for selected leather items and executive accessories.'
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['fathers-day-gifts', 'birthday-gifts', 'graduation-gifts', 'gifts-for-women']
  }
};

/**
 * Normalized alias dictionary for category lookups
 */
export const CATEGORY_ALIAS_MAP: Record<string, string> = {
  // Slugs
  'gifts': 'all',
  'all-gifts': 'all',
  'birthday-gifts': 'birthday',
  'birthday': 'birthday',
  'fathers-day-gifts': 'fathers-day',
  'fathers-day': 'fathers-day',
  'mothers-day-gifts': 'mothers-day',
  'mothers-day': 'mothers-day',
  'graduation-gifts': 'graduation',
  'graduation': 'graduation',
  'new-baby-gifts': 'new-baby',
  'new-baby': 'new-baby',
  'spiritual-gifts': 'spiritual',
  'spiritual': 'spiritual',
  'holiday-gifts': 'holiday',
  'holiday': 'holiday',
  'christmas-gifts': 'holiday',
  'christmas-gift': 'holiday',
  'christmas': 'holiday',
  'genna-gifts': 'holiday',
  'genna-gift': 'holiday',
  'gifts-for-women': 'gifts-for-women',
  'womens-package': 'gifts-for-women',
  'womens-gifts': 'gifts-for-women',
  'gifts-for-men': 'gifts-for-men',
  'mens-package': 'gifts-for-men',
  'mens-gifts': 'gifts-for-men',

  // Display names (case-insensitive keys)
  'all': 'all',
  "father's day": 'fathers-day',
  'fathers day': 'fathers-day',
  "mother's day": 'mothers-day',
  'mothers day': 'mothers-day',
  "women's package": 'gifts-for-women',
  'womens package': 'gifts-for-women',
  "men's package": 'gifts-for-men',
  'mens package': 'gifts-for-men',
};

/**
 * Resolve canonical category SEO definition by slug or name
 */
export const resolveCategorySEO = (
  identifier: string,
  customCategories?: Array<{ id: string; name: string; slug?: string; [key: string]: any }>
): CategorySEOMetadata => {
  const cleanId = identifier.toLowerCase().trim().replace(/^\//, '');

  // 1. Check custom categories from DB if available
  if (customCategories && customCategories.length > 0) {
    const matched = customCategories.find(
      c => (c.slug && c.slug.toLowerCase().trim() === cleanId) ||
           c.name.toLowerCase().trim() === cleanId ||
           createSlug(c.name) === cleanId
    );

    if (matched) {
      const slug = matched.slug || createSlug(matched.name);
      const aliasKey = CATEGORY_ALIAS_MAP[slug] || CATEGORY_ALIAS_MAP[matched.name.toLowerCase().trim()];
      const basePreset = aliasKey ? CORE_CATEGORY_SEO[aliasKey] : null;

      return {
        slug: slug,
        name: matched.name,
        seoTitle: matched.seoTitle || matched.seo_title || basePreset?.seoTitle || `${matched.name} Gift Boxes & Packages in Ethiopia | MBM Gifts`,
        metaDescription: matched.metaDescription || matched.meta_description || basePreset?.metaDescription || `Discover thoughtful ${matched.name.toLowerCase()} gifts, curated hampers, and personalized gift packages at MBM Gifts with fast delivery across Addis Ababa, Ethiopia.`,
        h1Heading: matched.h1Heading || matched.h1_heading || basePreset?.h1Heading || `${matched.name} Gift Packages & Presents in Ethiopia`,
        primaryKeyword: matched.primaryKeyword || matched.primary_keyword || basePreset?.primaryKeyword || `${matched.name} gifts Ethiopia`,
        relatedKeywords: matched.relatedKeywords || matched.related_keywords || basePreset?.relatedKeywords || [
          `${matched.name} gifts Addis Ababa`,
          `${matched.name} gift boxes`,
          `Luxury ${matched.name.toLowerCase()} gifts`,
          'Gift delivery Ethiopia'
        ],
        seoDescription: matched.seoDescription || matched.seo_description || basePreset?.seoDescription || `Explore our exclusive ${matched.name} collection at MBM Gifts, handcrafted with luxury packaging and personalized touches for your special recipients in Ethiopia.`,
        bannerImage: matched.bannerImage || matched.banner_image || matched.image || basePreset?.bannerImage,
        imageAlt: matched.imageAlt || matched.image_alt || basePreset?.imageAlt || `${matched.name} luxury gift boxes in Addis Ababa, Ethiopia`,
        faqs: (matched.faqs && matched.faqs.length > 0) ? matched.faqs : (basePreset?.faqs || [
          {
            question: `What makes ${matched.name} gifts from MBM Gifts special?`,
            answer: `Each ${matched.name} package is thoughtfully curated with premium items, luxury packaging, and personalized cards for an unforgettable gifting experience in Addis Ababa.`
          },
          {
            question: `Do you deliver ${matched.name} gifts in Addis Ababa?`,
            answer: `Yes, we provide reliable hand-delivery across Addis Ababa and can accommodate special surprise delivery requests.`
          }
        ]),
        isIndexed: matched.isIndexed !== undefined ? matched.isIndexed : (matched.is_indexed !== undefined ? matched.is_indexed : true),
        relatedCategorySlugs: basePreset?.relatedCategorySlugs || ['birthday-gifts', 'gifts-for-women', 'gifts-for-men']
      };
    }
  }

  // 2. Check built-in preset maps
  const aliasKey = CATEGORY_ALIAS_MAP[cleanId] || cleanId;
  if (CORE_CATEGORY_SEO[aliasKey]) {
    return CORE_CATEGORY_SEO[aliasKey];
  }

  // 3. Fallback generic SEO
  const readableName = identifier
    .replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());

  return {
    slug: createSlug(identifier),
    name: readableName,
    seoTitle: `${readableName} Gift Boxes in Ethiopia | MBM Gifts`,
    metaDescription: `Shop curated ${readableName.toLowerCase()} gift packages, custom gift hampers, and luxury boxes at MBM Gifts. Hand delivery across Addis Ababa, Ethiopia.`,
    h1Heading: `${readableName} Gift Packages & Presents in Ethiopia`,
    primaryKeyword: `${readableName} gifts Ethiopia`,
    relatedKeywords: [
      `${readableName} gifts Addis Ababa`,
      `${readableName} gift boxes`,
      'Luxury gift packages Ethiopia'
    ],
    seoDescription: `Find thoughtful and beautifully packaged ${readableName.toLowerCase()} gifts at MBM Gifts. Order online for hand delivery across Addis Ababa.`,
    imageAlt: `${readableName} luxury gift packages in Ethiopia`,
    faqs: [
      {
        question: `Can I order ${readableName} gifts online in Ethiopia?`,
        answer: `Yes, MBM Gifts allows you to order ${readableName} gift packages with local and international payment methods and delivery in Addis Ababa.`
      }
    ],
    isIndexed: true,
    relatedCategorySlugs: ['birthday-gifts', 'gifts-for-women', 'gifts-for-men']
  };
};

/**
 * Resolve product SEO metadata
 */
export const resolveProductSEO = (pkg: {
  id: string;
  name: string;
  slug?: string;
  shortDesc?: string;
  description?: string;
  category?: string;
  image?: string;
  price?: number;
  seoTitle?: string;
  metaDescription?: string;
  h1Heading?: string;
  primaryKeyword?: string;
  relatedKeywords?: string[];
  imageAlt?: string;
  isIndexed?: boolean;
}): ProductSEOMetadata => {
  const slug = pkg.slug || createSlug(pkg.name);
  const primaryCat = pkg.category ? pkg.category.split(',')[0].trim() : 'Luxury Gift';

  return {
    slug: slug,
    name: pkg.name,
    seoTitle: pkg.seoTitle || `${pkg.name} | Luxury Gift Box in Ethiopia | MBM Gifts`,
    metaDescription: pkg.metaDescription || `Order ${pkg.name} at MBM Gifts. ${pkg.shortDesc || pkg.description || 'Handcrafted luxury gift box with premium items and personalized card.'} Delivery in Addis Ababa.`,
    h1Heading: pkg.h1Heading || pkg.name,
    primaryKeyword: pkg.primaryKeyword || `${pkg.name} Ethiopia`,
    relatedKeywords: pkg.relatedKeywords || [
      `${pkg.name} Addis Ababa`,
      `${primaryCat} gift box`,
      'Luxury gifts Ethiopia',
      'Handcrafted gift hamper'
    ],
    imageAlt: pkg.imageAlt || `${pkg.name} luxury gift package in Ethiopia`,
    isIndexed: pkg.isIndexed !== false
  };
};

/**
 * Dynamic Head & Meta Updater
 * Keeps document head, meta tags, and structured data synchronized with current view
 */
export const updateDocumentHead = (meta: {
  title: string;
  description: string;
  canonicalUrl: string;
  keywords?: string[];
  robots?: string;
  ogType?: string;
  ogImage?: string;
  jsonLd?: any | any[];
}) => {
  if (typeof document === 'undefined') return;

  // Title
  document.title = meta.title;

  // Helper to set or create meta tag
  const setMeta = (nameAttr: 'name' | 'property', attrValue: string, content: string) => {
    let el = document.querySelector(`meta[${nameAttr}="${attrValue}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(nameAttr, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // Standard Meta
  setMeta('name', 'description', meta.description);
  if (meta.keywords && meta.keywords.length > 0) {
    setMeta('name', 'keywords', meta.keywords.join(', '));
  }
  setMeta('name', 'robots', meta.robots || 'index, follow');

  // Open Graph
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:url', meta.canonicalUrl);
  setMeta('property', 'og:type', meta.ogType || 'website');
  setMeta('property', 'og:image', meta.ogImage || DEFAULT_OG_IMAGE);

  // Twitter
  setMeta('property', 'twitter:title', meta.title);
  setMeta('property', 'twitter:description', meta.description);
  setMeta('property', 'twitter:url', meta.canonicalUrl);
  setMeta('property', 'twitter:image', meta.ogImage || DEFAULT_OG_IMAGE);

  // Canonical Link
  let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', meta.canonicalUrl);

  // Schema.org JSON-LD
  let scriptEl = document.getElementById('mbm-dynamic-jsonld') as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'mbm-dynamic-jsonld';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }

  if (meta.jsonLd) {
    scriptEl.textContent = JSON.stringify(meta.jsonLd);
  } else {
    scriptEl.textContent = '';
  }
};

