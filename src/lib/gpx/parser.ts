/**
 * Parser GPX per Training Analyzer
 * Estrae coordinate, timestamp e dati sensori da file GPX Garmin
 * Usa @xmldom/xmldom per compatibilità Node.js (API routes)
 */

import { DOMParser } from "@xmldom/xmldom";
import type { GpxData, TrackPoint, GpxMetadata } from "@/types";

/**
 * Helper per ottenere il primo elemento con un tag specifico
 */
function getElement(parent: Document | Element, tagName: string): Element | null {
    const elements = parent.getElementsByTagName(tagName);
    return elements.length > 0 ? elements[0] : null;
}

/**
 * Helper per ottenere il testo di un elemento
 */
function getElementText(parent: Document | Element, tagName: string): string | null {
    const element = getElement(parent, tagName);
    return element?.textContent || null;
}

/**
 * Parsa un file GPX in formato stringa e restituisce i dati strutturati
 * @param gpxContent - Contenuto XML del file GPX
 * @returns Dati GPX parsati con trackpoints e metadata
 */
export function parseGpx(gpxContent: string): GpxData {
    // Crea parser DOM per XML (usa xmldom per compatibilità Node.js)
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(gpxContent, "text/xml");

    // Verifica errori di parsing
    if (!xmlDoc.documentElement) {
        throw new Error("Errore nel parsing del file GPX: formato XML non valido");
    }

    // Estrai metadati
    const metadata = extractMetadata(xmlDoc);

    // Estrai nome e tipo attività dal track
    const trkElement = getElement(xmlDoc, "trk");
    const name = trkElement ? getElementText(trkElement, "name") || "Attività senza nome" : "Attività senza nome";
    const type = trkElement ? getElementText(trkElement, "type") || "unknown" : "unknown";

    // Estrai timestamp
    let timeStr = getElementText(xmlDoc, "time");
    const time = timeStr ? new Date(timeStr) : new Date();

    // Estrai tutti i trackpoint
    const trackPoints = extractTrackPoints(xmlDoc);

    if (trackPoints.length === 0) {
        throw new Error("Nessun punto del tracciato trovato nel file GPX");
    }

    return {
        name,
        type,
        time,
        trackPoints,
        metadata,
    };
}

/**
 * Estrae i metadati dal documento GPX
 */
function extractMetadata(xmlDoc: Document): GpxMetadata {
    const gpxElement = xmlDoc.documentElement;
    const metadataElement = getElement(xmlDoc, "metadata");

    let link: string | undefined;
    if (metadataElement) {
        const linkElement = getElement(metadataElement, "link");
        link = linkElement?.getAttribute("href") || undefined;
    }

    return {
        creator: gpxElement?.getAttribute("creator") || undefined,
        link,
        description: metadataElement ? getElementText(metadataElement, "desc") || undefined : undefined,
    };
}

/**
 * Estrae tutti i trackpoint dal documento GPX
 */
function extractTrackPoints(xmlDoc: Document): TrackPoint[] {
    const trkptElements = xmlDoc.getElementsByTagName("trkpt");
    const trackPoints: TrackPoint[] = [];

    for (let i = 0; i < trkptElements.length; i++) {
        const trkpt = trkptElements[i];

        // Coordinate GPS (obbligatorie)
        const lat = parseFloat(trkpt.getAttribute("lat") || "0");
        const lon = parseFloat(trkpt.getAttribute("lon") || "0");

        // Timestamp (obbligatorio per calcoli)
        const timeStr = getElementText(trkpt, "time");
        if (!timeStr) continue; // Salta punti senza timestamp

        const time = new Date(timeStr);

        // Elevazione (opzionale)
        const eleStr = getElementText(trkpt, "ele");
        const elevation = eleStr ? parseFloat(eleStr) : undefined;

        // Estrai estensioni Garmin
        const extensions = extractGarminExtensions(trkpt);

        trackPoints.push({
            lat,
            lon,
            time,
            elevation,
            ...extensions,
        });
    }

    return trackPoints;
}

/**
 * Estrae le estensioni Garmin TrackPoint (HR, temperatura, cadenza, potenza)
 * Gestisce elementi con e senza prefisso namespace (es. ns3:hr o hr)
 */
