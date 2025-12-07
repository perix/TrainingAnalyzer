/**
 * Modulo di crittografia per proteggere API keys utente
 * Usa AES per cifrare/decifrare le chiavi salvate nel database
 */

import CryptoJS from "crypto-js";

/**
 * Ottiene la chiave di crittografia dall'ambiente
 * @returns Chiave segreta per AES
 */
function getEncryptionKey(): string {
    const key = process.env.ENCRYPTION_SECRET;
    if (!key) {
        throw new Error("ENCRYPTION_SECRET non configurata nelle variabili d'ambiente");
    }
    if (key.length < 32) {
        throw new Error("ENCRYPTION_SECRET deve essere di almeno 32 caratteri");
    }
    return key;
}

/**
 * Cifra una stringa usando AES
 * @param plainText - Testo in chiaro da cifrare
 * @returns Testo cifrato in formato Base64
 */
export function encrypt(plainText: string): string {
    if (!plainText) return "";

    const key = getEncryptionKey();
    const encrypted = CryptoJS.AES.encrypt(plainText, key).toString();

    return encrypted;
}

/**
 * Decifra una stringa cifrata con AES
 * @param cipherText - Testo cifrato in Base64
 * @returns Testo in chiaro originale
 */
export function decrypt(cipherText: string): string {
    if (!cipherText) return "";

    const key = getEncryptionKey();
    const bytes = CryptoJS.AES.decrypt(cipherText, key);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);

    if (!decrypted) {
        throw new Error("Errore nella decifratura: testo non valido o chiave errata");
    }

    return decrypted;
}

/**
 * Verifica se una stringa sembra essere una API key OpenAI valida
 * @param apiKey - Stringa da verificare
 * @returns true se la chiave ha formato valido
 */
export function isValidOpenAIKey(apiKey: string): boolean {
    if (!apiKey) return false;

    // Le API key OpenAI iniziano con "sk-" e sono lunghe almeno 40 caratteri
    const pattern = /^sk-[a-zA-Z0-9_-]{40,}$/;
    return pattern.test(apiKey);
}

/**
 * Maschera una API key per visualizzazione sicura
 * Mostra solo primi 4 e ultimi 4 caratteri
 * @param apiKey - API key da mascherare
 * @returns Stringa mascherata (es. "sk-a...xyz")
 */
export function maskApiKey(apiKey: string): string {
    if (!apiKey || apiKey.length < 12) return "***";

    const start = apiKey.substring(0, 7); // "sk-abc"
    const end = apiKey.substring(apiKey.length - 4);

    return `${start}...${end}`;
}
