import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStore } from "@/contexts/StoreContext";
import {
  formatPrice,
  getRangeCopy,
  getSubcategoryImage,
} from "@/lib/catalog";
import { translations } from "@/lib/i18n";
import {
  createClientReferenceId,
  isValidPhoneNumber,
  recordCartOrder,
  selectOrderForTracking,
} from "@/lib/orders";
import { useFocusTrap } from "@/lib/useFocusTrap";

type OrderType = "home" | "trade";
type PaymentMethod = "cod" | "instapay";

type SavedCustomerProfile = {
  orderType?: OrderType;
  paymentMethod?: PaymentMethod;
  name?: string;
  phone?: string;
  email?: string;
  governorate?: string;
  address?: string;
};

const CUSTOMER_PROFILE_STORAGE_KEY = "alkhaleyah-customer-profile";

const EGYPT_GOVERNORATES = {
  en: [
    "Cairo",
    "Giza",
    "Alexandria",
    "Dakahlia",
    "Sharqia",
    "Gharbia",
    "Qalyubia",
    "Monufia",
    "Beheira",
    "Fayoum",
    "Beni Suef",
    "Minya",
    "Assiut",
    "Sohag",
    "Qena",
    "Luxor",
    "Aswan",
    "Port Said",
    "Suez",
    "Ismailia",
    "Red Sea",
  ],
  ar: [
    "القاهرة",
    "الجيزة",
    "الإسكندرية",
    "الدقهلية",
    "الشرقية",
    "الغربية",
    "القليوبية",
    "المنوفية",
    "البحيرة",
    "الفيوم",
    "بني سويف",
    "المنيا",
    "أسيوط",
    "سوهاج",
    "قنا",
    "الأقصر",
    "أسوان",
    "بورسعيد",
    "السويس",
    "الإسماعيلية",
    "البحر الأحمر",
  ],
} as const;

function readSavedCustomerProfile(): SavedCustomerProfile {
  try {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as SavedCustomerProfile;
  } catch {
    return {};
  }
}

type ConfirmedOrderReceipt = {
  referenceId: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  customerName: string;
  phone: string;
  email: string;
  governorate: string;
  address: string;
  notes: string;
  itemsSummary: string[];
  subtotal: number;
  summaryText: string;
  cloudSynced: boolean;
};

