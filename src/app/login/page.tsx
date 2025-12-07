/**
 * Pagina di Login per Training Analyzer
 * Supporta autenticazione OAuth (Google, GitHub) e email/password
 */

"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

/**
 * LoginFormContent - Componente interno con useSearchParams
 * Wrappato in Suspense per evitare errori di build
 */
function LoginFormContent() {
    // Stato per gestire il form e loading
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isSignUp, setIsSignUp] = useState(false);

    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirectTo") || "/dashboard";

    // Crea client Supabase
    const supabase = createClient();

    /**
     * Gestisce il login con provider OAuth
     */
    const handleOAuthLogin = async (provider: "google" | "github") => {
        setIsLoading(true);
        setError(null);

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}/auth/callback?redirectTo=${redirectTo}`,
                },
            });

            if (error) {
                setError(error.message);
            }
        } catch {
            setError("Errore durante il login. Riprova.");
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Gestisce login/registrazione con email e password
     */
    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            if (isSignUp) {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        emailRedirectTo: `${window.location.origin}/auth/callback?redirectTo=${redirectTo}`,
                    },
                });

                if (error) {
                    setError(error.message);
                } else {
                    alert("Controlla la tua email per confermare la registrazione.");
                }
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

                if (error) {
                    setError(error.message);
                } else {
                    router.push(redirectTo);
                    router.refresh();
                }
            }
        } catch {
            setError("Errore durante l'autenticazione. Riprova.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card card">
                <div className="card-body">
                    {/* Header */}
                    <div className="auth-header">
                        <div className="auth-logo">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ color: "var(--color-primary-light)" }}
                            >
                                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                            </svg>
                        </div>
                        <h2>{isSignUp ? "Crea Account" : "Bentornato"}</h2>
                        <p style={{ color: "var(--color-text-secondary)" }}>
                            {isSignUp
                                ? "Registrati per iniziare ad analizzare i tuoi allenamenti"
                                : "Accedi per continuare con Training Analyzer"}
                        </p>
                    </div>

                    {/* Messaggio errore */}
                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: "var(--spacing-md)" }}>
                            {error}
                        </div>
                    )}

                    {/* Pulsanti OAuth */}
                    <div className="oauth-buttons">
                        <button
                            className="oauth-btn"
                            onClick={() => handleOAuthLogin("google")}
                            disabled={isLoading}
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                            Continua con Google
                        </button>
                        <button
                            className="oauth-btn"
                            onClick={() => handleOAuthLogin("github")}
                            disabled={isLoading}
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                            </svg>
                            Continua con GitHub
                        </button>
                    </div>

                    <div className="auth-divider">oppure</div>

                    {/* Form Email/Password */}
                    <form onSubmit={handleEmailAuth}>
                        <div className="input-group">
                            <label className="input-label" htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                className="input"
                                placeholder="nome@esempio.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={isLoading}
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label" htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                className="input"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                                disabled={isLoading}
                            />
                        </div>
                        <button
                            type="submit"
                            className="btn btn-primary w-full"
                            disabled={isLoading}
                            style={{ marginTop: "var(--spacing-md)" }}
                        >
                            {isLoading ? (
                                <>
                                    <span className="spinner" style={{ width: "16px", height: "16px" }}></span>
                                    Caricamento...
                                </>
                            ) : isSignUp ? "Crea Account" : "Accedi"}
                        </button>
                    </form>

                    {/* Toggle Sign Up / Sign In */}
                    <p className="text-center" style={{ marginTop: "var(--spacing-lg)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-sm)" }}>
                        {isSignUp ? "Hai già un account?" : "Non hai un account?"}{" "}
                        <button
                            type="button"
                            onClick={() => setIsSignUp(!isSignUp)}
                            style={{ background: "none", border: "none", color: "var(--color-primary-light)", cursor: "pointer", textDecoration: "underline" }}
                        >
                            {isSignUp ? "Accedi" : "Registrati"}
                        </button>
                    </p>

                    <p className="text-center" style={{ marginTop: "var(--spacing-md)", fontSize: "var(--font-size-sm)" }}>
                        <Link href="/" style={{ color: "var(--color-text-muted)" }}>← Torna alla home</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

/**
 * Fallback loading per Suspense
 */
function LoginLoading() {
    return (
        <div className="auth-container">
            <div className="text-center">
                <div className="spinner spinner-lg" style={{ margin: "0 auto" }}></div>
                <p style={{ marginTop: "var(--spacing-md)", color: "var(--color-text-muted)" }}>
                    Caricamento...
                </p>
            </div>
        </div>
    );
}

/**
 * LoginPage - Wrapper con Suspense per useSearchParams
 */
export default function LoginPage() {
    return (
        <Suspense fallback={<LoginLoading />}>
            <LoginFormContent />
        </Suspense>
    );
}
