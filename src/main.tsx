import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jetbrains-mono';
import './i18n';
import '../src/css/globals.css';
import App from './App.tsx';
import Spinner from './views/spinner/Spinner.tsx';
import { Toaster } from './components/ui/sonner.tsx';
import { WorkbenchProvider } from './context/workbench-context.tsx';

document.documentElement.classList.add('dark');
document.documentElement.dataset.cardShadow = 'false';

createRoot(document.getElementById('root')!).render(
  <WorkbenchProvider>
    <Suspense fallback={<Spinner />}>
      <App />
      <Toaster theme="dark" position="bottom-right" />
    </Suspense>
  </WorkbenchProvider>,
);
