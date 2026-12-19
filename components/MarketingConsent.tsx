"use client";

import {
  BarChart3,
  Check,
  Cookie,
  Megaphone,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  evaluateConsentState,
  configureGoogleConsentMode,
  googleAdsPageConfig,
  googleAdsLeadPayload,
  type ConsentChoice,
  type MarketingSettings,
} from "@/lib/marketing/consent";

import { startWebsiteCallForwarding, type ForwardingNumber } from "@/lib/marketing/phoneForwarding";
import { ensureGoogleTagQueue } from "@/lib/marketing/googleTagQueue";
import { admissionReceipt, sendAdmissionMeasurement } from "@/lib/marketing/admissionMeasurement";

export { evaluateConsentState, type ConsentChoice, type MarketingSettings };

type MarketingConsentProps = {
  settings: MarketingSettings;
};

type MetaPixelFunction = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
  push: MetaPixelFunction;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: MetaPixelFunction;
    _fbq?: MetaPixelFunction;
  }
}

const consentStorageKey = "kidzee-cookie-consent-v1";
const consentVersion = 1 as const;

function readStoredConsent(): ConsentChoice | null {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(consentStorageKey) ?? "null",
    ) as Partial<ConsentChoice> | null;

    if (
      !parsed ||
      parsed.version !== consentVersion ||
      typeof parsed.analytics !== "boolean" ||
      typeof parsed.marketing !== "boolean"
    ) {
      return null;
    }

    return {
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      decidedAt:
        typeof parsed.decidedAt === "string"
          ? parsed.decidedAt
          : new Date().toISOString(),
      version: consentVersion,
    };
  } catch {
    return null;
  }
}

function saveStoredConsent(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(
      consentStorageKey,
      JSON.stringify(choice),
    );
  } catch {
    // The visitor's current choice still applies for this page session.
  }
}

function ensureGtag() {
  return ensureGoogleTagQueue(window);
}

function addExternalScript(id: string, source: string) {
  if (document.getElementById(id)) {
    return;
  }

  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = source;
  document.head.appendChild(script);
}

function loadGoogleTagManager(containerId: string) {
  if (document.getElementById("kidzee-google-tag-manager")) {
    return;
  }

  window.dataLayer ??= [];
  window.dataLayer.push({
    "gtm.start": Date.now(),
    event: "gtm.js",
  });

  addExternalScript(
    "kidzee-google-tag-manager",
    `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(
      containerId,
    )}`,
  );
}

