/**
 * Componente statistiche attività
 * Visualizza le metriche principali estratte dal GPX
 */

"use client";

import type { ActivityMetrics } from "@/types";
import { formatPace, formatDuration, formatDistance } from "@/lib/gpx/metrics";

interface ActivityStatsProps {
    /** Metriche calcolate dall'attività */
    metrics: ActivityMetrics;
    /** Nome dell'attività */
    activityName?: string;
    /** Tipo di attività */
    activityType?: string;
}

/**
 * ActivityStats - Griglia di card con statistiche dell'attività
 */
export default function ActivityStats({
    metrics,
    activityName,
    activityType,
}: ActivityStatsProps) {
    return (
        <div className="activity-stats">
            {/* Header con nome attività */}
            {(activityName || activityType) && (
                <div className="stats-header" style={{ marginBottom: "var(--spacing-lg)" }}>
                    <h3 style={{ marginBottom: "var(--spacing-xs)" }}>
                        {activityName || "Attività"}
                    </h3>
                    {activityType && (
                        <span className="badge badge-primary">
                            {formatActivityType(activityType)}
                        </span>
                    )}
                </div>
            )}

            {/* Griglia statistiche principali */}
            <div className="grid grid-4" style={{ marginBottom: "var(--spacing-lg)" }}>
                {/* Distanza */}
                <div className="stat-card">
                    <span className="stat-label">Distanza</span>
                    <span className="stat-value">
                        {formatDistance(metrics.totalDistance)}
                    </span>
                </div>

                {/* Tempo totale */}
                <div className="stat-card">
                    <span className="stat-label">Tempo Totale</span>
                    <span className="stat-value">
                        {formatDuration(metrics.totalTime)}
                    </span>
                </div>

                {/* Passo medio */}
                <div className="stat-card">
                    <span className="stat-label">Passo Medio</span>
                    <span className="stat-value">
                        {formatPace(metrics.avgPace)}
                        <span className="stat-unit"> /km</span>
                    </span>
                </div>

                {/* Velocità media */}
                <div className="stat-card">
                    <span className="stat-label">Velocità Media</span>
                    <span className="stat-value">
                        {metrics.avgSpeed}
                        <span className="stat-unit"> km/h</span>
                    </span>
                </div>
            </div>

            {/* Seconda riga: Passo e HR se disponibili */}
            <div className="grid grid-4" style={{ marginBottom: "var(--spacing-lg)" }}>
                {/* Passo migliore */}
                <div className="stat-card">
                    <span className="stat-label">Passo Migliore</span>
                    <span className="stat-value" style={{ color: "var(--color-success)" }}>
                        {formatPace(metrics.bestPace)}
                        <span className="stat-unit"> /km</span>
                    </span>
                </div>

                {/* Passo peggiore */}
                <div className="stat-card">
                    <span className="stat-label">Passo Peggiore</span>
                    <span className="stat-value" style={{ color: "var(--color-warning)" }}>
                        {formatPace(metrics.worstPace)}
                        <span className="stat-unit"> /km</span>
                    </span>
                </div>

                {/* FC media */}
                <div className="stat-card">
                    <span className="stat-label">FC Media</span>
                    <span className="stat-value">
                        {metrics.avgHeartRate || "--"}
                        <span className="stat-unit"> bpm</span>
                    </span>
                </div>

                {/* FC max */}
                <div className="stat-card">
                    <span className="stat-label">FC Max</span>
                    <span className="stat-value" style={{ color: "var(--color-error)" }}>
                        {metrics.maxHeartRate || "--"}
                        <span className="stat-unit"> bpm</span>
                    </span>
                </div>
            </div>

            {/* Terza riga: Elevazione e altri dati */}
            <div className="grid grid-4">
                {/* Dislivello positivo */}
                <div className="stat-card">
                    <span className="stat-label">Dislivello +</span>
                    <span className="stat-value">
                        {metrics.elevationGain ?? "--"}
                        <span className="stat-unit"> m</span>
                    </span>
                </div>

                {/* Dislivello negativo */}
                <div className="stat-card">
                    <span className="stat-label">Dislivello -</span>
                    <span className="stat-value">
                        {metrics.elevationLoss ?? "--"}
                        <span className="stat-unit"> m</span>
                    </span>
                </div>

                {/* Calorie */}
                <div className="stat-card">
                    <span className="stat-label">Calorie</span>
                    <span className="stat-value">
                        {metrics.calories ?? "--"}
                        <span className="stat-unit"> kcal</span>
                    </span>
                </div>

                {/* Temperatura */}
                <div className="stat-card">
                    <span className="stat-label">Temperatura</span>
                    <span className="stat-value">
                        {metrics.avgTemperature ?? "--"}
                        <span className="stat-unit"> °C</span>
                    </span>
                </div>
            </div>

            {/* Stili inline per il componente */}
            <style jsx>{`
        .activity-stats {
          padding: var(--spacing-lg);
          background: var(--color-bg-secondary);
          border-radius: var(--radius-xl);
          border: 1px solid var(--color-border);
        }
        .stats-header {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
          flex-wrap: wrap;
        }
      `}</style>
        </div>
    );
}

/**
 * Componente tabella split
 */
export function SplitsTable({ splits }: { splits: ActivityMetrics["splits"] }) {
    if (!splits || splits.length === 0) {
        return (
            <div className="text-center p-lg" style={{ color: "var(--color-text-muted)" }}>
                Nessuno split disponibile
            </div>
        );
    }

    return (
        <div className="table-container">
            <table className="table">
                <thead>
                    <tr>
                        <th>Split</th>
                        <th>Distanza</th>
                        <th>Tempo</th>
                        <th>Passo</th>
                        <th>FC Media</th>
                    </tr>
                </thead>
                <tbody>
                    {splits.map((split, index) => (
                        <tr key={index}>
                            <td>
                                <strong>{split.splitNumber}</strong>
                            </td>
                            <td>{(split.distance / 1000).toFixed(2)} km</td>
                            <td>{formatDuration(split.time)}</td>
                            <td>
                                <span
                                    style={{
                                        color: getPaceColor(split.pace, splits),
                                    }}
                                >
                                    {formatPace(split.pace)}
                                </span>
                            </td>
                            <td>{split.avgHeartRate ?? "--"} bpm</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/**
 * Formatta il tipo di attività in italiano
 */
function formatActivityType(type: string): string {
    const typeMap: Record<string, string> = {
        running: "Corsa",
        cycling: "Ciclismo",
        walking: "Camminata",
        hiking: "Escursionismo",
        swimming: "Nuoto",
        kayaking: "Kayak",
        kayaking_v2: "Kayak",
        rowing: "Canottaggio",
        trail_running: "Trail Running",
        unknown: "Attività",
    };
    return typeMap[type.toLowerCase()] || type;
}

/**
 * Determina il colore del passo in base alla performance
 * Verde per split veloci, rosso per lenti
 */
function getPaceColor(
    pace: number,
    splits: ActivityMetrics["splits"]
): string {
    if (!splits || splits.length < 2) return "var(--color-text-primary)";

    const paces = splits.map((s) => s.pace);
    const minPace = Math.min(...paces);
    const maxPace = Math.max(...paces);
    const range = maxPace - minPace;

    if (range === 0) return "var(--color-text-primary)";

    const normalized = (pace - minPace) / range;

    if (normalized < 0.33) return "var(--color-success)";
    if (normalized > 0.66) return "var(--color-warning)";
    return "var(--color-text-primary)";
}
