import type { SemanticLabel } from '../types';

export function semanticKeyFromLabel(label: string | undefined): SemanticLabel | undefined {
    if (!label) return;

    const l = label.toLowerCase().replace(/\s+/g, ' ').trim(); // Clean whitespace

    if (l.includes('first name')) return 'first_name';
    if (l === 'title') return 'title';
    if (l.includes('middle name') || l.includes('middle initial')) return 'middle_initial';
    if (l.includes('last name')) return 'last_name';
    if (l === 'full name') return 'full_name';
    if (l === 'company') return 'company';
    if (l === 'position' || l.includes('job title') || l.includes('search job title')) return 'position';
    
    // Handle address fields more specifically
    if (l.includes('street address city')) return 'address_line_1'; // For the mixed label
    if (l === 'street address' || l.includes('address line 1')) return 'address_line_1';
    if (l.includes('address line 2')) return 'address_line_2';
    if (l === 'city') return 'city';
    
    if (l.includes('state')) return 'state';
    if (l === 'country') return 'country';
    if (l === 'zip') return 'zip';
    if (l === 'home phone') return 'home_phone';
    if (l === 'work telephone') return 'work_phone';
    if (l === 'cell phone' || l === 'phone number' || l.includes('phone')) return 'cell_phone';
    if (l === 'fax') return 'fax';
    if (l === 'e-mail' || l === 'email') return 'email';
    if (l === 'web site') return 'website';
    if (l === 'user id') return 'user_id';
    if (l === 'password') return 'password';
    if (l.includes('credit card type')) return 'credit_card_type';
    if (l.includes('credit card number')) return 'credit_card_number';
    if (l.includes('card expiration date')) return 'card_expiry_month';
    if (l.includes('verification code')) return 'card_cvv';
    if (l.includes('card user name')) return 'card_user_name';
    if (l.includes('issuing bank')) return 'card_issuing_bank';
    if (l.includes('customer service phone')) return 'card_customer_service_phone';
    if (l === 'sex') return 'sex';
    if (l.includes('social security')) return 'ssn';
    if (l.includes('driver license')) return 'driver_license';
    if (l === "income" || (l.includes('current') && l.includes('salary'))) return 'current_salary';
    if (l.includes('expected') && l.includes('salary')) return 'expected_salary';
    if (l === 'age') return 'age';
    if (l.includes('date of birth - month') || (l.includes('date of birth') && l.includes('month'))) return 'date_of_birth_month';
    if (l.includes('date of birth - day') || (l.includes('date of birth') && l.includes('day'))) return 'date_of_birth_day';
    if (l.includes('date of birth - year') || (l.includes('date of birth') && l.includes('year'))) return 'date_of_birth_year';
    if (l.includes('date of birth')) return 'date_of_birth_month';
    if (l.includes('birth place')) return 'birth_place';
    if (l.includes('custom message')) return 'custom_message';
    if (l.includes('comments')) return 'comments';

    return;
}