import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { lazy, Suspense } from 'react';
import { LangProvider, useT } from './lib/i18n';
import { AppProvider } from './context/AppContext';
import { PageSkeleton } from './components/Skeleton';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import MyEntry from './pages/MyEntry';
import Vote from './pages/Vote';
import Results from './pages/Results';

// Admin screens are only needed by the organisers - keep them out of the main bundle
const Admin = lazy(() => import('./pages/admin/Admin'));
const Cards = lazy(() => import('./pages/admin/Cards'));
const Show = lazy(() => import('./pages/admin/Show'));

function ThemedToaster() {
  const { dir } = useT();
  return (
    <Toaster
      position="top-center"
      dir={dir}
      toastOptions={{
        className: '!rounded-2xl !border-2 !border-choco-900 !shadow-sticker-sm !font-sans !text-base !text-choco-900 !bg-cream-50',
      }}
    />
  );
}

export default function App() {
  return (
    <LangProvider>
      <AppProvider>
        <BrowserRouter>
          <ThemedToaster />
          <Suspense fallback={<PageSkeleton wide />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/me" element={<MyEntry />} />
              <Route path="/vote" element={<Vote />} />
              <Route path="/voting/*" element={<Navigate to="/vote" replace />} />
              <Route path="/results" element={<Results />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/cards" element={<Cards />} />
              <Route path="/show" element={<Show />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </LangProvider>
  );
}
