import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/lato/900.css';
import './i18n';
import '../src/css/globals.css';
import App from './App.tsx';
import Spinner from './views/spinner/Spinner.tsx';
import { Toaster } from './components/ui/sonner.tsx';
import { WorkbenchProvider } from './context/workbench-context.tsx';
import { BootLoadingSignal, GlobalLoadingScreen } from './components/wayline/global-loading-screen.tsx';

const ActiveWorkbenchProvider = import.meta.env.DEV && import.meta.env.VITE_UI_PREVIEW === 'true'
  ? lazy(() => import('./preview/workbench-preview'))
  : WorkbenchProvider;

document.documentElement.dataset.cardShadow = 'false';

createRoot(document.getElementById('root')!).render(
  <>
    <GlobalLoadingScreen />
    <Suspense fallback={null}>
      <ActiveWorkbenchProvider>
        <BootLoadingSignal />
        <Suspense fallback={<Spinner />}>
          <App />
          <Toaster theme="light" position="bottom-right" />
        </Suspense>
      </ActiveWorkbenchProvider>
    </Suspense>
  </>,
);
