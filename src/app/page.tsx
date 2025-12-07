/**
 * Pagina principale (Landing Page) dell'applicazione Training Analyzer
 * Mostra una pagina di benvenuto con CTA per login/registrazione
 */

import Link from "next/link";
import Image from "next/image";

/**
 * HomePage - Componente pagina principale
 * Visualizza hero section con features e call-to-action
 */
export default function HomePage() {
    return (
        <div className="page">
            {/* Navbar pubblica */}
            <nav className="navbar">
                <div className="navbar-brand">
                    {/* Icona logo - Activity/Running */}
                    {/* Logo */}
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
                        <Link href="/login" className="btn btn-outline">
                            Accedi
                        </Link>
                    </li>
                    <li>
                        <Link href="/login" className="btn btn-primary">
                            Inizia Gratis
                        </Link>
                    </li>
                </ul>
            </nav>

            {/* Hero Section */}
            <main className="page-content">
                <div className="container">
                    {/* Hero */}
                    <section
                        className="text-center"
                        style={{ padding: "var(--spacing-2xl) 0" }}
                    >
                        <h1
                            className="animate-slide-up"
                            style={{ marginBottom: "var(--spacing-lg)" }}
                        >
                            Analizza i Tuoi Allenamenti
                            <br />
                            <span style={{ color: "var(--color-primary-light)" }}>
                                con Intelligenza Artificiale
                            </span>
                        </h1>

                        <p
                            style={{
                                fontSize: "var(--font-size-xl)",
                                maxWidth: "700px",
                                margin: "0 auto var(--spacing-xl)",
                            }}
                        >
                            Importa i tuoi file GPX da Garmin, visualizza i tracciati su
                            mappa, e ottieni analisi personalizzate grazie all&apos;AI di
                            OpenAI.
                        </p>

                        <div
                            className="flex justify-center gap-md"
                            style={{ marginBottom: "var(--spacing-2xl)" }}
                        >
                            <Link href="/login" className="btn btn-primary btn-lg">
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                                    <polyline points="10 17 15 12 10 7" />
                                    <line x1="15" y1="12" x2="3" y2="12" />
                                </svg>
                                Inizia Ora
                            </Link>
                            <a href="#features" className="btn btn-secondary btn-lg">
                                Scopri di più
                            </a>
                        </div>

                        {/* Preview mockup */}
                        <div
                            className="card"
                            style={{
                                maxWidth: "900px",
                                margin: "0 auto",
                                padding: "var(--spacing-lg)",
                                background:
                                    "linear-gradient(145deg, var(--color-bg-secondary), var(--color-bg-primary))",
                            }}
                        >
                            <div
                                style={{
                                    aspectRatio: "16/9",
                                    background: "var(--color-bg-tertiary)",
                                    borderRadius: "var(--radius-lg)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: "var(--color-text-muted)",
                                }}
                            >
                                {/* Placeholder per screenshot app */}
                                <div className="text-center">
                                    <svg
                                        width="64"
                                        height="64"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        style={{ margin: "0 auto var(--spacing-md)" }}
                                    >
                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                        <circle cx="8.5" cy="8.5" r="1.5" />
                                        <polyline points="21 15 16 10 5 21" />
                                    </svg>
                                    <p>Anteprima Dashboard</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Section */}
                    <section id="features" style={{ padding: "var(--spacing-2xl) 0" }}>
                        <h2 className="text-center" style={{ marginBottom: "var(--spacing-xl)" }}>
                            Funzionalità Principali
                        </h2>

                        <div className="grid grid-3">
                            {/* Feature 1 - Import GPX */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="17 8 12 3 7 8" />
                                        <line x1="12" y1="3" x2="12" y2="15" />
                                    </svg>
                                </div>
                                <h4>Import GPX & Garmin</h4>
                                <p>
                                    Carica manualmente i tuoi file GPX o connetti il tuo account
                                    Garmin per importare automaticamente le attività.
                                </p>
                            </div>

                            {/* Feature 2 - Mappa */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                                        <line x1="8" y1="2" x2="8" y2="18" />
                                        <line x1="16" y1="6" x2="16" y2="22" />
                                    </svg>
                                </div>
                                <h4>Visualizzazione Mappa</h4>
                                <p>
                                    Visualizza i tuoi tracciati su Google Maps con colori
                                    dinamici basati su velocità o frequenza cardiaca.
                                </p>
                            </div>

                            {/* Feature 3 - AI Analysis */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <path d="M12 2a10 10 0 1 0 10 10" />
                                        <path d="M12 12l8-8" />
                                        <path d="M16 4h4v4" />
                                    </svg>
                                </div>
                                <h4>Analisi AI Personalizzata</h4>
                                <p>
                                    Chiedi all&apos;AI di analizzare la tua performance. Usa prompt
                                    predefiniti o fai domande specifiche.
                                </p>
                            </div>

                            {/* Feature 4 - Statistiche */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <line x1="18" y1="20" x2="18" y2="10" />
                                        <line x1="12" y1="20" x2="12" y2="4" />
                                        <line x1="6" y1="20" x2="6" y2="14" />
                                    </svg>
                                </div>
                                <h4>Statistiche Dettagliate</h4>
                                <p>
                                    Passo medio, velocità, frequenza cardiaca, calorie, split
                                    per km e molto altro in un&apos;interfaccia intuitiva.
                                </p>
                            </div>

                            {/* Feature 5 - Chat History */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                </div>
                                <h4>Storico Chat</h4>
                                <p>
                                    Le tue ultime 10 conversazioni sono salvate automaticamente.
                                    Riprendi l&apos;analisi quando vuoi.
                                </p>
                            </div>

                            {/* Feature 6 - Secure */}
                            <div className="card card-body">
                                <div
                                    style={{
                                        width: "48px",
                                        height: "48px",
                                        background: "var(--gradient-primary)",
                                        borderRadius: "var(--radius-lg)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        marginBottom: "var(--spacing-md)",
                                    }}
                                >
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="2"
                                    >
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                    </svg>
                                </div>
                                <h4>Sicuro & Privato</h4>
                                <p>
                                    La tua API Key OpenAI è criptata. I tuoi dati restano tuoi,
                                    salvati in modo sicuro su Supabase.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* CTA Section */}
                    <section
                        className="text-center"
                        style={{
                            padding: "var(--spacing-2xl)",
                            background: "var(--gradient-card)",
                            borderRadius: "var(--radius-xl)",
                            marginBottom: "var(--spacing-2xl)",
                        }}
                    >
                        <h2 style={{ marginBottom: "var(--spacing-md)" }}>
                            Pronto a migliorare i tuoi allenamenti?
                        </h2>
                        <p style={{ marginBottom: "var(--spacing-lg)", maxWidth: "500px", margin: "0 auto var(--spacing-lg)" }}>
                            Registrati gratuitamente e inizia ad analizzare le tue attività
                            con l&apos;aiuto dell&apos;intelligenza artificiale.
                        </p>
                        <Link href="/login" className="btn btn-primary btn-lg">
                            Crea Account Gratuito
                        </Link>
                    </section>
                </div>
            </main>

            {/* Footer */}
            <footer
                style={{
                    padding: "var(--spacing-xl)",
                    borderTop: "1px solid var(--color-border)",
                    textAlign: "center",
                    color: "var(--color-text-muted)",
                }}
            >
                <p>
                    © 2024 Training Analyzer. Creato con ❤️ per gli atleti.
                </p>
            </footer>
        </div>
    );
}
