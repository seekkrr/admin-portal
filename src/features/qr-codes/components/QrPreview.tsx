import { useEffect, useState } from "react";
import { Copy, Download, FileImage, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { downloadQrPng, downloadQrSvg, PRINT_PX, qrSvg, svgDataUrl } from "../qrImage";
import { qrFileName } from "./qrDisplay";

/**
 * The poster's QR, drawn here from its link, with print downloads (PNG at
 * 2048 px or more, and SVG) and a copy-link button.
 */
export function QrPreview({ url, name, code, active }: { url: string; name: string; code: string; active: boolean }) {
    const [src, setSrc] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState<"png" | "svg" | null>(null);

    useEffect(() => {
        let live = true;
        setFailed(false);
        if (!url) {
            setSrc(null);
            return;
        }
        qrSvg(url)
            .then((svg) => {
                if (live) setSrc(svgDataUrl(svg));
            })
            .catch(() => {
                if (live) setFailed(true);
            });
        return () => {
            live = false;
        };
    }, [url]);

    const download = async (kind: "png" | "svg") => {
        setBusy(kind);
        try {
            const filename = qrFileName(name, code, kind);
            if (kind === "png") await downloadQrPng(url, filename);
            else await downloadQrSvg(url, filename);
        } catch {
            toast.error("Couldn't make the image");
        } finally {
            setBusy(null);
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Link copied", { duration: 1200 });
        } catch {
            toast.error("Couldn't copy to clipboard");
        }
    };

    return (
        <Panel title="QR code" icon={QrCode} description="High error correction, so a scuffed poster still scans.">
            <div className="flex flex-col items-center gap-4">
                <div className="w-full max-w-[16rem] rounded-card border border-line bg-white p-2">
                    {src ? (
                        <img src={src} alt={`QR code for ${url}`} className="aspect-square w-full" width={256} height={256} />
                    ) : (
                        <div className="flex aspect-square w-full items-center justify-center text-sm text-ink-muted" role="status">
                            {failed ? "Couldn't draw the QR" : "Drawing the QR…"}
                        </div>
                    )}
                </div>

                <p className="max-w-full break-all text-center font-mono text-sm text-ink">{url || "—"}</p>
                {!active && <p className="text-center text-xs text-warn">Turned off: posters still send people to the store, but scans don't count.</p>}

                <div className="flex w-full flex-wrap justify-center gap-2">
                    <Button variant="primary" icon={Download} onClick={() => download("png")} loading={busy === "png"} disabled={!url || busy !== null}>
                        Download PNG
                    </Button>
                    <Button icon={FileImage} onClick={() => download("svg")} loading={busy === "svg"} disabled={!url || busy !== null}>
                        Download SVG
                    </Button>
                    <Button icon={Copy} onClick={copyLink} disabled={!url}>
                        Copy link
                    </Button>
                </div>
                <p className="text-center text-xs text-ink-faint">PNG is {PRINT_PX} px or more for print; SVG scales to any size.</p>
            </div>
        </Panel>
    );
}
