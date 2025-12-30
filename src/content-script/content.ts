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

    return text
        .replace(/\s+/g, ' ')  // normalize whitespace
        .trim()
        .replace(/[✱*]+$/, '')  // remove asterisks at end
        .replace(/[✱*]+\s*$/, '')  // remove asterisks with spaces at end
        .split(/\s+(No location found|Loading|Type your response|Enter|Select)/)[0]  // split at common noise
        .trim();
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
        const labelCandidates = Array.from(container.querySelectorAll('label, .label, [class*="label"], .text, [class*="text"]'));

        for (const candidate of labelCandidates) {
            if (candidate === input || candidate.contains(input)) continue;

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

    // 9) Placeholder as last resort
    if ('placeholder' in input && input.placeholder) {
        return input.placeholder.trim();
    }

    return '';
}


function extractFields(): Field[] {
    const fields: Field[] = [];
    const inputs = Array.from(
        document.querySelectorAll('input, textarea, select')
    ) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[];

    inputs.forEach((el) => {
        const type = (el as HTMLInputElement).type || el.tagName.toLowerCase();

        // 🚫 skip hidden/button/submit fields
        if (type === 'hidden' || type === 'button' || type === 'submit' || type === 'reset' || type === 'image' || type === 'file' || type === 'checkbox' || type === 'radio') {
            return;
        }

        const label = getLabelForInput(el);
        const placeholder = (el as any).placeholder || '';
        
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

        fields.push({
            name: (el as HTMLInputElement).name || undefined,
            id: el.id || undefined,
            label: enhancedLabel ? cleanLabelText(enhancedLabel) : undefined,
            placeholder: placeholder || undefined,
            type,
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

    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        console.log(`${el.name}: HTMLInputElement/HTMLTextAreaElement - Filling value: "${value}"`);
        el.focus();
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }

    if (el instanceof HTMLSelectElement) {
        console.log(`${el.name}: HTMLSelectElement - Filling value: "${value}"`);
        return fillSelect(el, value);
    }

    return false;
}



// Expose a method to the window for quick testing (dev)
(window as any).__AUTOFILL_EXTRACT = extractFields;

// Also, automatically send fields to the background script / extension when popup requests
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'GET_FIELDS') {
        const f = extractFields();
        sendResponse({ fields: f });
    }

    if (msg?.type === 'BULK_FILL') {
        const fills = msg.fills as { xpath: string; value: string }[];
        fills.forEach((f) => {
            fillByXPath(f.xpath, f.value);
        });
        sendResponse({ ok: true, count: fills.length });
    }

    // return true if you use async, here it's sync so no need
});