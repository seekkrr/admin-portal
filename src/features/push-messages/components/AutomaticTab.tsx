import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { History, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Switch } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { EmptyState, ErrorState, SkeletonRows } from "@/components/ui/States";
import { Tag } from "@/components/ui/StatusPill";
import { formatDateTime, formatRelative } from "@/utils/date";
import { errorMessage } from "@/utils/errors";
import { AUTOMATIONS_KEY, whenText, whoText } from "../automations";
import { automationsService, type Automation, type AutomationList, type Builtin } from "../services/automations.service";
import { useAutomations } from "../usePushData";
import { AutomationDrawer } from "./AutomationDrawer";
import { BuiltinDrawer } from "./BuiltinDrawer";
import { HistoryDrawer } from "./HistoryDrawer";

function activity(a: Automation): string {
    const sent = a.sent_30d ? `Sent ${a.sent_30d} ${a.sent_30d === 1 ? "time" : "times"} in 30 days, last ${formatRelative(a.last_sent_at)}` : "Not sent in the last 30 days";
    return a.next_run_at ? `Next: ${formatDateTime(a.next_run_at)} · ${sent}` : sent;
}

/** Pushes that go out by themselves: the ones admins add, and the ones the app already sends. */
export function AutomaticTab() {
    const queryClient = useQueryClient();
    const list = useAutomations();
    const [editing, setEditing] = useState<Automation | "new" | null>(null);
    const [builtin, setBuiltin] = useState<Builtin | null>(null);
    const [history, setHistory] = useState<Automation | null>(null);
    const [deleting, setDeleting] = useState<Automation | null>(null);

    /** Flip a switch at once; put it back if the server says no. */
    const flip = {
        onMutate: async (change: (l: AutomationList) => AutomationList) => {
            await queryClient.cancelQueries({ queryKey: AUTOMATIONS_KEY });
            const before = queryClient.getQueryData<AutomationList>(AUTOMATIONS_KEY);
            if (before) queryClient.setQueryData(AUTOMATIONS_KEY, change(before));
            return before;
        },
        onError: (e: unknown, before: AutomationList | undefined) => {
            if (before) queryClient.setQueryData(AUTOMATIONS_KEY, before);
            toast.error(errorMessage(e));
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: AUTOMATIONS_KEY }),
    };
    const switchRule = useMutation({
        mutationFn: (v: { id: string; enabled: boolean }) => automationsService.setEnabled(v.id, v.enabled),
        onMutate: (v) => flip.onMutate((l) => ({ ...l, automations: l.automations.map((a) => (a.id === v.id ? { ...a, enabled: v.enabled } : a)) })),
        onError: (e, _v, before) => flip.onError(e, before),
        onSettled: flip.onSettled,
    });
    const switchBuiltin = useMutation({
        // Its wording and sound stay as they are.
        mutationFn: ({ b, enabled }: { b: Builtin; enabled: boolean }) => automationsService.saveBuiltin(b.key, { enabled, title: b.title, body: b.body, sound: b.sound }),
        onMutate: ({ b, enabled }) => flip.onMutate((l) => ({ ...l, builtins: l.builtins.map((x) => (x.key === b.key ? { ...x, enabled } : x)) })),
        onError: (e, _v, before) => flip.onError(e, before),
        onSettled: flip.onSettled,
    });
    const remove = useMutation({
        mutationFn: (id: string) => automationsService.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: AUTOMATIONS_KEY });
            setDeleting(null);
            toast.success("Deleted");
        },
        onError: (e) => {
            setDeleting(null);
            toast.error(errorMessage(e));
        },
    });

    if (list.isLoading) return <SkeletonRows rows={6} />;
    if (!list.data) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;
    const { automations, builtins, triggers, limits } = list.data;
    const groups = [...new Set(builtins.map((b) => b.group))];
    const full = automations.length >= limits.rules;

    return (
        <div className="space-y-5">
            <Panel
                title="Yours"
                description="Sent by themselves when something happens, or on chosen days."
                actions={
                    <Button variant="primary" icon={Plus} disabled={full} title={full ? `Up to ${limits.rules}. Delete one first.` : undefined} onClick={() => setEditing("new")}>
                        Add
                    </Button>
                }
                bodyClassName=""
            >
                {automations.length === 0 ? (
                    <EmptyState icon={Zap} title="None yet." description="Welcome new users, bring people back, or remind someone of a booking." />
                ) : (
                    <ul className="divide-y divide-line">
                        {automations.map((a) => (
                            <li key={a.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
                                <div className="min-w-0 flex-1 text-sm">
                                    <p className="break-words font-medium text-ink">{a.name}</p>
                                    <p className="break-words text-ink-muted">
                                        {whenText(a, triggers)} · {whoText(a, triggers)}
                                    </p>
                                    <p className="text-xs text-ink-faint">{activity(a)}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <span className="mr-2 flex"><Switch checked={a.enabled} hideLabel label={`${a.name} on`} onChange={(enabled) => switchRule.mutate({ id: a.id, enabled })} /></span>
                                    <IconButton icon={Pencil} size="sm" label={`Edit ${a.name}`} onClick={() => setEditing(a)} />
                                    <IconButton icon={History} size="sm" label={`What ${a.name} sent`} onClick={() => setHistory(a)} />
                                    <IconButton icon={Trash2} size="sm" label={`Delete ${a.name}`} className="hover:bg-bad-soft hover:text-bad" onClick={() => setDeleting(a)} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>

            <Panel title="Built in" description="The app already sends these. Turn one off, reword it or give it a sound." bodyClassName="">
                {groups.map((g) => (
                    <section key={g} aria-label={g}>
                        <h3 className="border-b border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink-muted sm:px-5">{g}</h3>
                        <ul className="divide-y divide-line border-b border-line">
                            {builtins
                                .filter((b) => b.group === g)
                                .map((b) => (
                                    <li key={b.key} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                                        <div className="min-w-0 flex-1 text-sm">
                                            <p className="flex flex-wrap items-center gap-2 text-ink">
                                                {b.label}
                                                {b.changed && <Tag>Changed</Tag>}
                                            </p>
                                            <p className="text-xs text-ink-muted">{b.who}</p>
                                        </div>
                                        <span className="mr-2 flex"><Switch checked={b.enabled} hideLabel label={`${b.label} on`} onChange={(enabled) => switchBuiltin.mutate({ b, enabled })} /></span>
                                        <IconButton icon={Pencil} size="sm" label={`Edit ${b.label}`} onClick={() => setBuiltin(b)} />
                                    </li>
                                ))}
                        </ul>
                    </section>
                ))}
            </Panel>

            {editing && <AutomationDrawer list={list.data} editing={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
            {builtin && <BuiltinDrawer item={builtin} onClose={() => setBuiltin(null)} />}
            {history && <HistoryDrawer item={history} onClose={() => setHistory(null)} />}
            <ConfirmDialog
                open={!!deleting}
                title="Delete this automatic notification?"
                description={deleting ? `"${deleting.name}" stops at once. To pause it, turn it off instead.` : undefined}
                confirmLabel="Delete"
                tone="danger"
                isPending={remove.isPending}
                onConfirm={() => deleting && remove.mutate(deleting.id)}
                onCancel={() => setDeleting(null)}
            />
        </div>
    );
}
