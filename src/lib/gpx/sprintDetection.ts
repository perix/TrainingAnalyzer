/**
 * Sprint Detection Algorithm v7 - Adaptive Logic
 * 
 * Logica basata su variazioni relative (Stati):
 * 1. Calcola velocità istantanea e applica media mobile (timeView)
 * 2. Stato IDLE: mantiene una "baseline" (media ultimi 30s)
 * 3. START SPRINT: se velocità > baseline * (1 + delta)
 * 4. Stato SPRINT: mantiene una "sprintAverage" (media corrente dello sprint)
 * 5. END SPRINT: se velocità < sprintAverage * (1 - delta)
 * 
 * Filtra durata minima 20s.
 */

import type { TrackPoint, SprintData } from "@/types";
import { haversineDistance, formatPace, formatDuration } from "./metrics";

export interface SprintDetectionOptions {
    timeView: number;              // Finestra media mobile (sec)
    deltaSpeed: number;            // Variazione % per Start/End (es. 0.15 = 15%)
    minSprintDuration?: number;    // Durata minima (default 20s)
    baselineWindow?: number;       // Finestra per calcolo baseline (default 30s)
    onProgress?: (progress: number, elapsedMs: number) => void;
    abortSignal?: AbortSignal;
}

interface PointWithVelocity {
    point: TrackPoint;
    speed: number;              // m/s istantanea
    smoothedSpeed: number;      // m/s con media mobile
    distance: number;           // Distanza cumulativa
    timestamp: number;
}

