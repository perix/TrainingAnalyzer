/**
 * Interfaccia Chat per interazione con AI
 * Supporta messaggi, scroll, analisi predefinite e selezione modello
 */

"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { ANALYSIS_BUTTONS, OPENAI_MODELS, type ChatMessage } from "@/types";
import { ANALYSIS_PROMPTS } from "@/constants/analysisPrompts";

interface ChatInterfaceProps {
    /** ID del file GPX corrente (opzionale) */
    gpxFileId?: string;
    /** ID della chat corrente (opzionale, per riprendere chat esistente) */
    chatId?: string;
    /** Riepilogo dati GPX da inviare all'AI */
    gpxSummary?: string;
    /** API Key utente (decriptata) */
    apiKey?: string;
    /** Callback quando la chat viene aggiornata */
    onChatUpdate?: (messages: ChatMessage[]) => void;
    /** Callback per creare nuova chat */
    onNewChat?: () => void;
}

/**
 * ChatInterface - Componente completo per chat con AI
 */
export default function ChatInterface({
    gpxFileId,
    chatId,
    gpxSummary,
    apiKey,
    onChatUpdate,
    onNewChat,
}: ChatInterfaceProps) {
    // Stato messaggi e input
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputMessage, setInputMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Modello selezionato
    const [selectedModel, setSelectedModel] = useState(OPENAI_MODELS[0].id);

    // Ref per scroll automatico
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);

    // Scroll automatico a nuovo messaggio
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Notifica parent quando messaggi cambiano
    useEffect(() => {
        if (onChatUpdate && messages.length > 0) {
            onChatUpdate(messages);
        }
    }, [messages, onChatUpdate]);

    /**
     * Invia messaggio all'API OpenAI
     */
    const sendMessage = async (content: string) => {
        if (!content.trim()) return;
        if (!apiKey) {
            setError("Configura la tua API Key OpenAI nelle impostazioni");
            return;
        }

        setError(null);
        setIsLoading(true);

        // Aggiungi messaggio utente
        const userMessage: ChatMessage = {
            role: "user",
            content,
            timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMessage]);
        setInputMessage("");

        try {
            // Prepara messaggio con contesto GPX se disponibile
            let fullContent = content;
            if (gpxSummary && messages.length === 0) {
                // Prima richiesta: includi contesto GPX
                fullContent = `${content}\n\n--- DATI ATTIVITÀ ---\n${gpxSummary}`;
            }

            // Chiama API
            const response = await fetch("/api/openai/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: fullContent,
                    chatId,
                    gpxFileId,
                    model: selectedModel,
                    previousMessages: messages,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Errore nella richiesta");
            }

            const data = await response.json();

            // Aggiungi risposta AI
            const assistantMessage: ChatMessage = {
                role: "assistant",
                content: data.content,
                timestamp: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Errore sconosciuto");
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Handler submit form
     */
    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        sendMessage(inputMessage);
    };

    /**
     * Invia analisi predefinita
     */
    const handlePredefinedAnalysis = (analysisType: string) => {
        const prompt = ANALYSIS_PROMPTS[analysisType];
        if (prompt) {
            sendMessage(prompt);
        }
    };

    /**
     * Cancella chat e ricrea
     */
    const handleClearChat = () => {
        setMessages([]);
        setError(null);
        onNewChat?.();
    };

    return (
        <div className="chat-container">
            {/* Header chat */}
            <div className="chat-header">
                <div className="flex items-center gap-md">
                    <h4 style={{ margin: 0 }}>Chat AI</h4>
                    {/* Selettore modello */}
                    <select
                        className="input select"
                        value={selectedModel}
                        onChange={(e) => setSelectedModel(e.target.value)}
                        style={{
                            padding: "var(--spacing-xs) var(--spacing-sm)",
                            fontSize: "var(--font-size-sm)",
                            width: "auto",
                        }}
                    >
                        {OPENAI_MODELS.map((model) => (
                            <option key={model.id} value={model.id}>
                                {model.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Pulsante nuova chat */}
                <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleClearChat}
                    disabled={isLoading}
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    >
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                    Nuova Chat
                </button>
            </div>

            {/* Pulsanti analisi predefinite */}
            <div className="analysis-buttons">
                {ANALYSIS_BUTTONS.map((btn) => (
                    <button
                        key={btn.type}
                        className="analysis-btn"
                        onClick={() => handlePredefinedAnalysis(btn.type)}
                        disabled={isLoading || !apiKey}
                        title={btn.label}
                    >
                        {btn.shortLabel}
                    </button>
                ))}
            </div>

            {/* Area messaggi con scroll */}
            <div className="chat-messages" ref={messagesContainerRef}>
                {/* Messaggio iniziale se vuoto */}
                {messages.length === 0 && (
                    <div
                        className="text-center"
                        style={{
                            padding: "var(--spacing-xl)",
                            color: "var(--color-text-muted)",
                        }}
                    >
                        <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            style={{ margin: "0 auto var(--spacing-md)", opacity: 0.5 }}
                        >
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                        <p>Inizia una conversazione con l&apos;AI</p>
                        <p style={{ fontSize: "var(--font-size-sm)" }}>
                            Usa i pulsanti sopra per analisi predefinite o scrivi una domanda
                        </p>
                    </div>
                )}

                {/* Lista messaggi */}
                {messages.map((msg, index) => (
                    <div key={index} className={`chat-message ${msg.role}`}>
                        <div className="message-content">
                            {/* Formatta contenuto (supporto markdown base) */}
                            {msg.content.split("\n").map((line, i) => (
                                <p key={i} style={{ margin: line ? "0 0 0.5em" : 0 }}>
                                    {line || "\u00A0"}
                                </p>
                            ))}
                        </div>
                        <div
                            className="message-time"
                            style={{
                                fontSize: "var(--font-size-xs)",
                                color: msg.role === "user" ? "rgba(255,255,255,0.7)" : "var(--color-text-muted)",
                                marginTop: "var(--spacing-xs)",
                            }}
                        >
                            {new Date(msg.timestamp).toLocaleTimeString("it-IT", {
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </div>
                    </div>
                ))}

                {/* Indicatore loading */}
                {isLoading && (
                    <div className="chat-message assistant">
                        <div className="flex items-center gap-sm">
                            <span className="spinner" style={{ width: "16px", height: "16px" }}></span>
                            <span>L&apos;AI sta elaborando...</span>
                        </div>
                    </div>
                )}

                {/* Messaggio errore */}
                {error && (
                    <div className="alert alert-error" style={{ margin: "var(--spacing-md) 0" }}>
                        {error}
                    </div>
                )}

                {/* Ref per scroll automatico */}
                <div ref={messagesEndRef} />
            </div>

            {/* Input messaggio */}
            <form onSubmit={handleSubmit} className="chat-input-container">
                <input
                    type="text"
                    className="input chat-input"
                    placeholder={
                        apiKey
                            ? "Scrivi un messaggio..."
                            : "Configura API Key nelle impostazioni"
                    }
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    disabled={isLoading || !apiKey}
                />
                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isLoading || !inputMessage.trim() || !apiKey}
                >
                    {isLoading ? (
                        <span className="spinner" style={{ width: "16px", height: "16px" }}></span>
                    ) : (
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <line x1="22" y1="2" x2="11" y2="13" />
                            <polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                    )}
                </button>
            </form>
        </div>
    );
}
