import type { PushRecipient, RecipientAudience, RecipientCheck, UnmatchedRecipient } from "./services/push.service";

/** The server's limit per message. */
export const MAX_RECIPIENTS = 500;

export const RECIPIENT_NOUN: Record<RecipientAudience, { one: string; many: string }> = {
    users: { one: "person", many: "people" },
    creators: { one: "creator", many: "creators" },
    businesses: { one: "business", many: "businesses" },
};

export function isRecipientAudience(key: string): key is RecipientAudience {
    return key in RECIPIENT_NOUN;
}

/** "3 creators", "1 business". */
export function countOf(audience: RecipientAudience, n: number): string {
    return `${n} ${n === 1 ? RECIPIENT_NOUN[audience].one : RECIPIENT_NOUN[audience].many}`;
}

/** Ids, emails or names from pasted text: one per line, or split by commas or semicolons. */
export function splitEntries(text: string): string[] {
    const parts = text.split(/[\n\r\t,;]+/).map((p) => p.trim().replace(/\s+/g, " "));
    return [...new Set(parts.filter(Boolean))];
}

export function mergeRecipients(current: PushRecipient[], added: PushRecipient[]): PushRecipient[] {
    const seen = new Set(current.map((r) => r.id));
    return [...current, ...added.filter((r) => !seen.has(r.id) && !!seen.add(r.id))];
}

/** New check results replace older ones for the same entry. */
export function mergeUnmatched(current: UnmatchedRecipient[], check: RecipientCheck, typed: string[]): UnmatchedRecipient[] {
    const again = new Set(typed);
    return [...current.filter((u) => !again.has(u.input)), ...check.unmatched];
}
