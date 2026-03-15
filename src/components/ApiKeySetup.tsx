import { useEffect, useState } from "react";
import { getApiKey, saveApiKey } from "../services/storageService";
import { GoogleGenAI } from "@google/genai";

interface ApiKeySetupProps {
  onApiKeySaved: () => void;
  onSkip: () => void;
}

export default function ApiKeySetup({
  onApiKeySaved,
  onSkip,
}: ApiKeySetupProps) {
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [apiKeyExist, setApiKeyExist] = useState(false);

  async function validateApiKey(
    key: string,
  ): Promise<{ isValid: boolean; error?: string }> {
    try {
      const ai = new GoogleGenAI({ apiKey: key });
      await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "Test",
      });
      return { isValid: true };
    } catch (e: any) {
      const errorMessage = e?.message || "";

      // Check if it's a quota/rate limit error (key is valid but quota exceeded)
      if (
        errorMessage.includes("quota") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("RATE_LIMIT_EXCEEDED") ||
        errorMessage.includes("RESOURCE_EXHAUSTED")
      ) {
        return { isValid: true }; // Key is valid, just quota issue
      }

      // Check for authentication errors (invalid key)
      if (
        errorMessage.includes("API key") ||
        errorMessage.includes("authentication") ||
        errorMessage.includes("UNAUTHENTICATED") ||
        errorMessage.includes("invalid")
      ) {
        return {
          isValid: false,
          error: "Invalid API key. Please check your key and try again.",
        };
      }

      // For other errors, assume key is valid but there's a temporary issue
      return { isValid: true };
    }
  }

  async function handleSave() {
    if (!apiKey.trim()) return;

    setSaving(true);
    setError("");

    const validation = await validateApiKey(apiKey.trim());
    if (!validation.isValid) {
      setError(validation.error || "Invalid API key");
      setSaving(false);
      return;
    }

    await saveApiKey(apiKey.trim());
    setSaving(false);
    onApiKeySaved();
  }

  useEffect(() => {
    getApiKey()
      .then((key) => {
        if (key) {
          setApiKey(key);
          setApiKeyExist(true);
        } else {
          console.log("No API key found");
          setApiKeyExist(false);
        }
      })
      .catch(() => {
        console.log("Error retrieving API key");
        setApiKeyExist(false);
      });
  }, []);

  return (
    <div className="api-key-setup">
      <p>
        To enable AI-powered field classification, provide your Google Gemini
        API key:
      </p>

      <div className="input-group">
        <label htmlFor="apiKey">Gemini API Key (Optional)</label>
        <input
          id="apiKey"
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="AIza..."
          className="api-key-input"
        />
        {error && <div className="error-message">{error}</div>}
      </div>

      <div className="api-key-info">
        <p>
          • Get your free API key from{" "}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google AI Studio
          </a>
        </p>
        <p>• Your key is stored locally in your browser</p>
        <p>• Without API key, only rule-based field detection will work</p>
      </div>

      <div className="button-group">
        <button onClick={handleSave} disabled={saving || !apiKey.trim()}>
          {saving ? "Validating..." : "Save API Key"}
        </button>
        {!apiKeyExist ? (
          <button onClick={onSkip} className="skip-button">
            Skip (Use Rules Only)
          </button>
        ) : (
          <button onClick={onSkip} className="skip-button">
            Cancel (Keep Existing Key)
          </button>
        )}
        {/* <button onClick={onSkip} className="skip-button">
          Skip (Use Rules Only)
        </button>
        <button onClick={onSkip} className="skip-button">
          Cancel
        </button> */}
      </div>
    </div>
  );
}