function loadGoogleTag(
  scriptId: string,
  loadingId: string,
) {
  const gtag = ensureGtag();

  addExternalScript(
    scriptId,
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
      loadingId,
    )}`,
  );

  if (!document.documentElement.dataset.kidzeeGoogleTagStarted) {
    document.documentElement.dataset.kidzeeGoogleTagStarted = "true";
    gtag("js", new Date());
  }

  return gtag;
}

function loadMetaPixel(pixelId: string) {
  if (!window.fbq) {
    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        fbq.queue.push(args);
      }
    }) as MetaPixelFunction;

    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;

    window.fbq = fbq;
    window._fbq = fbq;
  }

  addExternalScript(
    "kidzee-meta-pixel",
    "https://connect.facebook.net/en_US/fbevents.js",
  );

  if (
    document.documentElement.dataset.kidzeeMetaPixelId !== pixelId
  ) {
    window.fbq("init", pixelId);
    document.documentElement.dataset.kidzeeMetaPixelId = pixelId;
  }

  window.fbq("consent", "grant");

  return window.fbq;
}

function updateGoogleConsent(choice: ConsentChoice | null) {
  const tag = ensureGtag();
  configureGoogleConsentMode(tag, choice, document.documentElement.dataset.kidzeeConsentDefaultSet === "true");
  document.documentElement.dataset.kidzeeConsentDefaultSet = "true";
  return tag;
}


function ToggleChoice({
  checked,
  disabled = false,
  label,
  description,
  icon,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  description: string;
  icon: React.ReactNode;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#E8E0EB] bg-[#FAF8FB] p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F1E7F6] text-[#5B2A86]">
          {icon}
        </span>
        <div>
          <p className="text-sm font-black text-[#2D1736]">{label}</p>
          <p className="mt-1 text-xs font-semibold leading-5 text-[#756A79]">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          "relative mt-1 h-8 w-14 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5B2A86]/20 disabled:cursor-not-allowed disabled:opacity-60",
          checked ? "bg-[#5B2A86]" : "bg-[#CFC6D3]",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1 h-6 w-6 rounded-full bg-white shadow-sm transition",
            checked ? "left-7" : "left-1",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

export default function MarketingConsent({
  settings,
}: MarketingConsentProps) {
  const pathname = usePathname();
  const isAdminOrApi = Boolean(
    pathname?.startsWith("/admin") || pathname?.startsWith("/api"),
  );
  const [hydrated, setHydrated] = useState(false);
  const [consent, setConsent] = useState<ConsentChoice | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState(false);
  const [draftMarketing, setDraftMarketing] = useState(false);
  const [staffExcluded, setStaffExcluded] = useState<boolean | null>(null);
  const [phoneForwarding, setPhoneForwarding] = useState<ForwardingNumber | null>(null);
  const lastGooglePage = useRef("");
  const lastMetaPage = useRef("");
  const recordedConversions = useRef(new Set<string>());

  const analyticsAvailable = Boolean(
    settings.analyticsEnabled &&
      (settings.googleTagManagerId || settings.googleAnalyticsId),
  );
  const googleAdsAvailable = Boolean(
    settings.advertisingEnabled && settings.googleAdsId,
  );
  const metaAvailable = Boolean(
    settings.metaPixelEnabled && settings.metaPixelId,
  );
  const marketingAvailable = googleAdsAvailable || metaAvailable;
  const advancedGoogleAds = Boolean(settings.googleAdsAdvancedConsentMode && googleAdsAvailable && !settings.googleTagManagerId);
  const optionalTrackingAvailable =
    analyticsAvailable || marketingAvailable;

  const serviceSummary = useMemo(() => {
    const services: string[] = [];

    if (analyticsAvailable) {
      services.push("website analytics");
    }

    if (googleAdsAvailable) {
      services.push("Google Ads");
    }

    if (metaAvailable) {
      services.push("Meta Pixel");
    }

    return services.join(", ");
  }, [analyticsAvailable, googleAdsAvailable, metaAvailable]);

  useEffect(() => {
    if (isAdminOrApi) return;
    let active = true;
    void fetch("/api/website/internal-status", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((response) => response.ok ? response.json() : { excluded: true })
      .then((result: { excluded?: boolean }) => {
        if (active) setStaffExcluded(result.excluded !== false);
      })
      .catch(() => {
        if (active) setStaffExcluded(true);
      });
    return () => {
      active = false;
    };
  }, [isAdminOrApi]);

  useEffect(() => {
    if (isAdminOrApi) return;
    if (staffExcluded === null) return;
    const timeoutId = window.setTimeout(() => {
      if (staffExcluded) {
        setHydrated(true);
        setShowBanner(false);
        return;
      }
      if (!optionalTrackingAvailable) {
        setHydrated(true);
        return;
      }

      const storedConsent = readStoredConsent();
      setConsent(storedConsent);
      setDraftAnalytics(storedConsent?.analytics ?? false);
      setDraftMarketing(storedConsent?.marketing ?? false);
      setShowBanner(!storedConsent);
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [isAdminOrApi, optionalTrackingAvailable, staffExcluded]);

  useEffect(() => {
    const state = evaluateConsentState({
      settings,
      consent,
      pathname,
      staffExcluded: Boolean(staffExcluded),
    });

    if (!hydrated || staffExcluded === null || state.isExcluded || (!consent && !advancedGoogleAds) || !optionalTrackingAvailable) {
      return;
    }


    if (!consent?.marketing && window.fbq) {
      window.fbq("consent", "revoke");
    }

    const hasAnyGoogleConsent = Boolean(consent?.analytics || consent?.marketing);

    if (hasAnyGoogleConsent || advancedGoogleAds || window.gtag) {
      const gtag = updateGoogleConsent(consent);

      if (state.loadedGtm) {
        loadGoogleTagManager(settings.googleTagManagerId);
      }

      if (state.loadedDirectGa4 || state.loadedGoogleAds) {
        const loadingId = state.loadedDirectGa4
          ? settings.googleAnalyticsId
          : settings.googleAdsId;
        loadGoogleTag("kidzee-google-tag", loadingId);
      }

      if (
        state.configuredGa4Direct &&
        document.documentElement.dataset.kidzeeGaConfigured !==
          settings.googleAnalyticsId
      ) {
        gtag("config", settings.googleAnalyticsId, {
          send_page_view: false,
          anonymize_ip: true,
        });
        document.documentElement.dataset.kidzeeGaConfigured =
          settings.googleAnalyticsId;
      }

      if (
        state.configuredAdsDirect &&
        document.documentElement.dataset.kidzeeAdsConfigured !==
          settings.googleAdsId + ":" + String(consent?.marketing === true)
      ) {
        gtag("config", settings.googleAdsId, googleAdsPageConfig(consent, window.location.href, document.referrer));
        document.documentElement.dataset.kidzeeAdsConfigured =
          settings.googleAdsId + ":" + String(consent?.marketing === true);
      }

      const phoneConversionKey = `${settings.googleAdsId}/${settings.googleAdsPhoneConversionLabel}:${settings.googleAdsPhoneConversionNumber}`;
      if (
        consent?.marketing &&
        state.configuredAdsDirect &&
        settings.googleAdsPhoneConversionLabel &&
        settings.googleAdsPhoneConversionNumber &&
        document.documentElement.dataset.kidzeeAdsPhoneConfigured !==
          phoneConversionKey
      ) {
        gtag(
          "config",
          `${settings.googleAdsId}/${settings.googleAdsPhoneConversionLabel}`,
          {
            phone_conversion_number:
              settings.googleAdsPhoneConversionNumber,
            phone_conversion_callback: (formattedNumber: string, mobileNumber: string) => {
              setPhoneForwarding(current =>
                current?.formattedNumber === formattedNumber && current?.mobileNumber === mobileNumber && current?.originalNumber === settings.googleAdsPhoneConversionNumber
                  ? current : { originalNumber: settings.googleAdsPhoneConversionNumber, formattedNumber, mobileNumber });
            },
          },
        );
        document.documentElement.dataset.kidzeeAdsPhoneConfigured =
          phoneConversionKey;
      }
    }

    if (state.loadedMetaPixel) {
      loadMetaPixel(settings.metaPixelId);
    }

    const pageLocation = window.location.href;

    if (state.canEmitDirectPageView && window.gtag) {
      if (lastGooglePage.current !== pageLocation) {
        window.gtag("event", "page_view", {
          page_title: document.title,
          page_location: pageLocation,
          page_path: `${window.location.pathname}${window.location.search}`,
        });
        lastGooglePage.current = pageLocation;
      }
    }

    if (state.canEmitMetaLead && window.fbq) {
      if (lastMetaPage.current !== pageLocation) {
        window.fbq("track", "PageView");
        lastMetaPage.current = pageLocation;
      }
    }
  }, [
    analyticsAvailable,
    advancedGoogleAds,
    hydrated,
    settings,
    consent,
    googleAdsAvailable,
    metaAvailable,
    optionalTrackingAvailable,
    pathname,
    settings.googleAdsId,
    settings.googleAdsPhoneConversionLabel,
    settings.googleAdsPhoneConversionNumber,
    settings.googleAnalyticsId,
    settings.googleTagManagerId,
    settings.metaPixelId,
    staffExcluded,
  ]);

  useEffect(() => {
    if (!hydrated || isAdminOrApi || staffExcluded !== false || !consent?.marketing ||
        !googleAdsAvailable || !phoneForwarding || phoneForwarding.originalNumber !== settings.googleAdsPhoneConversionNumber) return;
    return startWebsiteCallForwarding(phoneForwarding);
  }, [hydrated, isAdminOrApi, staffExcluded, consent?.marketing, googleAdsAvailable, phoneForwarding, settings.googleAdsPhoneConversionNumber, pathname]);

  useEffect(() => {
    function recordMetaContactIntent(method: "whatsapp" | "phone") {
      const key = `meta_${method}_click_session`;
      if (
        !consent?.marketing ||
        !metaAvailable ||
        !window.fbq ||
        recordedConversions.current.has(key)
      ) {
        return;
      }

      recordedConversions.current.add(key);
      // A click indicates contact intent, not a confirmed chat, call or lead.
      window.fbq("trackCustom", method === "whatsapp" ? "WhatsAppClickIntent" : "PhoneClickIntent");
    }

    function recordWhatsAppClick() {
      if (staffExcluded !== false || !hydrated || !consent?.marketing || !readStoredConsent()?.marketing) return;
      recordMetaContactIntent("whatsapp");
      if (
        !googleAdsAvailable ||
        !window.gtag ||
        recordedConversions.current.has("whatsapp_click_session")
      ) {
        return;
      }

      recordedConversions.current.add("whatsapp_click_session");
      const whatsAppLabel =
        settings.googleAdsWhatsAppConversionLabel || "KFirCLj2lYAdEKD97PpC";
      window.gtag("event", "conversion", {
        send_to: `${settings.googleAdsId}/${whatsAppLabel}`,
        value: 1.0,
        currency: "INR",
      });
    }

    function handleWhatsAppLinkClick(event: MouseEvent) {
      if (
        isAdminOrApi ||
        staffExcluded !== false || !hydrated ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      // The saved enquiry already emitted the lead conversion. Its optional
      // WhatsApp continuation is tracked with that reference by AdmissionForm.
      if (anchor.dataset.enquiryReference) return;

      const url = new URL(anchor.href);
      if (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com") {
        recordWhatsAppClick();
      } else if (url.protocol === "tel:") {
        recordMetaContactIntent("phone");
      }
    }

    function handleWebsiteEvent(event: Event) {
      if (
        isAdminOrApi ||
        staffExcluded !== false || !hydrated ||
        (!consent?.marketing && !consent?.analytics && !advancedGoogleAds)
      ) {
        return;
      }

      const customEvent = event as CustomEvent<{
        eventType?: string;
        eventName?: string;
        enquiryNumber?: string;
      }>;

      if (customEvent.detail?.eventType === "WHATSAPP_CLICK") {
        // A form can open WhatsApp after saving the same enquiry. Count only
        // independent chat clicks, not that post-form handoff as another lead.
        if (!customEvent.detail.enquiryNumber) recordWhatsAppClick();
        return;
      }

      if (customEvent.detail?.eventType === "PHONE_CLICK") {
        recordMetaContactIntent("phone");
        return;
      }

      const enquiryNumber = customEvent.detail?.enquiryNumber?.trim() ?? "";
      const eventName = customEvent.detail?.eventName?.trim().toLowerCase() ?? "";
      if (
        customEvent.detail?.eventType !== "FORM_SUBMITTED" ||
        !enquiryNumber ||
        eventName.startsWith("career_")
      ) {
        return;
      }

      const receipt = admissionReceipt(event);
      if ((eventName === "admissions_page_enquiry_submitted" || eventName === "website_enquiry_submitted") && !receipt) return;
      if (receipt && receipt.canMeasure !== true) return;
      const conversionKey = enquiryNumber;

      if (recordedConversions.current.has(conversionKey)) {
        return;
      }

      recordedConversions.current.add(conversionKey);

      if (
        consent?.analytics &&
        analyticsAvailable &&
        window.gtag
      ) {
        window.gtag("event", "generate_lead", {
          event_category: "Admissions",
          event_label: enquiryNumber,
          value: 1.0,
          currency: "INR",
          transaction_id: enquiryNumber,
        });
      }

      // Consent can be withdrawn in another tab while the save is in flight.
      const marketingAllowed = consent?.marketing === true && readStoredConsent()?.marketing === true;
      const googlePayload = googleAdsLeadPayload({
        settings, consent: { ...consent, marketing: marketingAllowed }, enquiryNumber,
        pageUrl: window.location.href, referrer: document.referrer,
      });
      if (googlePayload && window.gtag && (!consent?.marketing || marketingAllowed)) {
        try {
          sendAdmissionMeasurement(window.gtag, googlePayload, receipt,
            marketingAllowed && !settings.googleTagManagerId);
        } catch {
          // The enquiry is already saved. Never retry a form because a tag failed.
        }
      }

      if (marketingAllowed && metaAvailable && window.fbq) {
        window.fbq(
          "track",
          "Lead",
          {
            content_name: "Website admission enquiry",
            value: 1.0,
            currency: "INR",
          },
          {
            eventID: conversionKey,
          },
        );
      }
    }

    document.addEventListener("click", handleWhatsAppLinkClick, true);
    window.addEventListener("kidzee:website-event", handleWebsiteEvent);

    return () => {
      document.removeEventListener("click", handleWhatsAppLinkClick, true);
      window.removeEventListener(
        "kidzee:website-event",
        handleWebsiteEvent,
      );
    };
  }, [
    analyticsAvailable,
    advancedGoogleAds,
    settings,
    hydrated,
    consent,
    consent?.analytics,
    consent?.marketing,
    googleAdsAvailable,
    isAdminOrApi,
    metaAvailable,
    settings.googleAdsConversionLabel,
    settings.googleAdsId,
    settings.googleAdsWhatsAppConversionLabel,
    staffExcluded,
  ]);

  function applyChoice(analytics: boolean, marketing: boolean) {
    const choice: ConsentChoice = {
      analytics: analyticsAvailable ? analytics : false,
      marketing: marketingAvailable ? marketing : false,
      decidedAt: new Date().toISOString(),
      version: consentVersion,
    };

    saveStoredConsent(choice);
    setConsent(choice);
    setDraftAnalytics(choice.analytics);
    setDraftMarketing(choice.marketing);
    setShowBanner(false);
    setShowPreferences(false);

    window.dispatchEvent(
      new CustomEvent("kidzee:consent-change", {
        detail: choice,
      }),
    );
  }

  function openPreferences() {
    setDraftAnalytics(consent?.analytics ?? false);
    setDraftMarketing(consent?.marketing ?? false);
    setShowPreferences(true);
    setShowBanner(false);
  }

  if (isAdminOrApi || !hydrated || !optionalTrackingAvailable) {
    return null;
  }

  return (
    <>
      {showBanner ? (
        <section
          role="dialog"
          aria-labelledby="cookie-banner-title"
          aria-describedby="cookie-banner-description"
          className="fixed inset-x-0 bottom-0 z-[80] border-t border-[#E3D9E8] bg-white shadow-[0_-4px_24px_rgba(35,15,43,0.12)] sm:inset-x-3 sm:bottom-3 sm:rounded-2xl sm:border sm:shadow-[0_12px_40px_rgba(35,15,43,0.2)]"
        >
          {/* ─── Mobile: slim single-row ribbon ─── */}
          <div className="flex items-center gap-2 px-3 py-2.5 sm:hidden">
            <p
              id="cookie-banner-title"
              className="mr-auto min-w-0 text-xs font-bold leading-tight text-[#4D4052]"
            >
              {googleAdsAvailable ? "Accept to allow ad matching with your hashed mobile number." : "We use cookies to improve your experience."}{" "}
              {advancedGoogleAds && "Limited measurement runs without cookies. "}
              <Link
                href="/privacy-policy"
                className="font-black text-[#5B2A86] underline"
              >
                Privacy
              </Link>
            </p>
            <button
              type="button"
              onClick={() => applyChoice(true, true)}
              className="shrink-0 rounded-xl bg-[#5B2A86] px-3.5 py-2 text-xs font-black text-white"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => applyChoice(false, false)}
              className="shrink-0 rounded-xl border border-[#D9CEDF] bg-white px-3 py-2 text-xs font-black text-[#4D4052]"
            >
              Decline
            </button>
          </div>

          {/* ─── Desktop / Tablet: compact horizontal bar ─── */}
          <div className="mx-auto hidden max-w-5xl items-center gap-4 p-4 sm:flex">
            <Cookie aria-hidden="true" size={18} className="shrink-0 text-[#5B2A86]" />
            <p
              id="cookie-banner-description"
              className="mr-auto min-w-0 text-sm font-semibold leading-5 text-[#716576]"
            >
              We use {serviceSummary} to measure admission enquiries. {googleAdsAvailable && "With your permission, Google can match your enquiry to an ad using your hashed mobile number. "}{advancedGoogleAds ? "If you decline, limited measurement runs without cookies or contact details." : ""}{" "}
              <Link
                href="/privacy-policy"
                className="font-black text-[#5B2A86] hover:underline"
              >
                Privacy Policy
              </Link>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => applyChoice(true, true)}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#5B2A86] px-4 text-sm font-black text-white transition hover:bg-[#4B206F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5B2A86]/20"
              >
                <Check aria-hidden="true" size={15} />
                Accept all
              </button>
              <button
                type="button"
                onClick={() => applyChoice(false, false)}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#D9CEDF] bg-white px-4 text-sm font-black text-[#4D4052] transition hover:border-[#BFAFC7] hover:text-[#5B2A86]"
              >
                Necessary only
              </button>
              <button
                type="button"
                onClick={openPreferences}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-black text-[#5B2A86] transition hover:bg-[#F2EAF6]"
              >
                <SlidersHorizontal aria-hidden="true" size={14} />
                Choose
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {showPreferences ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-[#211128]/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-5"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && consent) {
              setShowPreferences(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white shadow-[0_28px_90px_rgba(25,10,31,0.38)]"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EDE6F0] bg-white/95 p-5 backdrop-blur sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3EAF8] text-[#5B2A86]">
                  <SlidersHorizontal aria-hidden="true" size={20} />
                </span>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.13em] text-[#7A459C]">
                    Privacy controls
                  </p>
                  <h2
                    id="cookie-preferences-title"
                    className="mt-1 text-xl font-black text-[#2D1736]"
                  >
                    Choose your cookie preferences
                  </h2>
                </div>
              </div>

              {consent ? (
                <button
                  type="button"
                  onClick={() => setShowPreferences(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E2D9E6] text-[#66596B] transition hover:bg-[#F6F1F8] hover:text-[#2D1736]"
                  aria-label="Close cookie preferences"
                >
                  <X aria-hidden="true" size={19} />
                </button>
              ) : null}
            </div>

            <div className="space-y-3 p-5 sm:p-6">
              <ToggleChoice
                checked
                disabled
                label="Necessary website functions"
                description="Required for security, forms, navigation and remembering your privacy choice. These cannot be switched off."
                icon={<ShieldCheck aria-hidden="true" size={19} />}
                onChange={() => undefined}
              />

              {analyticsAvailable ? (
                <ToggleChoice
                  checked={draftAnalytics}
                  label="Website analytics"
                  description="Helps us understand which pages parents use and improve the admission journey."
                  icon={<BarChart3 aria-hidden="true" size={19} />}
                  onChange={setDraftAnalytics}
                />
              ) : null}

              {marketingAvailable ? (
                <ToggleChoice
                  checked={draftMarketing}
                  label="Advertising measurement"
                  description={googleAdsAvailable ? "Allows advertising cookies and lets Google match your enquiry to an ad using a hashed version of your mobile number." + (advancedGoogleAds ? " When off, limited Google measurement runs without advertising cookies or contact details." : "") : "Measures whether Facebook or Instagram advertising leads to an enquiry."}
                  icon={<Megaphone aria-hidden="true" size={19} />}
                  onChange={setDraftMarketing}
                />
              ) : null}

              <p className="rounded-2xl bg-[#F8F5F9] px-4 py-3 text-xs font-semibold leading-5 text-[#756A79]">
                We do not receive a parent&apos;s phone number merely because they
                click Call or WhatsApp. Contact details reach us only when the
                parent calls, messages or submits a form.
              </p>
            </div>

            <div className="grid gap-2 border-t border-[#EDE6F0] bg-[#FBF9FC] p-4 sm:grid-cols-2 sm:p-5">
              <button
                type="button"
                onClick={() => applyChoice(false, false)}
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-[#D9CEDF] bg-white px-5 text-sm font-black text-[#4D4052] transition hover:border-[#BFAFC7] hover:text-[#5B2A86]"
              >
                Use necessary only
              </button>

              <button
                type="button"
                onClick={() =>
                  applyChoice(draftAnalytics, draftMarketing)
                }
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#5B2A86] px-5 text-sm font-black text-white transition hover:bg-[#4B206F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5B2A86]/20"
              >
                <Check aria-hidden="true" size={17} />
                Save my choices
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
