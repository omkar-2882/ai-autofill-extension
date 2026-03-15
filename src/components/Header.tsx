import { saveUserProfile, type UserProfile } from "../services/storageService";
import CustomDropdown from "./CustomDropdown";
import ThunderIcon from "../assets/thunder-icon.svg?react";

interface HeaderProps {
  subtitle?: string;
  userProfile?: UserProfile & { id: string };
  profiles?: (UserProfile & { id: string })[] | [];
  setUserProfile?: (profile: (UserProfile & { id: string }) | null) => void;
  setShowProfileSetup?: (show: boolean) => void;
}

export default function Header({
  subtitle,
  userProfile,
  profiles,
  setUserProfile,
}: HeaderProps) {
  const handleSelectProfile = (profileId: string) => {
    const profile = profiles?.find((profile) => profile.id === profileId);
    console.log("SELECTED PROFILE: ", profile);
    saveUserProfile(profile as UserProfile);
    setUserProfile?.(profile || null);
  };

  return (
    <>
      <div className="heading-container">
        <h1 className="heading-text">
          <ThunderIcon className="heading-icon" />
          SwiftFill.AI
        </h1>
        <div className="profileInfo">
          <CustomDropdown
            options={
              profiles?.map((profile, index) => {
                return {
                  value: profile.id || `profile-${index}`,
                  label:
                    profile.profileName ||
                    `${profile.firstName} ${profile.lastName}`.trim(),
                };
              }) || []
            }
            placeholder="Select Profile"
            onChange={(value) => handleSelectProfile(value.value)}
            userProfile={userProfile}
          />
        </div>
      </div>

      {subtitle && <h2 className="sub-heading-text">{subtitle}</h2>}
    </>
  );
}
