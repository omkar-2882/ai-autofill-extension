// content.ts
type Field = {
    name?: string;
    id?: string;
    label?: string;
    placeholder?: string;
    type?: string;
    xpath?: string;
    surroundingText?: string;
};

function getElementByXPath(path: string) {
    try {
        const result = document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        return result.singleNodeValue as HTMLElement | null;
    } catch {
        return null;
    }
}

function xpathForElement(el: Element) {
    // small helper to identify element in DOM
    if (!(el instanceof Element)) return '';
    const parts: string[] = [];
    while (el && el.nodeType === Node.ELEMENT_NODE) {
        let nb = 0;
        let idx = 0;
        const tagName = el.nodeName.toLowerCase();
        let sib = el.previousSibling;
        while (sib) {
            if (sib.nodeType === Node.ELEMENT_NODE && (sib as Element).nodeName.toLowerCase() === tagName) nb++;
            sib = sib.previousSibling;
        }
        idx = nb + 1;
        parts.unshift(`${tagName}[${idx}]`);
        el = el.parentElement!;
    }
    return '/' + parts.join('/');
}

function cleanLabelText(text: string): string {
    if (!text) return '';

    // Filter out accessibility messages and noise
    const accessibilityPatterns = [
        /\d+\s+results?\s+are\s+available/i,
        /use\s+up\s+and\s+down\s+arrow\s+keys/i,
        /to\s+navigate/i,
        /loading/i,
        /type\s+your\s+response/i,
        /enter\s+text/i,
        /select\s+option/i,
        /choose\s+from/i,
        /^\s*-\s*$/,
        /^\s*\*\s*$/,
        /^\s*-none-\s*$/i,
        /^\s*select\s*$/i,
        /^\s*choose\s*$/i,
        /^\s*\(\+\d+\)\s*$/
    ];

    // Return empty if text matches accessibility patterns
    for (const pattern of accessibilityPatterns) {
        if (pattern.test(text)) return '';
    }

    const cleaned = text
        .replace(/\s+/g, ' ')  // normalize whitespace
        .trim()
        .replace(/[✱*]+$/, '')  // remove asterisks at end
        .replace(/[✱*]+\s*$/, '')  // remove asterisks with spaces at end
        .split(/\s+(No location found|Loading|Type your response|Enter|Select)/)[0]  // split at common noise
        .trim();

    // Don't filter out "none" if it's part of a longer meaningful label
    if (cleaned.toLowerCase() === 'none' && text.toLowerCase().includes('job')) {
        return text.trim();
    }

    return cleaned;
}

function getDateComponentType(select: HTMLSelectElement): string {
    const firstOption = select.options[1]?.text || select.options[0]?.text || '';
    const secondOption = select.options[2]?.text || '';
    const name = select.name?.toLowerCase() || '';
    
    // Check option content patterns
    if (firstOption.match(/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|month/i)) return 'Month';
    if (firstOption.match(/^\d{4}$/) || firstOption.match(/year/i) || name.includes('year') || name.includes('yy')) return 'Year';
    
    // Check for numeric months (1-12 range)
    const firstNum = parseInt(firstOption);
    const secondNum = parseInt(secondOption);
    if (!isNaN(firstNum) && firstNum >= 1 && firstNum <= 12 && 
        (!isNaN(secondNum) && secondNum >= 1 && secondNum <= 12) && select.options.length <= 13) {
        return 'Month';
    }
    
    if (firstOption.match(/^\d{1,2}$/) || firstOption.match(/day/i) || name.includes('day') || name.includes('dd')) return 'Day';
    
    return '';
}

