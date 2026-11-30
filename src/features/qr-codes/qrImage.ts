import { create as createQr, toDataURL, toString as toQrString, type QRCodeErrorCorrectionLevel } from "qrcode";

/**
 * QR images, drawn in the browser from the printed link (nothing is stored).
 * High error correction (H, ~30% of the code can be damaged or covered) so a
 * poster still scans when it's scuffed, folded or behind glass.
 */
const ERROR_CORRECTION: QRCodeErrorCorrectionLevel = "H";
/** The standard quiet zone: 4 modules of white around the code. */
const MARGIN = 4;
/** Print size: the PNG is at least this wide. */
export const PRINT_PX = 2048;

const COLOR = { dark: "#000000", light: "#ffffff" };

/** Whole pixels per module, so every module is the same size and edges stay sharp. */
export function printScale(url: string, minPx = PRINT_PX): number {
    const modules = createQr(url, { errorCorrectionLevel: ERROR_CORRECTION }).modules.size;
    return Math.ceil(minPx / (modules + MARGIN * 2));
}

/** The QR as an SVG document (scales to any print size; opens at `PRINT_PX` square). */
export function qrSvg(url: string): Promise<string> {
    return toQrString(url, { type: "svg", errorCorrectionLevel: ERROR_CORRECTION, margin: MARGIN, color: COLOR, width: PRINT_PX });
}

/** The QR as a PNG data URL, at least `PRINT_PX` wide. */
export function qrPngDataUrl(url: string): Promise<string> {
    return toDataURL(url, { type: "image/png", errorCorrectionLevel: ERROR_CORRECTION, margin: MARGIN, scale: printScale(url), color: COLOR });
}

/** An SVG string as an <img> source. */
export function svgDataUrl(svg: string): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function saveHref(href: string, filename: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

export async function downloadQrPng(url: string, filename: string): Promise<void> {
    saveHref(await qrPngDataUrl(url), filename);
}

export async function downloadQrSvg(url: string, filename: string): Promise<void> {
    const blob = new Blob([await qrSvg(url)], { type: "image/svg+xml;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    saveHref(href, filename);
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
