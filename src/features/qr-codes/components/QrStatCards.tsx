import { Clock, Download, LogIn, ScanLine, Smartphone, SmartphoneNfc, Store, UserPlus } from "lucide-react";
import { StatGrid, StatTile } from "@/components/ui/Stat";
import { formatDateTime, formatRelative } from "@/utils/date";
import { n } from "./qrDisplay";
import type { QrStats } from "../types";

/** The poster's numbers, counted live by the server. */
export function QrStatCards({ stats }: { stats: QrStats }) {
    const s = stats;
    return (
        // Two across up to laptop width, four on wide screens, so the labels fit.
        <StatGrid cols={2} className="xl:grid-cols-4">
            <StatTile
                icon={ScanLine}
                label="Scanned"
                value={n(s.scans_total)}
                hint={`Android ${n(s.scans_android)} · iPhone ${n(s.scans_ios)} · desktop ${n(s.scans_desktop)}`}
            />
            <StatTile icon={Smartphone} label="Already had the app" value={n(s.already_installed)} hint="Opened the app from the poster" />
            <StatTile icon={Download} label="Installed through this QR" value={n(s.installed_via_qr)} hint="Fresh installs matched to a scan" hintTone="good" />
            <StatTile
                icon={SmartphoneNfc}
                label="Scanned but didn't install"
                value={n(s.not_installed)}
                hint="Phone scans with no install"
                hintTone={s.not_installed > 0 ? "warn" : "neutral"}
            />
            <StatTile icon={LogIn} label="Logged in" value={n(s.logins_total)} hint={`${n(s.new_users)} new · ${n(s.existing_users)} existing`} />
            <StatTile icon={UserPlus} label="Applied as creator" value={n(s.creator_applied)} hint={`${n(s.creator_approved)} approved`} hintTone={s.creator_approved > 0 ? "good" : "neutral"} />
            <StatTile icon={Store} label="Applied as business" value={n(s.business_applied)} />
            <StatTile
                icon={Clock}
                label="Last scan"
                value={<span title={s.last_scan_at ? formatDateTime(s.last_scan_at) : undefined}>{s.last_scan_at ? formatRelative(s.last_scan_at) : "Never"}</span>}
                hint={s.last_scan_at ? formatDateTime(s.last_scan_at) : "No scans yet"}
            />
        </StatGrid>
    );
}