function getLabelForInput(
    input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): string {
    // 1) Standard label associations (most reliable)
    const id = input.id;
    if (id) {
        const elementsWithSameId = document.querySelectorAll(`#${id}`);
        if (elementsWithSameId.length === 1) {
            const lab = document.querySelector(`label[for="${id}"]`);
            if (lab && lab.textContent) {
                const cleaned = cleanLabelText(lab.textContent);
                if (cleaned && cleaned.length > 2) return cleaned;
            }
        }
    }

    // 2) Native label association
    const anyInput = input as any;
    if ('labels' in anyInput && anyInput.labels && anyInput.labels.length > 0) {
        const texts = Array.from(anyInput.labels as NodeListOf<HTMLLabelElement>)
            .map((l: HTMLLabelElement) => cleanLabelText(l.textContent || ''))
            .filter(t => t && t.length > 2);
        if (texts.length) return texts.join(' ');
    }

    // 3) Parent label wrapper - but extract only the label part
    const parentLabel = input.closest('label');
    if (parentLabel && parentLabel.textContent) {
        // First try to find a specific label element within the parent
        const specificLabel = parentLabel.querySelector('.application-label, .label, [class*="label"]');
        if (specificLabel && specificLabel.textContent) {
            const cleaned = cleanLabelText(specificLabel.textContent);
            if (cleaned && cleaned.length > 2 && cleaned.length < 100) {
                return cleaned;
            }
        }

        // Fallback to full parent text, but clean it up
        const cleaned = cleanLabelText(parentLabel.textContent);
        if (cleaned && cleaned.length > 2 && cleaned.length < 100) {
            return cleaned;
        }
    }

    // 4) aria-label or aria-labelledby
    const ariaLabel = cleanLabelText(input.getAttribute('aria-label') || '');
    if (ariaLabel) return ariaLabel;

    const ariaLabelledBy = input.getAttribute('aria-labelledby');
    if (ariaLabelledBy) {
        const labEl = document.getElementById(ariaLabelledBy);
        if (labEl && labEl.textContent) {
            const cleaned = cleanLabelText(labEl.textContent);
            if (cleaned) return cleaned;
        }
    }

    // 5) Generic container-based search (works for most forms)
    const container = input.closest('li, div, fieldset, .form-group, .field, .question, tr');
    if (container) {
        // Look for elements that likely contain labels
        const labelCandidates = Array.from(container.querySelectorAll('label, .label, [class*="label"], .text, [class*="text"], span, p'));

        for (const candidate of labelCandidates) {
            if (candidate === input || candidate.contains(input)) continue;
            
            // Skip elements that are likely autocomplete or accessibility helpers
            if (candidate.getAttribute('role') === 'status' || 
                candidate.getAttribute('aria-live') ||
                candidate.classList.contains('sr-only') ||
                candidate.classList.contains('visually-hidden')) {
                continue;
            }

            const cleaned = cleanLabelText(candidate.textContent || '');
            if (cleaned &&
                cleaned.length > 2 &&
                cleaned.length < 150 &&
                cleaned !== (input as any).placeholder) {
                return cleaned;
            }
        }
    }

    // 6) Bootstrap/form layouts
    const formGroup = input.closest('.form-group, .row');
    if (formGroup) {
        const label = formGroup.querySelector('label');
        if (label && label.textContent) {
            return label.textContent.replace(/\s+/g, ' ').trim();
        }
    }

    // 7) Table-style layouts
    const parentTd = input.closest('td');
    if (parentTd) {
        const labelCell = parentTd.previousElementSibling as HTMLElement | null;
        if (labelCell && labelCell.innerText.trim()) {
            return labelCell.innerText.replace(/\s+/g, ' ').trim();
        }
    }

    // 8) Previous sibling patterns
    const parent = input.parentElement;
    if (parent) {
        const prev = parent.previousElementSibling as HTMLElement | null;
        if (prev && prev.innerText.trim()) {
            return prev.innerText.replace(/\s+/g, ' ').trim();
        }
    }

    const prevSibling = input.previousElementSibling as HTMLElement | null;
    if (prevSibling && prevSibling.innerText.trim()) {
        return prevSibling.innerText.replace(/\s+/g, ' ').trim();
    }

    // 9) Custom component label search
    const inputName = (input as HTMLInputElement).name;
    if (inputName) {
        const labelId = `crc-label-${inputName}`;
        const customLabel = document.getElementById(labelId);
        if (customLabel && customLabel.textContent) {
            const cleaned = cleanLabelText(customLabel.textContent);
            if (cleaned && cleaned.length > 2) return cleaned;
        }
    }

    // 10) Framework-specific component search
    const componentWrapper = input.closest('[id^="rec-form_"]');
    if (componentWrapper) {
        const componentId = componentWrapper.id;
        const associatedLabel = document.querySelector(`label[id="crc-label-${componentId}"]`);
        if (associatedLabel && associatedLabel.textContent) {
            const cleaned = cleanLabelText(associatedLabel.textContent);
            if (cleaned && cleaned.length > 2) return cleaned;
        }
    }

    // 10b) Direct component ID to label mapping
    if (input.id && input.id.startsWith('rec-form_')) {
        const labelId = `crc-label-${input.id}`;
        const directLabel = document.getElementById(labelId);
        if (directLabel && directLabel.textContent) {
            const cleaned = cleanLabelText(directLabel.textContent);
            if (cleaned && cleaned.length > 2) return cleaned;
        }
    }

    // 11) Aggressive text search in immediate vicinity
    const immediateParent = input.parentElement;
    if (immediateParent) {
        // Look for any text nodes or elements with meaningful text
        const walker = document.createTreeWalker(
            immediateParent,
            NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
            {
                acceptNode: (node) => {
                    if (node === input || (node as Element).contains?.(input)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (node.nodeType === Node.TEXT_NODE) {
                        const text = node.textContent?.trim();
                        return text && text.length > 2 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_SKIP;
                }
            }
        );
        
        let node;
        while (node = walker.nextNode()) {
            const text = node.textContent?.trim();
            if (text) {
                const cleaned = cleanLabelText(text);
                if (cleaned && cleaned.length > 2 && cleaned.length < 100) {
                    return cleaned;
                }
            }
        }
    }

    // 12) Dropdown-specific label search (for job titles, etc.)
    if (input.tagName === 'SELECT') {
        // Look for labels in broader containers for dropdowns
        const dropdownContainer = input.closest('.dropdown, .select-container, .form-field, .input-group, [class*="select"], [class*="dropdown"]');
        if (dropdownContainer) {
            const labelElements = Array.from(dropdownContainer.querySelectorAll('*')).filter(el => {
                const text = el.textContent?.trim();
                return text && 
                       text.length > 2 && 
                       text.length < 50 && 
                       !el.contains(input) && 
                       el !== input &&
                       !text.match(/select|choose|option/i);
            });
            
            for (const el of labelElements) {
                const cleaned = cleanLabelText(el.textContent || '');
                if (cleaned) return cleaned;
            }
        }
        
        // Check for text nodes near the select element
        const selectParent = input.parentElement;
        if (selectParent) {
            const walker = document.createTreeWalker(
                selectParent,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode: (node) => {
                        const text = node.textContent?.trim();
                        return text && text.length > 2 && text.length < 50 ? 
                               NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                    }
                }
            );
            
            let node;
            while (node = walker.nextNode()) {
                const cleaned = cleanLabelText(node.textContent || '');
                if (cleaned) return cleaned;
            }
        }
    }

    // 13) Placeholder as last resort
    if ('placeholder' in input && input.placeholder) {
        return input.placeholder.trim();
    }

    return '';
}


function extractFields(): Field[] {
    const fields: Field[] = [];
    const inputs = Array.from(
        document.querySelectorAll('input, textarea, select, crux-picklist-component, [role="combobox"], [role="listbox"], [class*="dropdown"], [class*="select"], [class*="picker"]')
    ) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLElement)[];

    inputs.forEach((el) => {
        const type = (el as HTMLInputElement).type || el.tagName.toLowerCase();

        // 🚫 skip hidden/button/submit fields
        if (type === 'hidden' || type === 'button' || type === 'submit' || type === 'reset' || type === 'image' || type === 'file' || type === 'checkbox' || type === 'radio') {
            return;
        }

        const label = getLabelForInput(el as any);
        const placeholder = (el as any).placeholder || '';
        
        // Skip fields with no meaningful label (but allow custom components)
        const isCustomComponent = el.tagName.includes('-') || el.getAttribute('role') === 'combobox';
        if (!isCustomComponent && (!label || label.length < 2)) {
            return;
        }
        
        // Enhanced label for date components
        let enhancedLabel = label;
        if (el.tagName === 'SELECT' && label) {
            const dateComponent = getDateComponentType(el as HTMLSelectElement);
            if (dateComponent && (label.toLowerCase().includes('date') || label.toLowerCase().includes('birth'))) {
                enhancedLabel = `${label} - ${dateComponent}`;
            }
        }

        const surrounding = (() => {
            const p = el.closest('div, form, section') as HTMLElement | null;
            return p ? p.innerText.slice(0, 300) : document.body.innerText.slice(0, 300);
        })();

        // Determine if this is a custom dropdown component
        const isCustomDropdown = el.tagName.includes('-') || el.getAttribute('role') === 'combobox' || 
                               el.classList.toString().match(/dropdown|select|picker/i);

        fields.push({
            name: (el as HTMLInputElement).name || el.id || undefined,
            id: el.id || undefined,
            label: enhancedLabel ? cleanLabelText(enhancedLabel) : undefined,
            placeholder: placeholder || undefined,
            type: isCustomDropdown ? 'select' : type,
            xpath: xpathForElement(el),
            surroundingText: surrounding || undefined
        });
    });

    return fields;
}

