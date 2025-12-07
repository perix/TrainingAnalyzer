/**
 * API Route per operazioni su singolo file GPX
 * DELETE /api/gpx/[id] - Elimina un file GPX
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
    params: Promise<{ id: string }>;
}

/**
 * DELETE /api/gpx/[id]
 * Elimina un file GPX dell'utente
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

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

        // Verifica che il file appartenga all'utente
        const { data: existingFile, error: fetchError } = await supabase
            .from("gpx_files")
            .select("id, user_id")
            .eq("id", id)
            .single();

        if (fetchError || !existingFile) {
            return NextResponse.json(
                { error: "File non trovato" },
                { status: 404 }
            );
        }

        if (existingFile.user_id !== user.id) {
            return NextResponse.json(
                { error: "Non autorizzato a eliminare questo file" },
                { status: 403 }
            );
        }

        // Elimina anche le chat associate
        await supabase
            .from("chats")
            .delete()
            .eq("gpx_file_id", id);

        // Elimina il file GPX
        const { error: deleteError } = await supabase
            .from("gpx_files")
            .delete()
            .eq("id", id);

        if (deleteError) {
            console.error("Errore eliminazione GPX:", deleteError);
            return NextResponse.json(
                { error: "Errore durante l'eliminazione" },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "File eliminato con successo",
        });
    } catch (error) {
        console.error("Errore DELETE GPX:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/gpx/[id]
 * Ottiene un singolo file GPX con contenuto completo
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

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

        // Recupera file con contenuto
        const { data: file, error } = await supabase
            .from("gpx_files")
            .select("*")
            .eq("id", id)
            .eq("user_id", user.id)
            .single();

        if (error || !file) {
            return NextResponse.json(
                { error: "File non trovato" },
                { status: 404 }
            );
        }

        return NextResponse.json({ file });
    } catch (error) {
        console.error("Errore GET GPX:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}
