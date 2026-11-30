import { isRouteMissing } from "@/services/optional";
import type { StatusTone } from "@/components/ui/status";
import type { QrApplicationStatus, QrAudience, QrMethod, QrPlaceType } from "../types";

export const PLACE_TYPE_LABELS: Record<QrPlaceType, string> = {
    cafe: "Cafe",
    stay: "Stay",
    business: "Business",
    other: "Other",
};

export const AUDIENCE_LABELS: Record<QrAudience, string> = {
    general: "General",
    creator: "Creators",
    business: "Businesses",
};

export const PLACE_TYPE_OPTIONS = (Object.keys(PLACE_TYPE_LABELS) as QrPlaceType[]).map((value) => ({ value, label: PLACE_TYPE_LABELS[value] }));
export const AUDIENCE_OPTIONS = (Object.keys(AUDIENCE_LABELS) as QrAudience[]).map((value) => ({ value, label: AUDIENCE_LABELS[value] }));

export const AUDIENCE_HINTS: Record<QrAudience, string> = {
    general: "Opens the app as usual.",
    creator: "Creator posters open the app on the creator sign-up.",
    business: "Business posters open the app on the business intro.",
};

/** The form's hint under Audience: what a creator (or business) poster does. */
export function audienceFormHint(audience: QrAudience): string {
    return audience === "business" ? AUDIENCE_HINTS.business : AUDIENCE_HINTS.creator;
}

export const AUDIENCE_TONE: Record<QrAudience, StatusTone> = { general: "neutral", creator: "brand", business: "info" };

const METHOD_LABELS: Record<QrMethod, string> = {
    app_link: "App link",
    install_referrer: "Play Store",
    ios_match: "iPhone match",
    app_clip: "App Clip",
};

/** How someone was tied to the QR, in plain words. */
export function methodLabel(method: string | null | undefined): string {
    if (!method) return "—";
    return METHOD_LABELS[method as QrMethod] ?? method.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export const METHOD_HINTS: Record<QrMethod, string> = {
    app_link: "Already had the app and opened it from the poster",
    install_referrer: "Installed from the Play Store after scanning",
    ios_match: "Installed from the App Store, matched to the scan",
    app_clip: "Opened through the App Clip",
};

/** "—" for no application, else the status ("Pending", "Approved", …). */
export function applicationLabel(status: QrApplicationStatus): string | null {
    return status === "none" ? null : status.charAt(0).toUpperCase() + status.slice(1);
}

/** Confirm texts for turning a QR off and on again. */
export const DEACTIVATE_TEXT = "Posters will still send people to the store, but scans stop counting.";
export const REACTIVATE_TEXT = "Scans, installs and logins through its posters start counting again.";

/** The list and the page poll this often, so the numbers stay current. */
export const QR_POLL_MS = 10_000;

/**
 * Poll every 10 s. Stop when the server doesn't have the route yet, or when the
 * first load failed (an unknown QR): with nothing on screen each poll would
 * flip the page back to "Loading". A failed refresh of numbers already on
 * screen keeps polling. Retry and window focus still fetch again.
 */
export function qrPollInterval(query: { state: { error: unknown; data: unknown } }): number | false {
    const { error, data } = query.state;
    if (isRouteMissing(error)) return false;
    if (error && data === undefined) return false;
    return QR_POLL_MS;
}

/** File name for a download, from the QR name: "Cafe de Bir" → "qr-cafe-de-bir-ab12cd34.png". */
export function qrFileName(name: string, code: string, ext: "png" | "svg"): string {
    const slug = name
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
        .replace(/-+$/g, "");
    const parts = ["qr", slug, code.toLowerCase()].filter(Boolean);
    return `${parts.join("-")}.${ext}`;
}

/** "1,234" (en-IN grouping). */
export function n(value: number): string {
    return value.toLocaleString("en-IN");
}