function extractGarminExtensions(trkpt: Element): Partial<TrackPoint> {
    const extensions: Partial<TrackPoint> = {};

    // Cerca estensioni
    const extElement = getElement(trkpt, "extensions");
    if (!extElement) return extensions;

    // Cerca TrackPointExtension (con o senza prefisso namespace)
    // getElementsByTagName cerca per localName, quindi trova sia ns3:TrackPointExtension che TrackPointExtension
    let tpExt = getElement(extElement, "TrackPointExtension");

    // Se non trovato, cerca con wildcard tra tutti gli elementi figli
    if (!tpExt) {
        const allChildren = extElement.childNodes;
        for (let i = 0; i < allChildren.length; i++) {
            const child = allChildren[i];
            if (child.nodeType === 1) { // Element node
                const el = child as Element;
                const localName = el.localName || el.nodeName.split(':').pop();
                if (localName === "TrackPointExtension") {
                    tpExt = el;
                    break;
                }
            }
        }
    }

    if (tpExt) {
        // Helper per cercare elementi con o senza prefisso namespace
        const findExtValue = (parent: Element, localTagName: string): string | null => {
            // Prima prova getElementsByTagName
            const elements = parent.getElementsByTagName(localTagName);
            if (elements.length > 0 && elements[0].textContent) {
                return elements[0].textContent;
            }

            // Cerca con prefisso ns3:
            const nsElements = parent.getElementsByTagName("ns3:" + localTagName);
            if (nsElements.length > 0 && nsElements[0].textContent) {
                return nsElements[0].textContent;
            }

            // Cerca tra i figli per localName
            const children = parent.childNodes;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child.nodeType === 1) {
                    const el = child as Element;
                    const ln = el.localName || el.nodeName.split(':').pop();
                    if (ln === localTagName && el.textContent) {
                        return el.textContent;
                    }
                }
            }
            return null;
        };

        // Frequenza cardiaca
        const hrText = findExtValue(tpExt, "hr");
        if (hrText) {
            extensions.heartRate = parseInt(hrText, 10);
        }

        // Temperatura ambiente
        const atempText = findExtValue(tpExt, "atemp");
        if (atempText) {
            extensions.temperature = parseFloat(atempText);
        }

        // Cadenza
        const cadText = findExtValue(tpExt, "cad");
        if (cadText) {
            extensions.cadence = parseInt(cadText, 10);
        }

        // Potenza
        const powerText = findExtValue(tpExt, "power");
        if (powerText) {
            extensions.power = parseInt(powerText, 10);
        }
    }

    return extensions;
}

/**
 * Converte i dati GPX in una stringa di riepilogo per l'AI
 */
export function gpxToSummaryText(
    gpxData: GpxData,
    metrics: {
        totalDistance: number;
        totalTime: number;
        avgPace: number;
        avgHeartRate?: number;
        splits: Array<{ splitNumber: number; time: number; pace: number; avgHeartRate?: number }>;
    }
): string {
    const formatPace = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.round(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    const formatTime = (seconds: number) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.round(seconds % 60);
        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
        }
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    let summary = `
INFORMAZIONI ATTIVITÀ:
- Nome: ${gpxData.name}
- Tipo: ${gpxData.type}
- Data: ${gpxData.time.toLocaleDateString("it-IT")} alle ${gpxData.time.toLocaleTimeString("it-IT")}

METRICHE GENERALI:
- Distanza totale: ${(metrics.totalDistance / 1000).toFixed(2)} km
- Tempo totale: ${formatTime(metrics.totalTime)}
- Passo medio: ${formatPace(metrics.avgPace)} min/km
${metrics.avgHeartRate ? `- FC media: ${metrics.avgHeartRate} bpm` : ""}

SPLIT PER KM:
`;

    // Aggiungi tabella split
    metrics.splits.forEach((split) => {
        summary += `- Km ${split.splitNumber}: ${formatTime(split.time)} (${formatPace(split.pace)} min/km)`;
        if (split.avgHeartRate) {
            summary += ` - FC: ${split.avgHeartRate} bpm`;
        }
        summary += "\n";
    });

    // Aggiungi dati dettagliati trackpoint (campionati)
    const sampleSize = Math.min(100, gpxData.trackPoints.length);
    const sampleInterval = Math.floor(gpxData.trackPoints.length / sampleSize);

    summary += `\nDATI DETTAGLIATI (${gpxData.trackPoints.length} punti, campione ogni ${sampleInterval}):\n`;
    summary += "Timestamp | Lat | Lon | HR | Temp\n";
    summary += "-------------------------------------\n";

    for (let i = 0; i < gpxData.trackPoints.length; i += sampleInterval) {
        const pt = gpxData.trackPoints[i];
        summary += `${pt.time.toLocaleTimeString("it-IT")} | ${pt.lat.toFixed(5)} | ${pt.lon.toFixed(5)}`;
        if (pt.heartRate) summary += ` | ${pt.heartRate}`;
        if (pt.temperature) summary += ` | ${pt.temperature}°C`;
        summary += "\n";
    }

    return summary;
}
