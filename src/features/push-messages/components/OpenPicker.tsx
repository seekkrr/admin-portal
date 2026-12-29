import { EntityPicker } from "@/components/ui/EntityPicker";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { NO_CHOICE, OPEN_TARGETS, openTarget, RECORD, type OpenChoice } from "../openTargets";

/**
 * What a tap on the notification opens: just the app, a screen, one record or a web page.
 * `about` adds "the one this is about" for automatic pushes ("This collab").
 */
export function OpenPicker({ id = "push-open", value, onChange, error, about }: { id?: string; value: OpenChoice; onChange: (next: OpenChoice) => void; error?: string; about?: string | null }) {
    const target = openTarget(value.screen);
    return (
        <div className="grid gap-4 xl:grid-cols-2">
            <Field label="When tapped, open" hint={target?.hint}>
                {/* A new screen starts with nothing picked: an id belongs to one kind of record. */}
                <SelectInput value={value.screen} onChange={(e) => onChange({ ...NO_CHOICE, screen: e.target.value, name: e.target.value === RECORD ? (about ?? "") : "" })}>
                    <option value="">Just the app</option>
                    {about && <option value={RECORD}>{about}</option>}
                    {OPEN_TARGETS.map((g) => (
                        <optgroup key={g.group} label={g.group}>
                            {g.targets.map((t) => (
                                <option key={t.screen} value={t.screen}>
                                    {t.label}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </SelectInput>
            </Field>
            {target?.record && (
                <Field label="Which one" htmlFor={`${id}-record`} required error={error}>
                    <EntityPicker
                        key={target.record}
                        id={`${id}-record`}
                        type={target.record}
                        label={target.label}
                        value={value.id}
                        onChange={(id, hit) => onChange({ ...value, id, name: hit?.title ?? "" })}
                        invalid={!!error}
                    />
                </Field>
            )}
            {value.screen === "web" && (
                <Field label="Link" required error={error}>
                    <TextInput type="url" value={value.url} maxLength={1000} onChange={(e) => onChange({ ...value, url: e.target.value })} placeholder="https://seekkrr.com/…" />
                </Field>
            )}
        </div>
    );
}
