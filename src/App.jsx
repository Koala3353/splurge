import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/AppContext';
import AppLayout from './components/AppLayout';
import HomePage from './pages/HomePage';
import RouteFallback from './components/RouteFallback';

// Home ships with the shell, because it is what opens when the app does and
// splitting it would only add a round trip to the one route that has to be
// instant. Everything else is split.
//
// The whole product used to be a single 128KB chunk, so opening Home
// downloaded and parsed the statement page, the entire new-bill wizard, the
// receipt-image canvas renderer and the OCR vocabulary before it could paint a
// balance. On a phone over LTE that is most of the wait, and it is spent on
// code for screens the user may never open in that session.
const PeoplePage = lazy(() => import('./pages/PeoplePage'));
const NewBillPage = lazy(() => import('./pages/NewBillPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));

/** A split route plus the shape of the page that is coming. */
const split = (Page, label) => (
  <Suspense fallback={<RouteFallback label={label} />}>
    <Page />
  </Suspense>
);

function App() {
  return (
    <AppProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/people" element={split(PeoplePage, 'Loading your people')} />
            <Route path="/new-bill" element={split(NewBillPage, 'Opening a new split')} />
            <Route path="/stats" element={split(StatsPage, 'Working out your statement')} />
            <Route path="/history" element={split(HistoryPage, 'Loading your splits')} />
          </Route>
        </Routes>
      </Router>
    </AppProvider>
  );
}

export default App;
