import type { UserProfile } from "../services/storageService";

interface HeaderProps {
    subtitle?: string;
    userProfile?: UserProfile;
    setShowProfileSetup?: (show: boolean) => void;
}

export default function Header({ subtitle, userProfile, setShowProfileSetup }: HeaderProps,) {
    return (
        <>
            <h1 className='heading-text'>QuickFill AI</h1>
            {userProfile && (
                <div className="profile-info">
                    <p className='profile-info-text'>
                        <p className="profile-label">Profile</p>
                        <p className='profile-username'>{userProfile.firstName} {userProfile.lastName} 234fwef ewrwr we rw   err ewfsf sf d </p> </p>
                    <button onClick={() => setShowProfileSetup?.(true)} className="edit-button">
                        <i className="fa-solid fa-pen-to-square"></i>
                        <span>Edit</span>
                    </button>
                </div>
            )}
            {subtitle && <h2 className='sub-heading-text'>{subtitle}</h2>}
        </>
    );
}