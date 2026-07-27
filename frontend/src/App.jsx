import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import CostChat from './pages/CostChat';
import Recommendations from './pages/Recommendations';
import Profile from './pages/Profile';
import Compare from './pages/CompareAgent';
import InsuranceSummary from './pages/InsuranceSummary';
import InsuranceProducts from './pages/InsuranceProducts';
import ProviderLogin from './pages/ProviderLogin';
import ProviderRegister from './pages/ProviderRegister';
import MedicalLogin from './pages/MedicalLogin';
import MedicalRegister from './pages/MedicalRegister';
import ProviderDashboard from './pages/ProviderDashboard';
import MedicalDashboard from './pages/MedicalDashboard';
import PatientVerification from './pages/PatientVerification';
import PreConsultationCostCheck from './pages/PreConsultationCostCheck';
import { getToken } from './services/auth';
import { getProviderToken } from './services/providerAuth';
import { getMedicalToken } from './services/auth';

// Private route protection
const PrivateRoute = ({ children }) => {
  const token = getToken();
  return token ? children : <Navigate to="/login" />;
};

// Insurance provider private route protection
const ProviderPrivateRoute = ({ children }) => {
  const token = getProviderToken();
  return token ? children : <Navigate to="/provider-login" />;
};

// Medical staff private route protection
const MedicalPrivateRoute = ({ children }) => {
  const token = getMedicalToken();
  return token ? children : <Navigate to="/medical-login" />;
};

const DisclaimerBanner = () => (
  <div
    role="note"
    style={{
      padding: '8px 16px',
      background: '#fff7e6',
      borderBottom: '1px solid #ffd591',
      color: '#5c3b00',
      fontSize: 13,
      lineHeight: 1.45,
      textAlign: 'center'
    }}
  >
    For Australian users only. This demo provides general information and does not provide medical, legal, financial, or insurance advice. Verify policy details with the insurer's official website.
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <DisclaimerBanner />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/chat"
          element={
            <PrivateRoute>
              <Chat />
            </PrivateRoute>
          }
        />
        <Route
          path="/cost-chat"
          element={
            <PrivateRoute>
              <CostChat />
            </PrivateRoute>
          }
        />
        <Route
          path="/recommendations"
          element={
            <PrivateRoute>
              <Recommendations />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />
        <Route
          path="/compare"
          element={
            <PrivateRoute>
              <Compare />
            </PrivateRoute>
          }
        />
        <Route
          path="/insurance-summary"
          element={
            <PrivateRoute>
              <InsuranceSummary />
            </PrivateRoute>
          }
        />
        <Route
          path="/insurance-products"
          element={
            <PrivateRoute>
              <InsuranceProducts />
            </PrivateRoute>
          }
        />

        {/* Insurance provider routes */}
        <Route path="/provider-login" element={<ProviderLogin />} />
        <Route path="/provider-register" element={<ProviderRegister />} />
        <Route
          path="/provider-dashboard"
          element={
            <ProviderPrivateRoute>
              <ProviderDashboard />
            </ProviderPrivateRoute>
          }
        />

        {/* Medical staff routes */}
        <Route path="/medical-login" element={<MedicalLogin />} />
        <Route path="/medical-register" element={<MedicalRegister />} />
        <Route
          path="/medical-dashboard"
          element={
            <MedicalPrivateRoute>
              <MedicalDashboard />
            </MedicalPrivateRoute>
          }
        />
        <Route
          path="/medical/verify-insurance"
          element={
            <MedicalPrivateRoute>
              <PatientVerification />
            </MedicalPrivateRoute>
          }
        />
        <Route
          path="/medical/check-cost"
          element={
            <MedicalPrivateRoute>
              <PreConsultationCostCheck />
            </MedicalPrivateRoute>
          }
        />

        <Route path="/" element={<Navigate to="/chat" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
