/**
 * Definizioni TypeScript per l'applicazione Training Analyzer
 * Contiene tutti i tipi e le interfacce utilizzate nel progetto
 */

// ============================================
// TIPI DATABASE - Supabase
// ============================================

/**
 * Impostazioni utente salvate nel database
 * Include API key OpenAI criptata e preferenze
 */
export interface UserSettings {
    id: string;
    user_id: string;
    openai_api_key_encrypted: string | null;
    preferred_model: string;
    garmin_connected: boolean;
    created_at: string;
    updated_at: string;
}

/**
 * File GPX salvato nel database
 * Contiene sia il contenuto raw che le metriche calcolate
 */
export interface GpxFile {
    id: string;
    user_id: string;
    filename: string;
    activity_name: string | null;
    activity_type: string | null;
    gpx_content: string;
    total_distance: number | null;
    total_time: number | null;
    avg_pace: number | null;
    max_pace: number | null;
    avg_hr: number | null;
    max_hr: number | null;
    calories: number | null;
    created_at: string;
}

/**
 * Messaggio singolo nella chat
 */
export interface ChatMessage {
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: string;
}

/**
 * Chat salvata nel database
 * Ogni chat può essere associata a un file GPX
 */
export interface Chat {
    id: string;
    user_id: string;
    gpx_file_id: string | null;
    title: string | null;
    messages: ChatMessage[];
    analysis_type: string | null;
    created_at: string;
    updated_at: string;
}

// ============================================
// TIPI GPX - Parsing e Analisi
// ============================================

/**
 * Singolo punto del tracciato GPX
 * Include coordinate, timestamp e dati sensori
 */
export interface TrackPoint {
    lat: number;
    lon: number;
    time: Date;
    elevation?: number;
    heartRate?: number;
    temperature?: number;
    cadence?: number;
    power?: number;
}

/**
 * Dati completi parsati da un file GPX
 */
export interface GpxData {
    name: string;
    type: string;
    time: Date;
    trackPoints: TrackPoint[];
    metadata?: GpxMetadata;
}

/**
 * Metadati del file GPX
 */
export interface GpxMetadata {
    creator?: string;
    description?: string;
    link?: string;
}

/**
 * Metriche calcolate da un'attività GPX
 */
export interface ActivityMetrics {
    // Distanza e tempo
    totalDistance: number;       // metri
    totalTime: number;           // secondi
    movingTime: number;          // secondi (esclude pause)

    // Velocità/Passo
    avgPace: number;             // secondi per km
    bestPace: number;            // secondi per km (migliore)
    worstPace: number;           // secondi per km (peggiore)
    avgSpeed: number;            // km/h
    maxSpeed: number;            // km/h

    // Frequenza cardiaca
    avgHeartRate?: number;       // bpm
    maxHeartRate?: number;       // bpm
    minHeartRate?: number;       // bpm

    // Elevazione
    elevationGain?: number;      // metri
    elevationLoss?: number;      // metri
    maxElevation?: number;       // metri
    minElevation?: number;       // metri

    // Altri dati
    avgTemperature?: number;     // °C
    calories?: number;           // kcal stimate

    // Split per distanza
    splits: Split[];
}

/**
 * Split (parziale) per una certa distanza
 */
export interface Split {
    distance: number;            // metri (es. 1000 per 1km)
    splitNumber: number;         // numero progressivo
    time: number;                // secondi per questo split
    pace: number;                // secondi per km
    avgHeartRate?: number;       // bpm medio in questo split
    elevationChange?: number;    // variazione quota
}

// ============================================
// TIPI API - Request/Response
// ============================================

/**
 * Risposta generica delle API
 */
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

/**
 * Richiesta upload GPX
 */
export interface UploadGpxRequest {
    filename: string;
    content: string;
}

/**
 * Richiesta chat OpenAI
 */
export interface ChatRequest {
    message: string;
    gpxFileId?: string;
    chatId?: string;
    model?: string;
}

/**
 * Risposta chat OpenAI (streaming)
 */
export interface ChatStreamResponse {
    content: string;
    done: boolean;
}

// ============================================
// TIPI UI - Componenti
// ============================================

/**
 * Stato di caricamento generico
 */
export type LoadingState = "idle" | "loading" | "success" | "error";

/**
 * Opzioni per i modelli OpenAI
 */
export interface ModelOption {
    id: string;
    name: string;
    description: string;
}

/**
 * Lista modelli OpenAI supportati (aggiornata Dicembre 2024)
 */
export const OPENAI_MODELS: ModelOption[] = [
    {
        id: "gpt-5.1",
        name: "gpt-5.1",
        description: "Complex reasoning, broad world knowledge, and code-heavy or multi-step agentic tasks",
    },
    {
        id: "gpt-5-mini",
        name: "gpt-5-mini",
        description: "more cost-efficient version of GPT-5. It's great for well-defined tasks and precise prompts",
    },
    {
        id: "gpt-4o",
        name: "GPT-4o",
        description: "Modello multimodale ottimizzato",
    },
    {
        id: "gpt-4o-mini",
        name: "GPT-4o Mini",
        description: "Veloce ed economico, buono per analisi standard",
    },
];

/**
 * Tipo di analisi predefinita
 */
export type AnalysisType =
    | "ANALYSIS_200M"
    | "ANALYSIS_500M"
    | "ANALYSIS_1000M"
    | "ANALYSIS_2000M"
    | "ANALYSIS_5000M";

/**
 * Configurazione pulsante analisi
 */
export interface AnalysisButton {
    type: AnalysisType;
    label: string;
    shortLabel: string;
}

/**
 * Lista pulsanti analisi predefinite
 */
export const ANALYSIS_BUTTONS: AnalysisButton[] = [
    { type: "ANALYSIS_200M", label: "Analisi 200m", shortLabel: "200m" },
    { type: "ANALYSIS_500M", label: "Analisi 500m", shortLabel: "500m" },
    { type: "ANALYSIS_1000M", label: "Analisi 1000m", shortLabel: "1km" },
    { type: "ANALYSIS_2000M", label: "Analisi 2000m", shortLabel: "2km" },
    { type: "ANALYSIS_5000M", label: "Analisi 5000m", shortLabel: "5km" },
];

/**
 * Dati di un singolo sprint rilevato
 * Struttura estensibile per future colonne
 */
export interface SprintData {
    sprintNumber: number;
    startTime: string;
    endTime: string;
    startTimeFormatted: string;
    endTimeFormatted: string;
    duration: number;
    durationFormatted: string;
    distance: number;
    avgPace: number;
    avgPaceFormatted: string;
    avgSpeed: number;
}

/**
 * Analisi sprint salvata nel database
 */
export interface SprintAnalysis {
    id?: string;
    gpxFileId: string;
    userId: string;
    timeView: number;
    deltaSpeed: number;
    sprints: SprintData[];
    createdAt?: string;
}

/**
 * Colonna tabella sprint (architettura estensibile)
 */
export interface SprintColumn {
    key: keyof SprintData;
    label: string;
    width?: string;
}

export const SPRINT_COLUMNS: SprintColumn[] = [
    { key: "sprintNumber", label: "#", width: "40px" },
    { key: "startTimeFormatted", label: "Inizio", width: "70px" },
    { key: "endTimeFormatted", label: "Fine", width: "70px" },
    { key: "durationFormatted", label: "Durata", width: "60px" },
    { key: "distance", label: "Dist (m)", width: "70px" },
    { key: "avgPaceFormatted", label: "Passo", width: "65px" },
];
