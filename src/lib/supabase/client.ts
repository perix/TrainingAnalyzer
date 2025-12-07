/**
 * Client Supabase per componenti browser (Client Components)
 * Gestisce l'autenticazione e le operazioni lato client
 */

import { createBrowserClient } from "@supabase/ssr";

/**
 * Crea un client Supabase per l'uso nel browser
 * Utilizza le variabili d'ambiente pubbliche NEXT_PUBLIC_*
 * 
 * @returns Client Supabase configurato per il browser
 */
export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
}
