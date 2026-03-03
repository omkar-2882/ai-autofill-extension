import { useEffect, useState } from 'react';
import type { FieldForModel, Field } from '../types';
import { getUserProfile, getApiKey, type UserProfile } from '../services/storageService';
import ProfileSetup from '../components/ProfileSetup';
import ApiKeySetup from '../components/ApiKeySetup';
import Header from '../components/Header';
import { SEMANTIC_LABELS, semanticToProfileKey } from '../config/semanticMapping';
import { semanticKeyFromLabel } from '../utils/labelMatcher';
import { classifyUnknownFieldsWithGemini } from '../services/geminiService';
import { fetchFieldsFromActiveTab, sendFillInstructions } from '../services/chromeService';
import { getCurrentDomain, getSiteMemory, makeFieldKey, saveFieldMemory, shouldUseMemory } from '../services/memoryService';
import { SyncLoader } from 'react-spinners';
import './Popup.css';

export default function Popup() {
    const [fields, setFields] = useState<Field[] | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [showProfileSetup, setShowProfileSetup] = useState(false);
    const [showApiKeySetup, setShowApiKeySetup] = useState(false);
    const [loading, setLoading] = useState(false);

    async function loadUserProfile() {
        setLoading(true);
        console.log('Loading user profile...');
        const profile = await getUserProfile();
        console.log('Loaded profile:', profile);
        setUserProfile(profile);

        if (!profile) {
            setShowProfileSetup(true);
        } else {
            // Check if API key exists
            const apiKey = await getApiKey();
            if (!apiKey) {
                setShowApiKeySetup(true);
            }
        }

        setLoading(false);
    }

    async function handleFetchFields() {
        setLoading(true);
        const fetchedFields = await fetchFieldsFromActiveTab();
        setFields(fetchedFields);
        setLoading(false);
    }

    async function autofillFromProfile() {
        if (!fields) return;

        setLoading(true);
        await performAutofill(fields);
        setLoading(false);
    }

    async function performAutofill(fieldsToFill: Field[]) {
        if (!userProfile) return;

        const domain = await getCurrentDomain();
        const siteMemory = await getSiteMemory(domain);

        const fillInstructions: { xpath: string; value: string }[] = [];
        const unknownFieldsForModel: FieldForModel[] = [];

        fieldsToFill.forEach((f, index) => {
            if (!f.xpath) return;

            // 1) Rule-based mapping (highest priority)
            const semanticLabel = semanticKeyFromLabel(f.label);
            if (semanticLabel) {
                const profileKey = semanticToProfileKey[semanticLabel];
                if (profileKey && userProfile[profileKey]) {
                    fillInstructions.push({ xpath: f.xpath, value: String(userProfile[profileKey]) });
                    setFields((prev) => {
                        if (!prev) return prev;
                        const updated = [...prev];
                        updated[index] = {
                            ...updated[index],
                            filledByAI: false,
                            filledValue: String(userProfile[profileKey])
                        };
                        return updated;
                    });
                    return;
                }
            }

            // 2) Memory lookup
            const fieldKey = makeFieldKey(f);
            const memoryEntry = siteMemory[fieldKey];
            if (memoryEntry && shouldUseMemory(memoryEntry)) {
                const profileKey = semanticToProfileKey[memoryEntry.semantic];
                if (profileKey && userProfile[profileKey]) {
                    fillInstructions.push({ xpath: f.xpath, value: String(userProfile[profileKey]) });
                    console.log(`🧠 Used memory: ${f.label} -> ${memoryEntry.semantic}`);
                    setFields((prev) => {
                        if (!prev) return prev;
                        const updated = [...prev];
                        updated[index] = {
                            ...updated[index],
                            filledByAI: false,
                            filledValue: String(userProfile[profileKey])
                        };
                        return updated;
                    });
                    return;
                }
            }

            // 3) Add to AI classification queue
            unknownFieldsForModel.push({
                index, label: f.label, placeholder: f.placeholder,
                type: f.type, surroundingText: f.surroundingText
            });
        });

        console.log(`fillInstructions:`, fillInstructions);
        console.log(`unknownFieldsForModel:`, unknownFieldsForModel);

        // 4) AI classification and memory saving
        if (unknownFieldsForModel.length > 0) {
            try {
                const modelResults = await classifyUnknownFieldsWithGemini(unknownFieldsForModel);

                console.log(`modelResults:`, modelResults);

                for (const result of modelResults) {
                    const originalField = fieldsToFill[result.index];
                    if (!originalField) continue;

                    // Save to memory
                    const fieldKey = makeFieldKey(originalField);
                    await saveFieldMemory(domain, fieldKey, result.semantic, result.confidence, 'ai');

                    // Use for autofill if confidence is high enough
                    if (result.confidence >= 0.6 && SEMANTIC_LABELS.includes(result.semantic)) {
                        const profileKey = semanticToProfileKey[result.semantic];
                        if (profileKey && userProfile[profileKey] && originalField.xpath) {
                            fillInstructions.push({
                                xpath: originalField.xpath,
                                value: String(userProfile[profileKey])
                            });
                            setFields((prev) => {
                                if (!prev) return prev;
                                const updated = [...prev];
                                updated[result.index] = {
                                    ...updated[result.index],
                                    filledByAI: true,
                                    filledValue: String(userProfile[profileKey])
                                };
                                return updated;
                            });
                        }
                    }
                }
            } catch (e) {
                console.error('AI classification failed:', e);
            }
        }

        await sendFillInstructions(fillInstructions);
    }

    useEffect(() => {
        // setFields([
        //     { label: "First Name", type: "text", xpath: "//input[@name='firstName']", placeholder: "Enter first name" },
        //     { label: "Last Name", type: "text", xpath: "//input[@name='lastName']", placeholder: "Enter last name" },
        //     { label: "Email Address", type: "email", xpath: "//input[@name='email']", placeholder: "your@email.com" },
        //     { label: "Phone Number", type: "tel", xpath: "//input[@name='phone']", placeholder: "(555) 123-4567" },
        //     { label: "Company", type: "text", xpath: "//input[@name='company']", placeholder: "Company name" },
        //     { label: "Job Title", type: "text", xpath: "//input[@name='jobTitle']", placeholder: "Your position" },
        //     { label: "Address", type: "text", xpath: "//input[@name='address']", placeholder: "Street address" },
        //     { label: "City", type: "text", xpath: "//input[@name='city']", placeholder: "City name" }
        // ]);

        // setUserProfile({ ...userProfile, firstName: "Omkar", lastName: "Shinde" } as any);
        // handleFetchFields();
        loadUserProfile();
    }, []);

    if (showProfileSetup) {
        return <ProfileSetup
            onProfileSaved={() => { setShowProfileSetup(false); loadUserProfile(); }}
            onCancel={userProfile ? () => setShowProfileSetup(false) : undefined}
        />;
    }

    if (showApiKeySetup) {
        return <ApiKeySetup
            onApiKeySaved={() => setShowApiKeySetup(false)}
            onSkip={() => setShowApiKeySetup(false)}
        />;
    }


    return (
        <div className="popup-container">
            <Header subtitle="Detected Fields" userProfile={userProfile || undefined} setShowProfileSetup={setShowProfileSetup} />

            <div className="popup-content">
                {/* {!fields && <div>Loading...</div>} */}
                {!fields && (
                    <div className="no-fields-info">
                        <p className='no-fields-text'>No fields detected yet.</p>
                        <p className='no-fields-text'>Click "Detect Fields" to scan the active tab.</p>
                    </div>
                )
                }

                {fields && (
                    <div className="fields-container">
                        {fields.map((f, i) => (
                            <div key={i} className="field-item">
                                <div className="label-info">
                                    <div><strong>Label:</strong> {f.label || '-'}</div>
                                    <div><strong>Type:</strong> {f.type || '-'}</div>
                                    <div><strong>Filled Value:</strong> {f.filledValue || '-'}</div>
                                </div>

                                {f.filledByAI &&
                                    <div className="ai-label">
                                        <svg className="ai-label-icon" width={12} height={12} viewBox="0 0 50 50">
                                            <path d="M22.462 11.035l2.88 7.097c1.204 2.968 3.558 5.322 6.526 6.526l7.097 2.88c1.312.533 1.312 2.391 0 2.923l-7.097 2.88c-2.968 1.204-5.322 3.558-6.526 6.526l-2.88 7.097c-.533 1.312-2.391 1.312-2.923 0l-2.88-7.097c-1.204-2.968-3.558-5.322-6.526-6.526l-7.097-2.88c-1.312-.533-1.312-2.391 0-2.923l7.097-2.88c2.968-1.204 5.322-3.558 6.526-6.526l2.88-7.097C20.071 9.723 21.929 9.723 22.462 11.035zM39.945 2.701l.842 2.428c.664 1.915 2.169 3.42 4.084 4.084l2.428.842c.896.311.896 1.578 0 1.889l-2.428.842c-1.915.664-3.42 2.169-4.084 4.084l-.842 2.428c-.311.896-1.578.896-1.889 0l-.842-2.428c-.664-1.915-2.169-3.42-4.084-4.084l-2.428-.842c-.896-.311-.896-1.578 0-1.889l2.428-.842c1.915-.664 3.42-2.169 4.084-4.084l.842-2.428C38.366 1.805 39.634 1.805 39.945 2.701z" />
                                        </svg>
                                        {/* <span
                                        className='ai-label-icon'
                                        style={{ fontSize: '12px' }}>✨</span> */}
                                        <div className="ai-label-text">AI</div>
                                    </div>
                                }
                            </div>
                        ))}
                    </div>
                )}

                <div className="loader-container">
                    <SyncLoader
                        color="#B9E1FF"
                        loading={loading}
                        margin={2}
                        size={8}
                        speedMultiplier={1}
                    />
                </div>


                <div className="actions-container">
                    <div className="button-container">
                        <button onClick={handleFetchFields}><span className='btn-text'>Detect Fields</span></button>
                        {fields && fields.length > 0 && (
                            <button onClick={autofillFromProfile} disabled={!userProfile}><span className='btn-text'>Autofill</span></button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}