function fillSelect(select: HTMLSelectElement, desiredValue: string): boolean {
    const valueLower = desiredValue.toLowerCase().trim();
    const options = Array.from(select.options);

    console.log(`Filling select for value: "${desiredValue}"`);

    // Special handling for month names
    const monthMap: Record<string, string[]> = {
        'jan': ['1', '01', 'january', 'jan'],
        'feb': ['2', '02', 'february', 'feb'],
        'mar': ['3', '03', 'march', 'mar'],
        'apr': ['4', '04', 'april', 'apr'],
        'may': ['5', '05', 'may'],
        'jun': ['6', '06', 'june', 'jun'],
        'jul': ['7', '07', 'july', 'jul'],
        'aug': ['8', '08', 'august', 'aug'],
        'sep': ['9', '09', 'september', 'sep'],
        'oct': ['10', 'october', 'oct'],
        'nov': ['11', 'november', 'nov'],
        'dec': ['12', 'december', 'dec']
    };

    // Check if this is a month value
    const monthKey = Object.keys(monthMap).find(key => 
        monthMap[key].includes(valueLower)
    );
    
    if (monthKey) {
        const monthVariants = monthMap[monthKey];
        for (const variant of monthVariants) {
            const match = options.find(opt => 
                opt.value.toLowerCase() === variant || 
                opt.textContent?.toLowerCase().trim() === variant
            );
            if (match) {
                console.log(`Matched month: "${match.textContent}" (value: "${match.value}")`);
                select.value = match.value;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            }
        }
    }

    // 1) Try exact value match (case-insensitive)
    let match = options.find(
        (opt) => (opt.value || '').toLowerCase().trim() === valueLower
    );

    // 2) Try exact text match (case-insensitive)
    if (!match) {
        match = options.find((opt) =>
            (opt.textContent || '').toLowerCase().trim() === valueLower
        );
    }

    // 3) Try text starts with desiredValue
    if (!match) {
        match = options.find((opt) =>
            (opt.textContent || '').toLowerCase().trim().startsWith(valueLower)
        );
    }

    // 4) Last resort: contains (only for longer strings)
    if (!match && valueLower.length >= 4) {
        match = options.find((opt) =>
            (opt.textContent || '').toLowerCase().includes(valueLower)
        );
    }

    if (match) {
        console.log(`Matched: "${match.textContent}" (value: "${match.value}")`);
        select.value = match.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }

    console.log(`No match found for "${desiredValue}"`);
    return false;
}

