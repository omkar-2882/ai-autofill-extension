# Autofill AI - Project Structure

## 📁 Organized File Structure

```
src/
├── types/
│   └── index.ts              # TypeScript type definitions
├── config/
│   ├── userProfile.ts        # User profile data
│   └── semanticMapping.ts    # Semantic label mappings
├── utils/
│   └── labelMatcher.ts       # Rule-based label matching
├── services/
│   ├── openaiService.ts      # OpenAI API integration
│   └── chromeService.ts      # Chrome extension APIs
├── popup/
│   └── Popup.tsx            # Clean popup component
├── content-script/
│   └── content.ts           # Content script (unchanged)
└── background/
    └── background.ts        # Background script (unchanged)
```

## 🧩 Component Responsibilities

### **Types** (`src/types/`)
- `Field`: Form field structure
- `SemanticLabel`: AI classification labels
- `FieldForModel`: Data sent to OpenAI
- `ModelResult`: OpenAI response structure

### **Config** (`src/config/`)
- `userProfile.ts`: User's personal data for autofill
- `semanticMapping.ts`: Maps AI labels to profile keys

### **Utils** (`src/utils/`)
- `labelMatcher.ts`: Rule-based field label matching

### **Services** (`src/services/`)
- `openaiService.ts`: Handles OpenAI API calls
- `chromeService.ts`: Chrome extension communication

### **Popup** (`src/popup/`)
- `Popup.tsx`: Clean UI component with minimal logic

## 🔄 Data Flow

1. **Field Detection**: Content script → Chrome service → Popup
2. **Rule Matching**: Popup → Label matcher → User profile
3. **AI Classification**: Unknown fields → OpenAI service → Semantic mapping
4. **Form Filling**: Fill instructions → Chrome service → Content script

## ✅ Benefits

- **Separation of Concerns**: Each file has a single responsibility
- **Reusability**: Services can be used across components
- **Maintainability**: Easy to modify individual parts
- **Type Safety**: Centralized type definitions
- **Clean Architecture**: Clear data flow and dependencies