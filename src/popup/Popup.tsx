import { useEffect, useState } from 'react';
import type { FieldForModel, Field } from '../types';
import { getUserProfile, type UserProfile } from '../services/storageService';
import ProfileSetup from '../components/ProfileSetup';
import { SEMANTIC_LABELS, semanticToProfileKey } from '../config/semanticMapping';
import { semanticKeyFromLabel } from '../utils/labelMatcher';
import { classifyUnknownFieldsWithGemini } from '../services/geminiService';
import { fetchFieldsFromActiveTab, sendFillInstructions } from '../services/chromeService';
import { SyncLoader } from 'react-spinners';
import './Popup.css';

export default function Popup() {
    const [fields, setFields] = useState<Field[] | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [showProfileSetup, setShowProfileSetup] = useState(false);
    const [loading, setLoading] = useState(false);

    async function loadUserProfile() {
        setLoading(true);
        console.log('Loading user profile...');
        const profile = await getUserProfile();
        console.log('Loaded profile:', profile);
        setUserProfile(profile);
        console.log('Loaded profile:', profile);
        if (!profile) setShowProfileSetup(true);
        setLoading(false);
    }

    async function handleFetchFields() {
        setLoading(true);
        const fetchedFields = await fetchFieldsFromActiveTab();
        setFields(fetchedFields);
        setLoading(false);
    }

    async function autofillFromProfile() {
        setLoading(true);
        if (!fields || !userProfile) return;

        // 1) Rule-based mapping
        const fillInstructions: { xpath: string; value: string }[] = [];
        const unknownFieldsForModel: FieldForModel[] = [];

        fields.forEach((f, index) => {
            if (!f.xpath) return;

            const semanticLabel = semanticKeyFromLabel(f.label);
            if (semanticLabel) {
                const profileKey = semanticToProfileKey[semanticLabel];
                if (profileKey && userProfile[profileKey]) {
                    fillInstructions.push({ xpath: f.xpath, value: String(userProfile[profileKey]) });
                    return;
                }
            }

            unknownFieldsForModel.push({
                index, label: f.label, placeholder: f.placeholder,
                type: f.type, surroundingText: f.surroundingText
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
                    if (profileKey && userProfile[profileKey]) {
                        const originalField = fields[r.index];
                        if (originalField?.xpath) {
                            fillInstructions.push({
                                xpath: originalField.xpath,
                                value: String(userProfile[profileKey])
                            });
                        }
                    }
                }
            });
        } catch (e) {
            console.error('AI classification failed:', e);
        }

        await sendFillInstructions(fillInstructions);
        setLoading(false);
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
        return <ProfileSetup onProfileSaved={() => { setShowProfileSetup(false); loadUserProfile(); }} />;
    }


    return (
        <div className="popup-container">
            <h1 className='heading-text'>QuickFill AI</h1>
            {userProfile && (
                <div className="profile-info">
                    <span className='profile-info-text'>Profile: <span className='profile-username'>{userProfile.firstName} {userProfile.lastName}</span> </span>
                    <button onClick={() => setShowProfileSetup(true)} className="edit-button">Edit</button>
                </div>
            )}
            <h2 className='sub-heading-text'>Detected Fields</h2>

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
                            <div><strong>Label:</strong> {f.label || '-'}</div>
                            <div><strong>Type:</strong> {f.type || '-'}</div>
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
                    <button onClick={autofillFromProfile} disabled={!userProfile}><span className='btn-text'>Autofill</span></button>
                </div>
            </div>
        </div>
    );
}