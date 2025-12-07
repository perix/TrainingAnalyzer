/**
 * Middleware Next.js per gestione autenticazione Supabase
 * Protegge le route e refresha i token di sessione
 */

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware che intercetta tutte le richieste
 * - Refresha la sessione Supabase
 * - Protegge le route /dashboard, /analysis, /settings
 * - Reindirizza utenti non autenticati al login
 */
export async function middleware(request: NextRequest) {
    // Crea una risposta che può essere modificata
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    // Crea client Supabase con gestione cookie
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                get(name: string) {
                    return request.cookies.get(name)?.value;
                },
                set(name: string, value: string, options: CookieOptions) {
                    // Imposta il cookie nella richiesta per i Server Components
                    request.cookies.set({
                        name,
                        value,
                        ...options,
                    });
                    // Imposta il cookie nella risposta per il browser
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    response.cookies.set({
                        name,
                        value,
                        ...options,
                    });
                },
                remove(name: string, options: CookieOptions) {
                    // Rimuovi il cookie dalla richiesta
                    request.cookies.set({
                        name,
                        value: "",
                        ...options,
                    });
                    // Rimuovi il cookie dalla risposta
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    response.cookies.set({
                        name,
                        value: "",
                        ...options,
                    });
                },
            },
        }
    );

    // Refresha la sessione (importante per mantenere l'utente loggato)
    const {
        data: { user },
    } = await supabase.auth.getUser();

    // Lista delle route protette che richiedono autenticazione
    const protectedRoutes = ["/dashboard", "/analysis", "/settings"];
    const isProtectedRoute = protectedRoutes.some((route) =>
        request.nextUrl.pathname.startsWith(route)
    );

    // Se l'utente non è autenticato e cerca di accedere a una route protetta
    if (!user && isProtectedRoute) {
        // Reindirizza al login salvando la destinazione originale
        const redirectUrl = new URL("/login", request.url);
        redirectUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
        return NextResponse.redirect(redirectUrl);
    }

    // Se l'utente è autenticato e va alla pagina di login, reindirizza alla dashboard
    if (user && request.nextUrl.pathname === "/login") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return response;
}

/**
 * Configurazione delle route su cui applicare il middleware
 * Esclude file statici, immagini e API interne di Next.js
 */
export const config = {
    matcher: [
        /*
         * Match tutte le route tranne:
         * - _next/static (file statici)
         * - _next/image (ottimizzazione immagini)
         * - favicon.ico (favicon)
         * - File con estensione (es. .png, .jpg, .svg)
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
