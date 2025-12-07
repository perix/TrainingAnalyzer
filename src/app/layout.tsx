/**
 * Layout principale dell'applicazione Training Analyzer
 * Fornisce la struttura base con navbar e autenticazione
 */

import type { Metadata } from "next";
import "./globals.css";

// Metadati SEO per l'applicazione
export const metadata: Metadata = {
    title: "Training Analyzer - Analisi Attività Sportive con AI",
    description:
        "Analizza le tue attività sportive con intelligenza artificiale. Importa file GPX da Garmin, visualizza tracciati su mappa e ottieni analisi personalizzate.",
    keywords: [
        "training",
        "analisi",
        "GPX",
        "Garmin",
        "sport",
        "AI",
        "running",
        "cycling",
    ],
    authors: [{ name: "Training Analyzer" }],
    openGraph: {
        title: "Training Analyzer",
        description: "Analisi attività sportive con AI",
        type: "website",
    },
    icons: {
        icon: "/logo.png",
        apple: "/logo.png",
    },
};

/**
 * RootLayout - Componente layout radice
 * Avvolge tutte le pagine dell'applicazione
 */
export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="it">
            <head>
                {/* Google Fonts - Inter per UI moderna */}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link
                    rel="preconnect"
                    href="https://fonts.gstatic.com"
                    crossOrigin="anonymous"
                />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                {/* Contenuto principale dinamico */}
                {children}
            </body>
        </html>
    );
}
