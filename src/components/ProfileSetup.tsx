import { useState, useEffect } from "react";
import {
  saveUserProfile,
  saveProfile,
  type UserProfile,
  getAllProfiles,
  getUserProfile,
} from "../services/storageService";
import "./ProfileSetup.css";

interface ProfileSetupProps {
  onProfileSaved: () => void;
  onCancel?: () => void;
  editingProfile?: UserProfile & { id: string };
}

export default function ProfileSetup({
  onProfileSaved,
  onCancel,
  editingProfile,
}: ProfileSetupProps) {
  const [profile, setProfile] = useState<UserProfile>({
    profileName: "",
    title: "",
    firstName: "",
    middleInitial: "",
    lastName: "",
    fullName: "",
    company: "",
    position: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    zip: "",
    homePhone: "",
    workPhone: "",
    cellPhone: "",
    fax: "",
    email: "",
    website: "",
    userId: "",
    password: "",
    creditCardType: "",
    creditCardNumber: "",
    cardCvv: "",
    cardUserName: "",
    cardExpiryMonth: "",
    cardExpiryYear: "",
    cardIssuingBank: "",
    cardCustomerServicePhone: "",
    sex: "",
    ssn: "",
    driverLicense: "",
    age: "",
    dateOfBirthMonth: "",
    dateOfBirthDay: "",
    dateOfBirthYear: "",
    birthPlace: "",
    linkedinUrl: "",
    portfolioUrl: "",
    githubUrl: "",
    resumeUrl: "",
    currentSalary: "",
    expectedSalary: "",
    yearsExperience: "",
    noticePeriod: "",
    currentLocation: "",
    preferredLocation: "",
    customMessage: "",
    comments: "",
  });

  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (editingProfile) {
      setProfile(editingProfile);
    } else {
      getUserProfile().then((savedProfile) => {
        if (savedProfile) setProfile(savedProfile);
      });
    }
  }, [editingProfile]);

  const handleSave = async () => {
    if (editingProfile) {
      // Save to multi-profile storage
      await saveProfile({ ...profile, id: editingProfile.id });
      await saveUserProfile(profile);
    } else {
      // Generate new ID and save to multi-profile storage
      const newProfile = { ...profile, id: Date.now().toString() };
      await saveProfile(newProfile);
      // Also save as main profile if it's the first one
      await saveUserProfile(profile);
    }
    onProfileSaved();
  };

  const updateField = (field: keyof UserProfile, value: string) => {
    if (field === "profileName") {
      getAllProfiles().then((profiles) => {
        const nameExists = profiles.some(
          (p) => p.profileName === value && p.id !== editingProfile?.id,
        );
        if (nameExists) {
          setErrorMessage("A profile with this name already exists.");
        } else {
          setErrorMessage("");
        }
      });
    }
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <>
      <div className="fields-container">
        <div className="field-group">
          <label>Profile Name:</label>
          <input
            value={profile.profileName}
            onChange={(e) => updateField("profileName", e.target.value)}
          />
          <div className="error-message">
            <span>{errorMessage}</span>
          </div>
        </div>

        <div className="field-group">
          <label>Title:</label>
          <input
            value={profile.title}
            onChange={(e) => updateField("title", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>First Name:</label>
          <input
            value={profile.firstName}
            onChange={(e) => updateField("firstName", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Middle Initial:</label>
          <input
            value={profile.middleInitial}
            onChange={(e) => updateField("middleInitial", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Last Name:</label>
          <input
            value={profile.lastName}
            onChange={(e) => updateField("lastName", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Full Name:</label>
          <input
            value={profile.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Company:</label>
          <input
            value={profile.company}
            onChange={(e) => updateField("company", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Position:</label>
          <input
            value={profile.position}
            onChange={(e) => updateField("position", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Address Line 1:</label>
          <input
            value={profile.addressLine1}
            onChange={(e) => updateField("addressLine1", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Address Line 2:</label>
          <input
            value={profile.addressLine2}
            onChange={(e) => updateField("addressLine2", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>City:</label>
          <input
            value={profile.city}
            onChange={(e) => updateField("city", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>State:</label>
          <input
            value={profile.state}
            onChange={(e) => updateField("state", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Country:</label>
          <input
            value={profile.country}
            onChange={(e) => updateField("country", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>ZIP Code:</label>
          <input
            value={profile.zip}
            onChange={(e) => updateField("zip", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Phone:</label>
          <input
            value={profile.cellPhone}
            onChange={(e) => updateField("cellPhone", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Home Phone:</label>
          <input
            value={profile.homePhone}
            onChange={(e) => updateField("homePhone", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Work Phone:</label>
          <input
            value={profile.workPhone}
            onChange={(e) => updateField("workPhone", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Fax:</label>
          <input
            value={profile.fax}
            onChange={(e) => updateField("fax", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Email:</label>
          <input
            value={profile.email}
            onChange={(e) => updateField("email", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Website:</label>
          <input
            value={profile.website}
            onChange={(e) => updateField("website", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Credit Card Type:</label>
          <input
            value={profile.creditCardType}
            onChange={(e) => updateField("creditCardType", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Credit Card Number:</label>
          <input
            value={profile.creditCardNumber}
            onChange={(e) => updateField("creditCardNumber", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card CVV:</label>
          <input
            value={profile.cardCvv}
            onChange={(e) => updateField("cardCvv", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card User Name:</label>
          <input
            value={profile.cardUserName}
            onChange={(e) => updateField("cardUserName", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card Expiry Month:</label>
          <input
            value={profile.cardExpiryMonth}
            onChange={(e) => updateField("cardExpiryMonth", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card Expiry Year:</label>
          <input
            value={profile.cardExpiryYear}
            onChange={(e) => updateField("cardExpiryYear", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card Issuing Bank:</label>
          <input
            value={profile.cardIssuingBank}
            onChange={(e) => updateField("cardIssuingBank", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Card Customer Service Phone:</label>
          <input
            value={profile.cardCustomerServicePhone}
            onChange={(e) =>
              updateField("cardCustomerServicePhone", e.target.value)
            }
          />
        </div>

        <div className="field-group">
          <label>Sex:</label>
          <input
            value={profile.sex}
            onChange={(e) => updateField("sex", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>SSN:</label>
          <input
            value={profile.ssn}
            onChange={(e) => updateField("ssn", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Driver License:</label>
          <input
            value={profile.driverLicense}
            onChange={(e) => updateField("driverLicense", e.target.value)}
          />
        </div>

        {/* <div className="field-group">
                    <label>Income:</label>
                    <input value={profile.income} onChange={e => updateField('income', e.target.value)} />
                </div> */}

        <div className="field-group">
          <label>Age:</label>
          <input
            value={profile.age}
            onChange={(e) => updateField("age", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Date of Birth Month:</label>
          <input
            value={profile.dateOfBirthMonth}
            onChange={(e) => updateField("dateOfBirthMonth", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Date of Birth Day:</label>
          <input
            value={profile.dateOfBirthDay}
            onChange={(e) => updateField("dateOfBirthDay", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Date of Birth Year:</label>
          <input
            value={profile.dateOfBirthYear}
            onChange={(e) => updateField("dateOfBirthYear", e.target.value)}
          />
        </div>

        <div className="field-group">
          <label>Birth Place:</label>
          <input
            value={profile.birthPlace}
            onChange={(e) => updateField("birthPlace", e.target.value)}
          />
        </div>

        {/* Resume/Job Related Fields */}
        <div className="field-group">
          <label>LinkedIn URL:</label>
          <input
            value={profile.linkedinUrl}
            onChange={(e) => updateField("linkedinUrl", e.target.value)}
            placeholder="https://linkedin.com/in/yourprofile"
          />
        </div>

        <div className="field-group">
          <label>Portfolio URL:</label>
          <input
            value={profile.portfolioUrl}
            onChange={(e) => updateField("portfolioUrl", e.target.value)}
            placeholder="https://yourportfolio.com"
          />
        </div>

        <div className="field-group">
          <label>GitHub URL:</label>
          <input
            value={profile.githubUrl}
            onChange={(e) => updateField("githubUrl", e.target.value)}
            placeholder="https://github.com/yourusername"
          />
        </div>

        <div className="field-group">
          <label>Resume URL:</label>
          <input
            value={profile.resumeUrl}
            onChange={(e) => updateField("resumeUrl", e.target.value)}
            placeholder="https://drive.google.com/your-resume"
          />
        </div>

        <div className="field-group">
          <label>Current Salary:</label>
          <input
            value={profile.currentSalary}
            onChange={(e) => updateField("currentSalary", e.target.value)}
            placeholder="e.g., 50000"
          />
        </div>

        <div className="field-group">
          <label>Expected Salary:</label>
          <input
            value={profile.expectedSalary}
            onChange={(e) => updateField("expectedSalary", e.target.value)}
            placeholder="e.g., 60000"
          />
        </div>

        <div className="field-group">
          <label>Years of Experience:</label>
          <input
            value={profile.yearsExperience}
            onChange={(e) => updateField("yearsExperience", e.target.value)}
            placeholder="e.g., 3"
          />
        </div>

        <div className="field-group">
          <label>Notice Period (days):</label>
          <input
            value={profile.noticePeriod}
            onChange={(e) => updateField("noticePeriod", e.target.value)}
            placeholder="e.g., 30"
          />
        </div>

        <div className="field-group">
          <label>Current Location:</label>
          <input
            value={profile.currentLocation}
            onChange={(e) => updateField("currentLocation", e.target.value)}
            placeholder="e.g., New York, NY"
          />
        </div>

        <div className="field-group">
          <label>Preferred Location:</label>
          <input
            value={profile.preferredLocation}
            onChange={(e) => updateField("preferredLocation", e.target.value)}
            placeholder="e.g., San Francisco, CA"
          />
        </div>

        {/* <div className="field-group">
                    <label>Custom Message:</label>
                    <input value={profile.customMessage} onChange={e => updateField('customMessage', e.target.value)} />
                </div>

                <div className="field-group">
                    <label>Comments:</label>
                    <textarea value={profile.comments} onChange={e => updateField('comments', e.target.value)} />
                </div> 
            */}
      </div>
      <div className="save-button">
        <button onClick={handleSave}>
          <span className="btn-text">Save Profile</span>
        </button>
        {onCancel && (
          <button onClick={onCancel} className="cancel-button">
            <span className="btn-text">Cancel</span>
          </button>
        )}
      </div>
    </>
  );
}
