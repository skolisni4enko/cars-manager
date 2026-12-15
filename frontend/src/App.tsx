import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AllCarsPage } from './pages/cars/AllCarsPage';
import { AllDealersPage } from './pages/dealers/AllDealersPage';
import { ManufacturersPage } from './pages/manufacturers/ManufacturersPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/cars" replace />} />
      <Route element={<AppLayout />}>
        <Route path="/cars" element={<AllCarsPage />} />
        <Route path="/dealers" element={<AllDealersPage />} />
        <Route path="/manufacturers" element={<ManufacturersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/cars" replace />} />
    </Routes>
  );
}
