/**
 * SprintAnalysisPanel - Pannello analisi sprint professionale
 * Pulsante inline affiancato al titolo, pannello si apre sotto
 * Tabella con bordi completi, persistenza DB
 */

"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { detectSprints, SprintDetectionOptions } from "@/lib/gpx/sprintDetection";
import { createClient } from "@/lib/supabase/client";
import type { TrackPoint, SprintData } from "@/types";
import { SPRINT_COLUMNS } from "@/types";
import * as XLSX from "xlsx";

interface SprintAnalysisPanelProps {
    trackPoints: TrackPoint[];
    gpxFileId: string;
    activityName?: string;
    inline?: boolean;
}

export default function SprintAnalysisPanel({
    trackPoints,
    gpxFileId,
    activityName,
    inline = false,
}: SprintAnalysisPanelProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [sprints, setSprints] = useState<SprintData[]>([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [error, setError] = useState<string | null>(null);

    // Parametri configurabili
    const [timeView, setTimeView] = useState(10);
    const [deltaSpeed, setDeltaSpeed] = useState(10);

    const abortControllerRef = useRef<AbortController | null>(null);
    const supabase = createClient();

    // Carica analisi esistente quando si espande
    useEffect(() => {
        if (isExpanded && sprints.length === 0 && !isLoading) {
            loadExistingAnalysis();
        }
    }, [isExpanded]);

    const loadExistingAnalysis = async () => {
        setIsLoading(true);
        try {
            const { data, error: fetchError } = await supabase
                .from("sprint_analyses")
                .select("*")
                .eq("gpx_file_id", gpxFileId)
                .order("created_at", { ascending: false })
                .limit(1)
                .single();

            if (data && !fetchError) {
                setSprints(data.sprints || []);
                setTimeView(data.time_view || 10);
                setDeltaSpeed(Math.round((data.delta_speed || 0.1) * 100));
            }
        } catch (e) {
            // Nessuna analisi esistente - ok
        } finally {
            setIsLoading(false);
        }
    };

    const saveAnalysis = async (sprintsToSave: SprintData[]) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Elimina analisi precedente
            await supabase
                .from("sprint_analyses")
                .delete()
                .eq("gpx_file_id", gpxFileId);

            // Salva nuova analisi
            await supabase.from("sprint_analyses").insert({
                gpx_file_id: gpxFileId,
                user_id: user.id,
                time_view: timeView,
                delta_speed: deltaSpeed / 100,
                sprints: sprintsToSave,
            });
        } catch (e) {
            console.error("Errore salvataggio analisi:", e);
        }
    };

    const runAnalysis = useCallback(async () => {
        setIsAnalyzing(true);
        setProgress(0);
        setElapsedTime(0);
        setError(null);
        abortControllerRef.current = new AbortController();

        try {
            const options: SprintDetectionOptions = {
                timeView,
                deltaSpeed: deltaSpeed / 100,
                minSprintDuration: 60,
                onProgress: (prog, elapsed) => {
                    setProgress(prog);
                    setElapsedTime(elapsed);
                },
                abortSignal: abortControllerRef.current.signal,
            };

            const result = await detectSprints(trackPoints, options);
            setSprints(result);
            await saveAnalysis(result);
            playBeep();
        } catch (err: any) {
            if (err.message === "Analisi annullata") {
                setError("Analisi annullata");
            } else {
                console.error(err);
                setError("Errore durante l'analisi");
            }
        } finally {
            setIsAnalyzing(false);
        }
    }, [trackPoints, timeView, deltaSpeed, gpxFileId]);

    const cancelAnalysis = () => abortControllerRef.current?.abort();

    const playBeep = () => {
        try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 800;
            gain.gain.value = 0.2;
            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        } catch { }
    };

    const exportToExcel = () => {
        if (sprints.length === 0) return;
        const data = sprints.map(s => ({
            "Sprint": s.sprintNumber,
            "Inizio": s.startTimeFormatted,
            "Fine": s.endTimeFormatted,
            "Durata": s.durationFormatted,
            "Distanza (m)": s.distance,
            "Passo": s.avgPaceFormatted,
            "Velocità (km/h)": s.avgSpeed,
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Sprint");
        XLSX.writeFile(wb, `sprint_${activityName || gpxFileId}.xlsx`);
    };

    const formatElapsed = (ms: number) => {
        const s = Math.floor(ms / 1000);
        return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
    };

    // Stili tabella con bordi completi
    const tableStyles = {
        table: {
            width: "100%",
            borderCollapse: "collapse" as const,
            fontSize: "13px",
            border: "1px solid var(--color-border)",
        },
        th: {
            padding: "10px 8px",
            textAlign: "left" as const,
            fontWeight: 600,
            backgroundColor: "var(--color-bg-tertiary)",
            borderBottom: "2px solid var(--color-border)",
            borderRight: "1px solid var(--color-border)",
        },
        td: {
            padding: "8px",
            borderBottom: "1px solid var(--color-border)",
            borderRight: "1px solid var(--color-border)",
        },
    };

    return (
        <>
            {/* Pulsante Toggle - inline significa a fianco del titolo */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "4px 8px",
                    background: isExpanded ? "var(--color-primary-alpha)" : "transparent",
                    border: `1px solid ${isExpanded ? "var(--color-primary)" : "var(--color-border)"}`,
                    borderRadius: "var(--radius-md)",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "var(--color-primary)"}
                onMouseLeave={e => {
                    if (!isExpanded) e.currentTarget.style.borderColor = "var(--color-border)";
                }}
            >
                <Image
                    src="/button_analysis.png"
                    alt="Analisi Sprint"
                    width={100}
                    height={28}
                    style={{ borderRadius: "4px" }}
                />
            </button>

            {/* Pannello Espandibile - appare SOTTO al livello di titolo+pulsante */}
            {isExpanded && (
                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: "100%",
                        marginTop: "var(--spacing-sm)",
                        padding: "var(--spacing-md)",
                        background: "var(--color-bg-secondary)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "var(--radius-lg)",
                        boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                        zIndex: 100,
                    }}
                >
                    {isLoading ? (
                        <div style={{ textAlign: "center", padding: "var(--spacing-lg)", color: "var(--color-text-muted)" }}>
                            Caricamento...
                        </div>
                    ) : (
                        <>
                            {/* Controlli Parametri */}
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: "var(--spacing-md)",
                                marginBottom: "var(--spacing-md)",
                            }}>
                                <div>
                                    <label style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        fontSize: "12px",
                                        color: "var(--color-text-muted)",
                                        marginBottom: "4px",
                                    }}>
                                        <span>Media Mobile (sec)</span>
                                        <span style={{ color: "var(--color-primary)", fontWeight: 600 }}>{timeView}s</span>
                                    </label>
                                    <input
                                        type="range"
                                        min="5"
                                        max="30"
                                        value={timeView}
                                        onChange={e => setTimeView(Number(e.target.value))}
                                        disabled={isAnalyzing}
                                        style={{ width: "100%", accentColor: "var(--color-primary)" }}
                                    />
                                </div>
                                <div>
                                    <label style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        fontSize: "12px",
                                        color: "var(--color-text-muted)",
                                        marginBottom: "4px",
                                    }}>
                                        <span>Soglia Velocità (%)</span>
                                        <span style={{ color: "var(--color-primary)", fontWeight: 600 }}>{deltaSpeed}%</span>
                                    </label>
                                    <input
                                        type="range"
                                        min="5"
                                        max="25"
                                        value={deltaSpeed}
                                        onChange={e => setDeltaSpeed(Number(e.target.value))}
                                        disabled={isAnalyzing}
                                        style={{ width: "100%", accentColor: "var(--color-primary)" }}
                                    />
                                </div>
                            </div>

                            {/* Pulsanti Azione */}
                            <div style={{ display: "flex", gap: "var(--spacing-sm)", marginBottom: "var(--spacing-md)" }}>
                                {!isAnalyzing ? (
                                    <button onClick={runAnalysis} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                                        {sprints.length > 0 ? "Ricalcola" : "Avvia Analisi"}
                                    </button>
                                ) : (
                                    <button onClick={cancelAnalysis} className="btn btn-sm" style={{ flex: 1, background: "var(--color-error)", color: "white" }}>
                                        Annulla
                                    </button>
                                )}
                                {sprints.length > 0 && !isAnalyzing && (
                                    <button onClick={exportToExcel} className="btn btn-secondary btn-sm">
                                        📥 Excel
                                    </button>
                                )}
                            </div>

                            {/* Progress Bar */}
                            {isAnalyzing && (
                                <div style={{ marginBottom: "var(--spacing-md)" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                                        <span style={{ color: "var(--color-text-muted)" }}>{Math.round(progress)}%</span>
                                        <span style={{ color: "var(--color-primary)", fontFamily: "monospace" }}>{formatElapsed(elapsedTime)}</span>
                                    </div>
                                    <div style={{ height: "4px", background: "var(--color-bg-tertiary)", borderRadius: "2px", overflow: "hidden" }}>
                                        <div style={{ width: `${progress}%`, height: "100%", background: "var(--color-primary)", transition: "width 0.2s ease" }} />
                                    </div>
                                </div>
                            )}

                            {/* Errore */}
                            {error && (
                                <div style={{
                                    padding: "var(--spacing-sm)",
                                    background: "rgba(239, 68, 68, 0.1)",
                                    border: "1px solid var(--color-error)",
                                    borderRadius: "var(--radius-md)",
                                    color: "var(--color-error)",
                                    fontSize: "13px",
                                    marginBottom: "var(--spacing-md)",
                                }}>
                                    {error}
                                </div>
                            )}

                            {/* Tabella Risultati con bordi completi */}
                            {sprints.length > 0 && !isAnalyzing && (
                                <div>
                                    <div style={{ fontSize: "13px", color: "var(--color-text-muted)", marginBottom: "var(--spacing-sm)" }}>
                                        {sprints.length} sprint rilevati
                                    </div>
                                    <div style={{ maxHeight: "250px", overflowY: "auto", borderRadius: "var(--radius-md)" }}>
                                        <table style={tableStyles.table}>
                                            <thead>
                                                <tr>
                                                    {SPRINT_COLUMNS.map((col, i) => (
                                                        <th key={col.key} style={{
                                                            ...tableStyles.th,
                                                            borderRight: i === SPRINT_COLUMNS.length - 1 ? "none" : tableStyles.th.borderRight,
                                                            width: col.width,
                                                        }}>
                                                            {col.label}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {sprints.map((sprint, idx) => (
                                                    <tr key={sprint.sprintNumber} style={{
                                                        background: idx % 2 === 0 ? "transparent" : "var(--color-bg-tertiary)",
                                                    }}>
                                                        {SPRINT_COLUMNS.map((col, i) => (
                                                            <td key={col.key} style={{
                                                                ...tableStyles.td,
                                                                borderRight: i === SPRINT_COLUMNS.length - 1 ? "none" : tableStyles.td.borderRight,
                                                            }}>
                                                                {sprint[col.key]}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Stato vuoto */}
                            {sprints.length === 0 && !isAnalyzing && !error && (
                                <div style={{ textAlign: "center", padding: "var(--spacing-lg)", color: "var(--color-text-muted)", fontSize: "13px" }}>
                                    Configura i parametri e avvia l'analisi per rilevare gli sprint.
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </>
    );
}
