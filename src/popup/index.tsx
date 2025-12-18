// import React from 'react';
import { createRoot } from 'react-dom/client';
import Popup from './Popup'; // adjust path if your Popup is in src/components/Popup.tsx

const rootEl = document.getElementById('root')!;
createRoot(rootEl).render(<Popup />);
