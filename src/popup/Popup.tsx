import { useEffect, useState } from 'react';
import type { FieldForModel, Field } from '../types';
import { userProfile } from '../config/userProfile';
import { SEMANTIC_LABELS, semanticToProfileKey } from '../config/semanticMapping';
import { semanticKeyFromLabel } from '../utils/labelMatcher';
import { classifyUnknownFieldsWithGemini } from '../services/geminiService';
import { fetchFieldsFromActiveTab, sendFillInstructions } from '../services/chromeService';

export default function Popup() {
    const [fields, setFields] = useState<Field[] | null>(null);

    async function handleFetchFields() {
        const fetchedFields = await fetchFieldsFromActiveTab();
        setFields(fetchedFields);
    }

    async function autofillFromProfile() {
        if (!fields) return;

        // 1) Rule-based mapping
        const fillInstructions: { xpath: string; value: string }[] = [];
        const unknownFieldsForModel: FieldForModel[] = [];

        fields.forEach((f, index) => {
            if (!f.xpath) return;

            const semanticLabel = semanticKeyFromLabel(f.label);
            if (semanticLabel) {
                const profileKey = semanticToProfileKey[semanticLabel];
                if (profileKey) {
                    const value = userProfile[profileKey];
                    if (value != null) {
                        fillInstructions.push({ xpath: f.xpath, value: String(value) });
                        return;
                    }
                }
            }

            unknownFieldsForModel.push({
                index,
                label: f.label,
                placeholder: f.placeholder,
                type: f.type,
                surroundingText: f.surroundingText
            });
        });

        console.log(`fillInstructions:`, fillInstructions);
        console.log(`unknownFieldsForModel:`, unknownFieldsForModel);

        // 2) AI classification for unknown fields
        try {
            const modelResults = await classifyUnknownFieldsWithGemini(unknownFieldsForModel);

            console.log(`modelResults:`, modelResults);

            modelResults.forEach((r) => {
                if (r.confidence >= 0.6 && SEMANTIC_LABELS.includes(r.semantic)) {
                    const profileKey = semanticToProfileKey[r.semantic];
                    if (!profileKey) return;

                    const value = userProfile[profileKey];
                    if (value == null) return;

                    const originalField = fields[r.index];
                    if (!originalField?.xpath) return;

                    fillInstructions.push({
                        xpath: originalField.xpath,
                        value: String(value)
                    });
                }
            });
            console.log(`fillInstructions (after AI):`, fillInstructions);
        } catch (e) {
            console.error('AI classification failed:', e);
        }

        // 3) Send fill instructions
        await sendFillInstructions(fillInstructions);
    }

    useEffect(() => {
        handleFetchFields();
    }, []);

    return (
        <div style={{ padding: 12, width: 400 }}>
            <h3>Autofill AI — Fields on this page</h3>
            {!fields && <div>Loading...</div>}
            {fields && (
                <div style={{ maxHeight: 400, overflow: 'auto' }}>
                    {fields.map((f, i) => (
                        <div key={i} style={{ marginBottom: 8, borderBottom: '1px solid #eee', paddingBottom: 6 }}>
                            <div><strong>Label:</strong> {f.label || '-'}</div>
                            <div><strong>Placeholder:</strong> {f.placeholder || '-'}</div>
                            <div><strong>Type:</strong> {f.type || '-'}</div>
                            <div style={{ fontSize: 12, color: '#444' }}><strong>Surrounding:</strong> {f.surroundingText?.slice(0, 120) || '-'}</div>
                        </div>
                    ))}
                </div>
            )}
            <div style={{ marginTop: 10 }}>
                <button onClick={handleFetchFields}>Refresh</button>
                <button onClick={autofillFromProfile}>Autofill from profile</button>
            </div>
        </div>
    );
}