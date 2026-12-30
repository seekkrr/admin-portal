import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, ImagePlus, Send, X } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { Button, IconButton } from "@/components/ui/Button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { mediaService } from "@/services/media.service";
import { formatDateTime } from "@/utils/date";
import { errorMessage } from "@/utils/errors";
import { NO_CHOICE, openInput, openProblem, openText, type OpenChoice } from "../openTargets";
import { countOf, isRecipientAudience } from "../recipients";
import { pushService, type BroadcastResult, type PushRecipient, type RecipientAudience } from "../services/push.service";
import { SCHEDULED_KEY, usePushEvents } from "../usePushData";
import { MoreOptions } from "./MoreOptions";
import { OpenPicker } from "./OpenPicker";
import { PhonePreview } from "./PhonePreview";
import { RecipientPicker } from "./RecipientPicker";
import { SoundSelect } from "./SoundSelect";

type Audience = "all" | "region" | "event" | RecipientAudience;

const AUDIENCE_TEXT: Record<Exclude<Audience, RecipientAudience>, string> = {
    all: "everyone",
    region: "people in this region",
    event: "people going to this event",
};

const PICK_AUDIENCE: Record<Exclude<Audience, "all">, string> = {
    region: "Choose a region.",
    event: "Choose an event.",
    users: "Choose at least one person.",
    creators: "Choose at least one creator.",
    businesses: "Choose at least one business.",
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What happened to a push sent now, as a toast. */
function sentToast(res: BroadcastResult, audience: Audience): { ok: boolean; text: string } {
    if (isRecipientAudience(audience)) {
        // Creators and business teams also get it in their activity list.
        const listed = audience === "users" ? "" : " It's in their activity list in the app.";
        if (res.push_enabled === false) return { ok: false, text: `Push isn't set up on this server, so no phone got it.${listed}` };
        if (!res.sent) return { ok: false, text: `None of them has notifications on in the app, so no push went out.${listed}` };
        return { ok: true, text: `Push sent to ${plural(res.sent, "phone")}` };
    }
    if (res.push_enabled === false) return { ok: false, text: "Push isn't set up on this server, so nothing was sent." };
    if (res.published === false) return { ok: false, text: "The push couldn't be sent. Nobody may be subscribed to this audience yet." };
    return { ok: true, text: "Push sent" };
}

const TITLE_MAX = 200;
const BODY_MAX = 2000;

/** "2026-10-23T18:30" in the admin's own time, for <input type="datetime-local">. */
function localInputValue(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Write one message and send it, now or later. */
export function SendTab() {
    const queryClient = useQueryClient();
    const fileRef = useRef<HTMLInputElement>(null);
    const [audience, setAudience] = useState<Audience>("all");
    const [regionId, setRegionId] = useState("");
    const [eventId, setEventId] = useState("");
    const [chosen, setChosen] = useState<Record<RecipientAudience, PushRecipient[]>>({ users: [], creators: [], businesses: [] });
    const [sound, setSound] = useState("");
    const [open, setOpen] = useState<OpenChoice>(NO_CHOICE);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [longBody, setLongBody] = useState("");
    const [image, setImage] = useState("");
    const [uploading, setUploading] = useState(false);
    const [schedule, setSchedule] = useState(false);
    const [sendAt, setSendAt] = useState(() => localInputValue(new Date(Date.now() + 60 * 60_000)));
    const [confirmSend, setConfirmSend] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const events = usePushEvents();
    const recipients = isRecipientAudience(audience) ? chosen[audience] : undefined;
    const pickedId = audience === "region" ? regionId : audience === "event" ? eventId : "";
    const groupKey = recipients ? (recipients.length ? audience : "") : audience === "all" ? "all" : pickedId ? `${audience}:${pickedId}` : "";
    const sendAtDate = schedule ? new Date(sendAt) : null;
    const errors = {
        audience: !groupKey && audience !== "all" ? PICK_AUDIENCE[audience] : undefined,
        title: !title.trim() ? "Add a title." : undefined,
        body: !body.trim() ? "Add the message." : undefined,
        open: openProblem(open.screen, open.id, open.url),
        sendAt:
            schedule && (!sendAtDate || Number.isNaN(sendAtDate.getTime()))
                ? "Pick a date and time."
                : schedule && sendAtDate && sendAtDate.getTime() < Date.now() + 60_000
                  ? "Pick a time at least a minute from now."
                  : undefined,
    };
    const valid = !Object.values(errors).some(Boolean);
    const chosenOpen = openInput(open.screen, open.id, open.url);
    const opens = openText(chosenOpen && { ...chosenOpen, name: open.name });

    // What's set inside "More options", so nothing hidden goes out unnoticed.
    const extras = [image.trim() && "image", longBody.trim() && "longer text", sound && "own sound"].filter(Boolean);

    const reset = () => {
        setTitle("");
        setBody("");
        setLongBody("");
        setImage("");
        setSound("");
        setOpen(NO_CHOICE);
        setSchedule(false);
        setSubmitted(false);
    };

    const send = useMutation({
        mutationFn: () =>
            pushService.broadcast({
                title: title.trim(),
                body: body.trim(),
                group_key: groupKey,
                recipients: recipients?.map((r) => r.id),
                sound: sound || undefined,
                open: chosenOpen,
                image: image.trim() || undefined,
                long_body: longBody.trim() || undefined,
                send_at: sendAtDate ? sendAtDate.toISOString() : undefined,
            }),
        onSuccess: (res) => {
            setConfirmSend(false);
            if (res.scheduled) {
                toast.success(`Scheduled for ${formatDateTime(res.send_at ?? sendAtDate)}`);
                queryClient.invalidateQueries({ queryKey: SCHEDULED_KEY });
                reset();
                return;
            }
            const { ok, text } = sentToast(res, audience);
            if (ok) {
                toast.success(text);
                reset();
            } else if (audience === "creators" || audience === "businesses") {
                // It still reached their activity list, so don't invite a second send.
                toast.warning(text);
                reset();
            } else {
                toast.error(text);
            }
        },
        onError: (e) => {
            setConfirmSend(false);
            toast.error(errorMessage(e));
        },
    });

    const upload = async (file: File | undefined) => {
        if (!file) return;
        setUploading(true);
        try {
            const res = await mediaService.uploadImage(file, { category: "website" });
            setImage(res.secure_url);
        } catch (e) {
            toast.error(errorMessage(e, "Upload failed"));
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        if (valid) setConfirmSend(true);
    };

    const audienceText = isRecipientAudience(audience)
        ? `${countOf(audience, chosen[audience].length)}${audience === "businesses" ? " (owners and teams)" : ""}`
        : AUDIENCE_TEXT[audience];

    const show = (msg: string | undefined) => (submitted ? msg : undefined);

    return (
        <>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <Panel>
                    <form onSubmit={onSubmit} className="space-y-4" noValidate>
                        <div className="grid gap-4 xl:grid-cols-2">
                            <Field label="Send to" required>
                                <SelectInput value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                                    <option value="all">Everyone</option>
                                    <option value="region">People in a region</option>
                                    <option value="event">People going to an event</option>
                                    <option value="users">People I choose</option>
                                    <option value="creators">Creators I choose</option>
                                    <option value="businesses">Businesses I choose</option>
                                </SelectInput>
                            </Field>
                            {audience === "region" && (
                                <Field label="Region" htmlFor="push-region" required error={show(errors.audience)}>
                                    <EntityPicker id="push-region" type="region" label="Region" value={regionId} onChange={(id) => setRegionId(id)} invalid={!!show(errors.audience)} />
                                </Field>
                            )}
                            {audience === "event" && (
                                <Field label="Event" required error={show(errors.audience)} hint={events.isError ? "Couldn't load events." : undefined}>
                                    <SelectInput value={eventId} onChange={(e) => setEventId(e.target.value)} disabled={events.isLoading}>
                                        <option value="">{events.isLoading ? "Loading events…" : "Choose an event"}</option>
                                        {(events.data?.events ?? []).map((ev) => (
                                            <option key={ev.id} value={ev.id}>
                                                {ev.title}
                                                {ev.start_date ? ` · ${formatDateTime(ev.start_date)}` : ""}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>
                            )}
                        </div>

                        {isRecipientAudience(audience) && (
                            <Field
                                label={{ users: "People", creators: "Creators", businesses: "Businesses" }[audience]}
                                htmlFor="push-recipients"
                                required
                                error={show(errors.audience)}
                                hint={
                                    {
                                        users: "Goes to their phones.",
                                        creators: "Goes to their phones, and into their activity list in the app.",
                                        businesses: "Goes to each owner and team on their phones, and into their activity list in the app.",
                                    }[audience]
                                }
                            >
                                <RecipientPicker
                                    key={audience}
                                    id="push-recipients"
                                    audience={audience}
                                    value={chosen[audience]}
                                    onChange={(next) => setChosen((c) => ({ ...c, [audience]: next }))}
                                    invalid={!!show(errors.audience)}
                                />
                            </Field>
                        )}

                        <Field label="Title" required error={show(errors.title)} hint={title.length > TITLE_MAX * 0.8 ? `${title.length}/${TITLE_MAX}` : undefined}>
                            <TextInput value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="Diwali trails are live" />
                        </Field>
                        <Field label="Message" required error={show(errors.body)} hint={body.length > BODY_MAX * 0.8 ? `${body.length}/${BODY_MAX}` : undefined}>
                            <TextArea value={body} maxLength={BODY_MAX} rows={3} onChange={(e) => setBody(e.target.value)} placeholder="What people see in the notification" />
                        </Field>
                        <OpenPicker value={open} onChange={setOpen} error={show(errors.open)} />

                        <MoreOptions summary={extras.length ? extras.join(", ") : "Image, longer text, sound"}>
                            <Field label="Image" hint="A banner shown with the notification. Upload one or paste an image URL.">
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <TextInput value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://img.seekkrr.com/…" />
                                    <div className="flex shrink-0 gap-2">
                                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                                        <Button icon={ImagePlus} loading={uploading} onClick={() => fileRef.current?.click()}>
                                            Upload
                                        </Button>
                                        {image && <IconButton icon={X} label="Remove image" onClick={() => setImage("")} />}
                                    </div>
                                </div>
                            </Field>
                            <Field label="Longer text" hint="Shown when the notification is expanded.">
                                <TextArea value={longBody} maxLength={BODY_MAX} rows={3} onChange={(e) => setLongBody(e.target.value)} />
                            </Field>
                            <Field label="Sound" htmlFor="push-sound">
                                <SoundSelect id="push-sound" value={sound} onChange={setSound} />
                            </Field>
                        </MoreOptions>

                        <fieldset className="space-y-3">
                            <legend className="mb-1.5 text-sm font-medium text-ink">When</legend>
                            <div className="flex gap-5 text-sm text-ink">
                                {[
                                    { later: false, label: "Now" },
                                    { later: true, label: "Later" },
                                ].map((o) => (
                                    <label key={o.label} className="flex items-center gap-2">
                                        <input type="radio" name="push-when" checked={schedule === o.later} onChange={() => setSchedule(o.later)} className="h-4 w-4 accent-accent-600" />
                                        {o.label}
                                    </label>
                                ))}
                            </div>
                            {schedule && (
                                <Field label="Send at (your time)" required error={show(errors.sendAt)}>
                                    <TextInput type="datetime-local" value={sendAt} min={localInputValue(new Date())} onChange={(e) => setSendAt(e.target.value)} className="sm:max-w-xs" />
                                </Field>
                            )}
                        </fieldset>

                        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
                            <Button onClick={reset} disabled={send.isPending}>
                                Clear
                            </Button>
                            <Button type="submit" variant="primary" icon={schedule ? CalendarClock : Send} disabled={send.isPending}>
                                {schedule ? "Schedule push" : "Send push"}
                            </Button>
                        </div>
                    </form>
                </Panel>

                <div className="space-y-2 lg:sticky lg:top-[calc(var(--app-header-h)+1.5rem)] lg:self-start">
                    <h2 className="text-sm font-semibold text-ink">Preview</h2>
                    <PhonePreview title={title} body={body} image={image} opens={opens} />
                </div>
            </div>

            <ConfirmDialog
                open={confirmSend}
                title={schedule ? "Schedule this push?" : "Send this push now?"}
                description={
                    schedule
                        ? `It goes to ${audienceText} on ${formatDateTime(sendAtDate)}. You can cancel it until then.`
                        : `It goes to ${audienceText} straight away and can't be taken back.`
                }
                confirmLabel={schedule ? "Schedule" : "Send now"}
                tone={schedule ? "primary" : "warning"}
                isPending={send.isPending}
                onConfirm={() => send.mutate()}
                onCancel={() => setConfirmSend(false)}
            >
                <PhonePreview title={title} body={body} image={image} opens={opens} />
            </ConfirmDialog>
        </>
    );
}
