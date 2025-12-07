/**
 * Dashboard principale dell'applicazione
 * Permette upload GPX e visualizza lista attività
 */

"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { GpxFile } from "@/types";
import { formatDistance, formatDuration, formatPace } from "@/lib/gpx/metrics";

/**
 * DashboardPage - Pagina principale dopo login
 */
export default function DashboardPage() {
    const [files, setFiles] = useState<GpxFile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [user, setUser] = useState<{ email?: string } | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const supabase = createClient();

    // Carica dati iniziali
    useEffect(() => {
        loadUserAndFiles();
    }, []);

    const loadUserAndFiles = async () => {
        // Ottieni utente
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        // Carica file GPX
        try {
            const response = await fetch("/api/gpx/upload");
            if (response.ok) {
                const data = await response.json();
                setFiles(data.files || []);
            }
        } catch {
            console.error("Errore caricamento file");
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Elimina una singola attività
     */
    const handleDelete = async (e: React.MouseEvent, fileId: string, fileName: string) => {
        e.preventDefault(); // Previeni navigazione alla pagina analisi
        e.stopPropagation();

        if (!confirm(`Sei sicuro di voler eliminare "${fileName}"?`)) {
            return;
        }

        setDeletingId(fileId);
        setError(null);

        try {
            const response = await fetch(`/api/gpx/${fileId}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || "Errore eliminazione");
            }

            // Rimuovi dalla lista locale
            setFiles(files.filter(f => f.id !== fileId));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Errore durante l'eliminazione");
        } finally {
            setDeletingId(null);
        }
    };

    /**
     * Gestisce upload file
     */
    const handleFileUpload = async (file: File) => {
        if (!file.name.endsWith(".gpx")) {
            setError("Seleziona un file GPX valido");
            return;
        }

        setIsUploading(true);
        setError(null);

        try {
            // Leggi contenuto file
            const content = await file.text();

            // Invia al server
            const response = await fetch("/api/gpx/upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    filename: file.name,
                    content,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || "Errore upload");
            }

            const data = await response.json();

            // Redirect alla pagina analisi
            router.push(`/analysis/${data.gpxFile.id}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Errore durante l'upload");
        } finally {
            setIsUploading(false);
        }
    };

    /**
     * Gestisce selezione file da input
     */
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFileUpload(file);
    };

    /**
     * Gestisce drag & drop
     */
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileUpload(file);
    };

    /**
     * Logout
     */
    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
    };

    return (
        <div className="page">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-brand">
                    <Image
                        src="/logo.png"
                        alt="Training Analyzer Logo"
                        width={32}
                        height={32}
                        className="mr-2"
                    />
                    Training Analyzer
                </div>
                <ul className="navbar-nav">
                    <li>
                        <Link href="/dashboard" className="navbar-link active">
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
                    {/* Header */}
                    <div className="page-header">
                        <h1 className="page-title">Dashboard</h1>
                        <p className="page-subtitle">
                            Benvenuto{user?.email ? `, ${user.email}` : ""}! Carica un file GPX per iniziare.
                        </p>
                    </div>

                    {/* Errore */}
                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: "var(--spacing-lg)" }}>
                            {error}
                            <button
                                onClick={() => setError(null)}
                                style={{
                                    float: "right",
                                    background: "none",
                                    border: "none",
                                    color: "inherit",
                                    cursor: "pointer",
                                }}
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {/* Upload Area */}
                    <div
                        className={`file-upload ${dragOver ? "dragover" : ""}`}
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        style={{ marginBottom: "var(--spacing-xl)" }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".gpx"
                            onChange={handleFileSelect}
                            style={{ display: "none" }}
                        />

                        {isUploading ? (
                            <>
                                <div className="spinner spinner-lg"></div>
                                <div className="file-upload-text">
                                    <p>Caricamento in corso...</p>
                                </div>
                            </>
                        ) : (
                            <>
                                <svg
                                    className="file-upload-icon"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                >
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="17 8 12 3 7 8" />
                                    <line x1="12" y1="3" x2="12" y2="15" />
                                </svg>
                                <div className="file-upload-text">
                                    <p>
                                        <strong>Clicca per caricare</strong> o trascina un file GPX
                                    </p>
                                    <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>
                                        File esportati da Garmin Connect, Strava, etc.
                                    </p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Lista attività */}
                    <section>
                        <h2 style={{ marginBottom: "var(--spacing-lg)" }}>
                            Le Tue Attività
                        </h2>

                        {isLoading ? (
                            <div className="text-center p-lg">
                                <div className="spinner spinner-lg" style={{ margin: "0 auto" }}></div>
                                <p style={{ marginTop: "var(--spacing-md)", color: "var(--color-text-muted)" }}>
                                    Caricamento attività...
                                </p>
                            </div>
                        ) : files.length === 0 ? (
                            <div
                                className="card card-body text-center"
                                style={{ padding: "var(--spacing-2xl)" }}
                            >
                                <svg
                                    width="48"
                                    height="48"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    style={{ margin: "0 auto var(--spacing-md)", color: "var(--color-text-muted)" }}
                                >
                                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                                    <polyline points="14 2 14 8 20 8" />
                                </svg>
                                <p style={{ color: "var(--color-text-muted)" }}>
                                    Nessuna attività ancora. Carica il tuo primo file GPX!
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-3">
                                {files.map((file) => (
                                    <Link
                                        key={file.id}
                                        href={`/analysis/${file.id}`}
                                        className="card card-interactive card-body"
                                        style={{
                                            position: "relative",
                                            opacity: deletingId === file.id ? 0.5 : 1,
                                            pointerEvents: deletingId === file.id ? "none" : "auto"
                                        }}
                                    >
                                        {/* Pulsante Elimina */}
                                        <button
                                            onClick={(e) => handleDelete(e, file.id, file.activity_name || file.filename)}
                                            disabled={deletingId === file.id}
                                            style={{
                                                position: "absolute",
                                                top: "8px",
                                                right: "8px",
                                                width: "28px",
                                                height: "28px",
                                                borderRadius: "50%",
                                                border: "none",
                                                background: "rgba(239, 68, 68, 0.1)",
                                                color: "var(--color-error)",
                                                cursor: "pointer",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                fontSize: "16px",
                                                fontWeight: "bold",
                                                transition: "all 0.2s ease",
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = "rgba(239, 68, 68, 0.3)";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)";
                                            }}
                                            title="Elimina attività"
                                        >
                                            {deletingId === file.id ? "..." : "✕"}
                                        </button>

                                        <div className="flex justify-between items-center" style={{ marginBottom: "var(--spacing-sm)", paddingRight: "30px" }}>
                                            <h4 style={{ margin: 0 }}>
                                                {file.activity_name || file.filename}
                                            </h4>
                                            <span className="badge badge-primary">
                                                {file.activity_type || "Attività"}
                                            </span>
                                        </div>

                                        <div className="grid grid-2" style={{ gap: "var(--spacing-sm)" }}>
                                            <div>
                                                <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>
                                                    Distanza
                                                </span>
                                                <p style={{ margin: 0, fontWeight: 600 }}>
                                                    {formatDistance(file.total_distance || 0)}
                                                </p>
                                            </div>
                                            <div>
                                                <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>
                                                    Tempo
                                                </span>
                                                <p style={{ margin: 0, fontWeight: 600 }}>
                                                    {formatDuration(file.total_time || 0)}
                                                </p>
                                            </div>
                                            <div>
                                                <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>
                                                    Passo
                                                </span>
                                                <p style={{ margin: 0, fontWeight: 600 }}>
                                                    {formatPace(file.avg_pace || 0)} /km
                                                </p>
                                            </div>
                                            <div>
                                                <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>
                                                    FC Media
                                                </span>
                                                <p style={{ margin: 0, fontWeight: 600 }}>
                                                    {file.avg_hr || "--"} bpm
                                                </p>
                                            </div>
                                        </div>

                                        <p
                                            style={{
                                                marginTop: "var(--spacing-md)",
                                                marginBottom: 0,
                                                fontSize: "var(--font-size-xs)",
                                                color: "var(--color-text-muted)",
                                            }}
                                        >
                                            {new Date(file.created_at).toLocaleDateString("it-IT", {
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric",
                                            })}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}
