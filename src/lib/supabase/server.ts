/**
 * Client Supabase per Server Components e API Routes
 * Gestisce l'autenticazione e le operazioni lato server
 */

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Crea un client Supabase per l'uso nel server
 * Gestisce automaticamente i cookie per la sessione
 * 
 * @returns Client Supabase configurato per il server
 */
export async function createClient() {
    const cookieStore = await cookies();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                // Funzione per ottenere un cookie
                get(name: string) {
                    return cookieStore.get(name)?.value;
                },
                // Funzione per impostare un cookie
                set(name: string, value: string, options: CookieOptions) {
                    try {
                        cookieStore.set({ name, value, ...options });
                    } catch {
                        // Il metodo set è chiamato da Server Component
                        // Questo può essere ignorato se abbiamo un middleware che refresha i cookie
                    }
                },
                // Funzione per rimuovere un cookie
                remove(name: string, options: CookieOptions) {
                    try {
                        cookieStore.set({ name, value: "", ...options });
                    } catch {
                        // Il metodo remove è chiamato da Server Component
                        // Questo può essere ignorato se abbiamo un middleware che refresha i cookie
                    }
                },
            },
        }
    );
}

/**
 * Crea un client Supabase con Service Role Key
 * ATTENZIONE: Da usare solo per operazioni admin lato server
 * 
 * @returns Client Supabase con privilegi elevati
 */
export async function createAdminClient() {
    const cookieStore = await cookies();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            cookies: {
                get(name: string) {
                    return cookieStore.get(name)?.value;
                },
                set(name: string, value: string, options: CookieOptions) {
                    try {
                        cookieStore.set({ name, value, ...options });
                    } catch {
                        // Ignorato in Server Components
                    }
                },
                remove(name: string, options: CookieOptions) {
                    try {
                        cookieStore.set({ name, value: "", ...options });
                    } catch {
                        // Ignorato in Server Components
                    }
                },
            },
        }
    );
}
