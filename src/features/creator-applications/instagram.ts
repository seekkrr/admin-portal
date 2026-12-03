import { humanizeStatus, type StatusTone } from "@/components/ui/status";

const STATUS: Record<string, { label: string; tone: StatusTone }> = {
    active: { label: "Connected", tone: "good" },
    disconnected: { label: "Disconnected", tone: "neutral" },
    needs_reconnect: { label: "Needs reconnect", tone: "warn" },
    revoked: { label: "Revoked", tone: "bad" },
};

/** Label and colour for an Instagram connection status; no connection reads "Not connected". */
export function instagramStatus(status: string | null | undefined): { label: string; tone: StatusTone } {
    if (!status) return { label: "Not connected", tone: "neutral" };
    return STATUS[status] ?? { label: humanizeStatus(status), tone: "neutral" };
}

/** A number for display, "—" when Instagram didn't send it. */
export const igCount = (v: number | null | undefined) => (typeof v === "number" ? v.toLocaleString("en-IN") : "—");

/** A 0..1 ratio as a percentage: one decimal under 10%, whole numbers above. */
export function percent(v: number | null | undefined): string {
    if (typeof v !== "number") return "—";
    const p = v * 100;
    return `${p < 10 ? p.toFixed(1) : Math.round(p)}%`;
}
