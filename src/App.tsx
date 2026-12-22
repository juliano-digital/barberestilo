import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import PwaExperience from './components/PwaExperience';

const HomePage = lazy(() => import('./pages/HomePage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ProfessionalsPage = lazy(() => import('./pages/ProfessionalsPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteLoading() {
  return <div className="route-loading" role="status"><span className="spinner" /> Abrindo página…</div>;
}

export default function App() {
  return <Suspense fallback={<RouteLoading />}><PwaExperience /><Routes>
    <Route element={<SiteLayout />}>
      <Route index element={<HomePage />} />
      <Route path="servicos" element={<ServicesPage />} />
      <Route path="profissionais" element={<ProfessionalsPage />} />
      <Route path="sobre" element={<AboutPage />} />
      <Route path="contato" element={<ContactPage />} />
      <Route path="agendar" element={<BookingPage />} />
      <Route path="privacidade" element={<LegalPage />} />
      <Route path="termos" element={<LegalPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    <Route path="admin" element={<AdminPage />} />
  </Routes></Suspense>;
}
