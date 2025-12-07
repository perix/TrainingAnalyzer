/**
 * Callback handler per autenticazione OAuth
 * Gestisce il redirect dopo il login con provider esterni
 */

import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET handler per il callback OAuth
 * Scambia il code con la sessione e reindirizza l'utente
 */
export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);

    // Recupera il code OAuth e la destinazione di redirect
    const code = searchParams.get("code");
    const redirectTo = searchParams.get("redirectTo") || "/dashboard";

    if (code) {
        const supabase = await createClient();

        // Scambia il code con la sessione
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            // Redirect alla destinazione richiesta
            return NextResponse.redirect(`${origin}${redirectTo}`);
        }
    }

    // In caso di errore, torna al login con messaggio
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
