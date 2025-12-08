/**
 * Pagina di analisi attività
 * Mostra mappa, statistiche e chat AI per un file GPX specifico
 */

"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { parseGpx, gpxToSummaryText } from "@/lib/gpx/parser";
import { calculateMetrics } from "@/lib/gpx/metrics";
import ActivityMap from "@/components/map/ActivityMap";
import ActivityStats, { SplitsTable } from "@/components/analysis/ActivityStats";
import ChatInterface from "@/components/chat/ChatInterface";
import SprintAnalysisPanel from "@/components/analysis/SprintAnalysisPanel";
import type { GpxData, ActivityMetrics, ChatMessage } from "@/types";

/**
 * AnalysisPage - Pagina analisi completa di un'attività
 */
export default function AnalysisPage() {
    const params = useParams();
    const router = useRouter();
    const gpxFileId = params.id as string;

    // Stati dati
    const [gpxData, setGpxData] = useState<GpxData | null>(null);
    const [metrics, setMetrics] = useState<ActivityMetrics | null>(null);
    const [gpxSummary, setGpxSummary] = useState<string>("");
    const [apiKey, setApiKey] = useState<string | null>(null);

    // Stati UI
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"stats" | "splits">("stats");

    const supabase = createClient();

    // Carica dati GPX
    useEffect(() => {
        loadGpxData();
        loadApiKey();
    }, [gpxFileId]);

    const loadGpxData = async () => {
        try {
            // Recupera file GPX dal database
            const { data: file, error: fetchError } = await supabase
                .from("gpx_files")
                .select("*")
                .eq("id", gpxFileId)
                .single();

            if (fetchError || !file) {
                setError("Attività non trovata");
                return;
            }

            // Parsa GPX
            const parsed = parseGpx(file.gpx_content);
            setGpxData(parsed);

            // Calcola metriche
            const calculatedMetrics = calculateMetrics(parsed.trackPoints);
            setMetrics(calculatedMetrics);

            // Genera summary per AI
            const summary = gpxToSummaryText(parsed, {
                totalDistance: calculatedMetrics.totalDistance,
                totalTime: calculatedMetrics.totalTime,
                avgPace: calculatedMetrics.avgPace,
                avgHeartRate: calculatedMetrics.avgHeartRate,
                splits: calculatedMetrics.splits,
            });
            setGpxSummary(summary);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Errore caricamento dati");
        } finally {
            setIsLoading(false);
        }
    };

    const loadApiKey = async () => {
        try {
            const response = await fetch("/api/settings");
            if (response.ok) {
                const data = await response.json();
                if (data.hasApiKey) {
                    // L'API route gestisce già la decifratura lato server
                    setApiKey("configured");
                }
            }
        } catch {
            console.error("Errore caricamento settings");
        }
    };

    /**
     * Logout
     */
    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
    };

    // Loading
    if (isLoading) {
        return (
            <div className="page">
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: "100vh",
                    }}
                >
                    <div className="text-center">
                        <div className="spinner spinner-lg" style={{ margin: "0 auto" }}></div>
                        <p style={{ marginTop: "var(--spacing-md)", color: "var(--color-text-muted)" }}>
                            Caricamento analisi...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // Errore
    if (error || !gpxData || !metrics) {
        return (
            <div className="page">
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: "100vh",
                    }}
                >
                    <div className="card card-body text-center" style={{ maxWidth: "400px" }}>
                        <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            style={{ margin: "0 auto var(--spacing-md)", color: "var(--color-error)" }}
                        >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <h3>{error || "Errore"}</h3>
                        <p style={{ color: "var(--color-text-muted)" }}>
                            Non è stato possibile caricare i dati dell&apos;attività.
                        </p>
                        <Link href="/dashboard" className="btn btn-primary">
                            Torna alla Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-brand">
                    <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)", color: "inherit" }}>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            width="32"
                            height="32"
                        >
                            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                        Training Analyzer
                    </Link>
                </div>
                <ul className="navbar-nav">
                    <li>
                        <Link href="/dashboard" className="navbar-link">
                            Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link href="/settings" className="navbar-link">
                            Impostazioni
                        </Link>
                    </li>
                    <li>
                        <button onClick={handleLogout} className="btn btn-secondary btn-sm">
                            Esci
                        </button>
                    </li>
                </ul>
            </nav>

            <main className="page-content">
                <div className="container">
                    {/* Header con nome attività */}
                    <div className="page-header" style={{ marginBottom: "var(--spacing-lg)" }}>
                        <Link
                            href="/dashboard"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "var(--spacing-xs)",
                                color: "var(--color-text-muted)",
                                fontSize: "var(--font-size-sm)",
                                marginBottom: "var(--spacing-sm)",
                            }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M19 12H5M12 19l-7-7 7-7" />
                            </svg>
                            Torna alla Dashboard
                        </Link>
                        <h1 className="page-title">{gpxData.name}</h1>
                        <p className="page-subtitle">
                            {gpxData.time.toLocaleDateString("it-IT", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                            {" alle "}
                            {gpxData.time.toLocaleTimeString("it-IT", {
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </p>
                    </div>

                    {/* Layout a due colonne */}
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 400px",
                            gap: "var(--spacing-lg)",
                        }}
                    >
                        {/* Colonna sinistra: Mappa e Stats */}
                        <div className="flex flex-col gap-lg">
                            {/* Mappa */}
                            <section>
                                <h3 style={{ marginBottom: "var(--spacing-md)" }}>Tracciato</h3>
                                <ActivityMap trackPoints={gpxData.trackPoints} height="350px" />
                            </section>

                            {/* Tabs Stats/Splits */}
                            <section>
                                <div
                                    className="flex gap-sm"
                                    style={{ marginBottom: "var(--spacing-md)" }}
                                >
                                    <button
                                        className={`btn ${activeTab === "stats" ? "btn-primary" : "btn-secondary"}`}
                                        onClick={() => setActiveTab("stats")}
                                    >
                                        Statistiche
                                    </button>
                                    <button
                                        className={`btn ${activeTab === "splits" ? "btn-primary" : "btn-secondary"}`}
                                        onClick={() => setActiveTab("splits")}
                                    >
                                        Split
                                    </button>
                                </div>

                                {activeTab === "stats" ? (
                                    <ActivityStats
                                        metrics={metrics}
                                        activityName={gpxData.name}
                                        activityType={gpxData.type}
                                    />
                                ) : (
                                    <SplitsTable splits={metrics.splits} />
                                )}
                            </section>
                        </div>

                        {/* Colonna destra: Chat AI + Sprint Analysis */}
                        <div style={{ position: "sticky", top: "80px", height: "fit-content" }}>
                            {/* Header con titolo e pulsante sprint affiancati */}
                            <div style={{ marginBottom: "var(--spacing-md)", position: "relative" }}>
                                <div style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "var(--spacing-md)",
                                }}>
                                    <h3 style={{ margin: 0 }}>Analisi AI</h3>
                                    <SprintAnalysisPanel
                                        trackPoints={gpxData.trackPoints}
                                        gpxFileId={gpxFileId}
                                        activityName={gpxData.name}
                                        inline={true}
                                    />
                                </div>
                            </div>

                            {!apiKey ? (
                                <div className="card card-body" style={{ marginTop: "var(--spacing-md)" }}>
                                    <div className="alert alert-warning">
                                        <strong>API Key non configurata</strong>
                                        <p style={{ marginBottom: 0, marginTop: "var(--spacing-xs)" }}>
                                            Vai alle <Link href="/settings" style={{ textDecoration: "underline" }}>impostazioni</Link> per
                                            aggiungere la tua API Key OpenAI.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ marginTop: "var(--spacing-md)" }}>
                                    <ChatInterface
                                        gpxFileId={gpxFileId}
                                        gpxSummary={gpxSummary}
                                        apiKey={apiKey}
                                        onChatUpdate={(messages: ChatMessage[]) => {
                                            console.log("Chat aggiornata:", messages.length, "messaggi");
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
