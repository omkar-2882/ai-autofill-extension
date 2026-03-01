import type { Field, FieldMemoryEntry, MemoryStore, SiteMemory, SemanticLabel } from '../types';

const MEMORY_STORAGE_KEY = 'autofill_field_memory';
const MEMORY_USAGE_THRESHOLD = 0.7;
const MEMORY_SAVE_THRESHOLD = 0.6;

export function makeFieldKey(field: Field): string {
    const normalized = {
        label: (field.label || '').toLowerCase().trim(),
        name: field.name || '',
        id: field.id || '',
        type: field.type || ''
    };
    return JSON.stringify(normalized);
}

export async function getCurrentDomain(): Promise<string> {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tabs[0]?.url;
    if (!url) return '';
    return new URL(url).hostname;
}

export async function getMemory(): Promise<MemoryStore> {
    const result = await chrome.storage.local.get([MEMORY_STORAGE_KEY]);
    return (result[MEMORY_STORAGE_KEY] as MemoryStore) || ({} as MemoryStore);
}

export async function getSiteMemory(domain: string): Promise<SiteMemory> {
    const memory = await getMemory();
    return (memory[domain] as SiteMemory) || ({} as SiteMemory);
}

export async function saveFieldMemory(
    domain: string, 
    fieldKey: string, 
    semantic: SemanticLabel, 
    confidence: number, 
    source: 'ai' | 'rule' | 'user'
): Promise<void> {
    if (confidence < MEMORY_SAVE_THRESHOLD) return;
    
    const memory = await getMemory();
    if (!memory[domain]) memory[domain] = {} as SiteMemory;
    
    memory[domain][fieldKey] = {
        semantic,
        confidence,
        source,
        updatedAt: Date.now()
    };
    
    await chrome.storage.local.set({ [MEMORY_STORAGE_KEY]: memory });
    console.log(`💾 Saved memory: ${domain} -> ${fieldKey} = ${semantic} (${confidence})`);
}

export function shouldUseMemory(entry: FieldMemoryEntry): boolean {
    return entry.confidence >= MEMORY_USAGE_THRESHOLD;
}