import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgeCheck, Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Switch, TextInput } from "@/components/ui/Field";
import { IdLink } from "@/components/ui/IdLink";
import { formatDateTime } from "@/utils/date";
import { cx } from "@/utils/cx";
import { platformConfigService } from "../services/platform-config.service";
import { parseUserIds } from "../utils";
import type { FeatureFlag, UpdateFeatureFlagPayload } from "../types";

const FLAGS_KEY = ["platform-feature-flags"] as const;

/** The server takes up to 200. */
const MAX_TESTERS = 200;

interface InstagramFlagInfo {
    key: string;
    label: string;
    hint: string;
    /** What turning it on / off does, for the confirm. */
    onText: string;
    offText: string;
}

const INSTAGRAM_FLAGS: InstagramFlagInfo[] = [
    {
        key: "instagram_connect",
        label: "Instagram connect",
        hint: "Creators can connect Instagram",
        onText: "Every creator can connect Instagram in the app.",
        offText: "Only the testers listed here can connect Instagram. Connected accounts stay connected.",
    },
    {
        key: "instagram_connect_required",
        label: "Connecting required",
        hint: "Adding Instagram to a creator profile requires connecting it",
        onText: "Creators must connect Instagram to add it to their profile. Approving an applicant who lists Instagram without connecting it needs “Approve anyway”.",
        offText: "Creators can add an Instagram handle without connecting it.",
    },
    {
        key: "instagram_connect_collab_gate",
        label: "Collab gate",
        hint: "Applying to a collab requires a connected Instagram (turn on after creators have had time to connect)",
        onText: "Creators whose profile lists Instagram must connect it before they can apply to a collab.",
        offText: "Creators can apply to collabs without a connected Instagram.",
    },
];

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function InstagramFlagRow({ info, flag }: { info: InstagramFlagInfo; flag: FeatureFlag }) {
    const queryClient = useQueryClient();
    const saved = flag.allowed_user_ids ?? [];
    const [ids, setIds] = useState<string[]>(saved);
    const [text, setText] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [confirmToggle, setConfirmToggle] = useState(false);

    const update = useMutation({
        mutationFn: (payload: UpdateFeatureFlagPayload) => platformConfigService.updateFlag(info.key, payload),
        onSuccess: (updated, payload) => {
            queryClient.setQueryData<FeatureFlag[]>(FLAGS_KEY, (prev) =>
                (prev ?? []).some((f) => f.key === updated.key) ? (prev ?? []).map((f) => (f.key === updated.key ? updated : f)) : [...(prev ?? []), updated]
            );
            if (payload.enabled !== undefined) {
                toast.success(`${info.label} is ${updated.enabled ? "on for everyone" : "off"}`);
                setConfirmToggle(false);
            } else {
                toast.success(`${info.label} testers saved`);
            }
        },
        onError: (e: Error) => toast.error(e.message || "Failed to update the feature flag"),
    });

    const add = () => {
        const { ids: pasted, bad } = parseUserIds(text);
        if (bad.length) {
            setError(`Not a user id: ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? "…" : ""}. A user id is 24 characters, 0–9 and a–f.`);
            return;
        }
        if (pasted.length === 0) return;
        const next = [...ids];
        for (const id of pasted) if (!next.includes(id)) next.push(id);
        if (next.length > MAX_TESTERS) {
            setError(`Up to ${MAX_TESTERS} testers.`);
            return;
        }
        setIds(next);
        setText("");
        setError(null);
    };

    const dirty = !sameList(ids, saved);
    const state = flag.enabled ? "On for everyone" : saved.length ? `Testers only (${saved.length})` : "Off";

    return (
        <li className="space-y-3 rounded-control border border-line bg-surface-muted p-3">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                        {info.label}
                        <span className={cx("ml-2 text-xs font-semibold", flag.enabled ? "text-accent-700" : saved.length ? "text-warn" : "text-ink-faint")}>{state}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{info.hint}</p>
                    {flag.updated_at && <p className="mt-0.5 text-xs text-ink-faint">Last changed {formatDateTime(flag.updated_at)}</p>}
                </div>
                <Switch checked={flag.enabled} label={info.label} hideLabel disabled={update.isPending} onChange={() => setConfirmToggle(true)} />
            </div>

            <div className="space-y-2">
                <p className="text-xs font-medium text-ink">
                    Testers <span className="font-normal text-ink-muted">· on for these people even while it&apos;s off for everyone</span>
                </p>
                {ids.length === 0 ? (
                    <p className="text-xs text-ink-faint">No testers.</p>
                ) : (
                    <ul className="flex flex-wrap gap-1.5">
                        {ids.map((id) => (
                            <li key={id} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface py-0.5 pl-2 pr-0.5 text-xs">
                                <IdLink kind="user" id={id} short={false} />
                                <button
                                    type="button"
                                    onClick={() => setIds((prev) => prev.filter((x) => x !== id))}
                                    disabled={update.isPending}
                                    aria-label={`Remove ${id}`}
                                    className="rounded p-0.5 text-ink-faint hover:bg-bad-soft hover:text-bad disabled:opacity-50"
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                        <TextInput
                            type="text"
                            value={text}
                            onChange={(e) => {
                                setText(e.target.value);
                                if (error) setError(null);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    add();
                                }
                            }}
                            invalid={!!error}
                            className="font-mono"
                            placeholder="Paste user ids, separated by commas"
                            aria-label={`Add testers to ${info.label}`}
                        />
                        {error && <p className="mt-1 text-xs text-bad">{error}</p>}
                    </div>
                    <Button variant="secondary" icon={Plus} onClick={add} disabled={!text.trim() || update.isPending}>
                        Add
                    </Button>
                    <Button
                        variant="primary"
                        icon={Save}
                        onClick={() => update.mutate({ allowed_user_ids: ids })}
                        disabled={!dirty || update.isPending}
                        loading={update.isPending && update.variables?.enabled === undefined}
                    >
                        Save testers
                    </Button>
                </div>
            </div>

            <ConfirmDialog
                open={confirmToggle}
                tone="warning"
                title={flag.enabled ? `Turn off ${info.label.toLowerCase()}?` : `Turn on ${info.label.toLowerCase()} for everyone?`}
                description={flag.enabled ? info.offText : info.onText}
                confirmLabel={flag.enabled ? "Turn off" : "Turn on"}
                onConfirm={() => update.mutate({ enabled: !flag.enabled })}
                onCancel={() => setConfirmToggle(false)}
                isPending={update.isPending}
            />
        </li>
    );
}

/**
 * The Instagram connect switches. Each is on for everyone, or only for the
 * testers on its list while it's off. Flags the server doesn't know yet are
 * left out (and with none, so is the panel).
 */
export function InstagramFlagsPanel({ flags }: { flags: FeatureFlag[] }) {
    const rows = INSTAGRAM_FLAGS.map((info) => ({ info, flag: flags.find((f) => f.key === info.key) })).filter(
        (r): r is { info: InstagramFlagInfo; flag: FeatureFlag } => !!r.flag
    );
    if (rows.length === 0) return null;
    return (
        <Panel title="Instagram connect" icon={BadgeCheck}>
            <p className="mb-4 text-sm text-ink-muted">Turn each on for everyone, or try it with testers first.</p>
            <ul className="space-y-3">
                {rows.map(({ info, flag }) => (
                    <InstagramFlagRow key={`${flag.key}-${flag.updated_at ?? ""}`} info={info} flag={flag} />
                ))}
            </ul>
        </Panel>
    );
}