function fillByXPath(xpath: string, value: string): boolean {
    const el = getElementByXPath(xpath);
    if (!el) return false;

    console.log(`Filling element ${el.nodeName} at XPath: ${xpath} with value: "${value}"`);

    // Check for Workday multiselect components
    const multiselectContainer = el.closest('[data-automation-id="multiSelectContainer"]');
    if (multiselectContainer) {
        const ariaInstruction = multiselectContainer.querySelector('[data-automation-id="promptAriaInstruction"]');
        const selectedItems = multiselectContainer.querySelectorAll('[data-automation-id="selectedItem"]');
        
        // Check if the desired value is already selected
        const hasCorrectValue = ariaInstruction?.textContent?.toLowerCase().includes(value.toLowerCase()) ||
                               Array.from(selectedItems).some(item => 
                                   item.textContent?.toLowerCase().includes(value.toLowerCase())
                               );
        
        if (hasCorrectValue) {
            console.log(`Skipping Workday multiselect: already has correct value containing "${value}"`);
            return true;
        }
    }

    // Check for Workday button-based dropdowns (country field)
    if (el instanceof HTMLButtonElement) {
        // Check if button already shows the correct value
        if (el.textContent?.toLowerCase().trim() === value.toLowerCase().trim()) {
            console.log(`Skipping Workday button dropdown: already has correct value "${el.textContent}"`);
            return true;
        }
    }

    // Also check if element is inside a country form field
    const formField = el.closest('[data-automation-id="formField-country"]');
    if (formField) {
        const button = formField.querySelector('button');
        if (button && button.textContent?.toLowerCase().trim() === value.toLowerCase().trim()) {
            console.log(`Skipping Workday country field: already has correct value "${button.textContent}"`);
            return true;
        }
    }

    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        // Skip if field already has the correct value
        if (el.value.toLowerCase().trim() === value.toLowerCase().trim()) {
            console.log(`Skipping ${el.name}: already has correct value "${el.value}"`);
            return true;
        }
        
        console.log(`${el.name}: HTMLInputElement/HTMLTextAreaElement - Filling value: "${value}"`);
        
        // More human-like filling for complex forms
        el.focus();
        setTimeout(() => {
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            setTimeout(() => {
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.blur();
            }, 50);
        }, 50);
        
        return true;
    }

    if (el instanceof HTMLSelectElement) {
        // Skip if select already has the correct value
        const currentText = el.options[el.selectedIndex]?.textContent?.toLowerCase().trim();
        if (currentText === value.toLowerCase().trim() || el.value.toLowerCase().trim() === value.toLowerCase().trim()) {
            console.log(`Skipping ${el.name}: already has correct value "${currentText || el.value}"`);
            return true;
        }
        
        console.log(`${el.name}: HTMLSelectElement - Filling value: "${value}"`);
        return fillSelect(el, value);
    }

    return false;
}



