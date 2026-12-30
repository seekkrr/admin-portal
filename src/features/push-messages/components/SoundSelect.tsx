import { SelectInput } from "@/components/ui/Field";
import { soundUrl, usePushSound } from "../usePushSound";
import { PlayButton } from "./PlayButton";

/** Pick a sound for one message ("" = the sound for every push), and hear it. */
export function SoundSelect({ id, value, onChange }: { id: string; value: string; onChange: (next: string) => void }) {
    const { data } = usePushSound();
    const options = data?.options ?? [];
    const standard = options.find((o) => o.id === data?.sound);
    // A sound removed after it was picked goes back to the default.
    const picked = options.some((o) => o.id === value) ? value : "";
    const heard = options.find((o) => o.id === picked) ?? standard;
    const url = soundUrl(heard);
    return (
        <div className="flex items-center gap-2 sm:max-w-xs">
            <SelectInput id={id} value={picked} onChange={(e) => onChange(e.target.value)}>
                <option value="">Default{standard ? ` (${standard.label})` : ""}</option>
                {options.map((o) => (
                    <option key={o.id} value={o.id}>
                        {o.label}
                    </option>
                ))}
            </SelectInput>
            {heard && url && <PlayButton url={url} name={heard.label} />}
        </div>
    );
}
