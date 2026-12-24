import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { TextArea } from "@/components/ui/Field";
import { Tag } from "@/components/ui/StatusPill";
import { errorMessage } from "@/utils/errors";
import { pushService, type PushRecipient, type RecipientAudience, type UnmatchedRecipient } from "../services/push.service";
import { countOf, MAX_RECIPIENTS, mergeRecipients, mergeUnmatched, RECIPIENT_NOUN, splitEntries } from "../recipients";

/**
 * Choose who gets a push: search one at a time, or paste a list of names,
 * emails and ids. The server checks every entry; anything that doesn't match
 * exactly one record is listed with close matches to pick from.
 */
export function RecipientPicker({
    id,
    audience,
    value,
    onChange,
    invalid,
}: {
    id: string;
    audience: RecipientAudience;
    value: PushRecipient[];
    onChange: (next: PushRecipient[]) => void;
    invalid?: boolean;
}) {
    const [text, setText] = useState("");
    const [unmatched, setUnmatched] = useState<UnmatchedRecipient[]>([]);
    const noun = RECIPIENT_NOUN[audience];

    const add = (people: PushRecipient[]) => {
        const next = mergeRecipients(value, people);
        if (next.length > MAX_RECIPIENTS) {
            toast.error(`One message can go to ${MAX_RECIPIENTS} ${noun.many} at most.`);
            return false;
        }
        onChange(next);
        return true;
    };

    const check = useMutation({
        mutationFn: ({ entries }: { entries: string[]; pasted: boolean }) => pushService.resolveRecipients(audience, entries),
        onSuccess: (res, { entries, pasted }) => {
            if (!add(res.matched)) return;
            setUnmatched((u) => mergeUnmatched(u, res, entries));
            if (pasted) setText("");
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    const drop = (input: string) => setUnmatched((u) => u.filter((x) => x.input !== input));
    const entries = splitEntries(text);

    return (
        <div className="space-y-3">
            <EntityPicker
                id={id}
                type={audience === "businesses" ? "business" : "user"}
                label={`Add a ${noun.one}`}
                placeholder={audience === "businesses" ? "Find a business by name or ID…" : `Find a ${noun.one} by name, email or ID…`}
                value=""
                onChange={(picked) => picked && check.mutate({ entries: [picked], pasted: false })}
                disabled={check.isPending}
                invalid={invalid}
            />

            <div className="space-y-2">
                <label htmlFor={`${id}-paste`} className="block text-xs text-ink-muted">
                    Or paste a list of names, emails or IDs, one per line or separated by commas
                    {audience === "businesses" && " (an owner's or team member's email finds their business)"}
                </label>
                <TextArea id={`${id}-paste`} rows={2} value={text} onChange={(e) => setText(e.target.value)} />
                {entries.length > 0 && (
                    <Button size="sm" loading={check.isPending} onClick={() => check.mutate({ entries, pasted: true })}>
                        Check and add {entries.length}
                    </Button>
                )}
            </div>

            {unmatched.length > 0 && (
                <ul className="space-y-2 rounded-control border border-line bg-surface-muted p-3 text-sm" aria-label="Not added">
                    {unmatched.map((u) => (
                        <li key={u.input}>
                            <div className="flex items-start justify-between gap-2">
                                <span className="min-w-0 break-words">
                                    <span className="font-medium text-ink">{u.input}</span> <span className="text-ink-muted">{u.reason}</span>
                                </span>
                                <button type="button" onClick={() => drop(u.input)} aria-label={`Dismiss ${u.input}`} className="shrink-0 rounded p-1 text-ink-faint hover:text-ink">
                                    <X className="h-4 w-4" aria-hidden />
                                </button>
                            </div>
                            {u.candidates.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {u.candidates.map((c) => (
                                        <Button key={c.id} size="sm" title={c.id} onClick={() => add([c]) && drop(u.input)}>
                                            {c.name}
                                            {c.detail ? ` · ${c.detail}` : ""}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {value.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-sm text-ink-muted">
                        <span aria-live="polite">{countOf(audience, value.length)} chosen</span>
                        <Button size="sm" onClick={() => onChange([])}>
                            Remove all
                        </Button>
                    </div>
                    <ul className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto" aria-label="Chosen">
                        {value.map((r) => (
                            <li key={r.id}>
                                <Tag tone="brand" title={r.detail ?? r.id} className="py-1 text-xs">
                                    {r.name}
                                    <button
                                        type="button"
                                        onClick={() => onChange(value.filter((x) => x.id !== r.id))}
                                        className="-mr-1 rounded p-0.5 hover:bg-accent-100"
                                        aria-label={`Remove ${r.name}`}
                                    >
                                        <X className="h-3 w-3" aria-hidden />
                                    </button>
                                </Tag>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
