// callGemini.js
import { SYSTEM_PROMPT } from "./buildPrompt.service.js";

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callModel(dataPrompt) { // nazwa bez zmian – reszta kodu nie musi wiedzieć
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('Brak GEMINI_API_KEY w .env');

    console.log('🤖 Wysyłam dane do Gemini...');

    const response = await fetch(`${API_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ parts: [{ text: dataPrompt }] }],
            generationConfig: { maxOutputTokens: 65536, temperature: 0.3 },
        }),
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Gemini API error ${response.status}: ${err}`);
    }

    const data = await response.json();

    // Gemini 2.5 z thinking może mieć parts: [{type:'thinking', text:...}, {type:'text', text:...}]
    // Chcemy tylko parts bez thinking
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const raw = parts
        .filter(p => p.thought !== true)
        .map(p => p.text ?? '')
        .join('\n')
        .trim();

    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

    try {
        const analysis = JSON.parse(cleaned);
        console.log(`✅ Analiza gotowa (${data.usageMetadata?.candidatesTokenCount ?? '?'} tokenów)`);
        return analysis;
    } catch (err) {
        console.error('❌ Błąd parsowania JSON:', err.message);
        console.error('Raw response:', raw.substring(0, 500));
        throw new Error('AI zwróciło nieprawidłowy JSON');
    }
}