// Expose a method to the window for quick testing (dev)
(window as any).__AUTOFILL_EXTRACT = extractFields;

// Re-register listeners if they get lost (for SPA navigation)
function ensureListeners() {
    if (!chrome.runtime?.onMessage?.hasListeners?.()) {
        chrome.runtime.onMessage.addListener(messageHandler);
    }
}

// Message handler function
function messageHandler(msg: any, _sender: any, sendResponse: any) {
    if (msg?.type === 'GET_FIELDS') {
        const f = extractFields();
        sendResponse({ fields: f });
    }

    if (msg?.type === 'BULK_FILL') {
        const fills = msg.fills as { xpath: string; value: string }[];
        
        // Fill fields with delays to prevent breaking complex forms
        fills.forEach((f, index) => {
            setTimeout(() => {
                fillByXPath(f.xpath, f.value);
            }, index * 100); // 100ms delay between each field
        });
        
        sendResponse({ ok: true, count: fills.length });
    }
}

// Also, automatically send fields to the background script / extension when popup requests
chrome.runtime.onMessage.addListener(messageHandler);

// Re-ensure listeners on navigation (for SPAs)
if (typeof window !== 'undefined') {
    window.addEventListener('popstate', ensureListeners);
    window.addEventListener('pushstate', ensureListeners);
    
    // Override pushState and replaceState to catch SPA navigation
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    history.pushState = function(...args) {
        originalPushState.apply(history, args);
        setTimeout(ensureListeners, 100);
    };
    
    history.replaceState = function(...args) {
        originalReplaceState.apply(history, args);
        setTimeout(ensureListeners, 100);
    };
}