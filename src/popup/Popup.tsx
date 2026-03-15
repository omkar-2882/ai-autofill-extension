import { useEffect, useState } from "react";
import type { FieldForModel, Field } from "../types";
import {
  getUserProfile,
  getApiKey,
  getAllProfiles,
  deleteProfile,
  type UserProfile,
} from "../services/storageService";
import ProfileSetup from "../components/ProfileSetup";
import ApiKeySetup from "../components/ApiKeySetup";
import Header from "../components/Header";
import {
  SEMANTIC_LABELS,
  semanticToProfileKey,
} from "../config/semanticMapping";
import { semanticKeyFromLabel } from "../utils/labelMatcher";
import { classifyUnknownFieldsWithGemini } from "../services/geminiService";
import {
  fetchFieldsFromActiveTab,
  sendFillInstructions,
} from "../services/chromeService";
import {
  getCurrentDomain,
  getSiteMemory,
  makeFieldKey,
  saveFieldMemory,
  shouldUseMemory,
} from "../services/memoryService";
import { SyncLoader } from "react-spinners";
import "./Popup.css";
import AiIcon from "../assets/ai-tag.svg?react";
import EditIcon from "../assets/edit-icon.svg?react";
import DeleteIcon from "../assets/delete-icon.svg?react";
import SearchIcon from "../assets/search-icon.svg?react";
import ProfilesIcon from "../assets/profiles-icon.svg?react";

