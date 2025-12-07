/**
 * API Route per gestione impostazioni utente
 * Include salvataggio API Key OpenAI (criptata)
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { encrypt, decrypt, maskApiKey, isValidOpenAIKey } from "@/lib/crypto";

interface SettingsUpdateBody {
    openai_api_key?: string;
    preferred_model?: string;
}

/**
 * GET /api/settings
 * Recupera impostazioni utente
 */
export async function GET() {
    try {
        const supabase = await createClient();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Non autenticato" },
                { status: 401 }
            );
        }

        // Recupera impostazioni
        const { data: settings, error } = await supabase
            .from("user_settings")
            .select("*")
            .eq("user_id", user.id)
            .single();

        if (error && error.code !== "PGRST116") {
            // PGRST116 = not found, va bene
            return NextResponse.json(
                { error: "Errore nel recupero delle impostazioni" },
                { status: 500 }
            );
        }

        // Se non esistono impostazioni, restituisci default
        if (!settings) {
            return NextResponse.json({
                hasApiKey: false,
                maskedApiKey: null,
                preferred_model: "gpt-4o-mini",
                garmin_connected: false,
            });
        }

        // Maschera API key per sicurezza
        let maskedKey = null;
        if (settings.openai_api_key_encrypted) {
            try {
                const decrypted = decrypt(settings.openai_api_key_encrypted);
                maskedKey = maskApiKey(decrypted);
            } catch {
                // Key corrotta, ignora
            }
        }

        return NextResponse.json({
            hasApiKey: !!settings.openai_api_key_encrypted,
            maskedApiKey: maskedKey,
            preferred_model: settings.preferred_model,
            garmin_connected: settings.garmin_connected,
        });
    } catch (error) {
        console.error("Errore GET settings:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}

/**
 * POST /api/settings
 * Aggiorna impostazioni utente
 */
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Non autenticato" },
                { status: 401 }
            );
        }

        const body: SettingsUpdateBody = await request.json();
        const updateData: Record<string, string | boolean> = {
            updated_at: new Date().toISOString(),
        };

        // Valida e cripta API key se fornita
        if (body.openai_api_key !== undefined) {
            if (body.openai_api_key === "") {
                // Rimuovi API key
                updateData.openai_api_key_encrypted = "";
            } else {
                // Valida formato
                if (!isValidOpenAIKey(body.openai_api_key)) {
                    return NextResponse.json(
                        { error: "Formato API Key non valido. Deve iniziare con 'sk-'" },
                        { status: 400 }
                    );
                }
                // Cripta e salva
                updateData.openai_api_key_encrypted = encrypt(body.openai_api_key);
            }
        }

        // Aggiorna modello preferito
        if (body.preferred_model) {
            updateData.preferred_model = body.preferred_model;
        }

        // Upsert impostazioni (crea se non esistono)
        const { error } = await supabase.from("user_settings").upsert(
            {
                user_id: user.id,
                ...updateData,
            },
            { onConflict: "user_id" }
        );

        if (error) {
            console.error("Errore salvataggio settings:", error);
            return NextResponse.json(
                { error: "Errore nel salvataggio delle impostazioni" },
                { status: 500 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Errore POST settings:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}
