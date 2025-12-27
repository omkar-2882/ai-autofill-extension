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

function getLabelForInput(
    input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): string {
    console.log('=== Processing input:', input);
    
    // 1) Look in the closest li (application-question)
    const listItem = input.closest('li');
    console.log('Found li container:', listItem);
    
    if (listItem) {
        // First priority: Look for .application-label specifically
        const appLabel = listItem.querySelector('.application-label');
        if (appLabel && appLabel.textContent) {
            const text = appLabel.textContent.replace(/\s+/g, ' ').trim().replace(/[✱*]+$/, '').trim();
            console.log('Found application-label:', text);
            if (text && text.length > 2 && text.length < 100) {
                console.log('Returning application-label:', text);
                return text;
            }
        }
        
        // Second priority: Look for any div with class containing 'text' but exclude long text
        const textDivs = Array.from(listItem.querySelectorAll('div'));
        console.log('Found divs in li:', textDivs.length);
        
        for (const div of textDivs) {
            const className = div.className || '';
            console.log('Checking div with class:', className, 'content:', div.textContent);
            
            if (className.includes('text') && div.textContent) {
                const text = div.textContent.replace(/\s+/g, ' ').trim().replace(/[✱*]+$/, '').trim();
                console.log('Found potential label:', text);
                
                // Exclude very long text and common placeholder text
                if (text && text !== 'Type your response' && text.length > 2 && text.length < 100 && !text.includes('No location found') && !text.includes('Loading')) {
                    console.log('Returning label:', text);
                    return text;
                }
            }
        }
    }

    // 2) Generic label search in parent containers
    const parentContainer = input.closest('li, div, section, fieldset, .form-group, .field, .question');
    console.log('Parent container for label search:', parentContainer);
    if (parentContainer) {
        // First try specific selectors
        const labelSelectors = [
            '.application-label .text', // specific for application forms
            '.text', // for application forms
            'label',
            '.label',
            '.field-label',
            '.form-label',
            '.question-text'
        ];
        
        for (const selector of labelSelectors) {
            const labelEl = parentContainer.querySelector(selector);
            // console.log(`Trying selector '${selector}':`, labelEl);
            if (labelEl && labelEl.textContent && labelEl !== input) {
                const text = labelEl.textContent.replace(/\s+/g, ' ').trim().replace(/[✱*]+$/, '').trim();
                console.log(`Found text: '${text}'`);
                if (text && text !== (input as any).placeholder) {
                    return text;
                }
            }
        }
        
        // Then search for any element with class containing "label"
        const allElements = Array.from(parentContainer.querySelectorAll('*'));
        for (const element of allElements) {
            const className = element.className;
            if (typeof className === 'string' && className.toLowerCase().includes('label')) {
                console.log(`Found element with label class: ${className}`, element);
                if (element.textContent && element !== input) {
                    const text = element.textContent.replace(/\s+/g, ' ').trim().replace(/[✱*]+$/, '').trim();
                    console.log(`Found label text: '${text}'`);
                    if (text && text !== (input as any).placeholder && text.length > 0 && text.length < 200) {
                        return text;
                    }
                }
            }
        }
    }

    // 3) Bootstrap/form layouts: look for label in same form group (prioritize this for broken HTML)
    const formGroup = input.closest('.form-group, .row');
    if (formGroup) {
        const label = formGroup.querySelector('label');
        if (label && label.textContent) {
            return label.textContent.replace(/\s+/g, ' ').trim();
        }
    }

    // 4) Direct label association by ID (only if unique)
    const id = input.id;
    if (id) {
        // Check if this ID is unique before using it
        const elementsWithSameId = document.querySelectorAll(`#${id}`);
        if (elementsWithSameId.length === 1) {
            const lab = document.querySelector(`label[for="${id}"]`);
            if (lab && lab.textContent) {
                return lab.textContent.replace(/\s+/g, ' ').trim();
            }
        }
    }

    // 5) Native label association using input.labels API
    const anyInput = input as any;
    if ('labels' in anyInput && anyInput.labels && anyInput.labels.length > 0) {
        const texts = Array.from(anyInput.labels as NodeListOf<HTMLLabelElement>)
            .map((l: HTMLLabelElement) => l.textContent?.replace(/\s+/g, ' ').trim() || '')
            .filter(Boolean);
        if (texts.length) return texts.join(' ');
    }

    // 6) Parent label wrapper
    const parentLabel = input.closest('label');
    if (parentLabel && parentLabel.textContent) {
        return parentLabel.textContent.replace(/\s+/g, ' ').trim();
    }

    // 7) aria-label or aria-labelledby
    const ariaLabel = (input.getAttribute('aria-label') || '').trim();
    if (ariaLabel) return ariaLabel;

    const ariaLabelledBy = input.getAttribute('aria-labelledby');
    if (ariaLabelledBy) {
        const labEl = document.getElementById(ariaLabelledBy);
        if (labEl && labEl.textContent) return labEl.textContent.replace(/\s+/g, ' ').trim();
    }

    // 8) Placeholder as label (LAST RESORT)
    console.log('Falling back to placeholder:', (input as any).placeholder);
    if ('placeholder' in input && input.placeholder) {
        return input.placeholder.trim();
    }

    // 9) Table-style layouts: label is usually in previous <td>
    const parentTd = input.closest('td');
    if (parentTd) {
        const labelCell = parentTd.previousElementSibling as HTMLElement | null;
        if (labelCell && labelCell.innerText.trim()) {
            return labelCell.innerText.replace(/\s+/g, ' ').trim();
        }
    }

    // 10) Previous sibling of parent (for some wrapped layouts)
    const parent = input.parentElement;
    if (parent) {
        const prev = parent.previousElementSibling as HTMLElement | null;
        if (prev && prev.innerText.trim()) {
            return prev.innerText.replace(/\s+/g, ' ').trim();
        }
    }

    // 11) Fallback: previous sibling of the input itself
    const prevSibling = input.previousElementSibling as HTMLElement | null;
    if (prevSibling && prevSibling.innerText.trim()) {
        return prevSibling.innerText.replace(/\s+/g, ' ').trim();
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
        if (type === 'hidden' || type === 'button' || type === 'submit' || type === 'reset') {
            return;
        }

        const label = getLabelForInput(el);
        const placeholder = (el as any).placeholder || '';

        const surrounding = (() => {
            const p = el.closest('div, form, section') as HTMLElement | null;
            return p ? p.innerText.slice(0, 300) : document.body.innerText.slice(0, 300);
        })();

        fields.push({
            name: (el as HTMLInputElement).name || undefined,
            id: el.id || undefined,
            label: label || undefined,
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