import { Megaphone } from "lucide-react";
import { useDetailTab } from "@/components/detail/useDetailTab";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { AutomaticTab } from "../components/AutomaticTab";
import { ScheduledTab } from "../components/ScheduledTab";
import { SendTab } from "../components/SendTab";
import { SoundPanel } from "../components/SoundPanel";
import { useScheduledPushes } from "../usePushData";

const TABS = ["send", "automatic", "scheduled", "sounds"] as const;

/**
 * Push messages (Settings): send one now or later, set up the automatic ones,
 * see what's scheduled, and choose the notification sound.
 */
export function PushMessagesPage() {
    const [tab, setTab] = useDetailTab(TABS, "send");
    const scheduled = useScheduledPushes();
    const panel = (value: (typeof TABS)[number]) => ({ id: `push-panel-${value}`, role: "tabpanel", "aria-labelledby": `push-tab-${value}` });

    return (
        <div className="space-y-5">
            <PageHeader icon={Megaphone} title="Push messages" description="Notifications on people's phones" />
            <Tabs
                label="Push messages"
                idPrefix="push"
                value={tab}
                onChange={setTab}
                tabs={[
                    { value: "send", label: "Send" },
                    { value: "automatic", label: "Automatic" },
                    { value: "scheduled", label: "Scheduled", count: scheduled.data?.length || undefined },
                    { value: "sounds", label: "Sounds" },
                ]}
            />
            {/* Kept while other tabs are open, so a half-written message isn't lost. */}
            <div {...panel("send")} hidden={tab !== "send"}>
                <SendTab />
            </div>
            {tab === "automatic" && (
                <div {...panel("automatic")}>
                    <AutomaticTab />
                </div>
            )}
            {tab === "scheduled" && (
                <div {...panel("scheduled")}>
                    <ScheduledTab />
                </div>
            )}
            {tab === "sounds" && (
                <div {...panel("sounds")} className="max-w-xl">
                    <SoundPanel />
                </div>
            )}
        </div>
    );
}
