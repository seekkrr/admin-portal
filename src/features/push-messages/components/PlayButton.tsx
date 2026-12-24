import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Play, Square } from "lucide-react";
import { IconButton } from "@/components/ui/Button";

/** The sound playing now, so starting one stops the other. */
let playing: HTMLAudioElement | null = null;

/** Play or stop a sound in the browser. */
export function PlayButton({ url, name }: { url: string; name: string }) {
    const audio = useRef<HTMLAudioElement | null>(null);
    const [on, setOn] = useState(false);

    useEffect(
        () => () => {
            audio.current?.pause();
            audio.current = null;
        },
        [url]
    );

    const toggle = () => {
        if (on) {
            audio.current?.pause();
            return;
        }
        if (!audio.current) {
            const el = new Audio(url);
            el.onplay = () => setOn(true);
            el.onpause = el.onended = () => setOn(false);
            audio.current = el;
        }
        const el = audio.current;
        if (playing !== el) playing?.pause();
        playing = el;
        el.currentTime = 0;
        el.play().catch((e: unknown) => {
            // Stopped before it began: not a failure.
            if (e instanceof DOMException && e.name === "AbortError") return;
            toast.error(`Couldn't play ${name}.`);
        });
    };

    return <IconButton icon={on ? Square : Play} size="sm" label={on ? `Stop ${name}` : `Play ${name}`} onClick={toggle} />;
}
