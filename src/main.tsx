import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import './styles.css';
import { App } from './App';

// No StrictMode: the WebGL engine + AudioContext are created exactly once.
createRoot(document.getElementById('root')!).render(<App />);
