import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

// Two separate areas, each with its own stylesheet. They link to each other with plain <a href> (full page load),
// never <Link>, so the two stylesheets never mix.
const PublicApp = lazy(() => import('./pages/PublicApp.jsx'));
const DashboardApp = lazy(() => import('./dashboard/DashboardApp.jsx'));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/dashboard/*" element={<DashboardApp />} />
        <Route path="/*" element={<PublicApp />} />
      </Routes>
    </Suspense>
  );
}
