/**
 * Libreria per il calcolo delle metriche da dati GPX
 * Include formula Haversine, calcolo passo, split e statistiche
 */

import type { TrackPoint, ActivityMetrics, Split } from "@/types";

/**
 * Raggio della Terra in metri per formula Haversine
 */
const EARTH_RADIUS_M = 6371000;

/**
 * Calcola la distanza tra due punti GPS usando la formula Haversine
 * @param lat1 - Latitudine punto 1 (gradi)
 * @param lon1 - Longitudine punto 1 (gradi)
 * @param lat2 - Latitudine punto 2 (gradi)
 * @param lon2 - Longitudine punto 2 (gradi)
 * @returns Distanza in metri
 */
export function haversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    // Converti gradi in radianti
    const toRad = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_M * c;
}

/**
 * Calcola tutte le metriche da un array di trackpoint
 * @param trackPoints - Array di punti del tracciato
 * @param splitDistance - Distanza per calcolo split (default 1000m = 1km)
 * @returns Oggetto con tutte le metriche calcolate
 */
export function calculateMetrics(
    trackPoints: TrackPoint[],
    splitDistance: number = 1000
): ActivityMetrics {
    if (trackPoints.length < 2) {
        throw new Error("Servono almeno 2 punti per calcolare le metriche");
    }

    // Inizializza accumulatori
    let totalDistance = 0;
    let movingTime = 0;
    const heartRates: number[] = [];
    const temperatures: number[] = [];
    const elevations: number[] = [];
    const pacesPerKm: number[] = []; // Passo per ogni km

    // Per calcolo passo migliore su segmenti più corti (100m rolling)
    const segmentPaces: number[] = [];
    let rollingDistance = 0;
    let rollingTime = 0;
    const ROLLING_DISTANCE = 100; // 100m per passo migliore più accurato (simile a Garmin)

    // Variabili per calcolo split
    let currentSplitDistance = 0;
    let currentSplitTime = 0;
    let currentSplitHRs: number[] = [];
    let currentSplitStartElevation = trackPoints[0].elevation;
    const splits: Split[] = [];

    // Soglia per considerare "movimento" (0.5 km/h = 0.14 m/s)
    const MOVING_THRESHOLD = 0.14;

    // Itera sui segmenti tra punti consecutivi
    for (let i = 1; i < trackPoints.length; i++) {
        const prev = trackPoints[i - 1];
        const curr = trackPoints[i];

        // Calcola distanza segmento
        const segmentDistance = haversineDistance(
            prev.lat,
            prev.lon,
            curr.lat,
            curr.lon
        );

        // Calcola tempo segmento (in secondi)
        const segmentTime =
            (curr.time.getTime() - prev.time.getTime()) / 1000;

        // Calcola velocità segmento
        const segmentSpeed = segmentTime > 0 ? segmentDistance / segmentTime : 0;

        // Aggiungi a totali
        totalDistance += segmentDistance;

        // Conta solo se in movimento
        if (segmentSpeed >= MOVING_THRESHOLD) {
            movingTime += segmentTime;

            // Accumula per rolling pace (solo quando in movimento)
            rollingDistance += segmentDistance;
            rollingTime += segmentTime;

            // Quando raggiungiamo 200m, calcola passo e resetta
            if (rollingDistance >= ROLLING_DISTANCE) {
                const rollingPace = (rollingTime / rollingDistance) * 1000; // sec/km
                segmentPaces.push(rollingPace);
                rollingDistance = 0;
                rollingTime = 0;
            }
        }

        // Accumula HR se presente
        if (curr.heartRate) {
            heartRates.push(curr.heartRate);
            currentSplitHRs.push(curr.heartRate);
        }

        // Accumula temperatura
        if (curr.temperature !== undefined) {
            temperatures.push(curr.temperature);
        }

        // Accumula elevazione
        if (curr.elevation !== undefined) {
            elevations.push(curr.elevation);
        }

        // Gestione split
        currentSplitDistance += segmentDistance;
        currentSplitTime += segmentTime;

        // Quando raggiungiamo la distanza split
        if (currentSplitDistance >= splitDistance) {
            const splitNumber = splits.length + 1;

            // Calcola passo per questo split (sec/km)
            const splitPace = (currentSplitTime / currentSplitDistance) * 1000;
            pacesPerKm.push(splitPace);

            // Calcola HR media split
            const avgHR =
                currentSplitHRs.length > 0
                    ? Math.round(
                        currentSplitHRs.reduce((a, b) => a + b, 0) /
                        currentSplitHRs.length
                    )
                    : undefined;

            // Calcola variazione elevazione
            const elevationChange =
                currentSplitStartElevation !== undefined && curr.elevation !== undefined
                    ? curr.elevation - currentSplitStartElevation
                    : undefined;

            splits.push({
                distance: splitDistance,
                splitNumber,
                time: Math.round(currentSplitTime),
                pace: Math.round(splitPace),
                avgHeartRate: avgHR,
                elevationChange,
            });

            // Reset per prossimo split
            currentSplitDistance = currentSplitDistance - splitDistance;
            currentSplitTime = 0;
            currentSplitHRs = [];
            currentSplitStartElevation = curr.elevation;
        }
    }

    // Aggiungi ultimo split parziale se significativo (>100m)
    if (currentSplitDistance > 100) {
        const splitNumber = splits.length + 1;
        const splitPace = (currentSplitTime / currentSplitDistance) * 1000;

        splits.push({
            distance: Math.round(currentSplitDistance),
            splitNumber,
            time: Math.round(currentSplitTime),
            pace: Math.round(splitPace),
            avgHeartRate:
                currentSplitHRs.length > 0
                    ? Math.round(
                        currentSplitHRs.reduce((a, b) => a + b, 0) /
                        currentSplitHRs.length
                    )
                    : undefined,
        });
    }

    // Calcola tempo totale dall'inizio alla fine
    const totalTime =
        (trackPoints[trackPoints.length - 1].time.getTime() -
            trackPoints[0].time.getTime()) /
        1000;

    // Calcola passo medio (sec/km) - usa movingTime per essere più simile a Garmin
    const avgPace = totalDistance > 0 ? (movingTime / totalDistance) * 1000 : 0;

    // Trova miglior e peggior passo usando segmenti di 200m per precisione
    // Se non ci sono abbastanza segmenti, usa i km completi
    const allPaces = segmentPaces.length >= 3 ? segmentPaces : pacesPerKm;
    const bestPace = allPaces.length > 0 ? Math.min(...allPaces) : avgPace;
    const worstPace = pacesPerKm.length > 0 ? Math.max(...pacesPerKm) : avgPace;

    // Calcola velocità media (km/h) - usa movingTime
    const avgSpeed = movingTime > 0 ? (totalDistance / 1000) / (movingTime / 3600) : 0;

    // Calcola velocità massima dal passo migliore
    const maxSpeed = bestPace > 0 ? 3600 / bestPace : 0;

    // Calcola statistiche HR
    const avgHeartRate =
        heartRates.length > 0
            ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
            : undefined;
    const maxHeartRate =
        heartRates.length > 0 ? Math.max(...heartRates) : undefined;
    const minHeartRate =
        heartRates.length > 0 ? Math.min(...heartRates) : undefined;

    // Calcola statistiche elevazione
    let elevationGain: number | undefined;
    let elevationLoss: number | undefined;
    let maxElevation: number | undefined;
    let minElevation: number | undefined;

    if (elevations.length > 0) {
        maxElevation = Math.max(...elevations);
        minElevation = Math.min(...elevations);

        // Calcola guadagno/perdita elevazione con filtro rumore (>2m)
        elevationGain = 0;
        elevationLoss = 0;
        for (let i = 1; i < elevations.length; i++) {
            const diff = elevations[i] - elevations[i - 1];
            // Filtra variazioni minori di 2m (rumore GPS)
            if (diff > 2) elevationGain += diff;
            else if (diff < -2) elevationLoss += Math.abs(diff);
        }
        elevationGain = Math.round(elevationGain);
        elevationLoss = Math.round(elevationLoss);
    }

    // Calcola temperatura media
    const avgTemperature =
        temperatures.length > 0
            ? temperatures.reduce((a, b) => a + b, 0) / temperatures.length
            : undefined;

    // Stima calorie - formula MET-based più accurata per diversi tipi di attività
    // MET per kayak/canoa moderato = 5.0, kayak vigoroso = 7.0
    // MET per corsa leggera = 8.0, corsa moderata = 10.0
    // Formula: Calorie = MET * peso (kg) * ore
    let calories: number;
    const hours = movingTime / 3600;
    const distanceKm = totalDistance / 1000;

    // Determina MET in base alla velocità (km/h)
    // Kayak: 5-8 km/h = moderato (MET 5), 8-12 km/h = vigoroso (MET 7)
    // Corsa: 8-10 km/h = leggera (MET 8), 10-12 km/h = moderata (MET 10)
    let estimatedMET: number;
    if (avgSpeed < 6) {
        estimatedMET = 4.0; // Camminata lenta o kayak leggero
    } else if (avgSpeed < 10) {
        estimatedMET = 5.5; // Kayak moderato o camminata veloce
    } else if (avgSpeed < 14) {
        estimatedMET = 7.0; // Kayak vigoroso o corsa leggera
    } else {
        estimatedMET = 10.0; // Corsa moderata/veloce
    }

    const estimatedWeight = 70; // kg default

    // Calcolo base MET
    let baseCalories = estimatedMET * estimatedWeight * hours;

    // Aggiustamento basato su HR se disponibile (±20%)
    if (avgHeartRate && avgHeartRate > 0) {
        // HR bassa (<120) = -15%, HR alta (>140) = +15%
        const hrAdjustment = avgHeartRate < 120 ? 0.85 : avgHeartRate > 140 ? 1.15 : 1.0;
        baseCalories *= hrAdjustment;
    }

    // Per kayak ~10 km/h per 1 ora, Garmin dà circa 500-600 kcal
    // Formula nostra: 5.5 * 70 * 1 = 385 kcal (troppo basso)
    // Aggiungiamo contributo distanza: ~5 kcal/km
    const distanceBonus = distanceKm * 5;
    calories = Math.round(baseCalories * 0.9 + distanceBonus);

    // Limita calorie a valori ragionevoli (4-12 kcal/min per attività sportiva)
    const minCalories = Math.round(movingTime / 60 * 4);
    const maxCalories = Math.round(movingTime / 60 * 12);
    if (calories < minCalories) calories = minCalories;
    if (calories > maxCalories) calories = maxCalories;

    return {
        totalDistance: Math.round(totalDistance),
        totalTime: Math.round(totalTime),
        movingTime: Math.round(movingTime),
        avgPace: Math.round(avgPace),
        bestPace: Math.round(bestPace),
        worstPace: Math.round(worstPace),
        avgSpeed: Math.round(avgSpeed * 10) / 10,
        maxSpeed: Math.round(maxSpeed * 10) / 10,
        avgHeartRate,
        maxHeartRate,
        minHeartRate,
        elevationGain,
        elevationLoss,
        maxElevation,
        minElevation,
        avgTemperature:
            avgTemperature !== undefined
                ? Math.round(avgTemperature * 10) / 10
                : undefined,
        calories,
        splits,
    };
}

