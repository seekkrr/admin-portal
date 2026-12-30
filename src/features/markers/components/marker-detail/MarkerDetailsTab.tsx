import { useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, ImageOff, IndianRupee, Info, ListChecks, MapPin, Tags } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { Checkbox, Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { SaveBar } from "@/components/detail/SaveBar";
import { ChipsInput } from "@/components/detail/ChipsInput";
import { useSyncedDraft } from "@/components/detail/useSyncedDraft";
import { RegionPicker } from "@/features/regions/components/RegionPicker";
import { SingleImageField } from "@/components/detail/SingleImageField";
import { categoryService } from "@/services/category.service";
import { placeDetailApi } from "@/services/admin-detail.service";
import { cx } from "@/utils/cx";
import type { Marker, MarkerStatus } from "@/types";
import { PIN_STYLE_OPTIONS, detailsChanges, detailsErrors, detailsFormOf, type MarkerDetailsForm, type SubscriptionFlag } from "./markerForm";

const STATUS_OPTIONS: { value: MarkerStatus; label: string }[] = [
    { value: "approved", label: "Approved" },
    { value: "pending", label: "Pending" },
    { value: "rejected", label: "Rejected" },
];
const FLAG_OPTIONS: { value: SubscriptionFlag; label: string }[] = [
    { value: "NA", label: "Not a business" },
    { value: "Virtual", label: "Virtual redemptions" },
    { value: "Physical", label: "Physical redemptions" },
    { value: "Both", label: "Both" },
];
const MAX_CATEGORIES = 3;

function ChoiceChips({
    label,
    options,
    selected,
    onToggle,
    max,
    disabled,
}: {
    label: string;
    options: string[];
    selected: string[];
    onToggle: (v: string) => void;
    max?: number;
    disabled?: boolean;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {options.map((o) => {
                const on = selected.includes(o);
                const blocked = !on && max !== undefined && selected.length >= max;
                return (
                    <button
                        key={o}
                        type="button"
                        aria-pressed={on}
                        disabled={disabled || blocked}
                        onClick={() => onToggle(o)}
                        className={cx(
                            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                            on ? "border-brand-900 bg-brand-900 text-white" : "border-line-strong bg-surface text-ink hover:border-accent-300"
                        )}
                    >
                        {o}
                    </button>
                );
            })}
        </div>
    );
}

/** A small picture of what the map shows: the photo, else the category's icon (filling the box when it's a photo). */
function PinPreview({ photo, pin, pinFills }: { photo?: string; pin?: string; pinFills?: boolean }) {
    if (photo) return <img src={photo} alt="" className="h-10 w-10 shrink-0 rounded-md border border-line object-cover" />;
    if (pin)
        return (
            <img
                src={pin}
                alt=""
                className={cx("h-10 w-10 shrink-0 rounded-md border border-line", pinFills ? "object-cover" : "bg-surface-muted object-contain p-0.5")}
            />
        );
    return (
        <span title="Nothing to show yet" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-line-strong text-ink-faint">
            <ImageOff className="h-4 w-4" aria-hidden />
        </span>
    );
}

/**
 * Every editable field of a place except its location and photos. A place
 * request reuses it with its own `onSave`; it has no status to pick (approving
 * the request sets it).
 */
export function MarkerDetailsTab({
    marker,
    canEdit,
    onSaved,
    onSave,
    onDirtyChange,
    hideStatus,
}: {
    marker: Marker;
    canEdit: boolean;
    onSaved: () => void;
    onSave?: (changes: Record<string, unknown>) => Promise<unknown>;
    onDirtyChange?: (dirty: boolean) => void;
    hideStatus?: boolean;
}) {
    const base = useMemo(() => detailsFormOf(marker), [marker]);
    const [form, setForm, reset] = useSyncedDraft<MarkerDetailsForm>(base);
    const set = <K extends keyof MarkerDetailsForm>(k: K, v: MarkerDetailsForm[K]) => setForm((f) => ({ ...f, [k]: v }));
    const changes = detailsChanges(form, base);
    const errors = detailsErrors(form);
    const dirty = Object.keys(changes).length > 0;
    const disabled = !canEdit;
    useEffect(() => {
        onDirtyChange?.(dirty);
        return () => onDirtyChange?.(false);
    }, [dirty, onDirtyChange]);

    const categories = useQuery({ queryKey: ["categories"], queryFn: () => categoryService.getCategories(), staleTime: 5 * 60_000 });
    const catNames = (categories.data ?? []).map((c) => c.name);
    const subOptions = Array.from(new Set((categories.data ?? []).filter((c) => form.categories.includes(c.name)).flatMap((c) => c.sub_categories)));
    // Map pin previews: the first photo and the first category's icon.
    const photo = marker.media?.[0] || undefined;
    const firstCategory = (categories.data ?? []).find((c) => c.name === form.categories[0]);
    const pin = firstCategory?.cdn_frame || undefined;
    const pinFills = firstCategory?.cdn_frame_kind === "photo";

    const save = useMutation({
        mutationFn: (): Promise<unknown> => (onSave ? onSave(changes) : placeDetailApi.update(marker.id, changes)),
        onSuccess: () => {
            toast.success(onSave ? "Changes saved" : "Place saved");
            onSaved();
        },
        onError: (e: Error) => toast.error(e.message),
    });

    const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

    return (
        <div className="space-y-5">
            <Panel title="About" icon={Info}>
                <div className="space-y-4">
                    <Field label="Name" required error={errors.title}>
                        <TextInput value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={300} disabled={disabled} />
                    </Field>
                    <Field label="Description">
                        <TextArea value={form.description} onChange={(e) => set("description", e.target.value)} rows={4} maxLength={2000} disabled={disabled} />
                    </Field>
                    <Field label="Address" hint="Move the pin on the Location tab.">
                        <TextInput value={form.address} onChange={(e) => set("address", e.target.value)} maxLength={500} disabled={disabled} />
                    </Field>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {!hideStatus && (
                            <Field label="Status">
                                <SelectInput value={form.status} onChange={(e) => set("status", e.target.value as MarkerStatus)} options={STATUS_OPTIONS} disabled={disabled} />
                            </Field>
                        )}
                        <Field label="Region" hint="Usually set from the pin.">
                            <RegionPicker value={form.region_id} onChange={(id) => set("region_id", id)} ringClass="focus:ring-accent-500" />
                        </Field>
                    </div>
                    <Checkbox checked={form.hidden} onChange={(v) => set("hidden", v)} disabled={disabled} label="Hidden" hint="Left out of maps, search and recommendations." />
                </div>
            </Panel>

            <Panel title="Category and tags" icon={Tags}>
                <div className="space-y-4">
                    <Field label={`Categories (up to ${MAX_CATEGORIES})`}>
                        {categories.isLoading ? (
                            <p className="text-sm text-ink-faint">Loading categories…</p>
                        ) : (
                            <ChoiceChips
                                label="Categories"
                                options={Array.from(new Set([...catNames, ...form.categories]))}
                                selected={form.categories}
                                max={MAX_CATEGORIES}
                                disabled={disabled}
                                onToggle={(v) => {
                                    const next = toggle(form.categories, v);
                                    const allowedSubs = new Set((categories.data ?? []).filter((c) => next.includes(c.name)).flatMap((c) => c.sub_categories));
                                    setForm((f) => ({ ...f, categories: next, sub_categories: f.sub_categories.filter((s) => allowedSubs.has(s)) }));
                                }}
                            />
                        )}
                    </Field>
                    {subOptions.length > 0 && (
                        <Field label="Types">
                            <ChoiceChips
                                label="Types"
                                options={subOptions}
                                selected={form.sub_categories}
                                disabled={disabled}
                                onToggle={(v) => set("sub_categories", toggle(form.sub_categories, v))}
                            />
                        </Field>
                    )}
                    <Field label="Tags" hint="Press Enter after each tag.">
                        <ChipsInput value={form.tags} onChange={(v) => set("tags", v)} maxLength={100} disabled={disabled} />
                    </Field>
                </div>
            </Panel>

            <Panel title="Map pin" icon={MapPin} description="What the Explore map shows for this place.">
                <div role="radiogroup" aria-label="Map pin" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {PIN_STYLE_OPTIONS.map((o) => {
                        const on = form.pin_style === o.value;
                        return (
                            <button
                                key={o.value}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                disabled={disabled}
                                onClick={() => set("pin_style", o.value)}
                                className={cx(
                                    "flex items-start justify-between gap-3 rounded-control border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed",
                                    on ? "border-accent-300 bg-accent-50" : "border-line hover:border-accent-300 hover:bg-accent-50/50 disabled:opacity-60"
                                )}
                            >
                                <span className="min-w-0">
                                    <span className="block text-sm font-medium text-ink">{o.label}</span>
                                    <span className="mt-0.5 block text-xs text-ink-muted">{o.hint}</span>
                                </span>
                                <PinPreview photo={o.value === "icon" ? undefined : photo} pin={pin} pinFills={pinFills} />
                            </button>
                        );
                    })}
                </div>
            </Panel>

            <Panel title="Hours, prices and links" icon={Clock}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Opens at">
                        <TextInput type="time" value={form.opens_at} onChange={(e) => set("opens_at", e.target.value)} disabled={disabled} />
                    </Field>
                    <Field label="Closes at">
                        <TextInput type="time" value={form.closes_at} onChange={(e) => set("closes_at", e.target.value)} disabled={disabled} />
                    </Field>
                    <Field label="Min spend (₹)" error={errors.min_expense}>
                        <TextInput type="number" min={0} inputMode="decimal" value={form.min_expense} onChange={(e) => set("min_expense", e.target.value)} disabled={disabled} />
                    </Field>
                    <Field label="Max spend (₹)" error={errors.max_expense}>
                        <TextInput type="number" min={0} inputMode="decimal" value={form.max_expense} onChange={(e) => set("max_expense", e.target.value)} disabled={disabled} />
                    </Field>
                    <Field label="Website" error={errors.website_url}>
                        <TextInput value={form.website_url} onChange={(e) => set("website_url", e.target.value)} maxLength={500} placeholder="https://…" disabled={disabled} />
                    </Field>
                    <Field label="Contact" hint="Phone or email.">
                        <TextInput value={form.contact} onChange={(e) => set("contact", e.target.value)} maxLength={100} disabled={disabled} />
                    </Field>
                    <Field label="Map link" error={errors.map_url} className="sm:col-span-2">
                        <TextInput value={form.map_url} onChange={(e) => set("map_url", e.target.value)} maxLength={500} placeholder="https://maps.google.com/…" disabled={disabled} />
                    </Field>
                    <Field label="Business redemptions" hint="How creators redeem collabs here.">
                        <SelectInput value={form.subscription_flag} onChange={(e) => set("subscription_flag", e.target.value as SubscriptionFlag)} options={FLAG_OPTIONS} disabled={disabled} />
                    </Field>
                </div>
            </Panel>

            <Panel title="Things to do" icon={ListChecks}>
                <div className="space-y-4">
                    <Field label="Suggestions">
                        <TextArea value={form.things_to_do_text} onChange={(e) => set("things_to_do_text", e.target.value)} rows={3} maxLength={2000} disabled={disabled} />
                    </Field>
                    <Field label="Photo">
                        <SingleImageField
                            value={form.things_to_do_image_url}
                            onChange={(url) => set("things_to_do_image_url", url)}
                            category="marker"
                            entityId={marker.id}
                            disabled={disabled}
                            label="Things to do photo"
                        />
                    </Field>
                </div>
            </Panel>

            <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <IndianRupee className="h-3.5 w-3.5" aria-hidden /> Spend range shows in the app as a price guide.
            </p>
            <SaveBar dirty={dirty && canEdit} saving={save.isPending} invalid={Object.keys(errors).length > 0} onSave={() => save.mutate()} onDiscard={reset} />
        </div>
    );
}
