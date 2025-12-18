import OpenAI from 'openai';
import type { FieldForModel, ModelResult } from '../types';
import { SEMANTIC_LABELS } from '../config/semanticMapping';

const openai = new OpenAI({
    apiKey: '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',
    dangerouslyAllowBrowser: true
});

export async function classifyUnknownFieldsWithOpenAI(fields: FieldForModel[]): Promise<ModelResult[]> {
    if (fields.length === 0) return [];

    const systemPrompt = `
You are a helper that classifies web form fields into semantic categories from a fixed list.

The allowed semantic labels are:
${SEMANTIC_LABELS.join(', ')}

Return ONLY a JSON array, no explanation. Each item must be:
{ "index": number, "semantic": "<one of the allowed labels>", "confidence": number between 0 and 1 }.
If not sure, use "other" and confidence <= 0.6.
  `.trim();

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

    const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
            { role: 'system', content: systemPrompt },
            {
                role: 'user',
                content: `Classify these fields and respond with a JSON array:\n\n${userContent}`
            }
        ],
        max_tokens: 512,
        temperature: 0
    });

    const raw = completion.choices[0]?.message?.content || '[]';

    let parsed: ModelResult[] = [];
    try {
        parsed = JSON.parse(raw) as ModelResult[];
    } catch (e) {
        console.error('Failed to parse model JSON:', e, raw);
    }

    return parsed;
}