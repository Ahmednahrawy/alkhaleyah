import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Leaf,
  Mail,
  Package,
  Phone,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Link } from "wouter";
import { ContactInquiryForm } from "@/components/ContactInquiryForm";
import { DynamicImageSlider } from "@/components/DynamicImageSlider";
import { OrderTrackingSection } from "@/components/OrderTrackingSection";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { SubcategoryCard } from "@/components/SubcategoryCard";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStore } from "@/contexts/StoreContext";
import {
  formatPrice,
  formatPriceRange,
  getRangeCopy,
  getRangeImages,
  getRangeMaxPrice,
  getRangeMinPrice,
  getSubcategoryMinPrice,
  matchesSubcategoryFilters,
  type PriceFilterId,
  type WeightFilterId,
} from "@/lib/catalog";
import { translations } from "@/lib/i18n";
import heroPrimaryImg from "@/assets/images/alkhaleyah_hero_1795293710991.jpg";
import heroDatesHospitalityImg from "@/assets/images/hero_dates_hospitality_1796599373677.jpg";
import heroOlivesGroveImg from "@/assets/images/hero_olives_grove_1796599373286.jpg";
import heroHoneyMolassesImg from "@/assets/images/hero_honey_molasses_1796599374578.jpg";
import heroAltPantryImg from "@/assets/images/hero_alt_pantry_1795505389159.jpg";
import heroAltTableImg from "@/assets/images/hero_alt_table_1795505389521.jpg";
import heroBlackHoneySpreadImg from "@/assets/images/alkhaleyah_black_honey_1795340752261.jpg";
import heroDateSyrupSpreadImg from "@/assets/images/alkhaleyah_date_syrup_1795340751834.jpg";
import storyPrimaryImg from "@/assets/images/alkhaleyah_olive_oil_1795293711836.jpg";
import storyAltHarvestImg from "@/assets/images/story_alt_harvest_1795505389016.jpg";
import storyAltCraftImg from "@/assets/images/story_alt_craft_1795505389525.jpg";

const HERO_IMAGES = [
  heroPrimaryImg,
  heroDatesHospitalityImg,
  heroOlivesGroveImg,
  heroHoneyMolassesImg,
  heroAltPantryImg,
  heroAltTableImg,
  heroBlackHoneySpreadImg,
  heroDateSyrupSpreadImg,
];
const STORY_IMAGES = [storyPrimaryImg, storyAltHarvestImg, storyAltCraftImg];

const HERO_SLIDE_SPOTLIGHTS: Array<
  Array<{ rangeSlug: string; subcategoryId: string }>
> = [
  [
    { rangeSlug: "honey", subcategoryId: "sidr-honey" },
    { rangeSlug: "olive-oil", subcategoryId: "extra-virgin-cold-press" },
    { rangeSlug: "dates", subcategoryId: "medjool-dates" },
  ],
  [
    { rangeSlug: "dates", subcategoryId: "medjool-dates" },
    { rangeSlug: "dates", subcategoryId: "sukkary-dates" },
    { rangeSlug: "date-syrup", subcategoryId: "pure-date-dibs" },
  ],
  [
    { rangeSlug: "olive-oil", subcategoryId: "extra-virgin-cold-press" },
    { rangeSlug: "olives", subcategoryId: "green-table-olives" },
    { rangeSlug: "olives", subcategoryId: "kalamata-black-olives" },
  ],
  [
    { rangeSlug: "honey", subcategoryId: "sidr-honey" },
    { rangeSlug: "honey", subcategoryId: "raw-honeycomb" },
    { rangeSlug: "black-honey", subcategoryId: "upper-egypt-black-honey" },
  ],
  [
    { rangeSlug: "honey", subcategoryId: "raw-honeycomb" },
    { rangeSlug: "olives", subcategoryId: "herb-marinated-olives" },
    { rangeSlug: "dates", subcategoryId: "sukkary-dates" },
  ],
  [
    { rangeSlug: "honey", subcategoryId: "mountain-wildflower" },
    { rangeSlug: "dates", subcategoryId: "medjool-dates" },
    { rangeSlug: "olive-oil", subcategoryId: "early-harvest-unfiltered" },
  ],
  [
    { rangeSlug: "black-honey", subcategoryId: "upper-egypt-black-honey" },
    { rangeSlug: "black-honey", subcategoryId: "extra-thick-black-honey" },
    { rangeSlug: "date-syrup", subcategoryId: "dark-roast-dibs" },
  ],
  [
    { rangeSlug: "date-syrup", subcategoryId: "pure-date-dibs" },
    { rangeSlug: "dates", subcategoryId: "siwi-dates" },
    { rangeSlug: "dates", subcategoryId: "ajwa-dates" },
  ],
];