export function CartDrawer() {
  const {
    items,
    totalCount,
    subtotal,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { lang } = useLanguage();
  const { findVariant } = useStore();
  const [location] = useLocation();
  const c = translations[lang].cart;

  const initialProfileRef = useRef<SavedCustomerProfile | null>(null);
  if (initialProfileRef.current === null) {
    initialProfileRef.current = readSavedCustomerProfile();
  }
  const initialProfile = initialProfileRef.current;

  const drawerRef = useRef<HTMLElement>(null);
  const [orderType, setOrderType] = useState<OrderType>(
    initialProfile.orderType === "trade" ? "trade" : "home"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialProfile.paymentMethod === "instapay" ? "instapay" : "cod"
  );
  const [name, setName] = useState(() => initialProfile.name ?? "");
  const [phone, setPhone] = useState(() => initialProfile.phone ?? "");
  const [email, setEmail] = useState(() => initialProfile.email ?? "");
  const [governorate, setGovernorate] = useState(
    () => initialProfile.governorate ?? ""
  );
  const [address, setAddress] = useState(() => initialProfile.address ?? "");
  const [notes, setNotes] = useState("");
  const [showOptionalFields, setShowOptionalFields] = useState(() =>
    Boolean(initialProfile.email)
  );
  const [hasRestoredProfile] = useState(() =>
    Boolean(
      initialProfile.name ||
        initialProfile.phone ||
        initialProfile.governorate ||
        initialProfile.address
    )
  );
  const [errors, setErrors] = useState<{
    name?: string;
    contact?: string;
    email?: string;
    governorate?: string;
    address?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [orderRefId, setOrderRefId] = useState(() => createClientReferenceId());
  const [confirmedOrder, setConfirmedOrder] =
    useState<ConfirmedOrderReceipt | null>(null);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      if (
        !name.trim() &&
        !phone.trim() &&
        !email.trim() &&
        !governorate.trim() &&
        !address.trim()
      ) {
        return;
      }
      window.localStorage.setItem(
        CUSTOMER_PROFILE_STORAGE_KEY,
        JSON.stringify({
          orderType,
          paymentMethod,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          governorate: governorate.trim(),
          address: address.trim(),
        })
      );
    } catch {
      // Ignore storage failures in private contexts
    }
  }, [orderType, paymentMethod, name, phone, email, governorate, address]);

  useEffect(() => {
    if (items.length > 0 && confirmedOrder) {
      setConfirmedOrder(null);
      setOrderRefId(createClientReferenceId());
    }
  }, [items.length, confirmedOrder]);

  useFocusTrap(isOpen, drawerRef, closeCart);

  if (!isOpen) return null;

  const resolvedItems = items
    .map((item) => {
      const resolved = findVariant(
        item.categorySlug,
        item.subcategoryId,
        item.variantId
      );
      if (!resolved.range || !resolved.subcategory || !resolved.variant) {
        return null;
      }
      return {
        item,
        range: resolved.range,
        rangeCopy: getRangeCopy(resolved.range, lang),
        subcategory: resolved.subcategory,
        variant: resolved.variant,
        lineTotal: resolved.variant.price * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const itemLines = resolvedItems.map((entry, idx) => {
    const numberLabel = `${idx + 1}.`;
    return `${numberLabel} ${entry.rangeCopy.title} — ${entry.subcategory[lang].name} (${entry.variant[lang]} × ${entry.item.quantity}) = ${formatPrice(entry.lineTotal, lang)}`;
  });

  const paymentLabel =
    paymentMethod === "instapay" ? c.paymentInstapay : c.paymentCod;

  const buildCombinedNotes = () =>
    [
      `${c.governorateLabel}: ${governorate.trim()}`,
      `${c.addressLabel}: ${address.trim()}`,
      `${c.paymentMethodLabel}: ${paymentLabel}`,
      ...(notes.trim() ? [`${c.notesLabel}: ${notes.trim()}`] : []),
    ].join(" | ");

  const buildOrderSummaryText = (refId: string) =>
    [
      c.summaryGreeting,
      `${c.orderRefLabel}: ${refId}`,
      `${c.orderTypeLabel}: ${orderType === "trade" ? c.typeTrade : c.typeHome}`,
      `${c.paymentMethodLabel}: ${paymentLabel}`,
      "",
      ...itemLines,
      "",
      `${c.subtotalLabel}: ${formatPrice(subtotal, lang)}`,
      ...(name.trim() ? [`${c.nameLabel}: ${name.trim()}`] : []),
      ...(phone.trim() ? [`${c.phoneLabel}: ${phone.trim()}`] : []),
      ...(email.trim() ? [`${c.emailLabel}: ${email.trim()}`] : []),
      ...(governorate.trim()
        ? [`${c.governorateLabel}: ${governorate.trim()}`]
        : []),
      ...(address.trim() ? [`${c.addressLabel}: ${address.trim()}`] : []),
      ...(notes.trim() ? [`${c.notesLabel}: ${notes.trim()}`] : []),
      c.noteConfirm,
    ].join("\n");

  const validateCheckout = () => {
    const nextErrors: {
      name?: string;
      contact?: string;
      email?: string;
      governorate?: string;
      address?: string;
    } = {};

    if (!name.trim()) {
      nextErrors.name = c.errors.nameRequired;
    }
    const phoneTrimmed = phone.trim();
    const emailTrimmed = email.trim();
    if (!phoneTrimmed && !emailTrimmed) {
      nextErrors.contact = c.errors.contactRequired;
    } else if (phoneTrimmed && !isValidPhoneNumber(phoneTrimmed)) {
      nextErrors.contact = c.errors.phoneInvalid;
    }
    if (emailTrimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      nextErrors.email = c.errors.emailInvalid;
      setShowOptionalFields(true);
    }
    if (!governorate.trim()) {
      nextErrors.governorate = c.errors.governorateRequired;
    }
    if (!address.trim()) {
      nextErrors.address = c.errors.addressRequired;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (resolvedItems.length === 0 || submitting) return;
    if (!validateCheckout()) return;

    setSubmitting(true);
    const itemsSummary = resolvedItems.map(
      (entry) =>
        `${entry.rangeCopy.title} — ${entry.subcategory[lang].name} (${entry.variant[lang]} × ${entry.item.quantity})`
    );
    const currentSubtotal = subtotal;
    const summaryText = buildOrderSummaryText(orderRefId);
    const combinedNotes = buildCombinedNotes();

    try {
      const saved = await recordCartOrder({
        referenceId: orderRefId,
        orderType,
        customerName: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        itemsSummary,
        subtotal: currentSubtotal,
        notes: combinedNotes,
      });

      setConfirmedOrder({
        referenceId: saved.referenceId,
        orderType,
        paymentMethod,
        customerName: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        governorate: governorate.trim(),
        address: address.trim(),
        notes: notes.trim(),
        itemsSummary,
        subtotal: currentSubtotal,
        summaryText,
        cloudSynced: saved.cloudSynced !== false,
      });
      setCopied(false);
      clearCart();
      setOrderRefId(createClientReferenceId());
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyConfirmed = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleTrackConfirmed = () => {
    if (!confirmedOrder) return;
    const refId = confirmedOrder.referenceId;
    closeCart();
    selectOrderForTracking(refId);
  };

  const handleContinueAfterConfirm = () => {
    setConfirmedOrder(null);
    closeCart();
  };

  return (
    <div
      className="cart-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCart();
      }}
    >
      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div className="cart-drawer-head">
          <div>
            <div className="cart-title-row">
              <h2 id="cart-drawer-title">{c.title}</h2>
              {totalCount > 0 && !confirmedOrder && (
                <span className="cart-count-tag">
                  {totalCount} {c.itemsCountSuffix}
                </span>
              )}
            </div>
            <p className="cart-subtitle">{c.subtitle}</p>
          </div>
          <button
            type="button"
            className="cart-close-btn"
            onClick={closeCart}
            aria-label={c.closeAria}
          >
            <X size={20} />
          </button>
        </div>

        <div className="cart-drawer-body">
          {confirmedOrder ? (
            <div
              className="cart-confirmed-card"
              aria-live="polite"
              data-testid="cart-order-confirmed"
            >
              <div className="inquiry-success-head">
                <span className="inquiry-success-icon" aria-hidden="true">
                  <Check size={18} />
                </span>
                <div>
                  <h3>{c.confirmedTitle}</h3>
                  <p className="inquiry-ref">
                    {c.orderRefLabel}:{" "}
                    <strong className="tabular-nums" dir="ltr">
                      {confirmedOrder.referenceId}
                    </strong>
                  </p>
                </div>
              </div>
              <p className="inquiry-success-body">{c.confirmedBody}</p>

              {!confirmedOrder.cloudSynced && (
                <p className="cart-offline-note" role="status">
                  {c.offlineSavedNote}
                </p>
              )}

              <dl className="inquiry-summary-list">
                <div>
                  <dt>{c.orderTypeLabel}</dt>
                  <dd>
                    {confirmedOrder.orderType === "trade"
                      ? c.typeTrade
                      : c.typeHome}
                  </dd>
                </div>
                <div>
                  <dt>{c.paymentMethodLabel}</dt>
                  <dd>
                    {confirmedOrder.paymentMethod === "instapay"
                      ? c.paymentInstapay
                      : c.paymentCod}
                  </dd>
                </div>
                <div>
                  <dt>{c.nameLabel}</dt>
                  <dd>{confirmedOrder.customerName}</dd>
                </div>
                {confirmedOrder.phone && (
                  <div>
                    <dt>{c.phoneLabel}</dt>
                    <dd dir="ltr">{confirmedOrder.phone}</dd>
                  </div>
                )}
                {confirmedOrder.email && (
                  <div>
                    <dt>{c.emailLabel}</dt>
                    <dd dir="ltr">{confirmedOrder.email}</dd>
                  </div>
                )}
                <div>
                  <dt>{c.governorateLabel}</dt>
                  <dd>{confirmedOrder.governorate}</dd>
                </div>
                <div>
                  <dt>{c.addressLabel}</dt>
                  <dd>{confirmedOrder.address}</dd>
                </div>
                <div>
                  <dt>{c.subtotalLabel}</dt>
                  <dd className="tabular-nums">
                    <strong>{formatPrice(confirmedOrder.subtotal, lang)}</strong>
                  </dd>
                </div>
              </dl>

              <ul className="tracking-items-list">
                {confirmedOrder.itemsSummary.map((line, idx) => (
                  <li key={`confirmed-item-${idx}`}>{line}</li>
                ))}
              </ul>

              <div className="cart-confirmed-actions">
                <button
                  type="button"
                  className="button button-dark cart-submit-btn"
                  onClick={handleTrackConfirmed}
                >
                  <ShoppingBag size={15} aria-hidden="true" />
                  <span>{c.trackOrderButton}</span>
                </button>
                <button
                  type="button"
                  className="button button-accent cart-copy-btn"
                  onClick={handleCopyConfirmed}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copied ? c.copied : c.copyOrder}</span>
                </button>
                <button
                  type="button"
                  className="text-link cart-continue-link"
                  onClick={handleContinueAfterConfirm}
                >
                  {c.confirmedContinueButton}
                </button>
              </div>
            </div>
          ) : resolvedItems.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-icon" aria-hidden="true">
                <ShoppingBag size={26} />
              </span>
              <h3>{c.emptyTitle}</h3>
              <p>{c.emptyBody}</p>
              {location === "/" ? (
                <a
                  href="#our-range"
                  className="button button-dark"
                  onClick={closeCart}
                >
                  {c.browseButton}
                </a>
              ) : (
                <Link
                  href="/#our-range"
                  className="button button-dark"
                  onClick={closeCart}
                >
                  {c.browseButton}
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="cart-items-list">
                {resolvedItems.map(
                  ({
                    item,
                    range,
                    rangeCopy,
                    subcategory,
                    variant,
                    lineTotal,
                  }) => (
                    <div key={item.key} className="cart-item">
                      <img
                        src={getSubcategoryImage(range, subcategory)}
                        alt={subcategory[lang].name}
                        className="cart-item-thumb"
                        referrerPolicy="no-referrer"
                      />
                      <div className="cart-item-info">
                        <span className="cart-item-category">
                          {rangeCopy.title}
                        </span>
                        <h3 className="cart-item-title">
                          {subcategory[lang].name}
                        </h3>
                        <div className="cart-item-meta-row">
                          <span className="cart-item-variant">
                            {variant[lang]} · {formatPrice(variant.price, lang)}
                          </span>
                          <strong className="cart-item-line-total">
                            {formatPrice(lineTotal, lang)}
                          </strong>
                        </div>
                        <div className="cart-item-controls">
                          <div className="qty-stepper">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.key, item.quantity - 1)
                              }
                              aria-label={c.decreaseAria}
                            >
                              <Minus size={13} />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.key, item.quantity + 1)
                              }
                              aria-label={c.increaseAria}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="cart-remove-btn"
                            onClick={() => removeItem(item.key)}
                            aria-label={c.removeAria}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="cart-clear-row">
                <button
                  type="button"
                  className="cart-clear-btn"
                  onClick={clearCart}
                >
                  {c.clearCart}
                </button>
              </div>

              <div className="cart-customer-form">
                <div className="cart-section-head">
                  <p className="cart-section-label">{c.customerSectionTitle}</p>
                  {hasRestoredProfile && (
                    <span className="cart-saved-hint">
                      {c.savedDetailsBadge}
                    </span>
                  )}
                </div>

                <div
                  className="inquiry-type-group"
                  role="radiogroup"
                  aria-label={c.orderTypeLabel}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={orderType === "home"}
                    className={
                      orderType === "home"
                        ? "inquiry-type-btn is-selected"
                        : "inquiry-type-btn"
                    }
                    onClick={() => setOrderType("home")}
                  >
                    {c.typeHome}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={orderType === "trade"}
                    className={
                      orderType === "trade"
                        ? "inquiry-type-btn is-selected"
                        : "inquiry-type-btn"
                    }
                    onClick={() => setOrderType("trade")}
                  >
                    {c.typeTrade}
                  </button>
                </div>

                <div className="cart-form-fields">
                  <div className="cart-fields-row">
                    <label className="inquiry-field">
                      <span className="inquiry-label">{c.nameLabel}</span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) {
                            setErrors((prev) => ({ ...prev, name: undefined }));
                          }
                        }}
                        placeholder={c.namePlaceholder}
                        autoComplete="name"
                      />
                      {errors.name && (
                        <span className="inquiry-error" role="alert">
                          {errors.name}
                        </span>
                      )}
                    </label>
                    <label className="inquiry-field">
                      <span className="inquiry-label">{c.phoneLabel}</span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.contact) {
                            setErrors((prev) => ({
                              ...prev,
                              contact: undefined,
                            }));
                          }
                        }}
                        placeholder={c.phonePlaceholder}
                        autoComplete="tel"
                        dir="ltr"
                      />
                      {errors.contact && (
                        <span className="inquiry-error" role="alert">
                          {errors.contact}
                        </span>
                      )}
                    </label>
                  </div>

                  <label className="inquiry-field">
                    <span className="inquiry-label">{c.governorateLabel}</span>
                    <input
                      type="text"
                      list="alkhaleyah-governorates"
                      value={governorate}
                      onChange={(e) => {
                        setGovernorate(e.target.value);
                        if (errors.governorate) {
                          setErrors((prev) => ({
                            ...prev,
                            governorate: undefined,
                          }));
                        }
                      }}
                      placeholder={c.governoratePlaceholder}
                      autoComplete="address-level1"
                    />
                    <datalist id="alkhaleyah-governorates">
                      {EGYPT_GOVERNORATES[lang].map((gov) => (
                        <option key={gov} value={gov} />
                      ))}
                    </datalist>
                    {errors.governorate && (
                      <span className="inquiry-error" role="alert">
                        {errors.governorate}
                      </span>
                    )}
                  </label>

                  <label className="inquiry-field">
                    <span className="inquiry-label">{c.addressLabel}</span>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (errors.address) {
                          setErrors((prev) => ({
                            ...prev,
                            address: undefined,
                          }));
                        }
                      }}
                      placeholder={c.addressPlaceholder}
                      autoComplete="street-address"
                    />
                    {errors.address && (
                      <span className="inquiry-error" role="alert">
                        {errors.address}
                      </span>
                    )}
                  </label>

                  <div className="inquiry-group">
                    <span className="inquiry-label">{c.paymentMethodLabel}</span>
                    <div
                      className="inquiry-type-group"
                      role="radiogroup"
                      aria-label={c.paymentMethodLabel}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentMethod === "cod"}
                        className={
                          paymentMethod === "cod"
                            ? "inquiry-type-btn is-selected"
                            : "inquiry-type-btn"
                        }
                        onClick={() => setPaymentMethod("cod")}
                      >
                        {c.paymentCod}
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentMethod === "instapay"}
                        className={
                          paymentMethod === "instapay"
                            ? "inquiry-type-btn is-selected"
                            : "inquiry-type-btn"
                        }
                        onClick={() => setPaymentMethod("instapay")}
                      >
                        {c.paymentInstapay}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="cart-optional-toggle"
                    onClick={() => setShowOptionalFields((prev) => !prev)}
                    aria-expanded={showOptionalFields}
                  >
                    {showOptionalFields ? (
                      <ChevronUp size={14} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={14} aria-hidden="true" />
                    )}
                    <span>
                      {showOptionalFields
                        ? c.optionalDetailsHide
                        : c.optionalDetailsShow}
                    </span>
                  </button>

                  {showOptionalFields && (
                    <div className="cart-optional-fields">
                      <label className="inquiry-field">
                        <span className="inquiry-label">{c.emailLabel}</span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.contact || errors.email) {
                              setErrors((prev) => ({
                                ...prev,
                                contact: undefined,
                                email: undefined,
                              }));
                            }
                          }}
                          placeholder={c.emailPlaceholder}
                          autoComplete="email"
                          dir="ltr"
                        />
                        {errors.email && (
                          <span className="inquiry-error" role="alert">
                            {errors.email}
                          </span>
                        )}
                      </label>

                      <label className="inquiry-field">
                        <span className="inquiry-label">{c.notesLabel}</span>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={c.notesPlaceholder}
                        />
                      </label>
                    </div>
                  )}
                </div>
                {(!name.trim() ||
                  (!phone.trim() && !email.trim()) ||
                  !governorate.trim() ||
                  !address.trim()) && (
                  <p className="cart-contact-hint">{c.missingContactHint}</p>
                )}
              </div>
            </>
          )}
        </div>

        {resolvedItems.length > 0 && !confirmedOrder && (
          <div className="cart-drawer-foot">
            <div className="cart-subtotal-row">
              <span>{c.subtotalLabel}</span>
              <strong>{formatPrice(subtotal, lang)}</strong>
            </div>
            <p className="cart-delivery-note">{c.deliveryEstimateNote}</p>
            <button
              type="button"
              className="button button-dark cart-submit-btn"
              disabled={submitting}
              onClick={() => void handlePlaceOrder()}
              data-testid="cart-submit-order-btn"
            >
              <Send size={16} aria-hidden="true" />
              <span>
                {submitting ? c.submittingOrderButton : c.placeOrderButton}
              </span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
