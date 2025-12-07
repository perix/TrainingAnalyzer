/**
 * Costanti per i prompt di analisi predefinite
 * Questi prompt vengono inviati all'AI insieme ai dati GPX
 * per ottenere analisi specifiche per distanza
 */

/**
 * Prompt di sistema base per contestualizzare l'AI
 */
export const SYSTEM_PROMPT = `Sei un esperto allenatore e analista di performance sportive. 
Analizzi dati di allenamento provenienti da file GPX e fornisci feedback dettagliati e costruttivi.
Rispondi sempre in italiano. Usa un tono professionale ma incoraggiante.
Quando analizzi i dati, considera:
- Il contesto dell'allenamento (tipo, durata, condizioni)
- I trend nelle metriche (miglioramenti o cali)
- Suggerimenti pratici e actionable
- Zone di frequenza cardiaca se disponibili`;

/**
 * Prompt per analisi intervalli di 200 metri
 * Utile per sprint e lavori di velocità
 */
export const ANALYSIS_200M = `Analizza i dati GPX forniti concentrandoti sugli intervalli di 200 metri.

Per ogni intervallo di 200m identifica:
1. Tempo impiegato e passo (min/km)
2. Frequenza cardiaca media e picco
3. Eventuali variazioni di velocità all'interno dell'intervallo

Fornisci poi:
- Confronto tra i vari intervalli di 200m
- Identificazione del miglior e peggior intervallo
- Analisi della consistenza (quanto sono simili i tempi)
- Trend di stanchezza (i tempi peggiorano verso la fine?)
- Suggerimenti per migliorare la velocità sui 200m

Questo tipo di analisi è particolarmente utile per:
- Sprint e scatti
- Lavori di velocità
- Valutazione della capacità anaerobica`;

/**
 * Prompt per analisi intervalli di 500 metri
 * Utile per ripetute medie e lavori lattacidi
 */
export const ANALYSIS_500M = `Analizza i dati GPX forniti concentrandoti sugli intervalli di 500 metri.

Per ogni intervallo di 500m identifica:
1. Tempo impiegato e passo (min/km)
2. Frequenza cardiaca media, minima e massima
3. Variazione del passo durante l'intervallo

Fornisci poi:
- Tabella riassuntiva di tutti gli intervalli da 500m
- Analisi della progressione nel corso dell'allenamento
- Identificazione di pattern (partenza veloce/lenta, finish forte/debole)
- Calcolo della variabilità (deviazione standard dei tempi)
- Suggerimenti specifici per migliorare sui 500m

Questo tipo di analisi è particolarmente utile per:
- Ripetute di media distanza
- Valutazione della resistenza alla velocità
- Allenamenti di soglia`;

/**
 * Prompt per analisi intervalli di 1000 metri (1 km)
 * L'analisi più comune per valutare il passo
 */
export const ANALYSIS_1000M = `Analizza i dati GPX forniti concentrandoti sugli split da 1 chilometro.

Per ogni chilometro fornisci:
1. Tempo e passo (min/km)
2. Frequenza cardiaca media
3. Dislivello positivo/negativo nel km
4. Confronto con il km precedente

Fornisci poi un'analisi dettagliata:
- Riepilogo tabellare di tutti i km
- Km più veloce e più lento con possibili spiegazioni
- Analisi del "negative/positive split" (seconda metà vs prima metà)
- Correlazione tra passo e frequenza cardiaca
- Impatto del dislivello sulle prestazioni
- Valutazione della gestione dell'effort
- Suggerimenti per una migliore distribuzione del passo

Questo tipo di analisi è lo standard per:
- Valutazione generale della performance
- Gare su strada
- Allenamenti di fondo`;

/**
 * Prompt per analisi intervalli di 2000 metri (2 km)
 * Utile per valutare la resistenza su distanze medie
 */
export const ANALYSIS_2000M = `Analizza i dati GPX forniti concentrandoti sugli intervalli di 2 chilometri.

Per ogni segmento da 2km analizza:
1. Tempo totale e passo medio
2. Andamento della frequenza cardiaca (trend)
3. Suddivisione interna (primi 1000m vs secondi 1000m)
4. Efficienza del passo

Fornisci poi:
- Confronto tra i vari segmenti da 2km
- Analisi della capacità di mantenere il passo
- Valutazione della resistenza aerobica
- Identificazione del punto di rottura (se presente)
- Analisi della risposta cardiaca allo sforzo prolungato
- Suggerimenti per migliorare la resistenza sui 2km

Questo tipo di analisi è utile per:
- Valutazione della resistenza
- Preparazione a gare di media distanza
- Lavori di tempo run`;

/**
 * Prompt per analisi intervalli di 5000 metri (5 km)
 * Utile per valutare performance su distanze di fondo
 */
export const ANALYSIS_5000M = `Analizza i dati GPX forniti concentrandoti sugli intervalli di 5 chilometri.

Per ogni segmento da 5km fornisci:
1. Tempo totale e passo medio
2. Suddivisione per singoli km all'interno del segmento
3. Frequenza cardiaca: inizio, metà, fine del segmento
4. Analisi del decadimento prestazionale

Fornisci poi un'analisi approfondita:
- Valutazione della strategia di gara/allenamento
- Confronto tra primo e secondo 5km (se applicabile)
- Analisi del "fade" (quanto rallenta verso la fine)
- Stima della soglia anaerobica basata sui dati
- Confronto con benchmark standard per la distanza
- Piano d'azione per migliorare sui 5km

Questo tipo di analisi è ideale per:
- Preparazione a gare 5K e 10K
- Valutazione della forma fisica generale
- Pianificazione della strategia di gara`;

/**
 * Mappa dei prompt per tipo di analisi
 */
export const ANALYSIS_PROMPTS: Record<string, string> = {
    ANALYSIS_200M,
    ANALYSIS_500M,
    ANALYSIS_1000M,
    ANALYSIS_2000M,
    ANALYSIS_5000M,
};

/**
 * Funzione per ottenere il prompt completo con i dati GPX
 * @param analysisType - Tipo di analisi richiesta
 * @param gpxSummary - Riepilogo dei dati GPX
 * @returns Prompt completo da inviare all'AI
 */
export function buildAnalysisPrompt(
    analysisType: string,
    gpxSummary: string
): string {
    const basePrompt = ANALYSIS_PROMPTS[analysisType];

    if (!basePrompt) {
        throw new Error(`Tipo di analisi non valido: ${analysisType}`);
    }

    return `${basePrompt}

---

DATI DELL'ATTIVITÀ:
${gpxSummary}`;
}