const PRICE_FILTER_IDS: PriceFilterId[] = [
  "all",
  "under-250",
  "250-600",
  "600-1500",
  "over-1500",
];

const WEIGHT_FILTER_IDS: WeightFilterId[] = [
  "all",
  "small-pack",
  "1kg",
  "3-5kg",
  "10kg",
  "bottles",
];

export default function Home() {
  const { lang } = useLanguage();
  const { ranges, allSubcategoryEntries, storeSettings, findRange } = useStore();
  const { openQuickAdd, addItem, openCart, totalCount } = useCart();
  const t = translations[lang];
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [priceFilter, setPriceFilter] = useState<PriceFilterId>("all");
  const [weightFilter, setWeightFilter] = useState<WeightFilterId>("all");
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [quickAddedKey, setQuickAddedKey] = useState<string | null>(null);
  const quickAddedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (quickAddedTimerRef.current) {
        window.clearTimeout(quickAddedTimerRef.current);
      }
    };
  }, []);

  const handleOneTapAdd = (
    rangeSlug: string,
    subcategoryId: string,
    variantId: string,
    source: "hero" | "card",
    event: MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    event.stopPropagation();
    addItem(rangeSlug, subcategoryId, variantId, 1);
    setQuickAddedKey(`${source}:${rangeSlug}:${subcategoryId}`);
    if (quickAddedTimerRef.current) {
      window.clearTimeout(quickAddedTimerRef.current);
    }
    quickAddedTimerRef.current = window.setTimeout(() => {
      setQuickAddedKey(null);
    }, 3200);
  };

  const heroSpotlightItems = useMemo(() => {
    const config =
      HERO_SLIDE_SPOTLIGHTS[heroSlideIndex % HERO_SLIDE_SPOTLIGHTS.length] ??
      HERO_SLIDE_SPOTLIGHTS[0];
    return config
      .map((item) => {
        const range = findRange(item.rangeSlug) ?? ranges[0];
        if (!range) return null;
        const subcategory =
          range.subcategories.find((sub) => sub.id === item.subcategoryId) ??
          range.subcategories[0];
        if (!subcategory || subcategory.variants.length === 0) return null;
        const starterVariant = subcategory.variants.reduce((best, curr) =>
          curr.price < best.price ? curr : best
        );
        return {
          range,
          subcategory,
          minPrice: getSubcategoryMinPrice(subcategory),
          starterVariantId: starterVariant.id,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [heroSlideIndex, findRange, ranges]);

  const hasActiveFilters = priceFilter !== "all" || weightFilter !== "all";

  const selectedRange =
    activeCategory === "all"
      ? null
      : ranges.find((item) => item.slug === activeCategory) ?? null;

  const filteredEntries = useMemo(() => {
    const baseEntries = selectedRange
      ? selectedRange.subcategories.map((subcategory) => ({
          range: selectedRange,
          subcategory,
        }))
      : allSubcategoryEntries;

    return baseEntries.filter((entry) =>
      matchesSubcategoryFilters(entry.subcategory, priceFilter, weightFilter)
    );
  }, [selectedRange, allSubcategoryEntries, priceFilter, weightFilter]);

  const showVarietiesGrid = Boolean(selectedRange) || hasActiveFilters;

  const resetFilters = () => {
    setPriceFilter("all");
    setWeightFilter("all");
  };

  const announcementText =
    lang === "ar" ? storeSettings.announcementAr : storeSettings.announcementEn;

  const primaryHeroEntry = heroSpotlightItems[0];

  return (
    <div className="site-shell">
      <div className="announcement">{announcementText}</div>
      <SiteHeader />
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span /> {t.hero.eyebrow}
            </p>
            <h1 id="hero-title">
              {t.hero.titleLead}
              <br />
              <em>{t.hero.titleAccent}</em>
            </h1>
            <p className="hero-description">{t.hero.description}</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#our-range">
                {t.hero.ctaPrimary} <ArrowRight size={17} className="rtl-flip" />
              </a>
              <a className="text-link" href="#our-story">
                {t.hero.ctaSecondary} <ArrowDown size={15} />
              </a>
            </div>
          </div>
          <div className="hero-image">
            <DynamicImageSlider
              images={HERO_IMAGES}
              alt={t.hero.imageAria}
              loading="eager"
              showControls={true}
              showBars={false}
              intervalMs={4200}
              activeIndex={heroSlideIndex}
              onSlideChange={setHeroSlideIndex}
            />

            <div
              className="hero-thumb-rail"
              role="group"
              aria-label={t.hero.galleryAria}
              data-testid="hero-thumb-rail"
            >
              {HERO_IMAGES.map((imgSrc, idx) => {
                const isActive =
                  idx === heroSlideIndex % HERO_IMAGES.length;
                return (
                  <button
                    key={`hero-thumb-${idx}`}
                    type="button"
                    className={
                      isActive
                        ? "hero-thumb-btn is-active"
                        : "hero-thumb-btn"
                    }
                    onClick={() => setHeroSlideIndex(idx)}
                    aria-label={`${t.hero.slideThumbAria} ${idx + 1} / ${HERO_IMAGES.length}`}
                    aria-pressed={isActive}
                  >
                    <img
                      src={imgSrc}
                      alt=""
                      loading={idx < 4 ? "eager" : "lazy"}
                      referrerPolicy="no-referrer"
                      draggable={false}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="hero-cart-fab"
              onClick={() => {
                if (totalCount > 0) {
                  openCart();
                } else if (primaryHeroEntry) {
                  openQuickAdd(
                    primaryHeroEntry.range,
                    primaryHeroEntry.subcategory.id
                  );
                }
              }}
              aria-label={t.hero.cartShortcutAria}
              data-testid="hero-cart-btn"
            >
              <ShoppingCart size={18} aria-hidden="true" />
              {totalCount > 0 && (
                <span className="hero-cart-badge tabular-nums">
                  {totalCount}
                </span>
              )}
            </button>

            {heroSpotlightItems.length > 0 && (
              <div
                className="hero-slide-spotlight"
                data-testid="hero-slide-spotlight"
              >
                <div className="hero-spotlight-top">
                  <span className="hero-spotlight-label">
                    {t.hero.featuredInPhoto}
                  </span>
                  {quickAddedKey?.startsWith("hero:") ? (
                    <button
                      type="button"
                      className="hero-spotlight-checkout"
                      onClick={openCart}
                    >
                      <span>{t.hero.checkoutNowLabel}</span>
                      <ArrowRight size={13} className="rtl-flip" />
                    </button>
                  ) : (
                    <span className="hero-slide-counter tabular-nums">
                      0{(heroSlideIndex % HERO_IMAGES.length) + 1} / 0
                      {HERO_IMAGES.length}
                    </span>
                  )}
                </div>

                <div className="hero-spotlight-items">
                  {heroSpotlightItems.map((entry) => {
                    const itemKey = `hero:${entry.range.slug}:${entry.subcategory.id}`;
                    const isAdded = quickAddedKey === itemKey;
                    return (
                      <div key={itemKey} className="hero-spotlight-chip">
                        <button
                          type="button"
                          className="hero-spotlight-info"
                          onClick={() =>
                            openQuickAdd(entry.range, entry.subcategory.id)
                          }
                        >
                          <strong>{entry.subcategory[lang].name}</strong>
                          <span className="tabular-nums">
                            {t.rangeSection.fromPricePrefix}{" "}
                            {formatPrice(entry.minPrice, lang)}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={
                            isAdded
                              ? "hero-spotlight-cart is-added"
                              : "hero-spotlight-cart"
                          }
                          onClick={(e) =>
                            handleOneTapAdd(
                              entry.range.slug,
                              entry.subcategory.id,
                              entry.starterVariantId,
                              "hero",
                              e
                            )
                          }
                          aria-label={`${t.hero.slideCartBtnAria}: ${entry.subcategory[lang].name}`}
                        >
                          {isAdded ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <ShoppingCart size={14} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="range-section section-pad" id="our-range">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                <span /> {t.rangeSection.eyebrow}
              </p>
              <h2>
                {t.rangeSection.titleLead}
                <br />
                <em>{t.rangeSection.titleAccent}</em>
              </h2>
            </div>
            <div className="section-aside">
              <p>{t.rangeSection.asideBody}</p>
            </div>
          </div>

          <div
            className="category-tabs"
            role="tablist"
            aria-label={t.rangeSection.ariaLabel}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "all"}
              className={
                activeCategory === "all"
                  ? "category-tab is-active"
                  : "category-tab"
              }
              onClick={() => setActiveCategory("all")}
            >
              {t.rangeSection.allCategoriesTab}
            </button>
            {ranges.map((range) => {
              const copy = getRangeCopy(range, lang);
              const isSelected = activeCategory === range.slug;
              return (
                <button
                  key={range.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={
                    isSelected ? "category-tab is-active" : "category-tab"
                  }
                  onClick={() => setActiveCategory(range.slug)}
                >
                  {copy.title}
                </button>
              );
            })}
          </div>

          <div className="range-filters-bar">
            <div className="range-filters-controls">
              <div className="filter-select-group">
                <label htmlFor="home-price-filter" className="filter-label">
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  <span>{t.rangeSection.filters.priceLabel}</span>
                </label>
                <select
                  id="home-price-filter"
                  value={priceFilter}
                  onChange={(e) =>
                    setPriceFilter(e.target.value as PriceFilterId)
                  }
                  className="filter-select"
                  data-testid="home-price-filter"
                >
                  {PRICE_FILTER_IDS.map((id) => (
                    <option key={id} value={id}>
                      {t.rangeSection.filters.priceOptions[id]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-select-group">
                <label htmlFor="home-weight-filter" className="filter-label">
                  <Package size={13} aria-hidden="true" />
                  <span>{t.rangeSection.filters.weightLabel}</span>
                </label>
                <select
                  id="home-weight-filter"
                  value={weightFilter}
                  onChange={(e) =>
                    setWeightFilter(e.target.value as WeightFilterId)
                  }
                  className="filter-select"
                  data-testid="home-weight-filter"
                >
                  {WEIGHT_FILTER_IDS.map((id) => (
                    <option key={id} value={id}>
                      {t.rangeSection.filters.weightOptions[id]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showVarietiesGrid && (
              <div className="range-filters-summary">
                <span className="range-filters-count tabular-nums">
                  {t.rangeSection.filters.showingPrefix}{" "}
                  <strong>{filteredEntries.length}</strong>{" "}
                  {filteredEntries.length === 1
                    ? t.rangeSection.filters.resultsSingle
                    : t.rangeSection.filters.resultsPlural}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="filter-reset-btn"
                    onClick={resetFilters}
                    data-testid="home-filter-reset"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{t.rangeSection.filters.resetButton}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {showVarietiesGrid ? (
            <div className="home-selected-range">
              {selectedRange && (
                <div className="home-selected-range-bar">
                  <div className="home-selected-range-info">
                    <div className="home-selected-range-thumb-wrap">
                      <DynamicImageSlider
                        images={getRangeImages(selectedRange)}
                        alt={getRangeCopy(selectedRange, lang).imageAlt}
                        showControls={false}
                      />
                    </div>
                    <div>
                      <h3>{getRangeCopy(selectedRange, lang).title}</h3>
                      <p>{getRangeCopy(selectedRange, lang).detail}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-link home-show-all-btn"
                    onClick={() => setActiveCategory("all")}
                  >
                    {t.rangeSection.viewAllCategories}
                  </button>
                </div>
              )}

              {filteredEntries.length === 0 ? (
                <div className="filter-empty-state">
                  <h3>{t.rangeSection.filters.noMatchesTitle}</h3>
                  <p>{t.rangeSection.filters.noMatchesBody}</p>
                  <button
                    type="button"
                    className="button button-dark"
                    onClick={resetFilters}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t.rangeSection.filters.resetButton}</span>
                  </button>
                </div>
              ) : (
                <div
                  className="subcategory-grid"
                  data-count={filteredEntries.length}
                >
                  {filteredEntries.map(({ range, subcategory }) => (
                    <SubcategoryCard
                      key={`${range.slug}-${subcategory.id}`}
                      categorySlug={range.slug}
                      categoryLabel={
                        selectedRange ? undefined : getRangeCopy(range, lang).title
                      }
                      rangeImage={range.image}
                      subcategory={subcategory}
                      activePriceFilter={priceFilter}
                      activeWeightFilter={weightFilter}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="range-grid">
              {ranges.map((range) => {
                const copy = getRangeCopy(range, lang);
                const minPrice = getRangeMinPrice(range);
                const maxPrice = getRangeMaxPrice(range);
                const hasRecentCardAdd = quickAddedKey?.startsWith(
                  `card:${range.slug}:`
                );
                return (
                  <article
                    key={range.slug}
                    className={`range-card range-card-${range.tone}`}
                  >
                    <div className="range-media-shell">
                      <Link
                        href={`/products/${range.slug}`}
                        className="range-image-wrap"
                      >
                        <DynamicImageSlider
                          images={getRangeImages(range)}
                          alt={copy.imageAlt}
                          loading="lazy"
                        />
                        <span className="range-arrow" aria-hidden="true">
                          <ArrowUpRight size={17} className="rtl-flip" />
                        </span>
                        <div className="range-image-overlay">
                          <strong className="range-image-price tabular-nums">
                            {formatPriceRange(minPrice, maxPrice, lang)}
                          </strong>
                          <span className="range-image-meta tabular-nums">
                            {range.subcategories.length}{" "}
                            {t.rangeSection.varietiesCountSuffix}
                          </span>
                        </div>
                      </Link>
                      <button
                        type="button"
                        className="range-image-cart-btn"
                        onClick={() => openQuickAdd(range)}
                        aria-label={`${t.rangeSection.pickSizeAria}: ${copy.title}`}
                        data-testid={`range-cart-btn-${range.slug}`}
                      >
                        <ShoppingCart size={16} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="range-card-copy">
                      <Link
                        href={`/products/${range.slug}`}
                        className="range-title-link"
                      >
                        <h3>{copy.title}</h3>
                      </Link>
                      <p>{copy.summary}</p>

                      {range.subcategories.length > 0 && (
                        <ul className="range-price-list">
                          {range.subcategories.map((sub) => {
                            const starter =
                              sub.variants.reduce((best, curr) =>
                                curr.price < best.price ? curr : best
                              ) ?? sub.variants[0];
                            if (!starter) return null;
                            const rowKey = `card:${range.slug}:${sub.id}`;
                            const isSubAdded = quickAddedKey === rowKey;
                            return (
                              <li key={sub.id} className="range-price-row">
                                <button
                                  type="button"
                                  className="range-price-trigger"
                                  onClick={() => openQuickAdd(range, sub.id)}
                                >
                                  <span className="range-price-name">
                                    {sub[lang].name}
                                  </span>
                                  <span className="range-price-val tabular-nums">
                                    {starter[lang]} ·{" "}
                                    <strong>
                                      {formatPrice(starter.price, lang)}
                                    </strong>
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  className={
                                    isSubAdded
                                      ? "range-price-add is-added"
                                      : "range-price-add"
                                  }
                                  onClick={(e) =>
                                    handleOneTapAdd(
                                      range.slug,
                                      sub.id,
                                      starter.id,
                                      "card",
                                      e
                                    )
                                  }
                                  aria-label={`${t.rangeSection.oneTapAddAria}: ${sub[lang].name}`}
                                >
                                  {isSubAdded ? (
                                    <Check size={13} aria-hidden="true" />
                                  ) : (
                                    <ShoppingCart size={13} aria-hidden="true" />
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="range-card-actions">
                      <button
                        type="button"
                        className="range-quick-add"
                        onClick={() => openQuickAdd(range)}
                      >
                        <ShoppingBag size={14} aria-hidden="true" />
                        <span>{t.rangeSection.quickOrderCta}</span>
                      </button>
                      {hasRecentCardAdd ? (
                        <button
                          type="button"
                          className="button button-dark range-checkout-now"
                          onClick={openCart}
                        >
                          <span>{t.hero.checkoutNowLabel}</span>
                          <ArrowRight size={13} className="rtl-flip" />
                        </button>
                      ) : (
                        <Link
                          href={`/products/${range.slug}`}
                          className="range-explore-link"
                        >
                          <span>{t.rangeSection.viewCategory}</span>
                          <ArrowRight size={13} className="rtl-flip" />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="range-footnote">
            <span className="footnote-line" /> {t.rangeSection.footnote}
          </div>
        </section>

        <section className="story-section" id="our-story">
          <div className="story-image">
            <DynamicImageSlider
              images={STORY_IMAGES}
              alt={t.storySection.imageAria}
              loading="lazy"
              showControls={false}
              intervalMs={5000}
            />
          </div>
          <div className="story-copy">
            <p className="eyebrow">
              <span /> {t.storySection.eyebrow}
            </p>
            <h2>
              {t.storySection.titleLead}
              <br />
              <em>{t.storySection.titleAccent}</em>
            </h2>
            <p className="story-body">{t.storySection.body}</p>
            <a className="text-link" href="#contact">
              {t.storySection.cta}{" "}
              <ArrowRight size={16} className="rtl-flip" />
            </a>
          </div>
        </section>

        <section className="values-section section-pad">
          <div className="values-title">
            <p className="eyebrow">
              <span /> {t.valuesSection.eyebrow}
            </p>
            <h2>
              {t.valuesSection.titleLead}
              <br />
              <em>{t.valuesSection.titleAccent}</em>
            </h2>
          </div>
          <div className="values-list">
            <article className="value-item">
              <span className="value-icon">
                <Package size={19} />
              </span>
              <div>
                <h3>{t.valuesSection.items[0].title}</h3>
                <p>{t.valuesSection.items[0].body}</p>
              </div>
            </article>
            <article className="value-item">
              <span className="value-icon">
                <Leaf size={19} />
              </span>
              <div>
                <h3>{t.valuesSection.items[1].title}</h3>
                <p>{t.valuesSection.items[1].body}</p>
              </div>
            </article>
            <article className="value-item">
              <span className="value-icon">
                <Sparkles size={19} />
              </span>
              <div>
                <h3>{t.valuesSection.items[2].title}</h3>
                <p>{t.valuesSection.items[2].body}</p>
              </div>
            </article>
          </div>
        </section>

        <TestimonialsSection />

        <OrderTrackingSection />

        <section className="contact-section" id="contact">
          <div className="contact-inner">
            <div className="contact-copy-col">
              <p className="eyebrow light-eyebrow">
                <span /> {t.contactSection.eyebrow}
              </p>
              <h2>
                {t.contactSection.titleLead}
                <br />
                <em>{t.contactSection.titleAccent}</em>
              </h2>
              <p className="contact-lead">{t.contactSection.body}</p>
              <p className="contact-note">{t.contactSection.note}</p>
              <div className="contact-direct-links">
                {storeSettings.supportPhone.trim() && (
                  <a
                    className="contact-direct-link"
                    href={`tel:${storeSettings.supportPhone.replace(/[^\d+]/g, "")}`}
                  >
                    <Phone size={16} aria-hidden="true" />
                    <span>{t.contactSection.phoneDirectLabel}:</span>
                    <strong dir="ltr">{storeSettings.supportPhone}</strong>
                  </a>
                )}
                {storeSettings.supportEmail.trim() && (
                  <a
                    className="contact-direct-link"
                    href={`mailto:${storeSettings.supportEmail.trim()}`}
                  >
                    <Mail size={16} aria-hidden="true" />
                    <span>{t.contactSection.emailDirectLabel}:</span>
                    <strong dir="ltr">{storeSettings.supportEmail}</strong>
                  </a>
                )}
                <a className="text-link light-link" href="#order-tracking">
                  {t.nav.trackOrder}{" "}
                  <ArrowRight size={15} className="rtl-flip" />
                </a>
                <a className="text-link light-link" href="#our-range">
                  {t.contactSection.cta}{" "}
                  <ArrowRight size={15} className="rtl-flip" />
                </a>
              </div>
            </div>
            <div className="contact-aside">
              <ContactInquiryForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
