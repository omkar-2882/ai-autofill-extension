import { saveUserProfile, type UserProfile } from "../services/storageService";
import CustomDropdown from "./CustomDropdown";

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
        <h2 className="heading-text">QuickFill AI</h2>
        <div className="profileInfo">
          {/* <select name="profile-dropdown" id="profile-dropdown" className="profile-dropdown">
                        <option value="">Work</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                        <option value="">Personal</option>
                    </select> */}
          <CustomDropdown
            options={
              profiles?.map((profile, index) => {
                return {
                  value: profile.id || `profile-${index}`,
                  label: profile.firstName + " " + profile.lastName,
                };
              }) || []
            }
            placeholder="Select Profile"
            onChange={(value) => handleSelectProfile(value.value)}
            userProfile={userProfile}
          />
        </div>
      </div>
      {/* {userProfile && (
        <div className="profile-info">
          <p className="profile-info-text">
            <p className="profile-label">Profile</p>
            <p className="profile-username">
              {userProfile.firstName} {userProfile.lastName} 234fwef ewrwr we rw
              err ewfsf sf d{" "}
            </p>{" "}
          </p>
          <button
            onClick={() => setShowProfileSetup?.(true)}
            className="edit-button"
          >
            <i className="fa-solid fa-pen-to-square"></i>
            <span>Edit</span>
          </button>
        </div>
      )} */}
      {subtitle && <h2 className="sub-heading-text">{subtitle}</h2>}
    </>
  );
}
