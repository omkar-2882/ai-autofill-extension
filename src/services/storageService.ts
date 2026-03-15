export type UserProfile = {
    profileName: string;
    title: string;
    firstName: string;
    middleInitial: string;
    lastName: string;
    fullName: string;
    company: string;
    position: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    country: string;
    zip: string;
    homePhone: string;
    workPhone: string;
    cellPhone: string;
    fax: string;
    email: string;
    website: string;
    userId: string;
    password: string;
    creditCardType: string;
    creditCardNumber: string;
    cardCvv: string;
    cardUserName: string;
    cardExpiryMonth: string;
    cardExpiryYear: string;
    cardIssuingBank: string;
    cardCustomerServicePhone: string;
    sex: string;
    ssn: string;
    driverLicense: string;
    // income: string;
    age: string;
    dateOfBirthMonth: string;
    dateOfBirthDay: string;
    dateOfBirthYear: string;
    birthPlace: string;
    // Resume/Job related fields
    linkedinUrl: string;
    portfolioUrl: string;
    githubUrl: string;
    resumeUrl: string;
    currentSalary: string;
    expectedSalary: string;
    yearsExperience: string;
    noticePeriod: string;
    currentLocation: string;
    preferredLocation: string;
    customMessage: string;
    comments: string;
};

export async function saveUserProfile(profile: UserProfile): Promise<void> {
    await chrome.storage.local.set({ userProfile: profile });
}

export async function getUserProfile(): Promise<UserProfile & { id: string } | null> {
    const result = await chrome.storage.local.get(['userProfile']);
    return result.userProfile as UserProfile & { id: string } || null;
}

export async function saveApiKey(apiKey: string): Promise<void> {
    await chrome.storage.local.set({ geminiApiKey: apiKey });
}

export async function getApiKey(): Promise<string | null> {
    const result = await chrome.storage.local.get(['geminiApiKey']);
    return (result.geminiApiKey as string) || null;
}

export async function getAllProfiles(): Promise<(UserProfile & { id: string })[]> {
    const result = await chrome.storage.local.get(['allProfiles']);
    return Array.isArray(result.allProfiles) ? result.allProfiles : [];
}

export async function saveProfile(profile: UserProfile & { id: string }): Promise<void> {
    const profiles = await getAllProfiles();
    const existingIndex = profiles.findIndex(p => p.id === profile.id);
    
    if (existingIndex >= 0) {
        profiles[existingIndex] = profile;
    } else {
        profiles.push(profile);
    }
    
    await chrome.storage.local.set({ allProfiles: profiles });
}

export async function deleteProfile(profileId: string): Promise<void> {
    const profiles = await getAllProfiles();
    const filteredProfiles = profiles.filter(p => p.id !== profileId);
    await chrome.storage.local.set({ allProfiles: filteredProfiles });
}