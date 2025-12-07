/**
 * Pagina Impostazioni utente
 * Gestione API Key OpenAI e preferenze
 */

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { OPENAI_MODELS } from "@/types";

/**
 * SettingsPage - Gestione impostazioni account
 */
export default function SettingsPage() {
    // Stati form
    const [apiKey, setApiKey] = useState("");
    const [maskedApiKey, setMaskedApiKey] = useState<string | null>(null);
    const [preferredModel, setPreferredModel] = useState("gpt-4o-mini");
    const [hasApiKey, setHasApiKey] = useState(false);

    // Stati UI
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [success, setSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const router = useRouter();
    const supabase = createClient();

    // Carica impostazioni correnti
    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const response = await fetch("/api/settings");
            if (response.ok) {
                const data = await response.json();
                setHasApiKey(data.hasApiKey);
                setMaskedApiKey(data.maskedApiKey);
                setPreferredModel(data.preferred_model || "gpt-4o-mini");
            }
        } catch {
            setError("Errore nel caricamento delle impostazioni");
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Salva impostazioni
     */
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const body: Record<string, string> = {
                preferred_model: preferredModel,
            };

            // Includi API key solo se modificata
            if (apiKey) {
                body.openai_api_key = apiKey;
            }

            const response = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || "Errore salvataggio");
            }

            setSuccess("Impostazioni salvate con successo!");
            setApiKey(""); // Reset campo
            loadSettings(); // Ricarica per vedere la key mascherata
        } catch (err) {
            setError(err instanceof Error ? err.message : "Errore sconosciuto");
        } finally {
            setIsSaving(false);
        }
    };

    /**
     * Rimuove API key
     */
    const handleRemoveApiKey = async () => {
        if (!confirm("Sei sicuro di voler rimuovere la API Key?")) return;

        setIsSaving(true);
        try {
            const response = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ openai_api_key: "" }),
            });

            if (response.ok) {
                setHasApiKey(false);
                setMaskedApiKey(null);
                setSuccess("API Key rimossa");
            }
        } catch {
            setError("Errore nella rimozione");
        } finally {
            setIsSaving(false);
        }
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
                    <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)", color: "inherit" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="32" height="32">
                            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                        Training Analyzer
                    </Link>
                </div>
                <ul className="navbar-nav">
                    <li><Link href="/dashboard" className="navbar-link">Dashboard</Link></li>
                    <li><Link href="/settings" className="navbar-link active">Impostazioni</Link></li>
                    <li><button onClick={handleLogout} className="btn btn-secondary btn-sm">Esci</button></li>
                </ul>
            </nav>

            <main className="page-content">
                <div className="container" style={{ maxWidth: "600px" }}>
                    <div className="page-header">
                        <h1 className="page-title">Impostazioni</h1>
                        <p className="page-subtitle">
                            Gestisci la tua API Key OpenAI e le preferenze dell&apos;applicazione.
                        </p>
                    </div>

                    {/* Messaggi */}
                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: "var(--spacing-lg)" }}>
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="alert alert-success" style={{ marginBottom: "var(--spacing-lg)" }}>
                            {success}
                        </div>
                    )}

                    {isLoading ? (
                        <div className="text-center p-lg">
                            <div className="spinner spinner-lg" style={{ margin: "0 auto" }}></div>
                        </div>
                    ) : (
                        <form onSubmit={handleSave}>
                            {/* Sezione API Key */}
                            <div className="card" style={{ marginBottom: "var(--spacing-lg)" }}>
                                <div className="card-header">
                                    <h3 style={{ margin: 0 }}>API Key OpenAI</h3>
                                </div>
                                <div className="card-body">
                                    <p style={{ color: "var(--color-text-secondary)", marginBottom: "var(--spacing-md)" }}>
                                        La tua API Key viene salvata in forma criptata. Puoi ottenerne una da{" "}
                                        <a
                                            href="https://platform.openai.com/api-keys"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            platform.openai.com
                                        </a>
                                    </p>

                                    {hasApiKey && maskedApiKey && (
                                        <div
                                            className="flex items-center justify-between p-md rounded-md"
                                            style={{
                                                background: "var(--color-bg-tertiary)",
                                                marginBottom: "var(--spacing-md)",
                                            }}
                                        >
                                            <div>
                                                <span style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-sm)" }}>
                                                    API Key corrente:
                                                </span>
                                                <code style={{ marginLeft: "var(--spacing-sm)", color: "var(--color-success)" }}>
                                                    {maskedApiKey}
                                                </code>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={handleRemoveApiKey}
                                                disabled={isSaving}
                                            >
                                                Rimuovi
                                            </button>
                                        </div>
                                    )}

                                    <div className="input-group">
                                        <label className="input-label" htmlFor="apiKey">
                                            {hasApiKey ? "Nuova API Key (opzionale)" : "API Key"}
                                        </label>
                                        <input
                                            id="apiKey"
                                            type="password"
                                            className="input"
                                            placeholder="sk-..."
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            disabled={isSaving}
                                        />
                                        <small style={{ color: "var(--color-text-muted)" }}>
                                            {hasApiKey
                                                ? "Lascia vuoto per mantenere la key attuale"
                                                : "Inizia con 'sk-' e contiene almeno 40 caratteri"}
                                        </small>
                                    </div>
                                </div>
                            </div>

                            {/* Sezione Preferenze */}
                            <div className="card" style={{ marginBottom: "var(--spacing-lg)" }}>
                                <div className="card-header">
                                    <h3 style={{ margin: 0 }}>Preferenze AI</h3>
                                </div>
                                <div className="card-body">
                                    <div className="input-group">
                                        <label className="input-label" htmlFor="model">
                                            Modello Predefinito
                                        </label>
                                        <select
                                            id="model"
                                            className="input select"
                                            value={preferredModel}
                                            onChange={(e) => setPreferredModel(e.target.value)}
                                            disabled={isSaving}
                                        >
                                            {OPENAI_MODELS.map((model) => (
                                                <option key={model.id} value={model.id}>
                                                    {model.name} - {model.description}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Sezione Garmin (placeholder) */}
                            <div className="card" style={{ marginBottom: "var(--spacing-lg)" }}>
                                <div className="card-header">
                                    <h3 style={{ margin: 0 }}>Connessione Garmin</h3>
                                </div>
                                <div className="card-body">
                                    <div className="alert alert-info">
                                        <strong>Prossimamente</strong>
                                        <p style={{ marginBottom: 0, marginTop: "var(--spacing-xs)" }}>
                                            L&apos;integrazione con Garmin Connect richiede approvazione al Developer Program.
                                            Nel frattempo, puoi caricare manualmente i file GPX.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Pulsante salva */}
                            <div className="flex justify-between">
                                <Link href="/dashboard" className="btn btn-secondary">
                                    Annulla
                                </Link>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={isSaving}
                                >
                                    {isSaving ? (
                                        <>
                                            <span className="spinner" style={{ width: "16px", height: "16px" }}></span>
                                            Salvataggio...
                                        </>
                                    ) : (
                                        "Salva Impostazioni"
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
}
