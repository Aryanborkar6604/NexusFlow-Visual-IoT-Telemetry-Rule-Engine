import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { MachineProvider, useMachines } from './context/MachineContext.jsx';
import { Navbar } from './components/common/Navbar.jsx';
import { MachineSlideMenu } from './components/common/MachineSlideMenu.jsx';
import { ToastContainer } from './components/common/ToastContainer.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { WorkflowBuilderPage } from './pages/WorkflowBuilderPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';

function AppLayout({ children }) {
  const { isMenuOpen, isMenuPinned } = useMachines();

  return (
    <div className="min-h-screen bg-[#070a10] text-slate-100 flex flex-col relative">
      {/* Subtle Ambient Industrial Grid & Soft Vignette */}
      <div className="fixed inset-0 bg-[radial-gradient(rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_80%)] pointer-events-none z-0" />
      <div className="fixed -top-40 left-1/4 w-[640px] h-[340px] bg-blue-600/[0.07] rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed top-20 right-[12%] w-[460px] h-[300px] bg-indigo-500/[0.05] rounded-full blur-[120px] pointer-events-none z-0" />

      <Navbar />
      <MachineSlideMenu />
      <main
        className={`flex-1 relative z-10 overflow-x-hidden transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMenuOpen && isMenuPinned ? 'lg:pl-[352px]' : ''
        }`}
      >
        {children}
      </main>
      <ToastContainer />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <MachineProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/"
                element={
                  <AppLayout>
                    <DashboardPage />
                  </AppLayout>
                }
              />
              <Route
                path="/builder"
                element={
                  <AppLayout>
                    <WorkflowBuilderPage />
                  </AppLayout>
                }
              />
              <Route
                path="/history"
                element={
                  <AppLayout>
                    <HistoryPage />
                  </AppLayout>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </MachineProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