function formatTime(timeInput: string | Date): string {
    const date = typeof timeInput === "string" ? new Date(timeInput) : timeInput;
    return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}:${date.getSeconds().toString().padStart(2, "0")}`;
}

function calculateInstantSpeed(p1: TrackPoint, p2: TrackPoint): number {
    const distance = haversineDistance(p1.lat, p1.lon, p2.lat, p2.lon);
    const timeDiff = (new Date(p2.time).getTime() - new Date(p1.time).getTime()) / 1000;
    return timeDiff > 0 ? distance / timeDiff : 0;
}

function applyTemporalSmoothing(points: PointWithVelocity[], windowSeconds: number): void {
    for (let i = 0; i < points.length; i++) {
        const currentTime = points[i].timestamp;
        const windowStart = currentTime - windowSeconds * 1000;
        let sum = 0, count = 0;
        for (let j = i; j >= 0; j--) {
            if (points[j].timestamp < windowStart) break;
            sum += points[j].speed;
            count++;
        }
        points[i].smoothedSpeed = count > 0 ? sum / count : points[i].speed;
    }
}

/**
 * Calcola la media di una finestra temporale precedente all'indice corrente
 */
function getRollingAverage(points: PointWithVelocity[], currentIndex: number, windowSeconds: number): number {
    let sum = 0, count = 0;
    const endTime = points[currentIndex].timestamp;
    const startTime = endTime - windowSeconds * 1000;

    for (let j = currentIndex; j >= 0; j--) {
        if (points[j].timestamp < startTime) break;
        sum += points[j].smoothedSpeed;
        count++;
    }
    return count > 0 ? sum / count : 0;
}

export async function detectSprints(
    trackPoints: TrackPoint[],
    options: SprintDetectionOptions
): Promise<SprintData[]> {
    const {
        timeView = 10,
        deltaSpeed = 0.15,          // Default 15% variazione
        minSprintDuration = 20,     // Durata minima 20s
        baselineWindow = 30,        // Finestra baseline 30s
        onProgress,
        abortSignal
    } = options;

    const startTime = Date.now();

    if (trackPoints.length < 10) return [];

    // === FASE 1: Vel. Istantanea & Smoothing ===
    const points: PointWithVelocity[] = [];
    let cumulativeDistance = 0;

    for (let i = 0; i < trackPoints.length; i++) {
        if (abortSignal?.aborted) throw new Error("Analisi annullata");
        if (onProgress && i % 100 === 0) onProgress((i / trackPoints.length) * 40, Date.now() - startTime);

        const timestamp = new Date(trackPoints[i].time).getTime();
        let speed = 0;
        if (i > 0) {
            speed = calculateInstantSpeed(trackPoints[i - 1], trackPoints[i]);
            cumulativeDistance += haversineDistance(
                trackPoints[i - 1].lat, trackPoints[i - 1].lon,
                trackPoints[i].lat, trackPoints[i].lon
            );
        }
        points.push({ point: trackPoints[i], speed, smoothedSpeed: speed, distance: cumulativeDistance, timestamp });
    }

    applyTemporalSmoothing(points, timeView);
    if (onProgress) onProgress(50, Date.now() - startTime);

    // === FASE 2: Rilevamento Adattivo ===
    const sprints: SprintData[] = [];
    let inSprint = false;
    let sprintStartIdx = 0;

    // Variabili per lo stato
    let currentSprintSum = 0;
    let currentSprintCount = 0;

    // Inizia dal punto in cui abbiamo abbastanza storico per la baseline
    // (o approx dall'inizio se non c'è abbastanza)
    for (let i = 1; i < points.length; i++) {
        if (abortSignal?.aborted) throw new Error("Analisi annullata");
        if (onProgress && i % 100 === 0) onProgress(50 + (i / points.length) * 50, Date.now() - startTime);

        const currentSpeed = points[i].smoothedSpeed;

        if (!inSprint) {
            // IDLE: Calcola baseline mobile (media ultimi X secondi)
            const baseline = getRollingAverage(points, i - 1, baselineWindow);

            // Trigger START: incremento significativo rispetto alla baseline
            // Es. Se baseline 10km/h e delta 0.2 => start se > 12km/h
            if (baseline > 0.5 && currentSpeed > baseline * (1 + deltaSpeed)) {
                inSprint = true;
                sprintStartIdx = i;
                currentSprintSum = currentSpeed;
                currentSprintCount = 1;
                // console.log(`Start sprint potential at ${formatTime(points[i].point.time)} (base: ${(baseline*3.6).toFixed(1)}, curr: ${(currentSpeed*3.6).toFixed(1)})`);
            }
        } else {
            // SPRINTING: Monitora la media DELLO SPRINT corrente
            currentSprintSum += currentSpeed;
            currentSprintCount++;
            const currentSprintAvg = currentSprintSum / currentSprintCount;

            // Trigger END: decremento significativo rispetto alla media dello sprint
            // Es. Se media sprint 15km/h e delta 0.2 => end se < 12km/h
            // Usiamo una tolleranza leggermente più rilassata o uguale?
            // "in decelerazione la fine": quindi se scende sotto soglia
            if (currentSpeed < currentSprintAvg * (1 - deltaSpeed)) {

                // Fine Sprint Rilevata
                const endIdx = i - 1; // Punto precedente era ancora buono
                const duration = (points[endIdx].timestamp - points[sprintStartIdx].timestamp) / 1000;

                if (duration >= minSprintDuration) {
                    sprints.push(createSprintData(points, sprintStartIdx, endIdx, sprints.length + 1));
                } /*else {
                     console.log(`Discarded sprint: duration ${duration}s < ${minSprintDuration}s`);
                }*/

                inSprint = false;
                currentSprintSum = 0;
                currentSprintCount = 0;
            }
        }
    }

    // Chiudi finale
    if (inSprint) {
        const endIdx = points.length - 1;
        const duration = (points[endIdx].timestamp - points[sprintStartIdx].timestamp) / 1000;
        if (duration >= minSprintDuration) {
            sprints.push(createSprintData(points, sprintStartIdx, endIdx, sprints.length + 1));
        }
    }

    if (onProgress) onProgress(100, Date.now() - startTime);
    return sprints;
}

function createSprintData(
    points: PointWithVelocity[],
    startIdx: number,
    endIdx: number,
    num: number
): SprintData {
    const startPoint = points[startIdx];
    const endPoint = points[endIdx];
    const duration = (endPoint.timestamp - startPoint.timestamp) / 1000;
    const distance = endPoint.distance - startPoint.distance;

    // Media della velocità "smoothed" nel segmento
    let totalSpeed = 0, count = 0;
    for (let j = startIdx; j <= endIdx; j++) {
        totalSpeed += points[j].smoothedSpeed;
        count++;
    }
    const avgSpeedMs = count > 0 ? totalSpeed / count : 0;
    const avgSpeedKmh = avgSpeedMs * 3.6;
    const avgPaceSeconds = avgSpeedMs > 0 ? 1000 / avgSpeedMs : 0;

    const startTimeStr = startPoint.point.time instanceof Date
        ? startPoint.point.time.toISOString()
        : startPoint.point.time;
    const endTimeStr = endPoint.point.time instanceof Date
        ? endPoint.point.time.toISOString()
        : endPoint.point.time;

    return {
        sprintNumber: num,
        startTime: startTimeStr,
        endTime: endTimeStr,
        startTimeFormatted: formatTime(startPoint.point.time),
        endTimeFormatted: formatTime(endPoint.point.time),
        duration,
        durationFormatted: formatDuration(duration),
        distance: Math.round(distance),
        avgPace: avgPaceSeconds,
        avgPaceFormatted: formatPace(avgPaceSeconds),
        avgSpeed: Math.round(avgSpeedKmh * 10) / 10,
    };
}
