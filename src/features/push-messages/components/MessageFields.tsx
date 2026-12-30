import { useRef } from "react";
import { Field, TextArea, TextInput } from "@/components/ui/Field";
import { BODY_MAX, SAMPLE, TITLE_MAX } from "../automations";

/** Title and message of an automatic push, with buttons that add words like {name}. */
export function MessageFields({
    id,
    title,
    body,
    onTitle,
    onBody,
    words,
    errors = {},
}: {
    id: string;
    title: string;
    body: string;
    onTitle: (next: string) => void;
    onBody: (next: string) => void;
    words: string[];
    errors?: { title?: string; body?: string };
}) {
    const titleRef = useRef<HTMLInputElement>(null);
    const bodyRef = useRef<HTMLTextAreaElement>(null);
    // Where a word goes: the box last typed in.
    const last = useRef<"title" | "body">("body");

    const add = (word: string) => {
        const inTitle = last.current === "title";
        const el = inTitle ? titleRef.current : bodyRef.current;
        const text = inTitle ? title : body;
        const from = el?.selectionStart ?? text.length;
        const before = text.slice(0, from);
        const added = `${/\w$|[}.,!?]$/.test(before) ? " " : ""}{${word}}`;
        const next = `${before}${added}${text.slice(el?.selectionEnd ?? from)}`;
        if (next.length > (inTitle ? TITLE_MAX : BODY_MAX)) return;
        (inTitle ? onTitle : onBody)(next);
        const at = from + added.length;
        requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(at, at);
        });
    };

    return (
        <>
            <Field label="Title" htmlFor={`${id}-title`} required error={errors.title}>
                <TextInput ref={titleRef} id={`${id}-title`} value={title} maxLength={TITLE_MAX} onFocus={() => (last.current = "title")} onChange={(e) => onTitle(e.target.value)} />
            </Field>
            <Field label="Message" htmlFor={`${id}-body`} required error={errors.body}>
                <TextArea ref={bodyRef} id={`${id}-body`} rows={3} value={body} maxLength={BODY_MAX} onFocus={() => (last.current = "body")} onChange={(e) => onBody(e.target.value)} />
            </Field>
            {words.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                    <span>Add:</span>
                    {words.map((w) => (
                        <button
                            key={w}
                            type="button"
                            title={`For example: ${SAMPLE[w] ?? w}`}
                            onClick={() => add(w)}
                            className="rounded-control border border-line bg-surface px-2 py-1 font-mono text-ink transition-colors hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                        >
                            {`{${w}}`}
                        </button>
                    ))}
                </div>
            )}
        </>
    );
}
