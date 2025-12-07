/**
 * API Route per chat con OpenAI
 * Gestisce invio messaggi e ricezione risposte dall'AI
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/crypto";
import { SYSTEM_PROMPT } from "@/constants/analysisPrompts";
import type { ChatMessage } from "@/types";

// Configurazione OpenAI
const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

interface ChatRequestBody {
    message: string;
    chatId?: string;
    gpxFileId?: string;
    model?: string;
    previousMessages?: ChatMessage[];
}

/**
 * POST /api/openai/chat
 * Invia messaggio all'AI e restituisce risposta
 */
export async function POST(request: NextRequest) {
    try {
        // Verifica autenticazione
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

        // Leggi body richiesta
        const body: ChatRequestBody = await request.json();
        const { message, model = "gpt-4o-mini", previousMessages = [] } = body;

        if (!message) {
            return NextResponse.json(
                { error: "Messaggio richiesto" },
                { status: 400 }
            );
        }

        // Recupera API key utente dal database
        const { data: settings, error: settingsError } = await supabase
            .from("user_settings")
            .select("openai_api_key_encrypted")
            .eq("user_id", user.id)
            .single();

        if (settingsError || !settings?.openai_api_key_encrypted) {
            return NextResponse.json(
                { error: "API Key OpenAI non configurata. Vai alle impostazioni per aggiungerla." },
                { status: 400 }
            );
        }

        // Decripta API key
        let apiKey: string;
        try {
            apiKey = decrypt(settings.openai_api_key_encrypted);
        } catch {
            return NextResponse.json(
                { error: "Errore nella decifratura della API Key" },
                { status: 500 }
            );
        }

        // Costruisci messaggi per OpenAI
        const openaiMessages = [
            { role: "system", content: SYSTEM_PROMPT },
            ...previousMessages.map((m) => ({
                role: m.role,
                content: m.content,
            })),
            { role: "user", content: message },
        ];

        // Configura parametri in base al modello
        // Tratta tutti i modelli o1 e gpt-5 (inclusi mini) come reasoning models
        const isReasoningModel = model.startsWith("o1");
        const isGpt5 = model.startsWith("gpt-5");

        // Parametri base
        const apiBody: any = {
            model,
            messages: openaiMessages,
            max_completion_tokens: 4000,
        };

        // Gestione parametri specifici per modelli
        if (isGpt5) {
            // Tutti i modelli GPT-5 (inclusi 5.1 e mini) supportano reasoning_effort
            // Default "medium" per sfruttare le capacità di reasoning.
            apiBody.reasoning_effort = "medium";
            // Non inviare temperature per modelli GPT-5 con reasoning attivo
        } else if (isReasoningModel) {
            // Modelli o1: hanno max_completion_tokens ma spesso non temperature
        } else {
            // Modelli standard (GPT-4o, ecc.)
            apiBody.temperature = 0.7;
        }

        // Chiama API OpenAI
        const openaiResponse = await fetch(OPENAI_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(apiBody),
        });

        if (!openaiResponse.ok) {
            const errorData = await openaiResponse.json();
            const errorMessage = errorData.error?.message || "Errore API OpenAI";
            const errorCode = errorData.error?.code || "";

            console.error("Errore OpenAI:", {
                status: openaiResponse.status,
                code: errorCode,
                message: errorMessage,
                model: model
            });

            // Gestisci errori specifici
            if (openaiResponse.status === 401) {
                return NextResponse.json(
                    { error: "API Key OpenAI non valida. Verifica la chiave nelle impostazioni." },
                    { status: 401 }
                );
            }

            if (openaiResponse.status === 429) {
                // Distingui tra rate limit e quota esaurita
                if (errorCode === "insufficient_quota" || errorMessage.includes("quota")) {
                    return NextResponse.json(
                        { error: "Credito OpenAI esaurito. Aggiungi credito al tuo account OpenAI." },
                        { status: 429 }
                    );
                }
                return NextResponse.json(
                    { error: "Troppe richieste. Attendi qualche secondo e riprova." },
                    { status: 429 }
                );
            }

            if (openaiResponse.status === 404) {
                return NextResponse.json(
                    { error: `Modello "${model}" non disponibile. Prova con un altro modello.` },
                    { status: 404 }
                );
            }

            if (openaiResponse.status === 400) {
                // Errore nel modello o parametri
                if (errorMessage.includes("model")) {
                    return NextResponse.json(
                        { error: `Modello "${model}" non accessibile con la tua API key. Prova GPT-4o-mini.` },
                        { status: 400 }
                    );
                }
            }

            return NextResponse.json(
                { error: `Errore OpenAI: ${errorMessage}` },
                { status: openaiResponse.status }
            );
        }

        const data = await openaiResponse.json();
        const assistantContent = data.choices?.[0]?.message?.content || "";

        // Salva chat nel database se richiesto
        if (body.gpxFileId) {
            await saveChat(supabase, user.id, body.gpxFileId, body.chatId, [
                ...previousMessages,
                { role: "user", content: message, timestamp: new Date().toISOString() },
                {
                    role: "assistant",
                    content: assistantContent,
                    timestamp: new Date().toISOString(),
                },
            ]);
        }

        return NextResponse.json({
            content: assistantContent,
            model: data.model,
            usage: data.usage,
        });
    } catch (error) {
        console.error("Errore chat API:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}

/**
 * Salva o aggiorna chat nel database
 */
async function saveChat(
    supabase: Awaited<ReturnType<typeof createClient>>,
    userId: string,
    gpxFileId: string,
    chatId: string | undefined,
    messages: ChatMessage[]
) {
    const chatData = {
        user_id: userId,
        gpx_file_id: gpxFileId,
        messages: JSON.stringify(messages),
        updated_at: new Date().toISOString(),
        // Genera titolo dalla prima domanda
        title: messages.find((m) => m.role === "user")?.content.substring(0, 50) + "..." || "Nuova chat",
    };

    if (chatId) {
        // Aggiorna chat esistente
        await supabase.from("chats").update(chatData).eq("id", chatId);
    } else {
        // Crea nuova chat
        await supabase.from("chats").insert(chatData);

        // Mantieni solo ultime 10 chat per utente
        const { data: chats } = await supabase
            .from("chats")
            .select("id")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (chats && chats.length > 10) {
            const toDelete = chats.slice(10).map((c) => c.id);
            await supabase.from("chats").delete().in("id", toDelete);
        }
    }
}
