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
                    <span className='profile-info-text'>Profile: <span className='profile-username'>{userProfile.firstName} {userProfile.lastName}</span> </span>
                    <button onClick={() => setShowProfileSetup?.(true)} className="edit-button">Edit</button>
                </div>
            )}
            {subtitle && <h2 className='sub-heading-text'>{subtitle}</h2>}
        </>
    );
}