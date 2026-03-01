export type Field = {
    name?: string;
    id?: string;
    label?: string;
    placeholder?: string;
    type?: string;
    xpath?: string;
    surroundingText?: string;
    filledByAI?: boolean;
    filledValue?: string;
};

export type SemanticLabel = 
    | 'title' | 'first_name' | 'middle_initial' | 'last_name' | 'full_name' 
    | 'company' | 'position' | 'address_line_1' | 'address_line_2'
    | 'city' | 'state' | 'country' | 'zip' 
    | 'home_phone' | 'work_phone' | 'cell_phone' | 'fax' | 'email' | 'website'
    | 'user_id' | 'password'
    | 'credit_card_type' | 'credit_card_number' | 'card_cvv' | 'card_user_name'
    | 'card_expiry_month' | 'card_expiry_year' | 'card_issuing_bank' | 'card_customer_service_phone'
    | 'sex' | 'ssn' | 'driver_license' | 'age'
    | 'date_of_birth_month' | 'date_of_birth_day' | 'date_of_birth_year' | 'birth_place'
    | 'linkedin_url' | 'portfolio_url' | 'github_url' | 'resume_url' | 'current_salary' | 'expected_salary'
    | 'years_experience' | 'notice_period' | 'current_location' | 'preferred_location'
    | 'custom_message' | 'comments' | 'other';

export type FieldForModel = {
    index: number;
    label: string | undefined;
    placeholder: string | undefined;
    type: string | undefined;
    surroundingText: string | undefined;
};

export type ModelResult = {
    index: number;
    semantic: SemanticLabel;
    confidence: number;
};

// Per-site learning types
export type FieldMemoryEntry = {
    semantic: SemanticLabel;
    confidence: number;
    source: 'ai' | 'rule' | 'user';
    updatedAt: number;
};

export type SiteMemory = {
    [fieldKey: string]: FieldMemoryEntry;
};

export type MemoryStore = {
    [domain: string]: SiteMemory;
};