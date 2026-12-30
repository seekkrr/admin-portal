import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, SelectInput, Switch, TextInput } from "@/components/ui/Field";
import { Drawer } from "@/components/ui/Modal";
import { cx } from "@/utils/cx";
import { errorMessage } from "@/utils/errors";
import { AUDIENCES, AUTOMATIONS_KEY, DAYS, EMPTY, IDEAS, SCHEDULE, draftOf, fillIn, inputOf, joinDelay, problemsOf, withTrigger, type Draft, type Unit } from "../automations";
import { openInput, openText } from "../openTargets";
import { automationsService, type Automation, type AutomationList, type ScheduleAudience } from "../services/automations.service";
import { MessageFields } from "./MessageFields";
import { MoreOptions } from "./MoreOptions";
import { OpenPicker } from "./OpenPicker";
import { PhonePreview } from "./PhonePreview";
import { SoundSelect } from "./SoundSelect";

const ONCE = [
    { value: "0", label: "Every time it happens" },
    { value: "1", label: "Once a day at most" },
    { value: "7", label: "Once a week at most" },
    { value: "30", label: "Once a month at most" },
    { value: "90", label: "Once in 3 months at most" },
];

/** Add or change an automatic push. Mount it fresh each time it opens. */
export function AutomationDrawer({ list, editing, onClose }: { list: AutomationList; editing: Automation | null; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [d, setDraft] = useState<Draft>(() => (editing ? draftOf(editing) : EMPTY));
    const [submitted, setSubmitted] = useState(false);
    const set = (patch: Partial<Draft>) => setDraft((x) => ({ ...x, ...patch }));

    const { triggers, limits } = list;
    const trigger = triggers.find((t) => t.id === d.trigger);
    const weekly = d.trigger === SCHEDULE;
    const groups = [...new Set(triggers.map((t) => t.group))];
    const problems = problemsOf(d, triggers, limits.delay_minutes);
    const valid = !Object.keys(problems).length;
    const show = (key: keyof typeof problems) => (submitted ? problems[key] : undefined);
    const delay = joinDelay(Number(d.amount) || 0, d.unit);

    const recent = useQuery({
        queryKey: ["push-automation-preview", d.trigger, delay],
        queryFn: () => automationsService.preview(d.trigger, delay),
        enabled: !!trigger && !problems.delay,
        staleTime: 60_000,
        retry: false,
    });

    const save = useMutation({
        mutationFn: () => automationsService.save(inputOf(d), editing?.id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: AUTOMATIONS_KEY });
            toast.success(d.enabled ? "Saved and turned on" : "Saved. It's turned off.");
            onClose();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const test = useMutation({
        mutationFn: () => automationsService.test(inputOf(d)),
        onSuccess: (res) => {
            if (!res.push_enabled) toast.error("Push isn't set up on this server, so nothing was sent.");
            else if (!res.sent) toast.error("Your account has no phone with notifications on. Sign in to the app with it first.");
            else toast.success("Test sent to your phone");
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const ifValid = (run: () => void) => {
        setSubmitted(true);
        if (valid) run();
        else toast.error("Some fields need fixing first.");
    };

    const idea = (i: (typeof IDEAS)[number]) => {
        const next = withTrigger(EMPTY, i.trigger, triggers);
        setDraft({ ...next, name: i.label, title: i.title, body: i.body, open: i.screen ? { screen: i.screen, id: "", name: "", url: "" } : next.open });
    };
    const target = openInput(d.open.screen, d.open.id, d.open.url);
    const extras = [d.sound && "own sound", !weekly && !d.daytime && "day and night", !weekly && d.once !== "0" && ONCE.find((o) => o.value === d.once)?.label.toLowerCase()].filter(Boolean);

    return (
        <Drawer
            open
            onClose={onClose}
            title={editing ? "Edit automatic notification" : "New automatic notification"}
            dismissible={!save.isPending}
            footer={
                <div className="flex flex-col-reverse gap-2 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <Button icon={Smartphone} loading={test.isPending} onClick={() => ifValid(() => test.mutate())}>
                        Test on my phone
                    </Button>
                    <Button variant="primary" loading={save.isPending} onClick={() => ifValid(() => save.mutate())}>
                        Save
                    </Button>
                </div>
            }
        >
            {!editing && (
                <div className="space-y-2">
                    <p className="text-sm font-medium text-ink">Start from an idea</p>
                    <div className="flex flex-wrap gap-1.5">
                        {IDEAS.filter((i) => triggers.some((t) => t.id === i.trigger)).map((i) => (
                            <Button key={i.label} size="sm" onClick={() => idea(i)}>
                                {i.label}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            <section className="space-y-4">
                <Field label="Send it when" htmlFor="auto-trigger" required error={show("trigger")} hint={trigger ? `Goes to: ${trigger.who.charAt(0).toLowerCase()}${trigger.who.slice(1)}` : undefined}>
                    <SelectInput id="auto-trigger" value={d.trigger} onChange={(e) => setDraft((x) => withTrigger(x, e.target.value, triggers))}>
                        <option value="">Choose…</option>
                        <option value={SCHEDULE}>Chosen days every week</option>
                        {groups.map((g) => (
                            <optgroup key={g} label={g}>
                                {triggers
                                    .filter((t) => t.group === g)
                                    .map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.label}
                                        </option>
                                    ))}
                            </optgroup>
                        ))}
                    </SelectInput>
                </Field>

                {trigger && (
                    <Field label={trigger.before ? "How long before" : "How long after"} htmlFor="auto-delay" error={problems.delay} hint={!trigger.before && !trigger.min_delay && !delay ? "0 sends it right away." : undefined}>
                        <div className="flex gap-2 sm:max-w-xs">
                            <TextInput id="auto-delay" type="number" min={0} value={d.amount} onChange={(e) => set({ amount: e.target.value })} className="w-24" />
                            <SelectInput aria-label="Unit" value={d.unit} onChange={(e) => set({ unit: e.target.value as Unit })}>
                                <option value="minutes">minutes</option>
                                <option value="hours">hours</option>
                                <option value="days">days</option>
                            </SelectInput>
                        </div>
                    </Field>
                )}
                {recent.data && (
                    <p className="text-sm text-ink-muted">
                        In the last {recent.data.days} days this would have gone out {recent.data.at_most ? "up to " : ""}
                        {recent.data.count} {recent.data.count === 1 ? "time" : "times"}. Only what comes up after you turn it on is sent.
                    </p>
                )}

                {weekly && (
                    <>
                        <fieldset>
                            <legend className="mb-1.5 text-sm font-medium text-ink">Days</legend>
                            <div className="flex flex-wrap gap-1.5">
                                {DAYS.map((name, i) => {
                                    const on = d.schedule.days.includes(i);
                                    return (
                                        <button
                                            key={name}
                                            type="button"
                                            aria-pressed={on}
                                            onClick={() => set({ schedule: { ...d.schedule, days: on ? d.schedule.days.filter((x) => x !== i) : [...d.schedule.days, i].sort((a, b) => a - b) } })}
                                            className={cx(
                                                "rounded-control border px-3 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500",
                                                on ? "border-brand-900 bg-brand-900 text-white" : "border-line bg-surface text-ink hover:bg-brand-50"
                                            )}
                                        >
                                            {name}
                                        </button>
                                    );
                                })}
                            </div>
                            {show("days") && <p className="mt-1.5 text-sm text-bad">{problems.days}</p>}
                        </fieldset>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Time (India)" required error={show("time")}>
                                <TextInput type="time" value={d.schedule.time} onChange={(e) => set({ schedule: { ...d.schedule, time: e.target.value } })} />
                            </Field>
                            <Field label="Send to">
                                <SelectInput value={d.schedule.audience} onChange={(e) => set({ schedule: { ...d.schedule, audience: e.target.value as ScheduleAudience } })}>
                                    {Object.entries(AUDIENCES).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </SelectInput>
                            </Field>
                        </div>
                    </>
                )}
            </section>

            <section className="space-y-4 border-t border-line pt-5">
                <MessageFields id="auto" title={d.title} body={d.body} onTitle={(title) => set({ title })} onBody={(body) => set({ body })} words={trigger?.words ?? []} errors={{ title: show("title"), body: show("body") }} />
                <OpenPicker id="auto-open" value={d.open} onChange={(open) => set({ open })} error={show("open")} about={trigger?.opens} />
                <PhonePreview title={fillIn(d.title)} body={fillIn(d.body)} opens={openText(target && { ...target, name: d.open.name })} />
            </section>

            <section className="space-y-4 border-t border-line pt-5">
                <MoreOptions summary={extras.length ? extras.join(", ") : weekly ? "Sound" : "Sound, night time, limit per person"}>
                    <Field label="Sound" htmlFor="auto-sound">
                        <SoundSelect id="auto-sound" value={d.sound} onChange={(sound) => set({ sound })} />
                    </Field>
                    {!weekly && (
                        <>
                            <Switch checked={d.daytime} onChange={(daytime) => set({ daytime })} label="Only between 9 AM and 9 PM" description="One that comes up at night goes out in the morning. India time." />
                            <Field label="How often one person can get it">
                                <SelectInput value={d.once} onChange={(e) => set({ once: e.target.value })}>
                                    {(ONCE.some((o) => o.value === d.once) ? ONCE : [...ONCE, { value: d.once, label: `Once in ${d.once} days at most` }]).map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </SelectInput>
                            </Field>
                        </>
                    )}
                </MoreOptions>
                <Field label="Name" required error={show("name")} hint="Only admins see this.">
                    <TextInput value={d.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <Switch checked={d.enabled} onChange={(enabled) => set({ enabled })} label="Turned on" />
            </section>
        </Drawer>
    );
}
