import { GoogleGenAI } from "@google/genai";
import type { FieldForModel, ModelResult } from '../types';
import { SEMANTIC_LABELS } from '../config/semanticMapping';
import { getApiKey } from './storageService';

export async function classifyUnknownFieldsWithGemini(fields: FieldForModel[]): Promise<ModelResult[]> {
    if (fields.length === 0) return [];

    const apiKey = await getApiKey();
    if (!apiKey) {
        console.log('No API key provided, skipping AI classification');
        return [];
    }

    const ai = new GoogleGenAI({
        apiKey: apiKey
    });

    const systemPrompt = `You are a helper that classifies web form fields into semantic categories from a fixed list.

The allowed semantic labels are:
${SEMANTIC_LABELS.join(', ')}

Return ONLY a JSON array, no explanation. Each item must be:
{ "index": number, "semantic": "<one of the allowed labels>", "confidence": number between 0 and 1 }.
If not sure, use "other" and confidence <= 0.6.`;

    const userContent = JSON.stringify(
        fields.map((f) => ({
            index: f.index,
            label: f.label ?? '',
            placeholder: f.placeholder ?? '',
            type: f.type ?? '',
            surroundingText: (f.surroundingText ?? '').slice(0, 300)
        })),
        null,
        2
    );

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `${systemPrompt}\n\nClassify these fields and respond with a JSON array:\n\n${userContent}`
        });

        let raw = response.text || '[]';
        
        // Strip markdown code blocks if present
        raw = raw.replace(/```json\s*/, '').replace(/```\s*$/, '').trim();

        let parsed: ModelResult[] = [];
        try {
            parsed = JSON.parse(raw) as ModelResult[];
        } catch (e) {
            console.error('Failed to parse Gemini JSON:', e, raw);
        }

        return parsed;
    } catch (error) {
        console.error('Gemini API request failed:', error);
        return [];
    }
}