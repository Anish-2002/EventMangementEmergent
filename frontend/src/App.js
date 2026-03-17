import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "./context/AuthContext";

// Pages
import HomePage from "./pages/HomePage";
import LoginPage, { RegisterPage } from "./pages/AuthPages";
import GetStartedPage from "./pages/GetStartedPage";
import AttendeeAuthPage from "./pages/AttendeeAuthPage";
import OrganizerAuthPage from "./pages/OrganizerAuthPage";
import ForgotPasswordPage, { ResetPasswordPage } from "./pages/ForgotPasswordPage";
import EventsPage from "./pages/EventsPage";
import EventDetailPage from "./pages/EventDetailPage";
import CheckoutSuccessPage from "./pages/CheckoutSuccessPage";
import MyTicketsPage from "./pages/MyTicketsPage";
import DashboardPage from "./pages/DashboardPage";
import CheckinPage from "./pages/CheckinPage";

function App() {
  return (
    <AuthProvider>
      <div className="App dark">
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:eventId" element={<EventDetailPage />} />
            
            {/* Auth selection */}
            <Route path="/get-started" element={<GetStartedPage />} />
            <Route path="/register" element={<Navigate to="/get-started" replace />} />
            
            {/* Separate auth flows */}
            <Route path="/join/attendee" element={<AttendeeAuthPage />} />
            <Route path="/for-organizers" element={<OrganizerAuthPage />} />
            
            {/* Legacy login (redirects based on context) */}
            <Route path="/login" element={<LoginPage />} />
            
            {/* Password reset */}
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            
            {/* Protected routes */}
            <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
            <Route path="/my-tickets" element={<MyTicketsPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/create-event" element={<DashboardPage />} />
            <Route path="/checkin/:eventId" element={<CheckinPage />} />
          </Routes>
        </BrowserRouter>
        <Toaster 
          position="top-right" 
          richColors
          toastOptions={{
            style: {
              background: '#121212',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#FAFAFA',
            },
          }}
        />
      </div>
    </AuthProvider>
  );
}

export default App;
