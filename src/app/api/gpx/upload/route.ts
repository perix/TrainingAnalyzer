/**
 * API Route per upload e parsing file GPX
 * Salva il file nel database con metriche calcolate
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseGpx } from "@/lib/gpx/parser";
import { calculateMetrics } from "@/lib/gpx/metrics";

interface UploadRequestBody {
    filename: string;
    content: string; // Contenuto GPX in base64 o plain text
}

/**
 * POST /api/gpx/upload
 * Carica e parsifica un file GPX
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
        const body: UploadRequestBody = await request.json();
        const { filename, content } = body;

        if (!filename || !content) {
            return NextResponse.json(
                { error: "Filename e contenuto richiesti" },
                { status: 400 }
            );
        }

        // Decodifica se base64
        let gpxContent = content;
        if (content.startsWith("data:")) {
            // Rimuovi header data URL
            const base64Data = content.split(",")[1];
            gpxContent = Buffer.from(base64Data, "base64").toString("utf-8");
        }

        // Parsa il GPX prima per ottenere il nome attività
        let gpxData;
        try {
            gpxData = parseGpx(gpxContent);
        } catch (parseError) {
            return NextResponse.json(
                { error: `Errore parsing GPX: ${parseError instanceof Error ? parseError.message : 'Formato non valido'}` },
                { status: 400 }
            );
        }

        // Controllo duplicati: verifica se esiste già un file con stesso nome o stessa attività
        const { data: existingFiles } = await supabase
            .from("gpx_files")
            .select("id, filename, activity_name")
            .eq("user_id", user.id)
            .or(`filename.eq.${filename},activity_name.eq.${gpxData.name}`);

        if (existingFiles && existingFiles.length > 0) {
            const isDuplicate = existingFiles.some(
                f => f.filename === filename || f.activity_name === gpxData.name
            );
            if (isDuplicate) {
                return NextResponse.json(
                    {
                        error: `File duplicato: esiste già un'attività con nome "${gpxData.name}" o filename "${filename}". Elimina prima l'esistente dalla dashboard.`,
                        existingId: existingFiles[0].id
                    },
                    { status: 409 }
                );
            }
        }

        // Calcola metriche
        let metrics;
        try {
            metrics = calculateMetrics(gpxData.trackPoints);
        } catch (metricsError) {
            return NextResponse.json(
                { error: `Errore calcolo metriche: ${metricsError instanceof Error ? metricsError.message : 'Dati insufficienti'}` },
                { status: 400 }
            );
        }

        // Salva nel database
        const { data: gpxFile, error: insertError } = await supabase
            .from("gpx_files")
            .insert({
                user_id: user.id,
                filename,
                activity_name: gpxData.name,
                activity_type: gpxData.type,
                gpx_content: gpxContent,
                total_distance: metrics.totalDistance,
                total_time: metrics.totalTime,
                avg_pace: metrics.avgPace,
                max_pace: metrics.bestPace,
                avg_hr: metrics.avgHeartRate,
                max_hr: metrics.maxHeartRate,
                calories: metrics.calories,
            })
            .select()
            .single();

        if (insertError) {
            console.error("Errore salvataggio GPX:", insertError);
            return NextResponse.json(
                { error: "Errore nel salvataggio del file" },
                { status: 500 }
            );
        }

        // Restituisci dati parsati e ID file
        return NextResponse.json({
            success: true,
            gpxFile: {
                id: gpxFile.id,
                filename,
                activityName: gpxData.name,
                activityType: gpxData.type,
            },
            gpxData,
            metrics,
        });
    } catch (error) {
        console.error("Errore upload GPX:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/gpx/upload
 * Ottiene lista file GPX dell'utente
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

        // Recupera file GPX utente (senza contenuto completo)
        const { data: files, error } = await supabase
            .from("gpx_files")
            .select(`
        id,
        filename,
        activity_name,
        activity_type,
        total_distance,
        total_time,
        avg_pace,
        avg_hr,
        calories,
        created_at
      `)
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) {
            return NextResponse.json(
                { error: "Errore nel recupero dei file" },
                { status: 500 }
            );
        }

        return NextResponse.json({ files });
    } catch (error) {
        console.error("Errore GET GPX:", error);
        return NextResponse.json(
            { error: "Errore interno del server" },
            { status: 500 }
        );
    }
}