/**
 * Formatta il passo da secondi a min:sec
 * @param paceInSeconds - Passo in secondi per km
 * @returns Stringa formattata "m:ss"
 */
export function formatPace(paceInSeconds: number): string {
    if (!paceInSeconds || paceInSeconds <= 0) return "--:--";
    const minutes = Math.floor(paceInSeconds / 60);
    const seconds = Math.round(paceInSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Formatta la durata da secondi a hh:mm:ss o mm:ss
 * @param seconds - Durata in secondi
 * @returns Stringa formattata
 */
export function formatDuration(seconds: number): string {
    if (!seconds || seconds <= 0) return "0:00";

    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.round(seconds % 60);

    if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, "0")}:${secs
            .toString()
            .padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Formatta la distanza da metri a km con decimali
 * @param meters - Distanza in metri
 * @param decimals - Numero di decimali (default 2)
 * @returns Stringa formattata con unità
 */
export function formatDistance(meters: number, decimals: number = 2): string {
    if (!meters || meters <= 0) return "0 km";
    const km = meters / 1000;
    return `${km.toFixed(decimals)} km`;
}

/**
 * Calcola split per una distanza specifica
 * @param trackPoints - Array di punti del tracciato
 * @param splitDistanceMeters - Distanza split desiderata in metri
 * @returns Array di split per la distanza specificata
 */
export function calculateCustomSplits(
    trackPoints: TrackPoint[],
    splitDistanceMeters: number
): Split[] {
    const metrics = calculateMetrics(trackPoints, splitDistanceMeters);
    return metrics.splits;
}