export default function Popup() {
  const [fields, setFields] = useState<Field[] | null>(null);
  const [userProfile, setUserProfile] = useState<
    (UserProfile & { id: string }) | null
  >(null);
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [showApiKeySetup, setShowApiKeySetup] = useState(false);
  const [activeTab, setActiveTab] = useState<"detectFields" | "profiles">(
    "detectFields",
  );
  const [profiles, setProfiles] = useState<(UserProfile & { id: string })[]>(
    [],
  );
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null); // TODO: Use for editing specific profiles
  const [loading, setLoading] = useState(false);

  async function loadProfiles() {
    const allProfiles = await getAllProfiles();
    console.log("Loaded profiles:", allProfiles);
    setProfiles(allProfiles);
  }

  async function handleDeleteProfile(profileId: string) {
    await deleteProfile(profileId);
    await loadProfiles();
  }

  function handleAddNewProfile() {
    setEditingProfileId(null);
    setShowProfileSetup(true);
  }

  function handleEditProfile(profileId: string) {
    setEditingProfileId(profileId);
    setShowProfileSetup(true);
  }

  async function loadUserProfile() {
    setLoading(true);
    console.log("Loading user profile...");
    const profile = await getUserProfile();
    console.log("Loaded profile:", profile);
    setUserProfile(profile);

    if (!profile) {
      setShowProfileSetup(true);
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
          fillInstructions.push({
            xpath: f.xpath,
            value: String(userProfile[profileKey]),
          });
          setFields((prev) => {
            if (!prev) return prev;
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              filledByAI: false,
              filledValue: String(userProfile[profileKey]),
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
          fillInstructions.push({
            xpath: f.xpath,
            value: String(userProfile[profileKey]),
          });
          console.log(`🧠 Used memory: ${f.label} -> ${memoryEntry.semantic}`);
          setFields((prev) => {
            if (!prev) return prev;
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              filledByAI: false,
              filledValue: String(userProfile[profileKey]),
            };
            return updated;
          });
          return;
        }
      }

      // 3) Add to AI classification queue
      unknownFieldsForModel.push({
        index,
        label: f.label,
        placeholder: f.placeholder,
        type: f.type,
        surroundingText: f.surroundingText,
      });
    });

    console.log(`fillInstructions:`, fillInstructions);
    console.log(`unknownFieldsForModel:`, unknownFieldsForModel);

    // 4) AI classification and memory saving
    if (unknownFieldsForModel.length > 0) {
      try {
        const modelResults = await classifyUnknownFieldsWithGemini(
          unknownFieldsForModel,
        );

        console.log(`modelResults:`, modelResults);

        for (const result of modelResults) {
          const originalField = fieldsToFill[result.index];
          if (!originalField) continue;

          // Save to memory
          const fieldKey = makeFieldKey(originalField);
          await saveFieldMemory(
            domain,
            fieldKey,
            result.semantic,
            result.confidence,
            "ai",
          );

          // Use for autofill if confidence is high enough
          if (
            result.confidence >= 0.6 &&
            SEMANTIC_LABELS.includes(result.semantic)
          ) {
            const profileKey = semanticToProfileKey[result.semantic];
            if (profileKey && userProfile[profileKey] && originalField.xpath) {
              fillInstructions.push({
                xpath: originalField.xpath,
                value: String(userProfile[profileKey]),
              });
              setFields((prev) => {
                if (!prev) return prev;
                const updated = [...prev];
                updated[result.index] = {
                  ...updated[result.index],
                  filledByAI: true,
                  filledValue: String(userProfile[profileKey]),
                };
                return updated;
              });
            }
          }
        }
      } catch (e) {
        console.error("AI classification failed:", e);
      }
    }

    await sendFillInstructions(fillInstructions);
  }

  useEffect(() => {
    // setFields([
    //   {
    //     label: "First Name",
    //     type: "text",
    //     xpath: "//input[@name='firstName']",
    //     placeholder: "Enter first name",
    //   },
    //   {
    //     label: "Last Name",
    //     type: "text",
    //     xpath: "//input[@name='lastName']",
    //     placeholder: "Enter last name",
    //   },
    //   {
    //     label: "Email Address",
    //     type: "email",
    //     xpath: "//input[@name='email']",
    //     placeholder: "your@email.com",
    //   },
    //   {
    //     label: "Phone Number",
    //     type: "tel",
    //     xpath: "//input[@name='phone']",
    //     placeholder: "(555) 123-4567",
    //   },
    //   {
    //     label: "Company",
    //     type: "text",
    //     xpath: "//input[@name='company']",
    //     placeholder: "Company name",
    //   },
    //   {
    //     label: "Job Title",
    //     type: "text",
    //     xpath: "//input[@name='jobTitle']",
    //     placeholder: "Your position",
    //   },
    //   {
    //     label: "Address",
    //     type: "text",
    //     xpath: "//input[@name='address']",
    //     placeholder: "Street address",
    //   },
    //   {
    //     label: "City",
    //     type: "text",
    //     xpath: "//input[@name='city']",
    //     placeholder: "City name",
    //   },
    // ]);

    // setUserProfile({
    //   ...userProfile,
    //   firstName: "Omkar",
    //   lastName: "Shinde",
    // } as any);
    // let prf = [
    //   {
    //     ...userProfile,
    //     firstName: "Soham",
    //     lastName: "Shinde",
    //     email: "soham@example.com",
    //   },
    //   {
    //     ...userProfile,
    //     firstName: "Karan",
    //     lastName: "Gawde",
    //     email: "karan@example.com",
    //   },
    // ];
    // setProfiles(prf as any);

    // handleFetchFields();
    loadUserProfile();
    loadProfiles();

    // Check if API key exists
    getApiKey().then((key) => {
      if (!key) {
        setShowApiKeySetup(true);
      }
    });
  }, []);

  function renderContent() {
    if (showProfileSetup) {
      const editingProfile = editingProfileId
        ? profiles.find((p) => p.id === editingProfileId)
        : undefined;
      return (
        <>
          <Header
            subtitle={editingProfile ? "Edit Profile" : "Setup Your Profile"}
            userProfile={userProfile || undefined}
            profiles={profiles}
            setUserProfile={setUserProfile}
            setShowProfileSetup={setShowProfileSetup}
          />
          <div className="popup-content">
            <ProfileSetup
              onProfileSaved={() => {
                setShowProfileSetup(false);
                setEditingProfileId(null);
                setActiveTab("profiles");
                loadUserProfile();
                loadProfiles();
              }}
              onCancel={() => {
                setShowProfileSetup(false);
                setEditingProfileId(null);
              }}
              editingProfile={editingProfile}
            />
          </div>
        </>
      );
    }

    if (showApiKeySetup) {
      return (
        <>
          <Header
            subtitle="Setup Gemini API Key"
            profiles={profiles}
            setUserProfile={setUserProfile}
          />
          <div className="popup-content">
            <ApiKeySetup
              onApiKeySaved={() => setShowApiKeySetup(false)}
              onSkip={() => setShowApiKeySetup(false)}
            />
          </div>
        </>
      );
    }

    if (activeTab === "detectFields") {
      return (
        <>
          <Header
            subtitle="Detected Fields"
            userProfile={userProfile || undefined}
            profiles={profiles}
            setUserProfile={setUserProfile}
            setShowProfileSetup={setShowProfileSetup}
          />
          <div className="popup-content">
            {!fields && (
              <div className="no-fields-info">
                <p className="no-fields-text">No fields detected yet.</p>
                <p className="no-fields-text">
                  Click "Detect Fields" to scan the active tab.
                </p>
              </div>
            )}

            {fields && (
              <div className="fields-container">
                {fields.map((f, i) => (
                  <div key={i} className="field-item">
                    <div className="label-info">
                      <div>
                        <strong>Label:</strong> {f.label || "-"}
                      </div>
                      <div>
                        <strong>Type:</strong> {f.type || "-"}
                      </div>
                      <div>
                        <strong>Filled Value:</strong> {f.filledValue || "-"}
                      </div>
                    </div>

                    {f.filledByAI && (
                      <div className="ai-label">
                        <AiIcon
                          className="ai-label-icon"
                          width={12}
                          height={12}
                        />
                        <div className="ai-label-text">AI</div>
                      </div>
                    )}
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
                <button onClick={handleFetchFields}>
                  <span className="btn-text">Detect Fields</span>
                </button>
                {fields && fields.length > 0 && (
                  <button onClick={autofillFromProfile} disabled={!userProfile}>
                    <span className="btn-text">Autofill</span>
                  </button>
                )}
                <button
                  onClick={() => setShowApiKeySetup(true)}
                  className="btn-text"
                >
                  Edit API Key
                </button>
              </div>
            </div>
          </div>
        </>
      );
    }

    if (activeTab === "profiles") {
      return (
        <>
          <Header
            subtitle="Profiles"
            userProfile={userProfile || undefined}
            profiles={profiles}
            setUserProfile={setUserProfile}
            setShowProfileSetup={setShowProfileSetup}
          />
          <div className="popup-content">
            <div className="profiles-header">
              <button onClick={handleAddNewProfile} className="add-profile-btn">
                + Add New
              </button>
            </div>

            {profiles.length === 0 ? (
              <div className="no-fields-info">
                <p className="no-fields-text">No profiles saved yet.</p>
                <p className="no-fields-text">
                  Click "+ Add New" to create your first profile.
                </p>
              </div>
            ) : (
              <div className="fields-container">
                {profiles.map((profile) => (
                  <div key={profile.id} className="profile-card">
                    <div className="profile-card-header">
                      <div className="profile-name">
                        {profile.firstName} {profile.lastName}
                      </div>
                      <div className="profile-actions">
                        <EditIcon
                          onClick={() => handleEditProfile(profile.id)}
                          className="edit-btn"
                        />
                        <DeleteIcon
                          onClick={() => handleDeleteProfile(profile.id)}
                          className="delete-btn"
                        />
                      </div>
                    </div>
                    <div className="profile-email">{profile.email}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      );
    }
  }

  return (
    <div className="popup-container">
      {renderContent()}

      <div className="popup-footer">
        <div
          className={`tab ${activeTab === "detectFields" ? "active" : ""} detectFields-tab`}
          onClick={() => setActiveTab("detectFields")}
        >
          <SearchIcon className="search-icon tab-icon" />
          <span>Detect Fields</span>
        </div>
        <div
          className={`tab ${activeTab === "profiles" ? "active" : ""} profiles-tab`}
          onClick={() => {
            setActiveTab("profiles");
            loadProfiles();
          }}
        >
          <ProfilesIcon className="profiles-icon tab-icon" />
          <span>Profiles</span>
        </div>
      </div>
    </div>
  );
}
