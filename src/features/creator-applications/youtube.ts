import { humanizeStatus, type StatusTone } from "@/components/ui/status";

export { percent } from "./instagram";

const STATUS: Record<string, { label: string; tone: StatusTone }> = {
    active: { label: "Connected", tone: "good" },
    disconnected: { label: "Disconnected", tone: "neutral" },
    needs_reconnect: { label: "Needs reconnect", tone: "warn" },
    revoked: { label: "Revoked", tone: "bad" },
};

/** Label and colour for a YouTube connection status; no connection reads "Not connected". */
export function youtubeStatus(status: string | null | undefined): { label: string; tone: StatusTone } {
    if (!status) return { label: "Not connected", tone: "neutral" };
    return STATUS[status] ?? { label: humanizeStatus(status), tone: "neutral" };
}

/** A number for display, "—" when YouTube didn't send it. */
export const ytCount = (v: number | null | undefined) => (typeof v === "number" ? v.toLocaleString("en-IN") : "—");

/** The channel's page: by handle when there is one, else by channel id; null with neither. */
export function youtubeChannelUrl(handle: string | null | undefined, channelId?: string | null): string | null {
    const h = handle?.trim().replace(/^@/, "");
    if (h) return `https://youtube.com/@${encodeURIComponent(h)}`;
    if (channelId) return `https://youtube.com/channel/${encodeURIComponent(channelId)}`;
    return null;
}
