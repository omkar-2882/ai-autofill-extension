import type { Field } from '../types';

export async function fetchFieldsFromActiveTab(): Promise<Field[] | null> {
    if (!chrome?.tabs?.query) {
        console.error('Chrome tabs API not available');
        return null;
    }
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
        console.error('No active tab found');
        return null;
    }

    // Check if it's a restricted page
    if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://')) {
        console.error('Cannot inject content script on this page type');
        return []; // Show empty state
    }

    return new Promise((resolve) => {
        chrome.tabs.sendMessage(tab.id!, { type: 'GET_FIELDS' }, async (response) => {
            if (chrome.runtime.lastError) {
                console.error('Message sending failed:', chrome.runtime.lastError.message);
                
                // Try to inject content script and retry
                try {
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id! },
                        files: ['content-script/content.js']
                    });
                    
                    // Retry after injection
                    setTimeout(() => {
                        chrome.tabs.sendMessage(tab.id!, { type: 'GET_FIELDS' }, (retryResponse) => {
                            if (chrome.runtime.lastError) {
                                console.log('Retry failed. Try refreshing the page.');
                                resolve(null);
                            } else {
                                resolve(retryResponse?.fields || null);
                            }
                        });
                    }, 100);
                } catch (e) {
                    console.log('Content script injection failed. Try refreshing the page.');
                    resolve(null);
                }
                return;
            }

            console.log('Raw response:', response);

            if (response?.fields) {
                console.log('Received fields:', response.fields);
                resolve(response.fields);
            } else {
                console.log('No fields in response or response is undefined');
                resolve(null);
            }
        });
    });
}

export async function sendFillInstructions(instructions: { xpath: string; value: string }[]): Promise<boolean> {
    if (!chrome?.tabs?.query) {
        console.error('Chrome tabs API not available');
        return false;
    }
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return false;

    return new Promise((resolve) => {
        chrome.tabs.sendMessage(
            tab.id!,
            { type: 'BULK_FILL', fills: instructions },
            (resp) => {
                console.log('Fill response:', resp);
                resolve(resp?.ok || false);
            }
        );
    });
}