import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import ForcePasswordChange from './components/Profile/ForcePasswordChange';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const EmployeeDashboard = lazy(() => import('./pages/EmployeeDashboard'));
const Employees = lazy(() => import('./pages/Employees'));
const EmployeeProfile = lazy(() => import('./pages/EmployeeProfile'));
const Trivia = lazy(() => import('./pages/Trivia'));
const MyProfile = lazy(() => import('./pages/MyProfile'));
const MyAttendance = lazy(() => import('./pages/MyAttendance'));
const MyLeaveRequests = lazy(() => import('./pages/MyLeaveRequests'));
const MyPayslips = lazy(() => import('./pages/MyPayslips'));
const Announcements = lazy(() => import('./pages/Announcements'));
const LeaveRequestsAdmin = lazy(() => import('./pages/LeaveRequestsAdmin'));
const AttendanceAdmin = lazy(() => import('./pages/AttendanceAdmin'));
const AdminPayslips = lazy(() => import('./pages/AdminPayslips'));
const Reports = lazy(() => import('./pages/Reports'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CompanyPolicies = lazy(() => import('./pages/CompanyPolicies'));
const Support = lazy(() => import('./pages/Support'));
const AdminFeedback = lazy(() => import('./pages/AdminFeedback'));
const PendingPayslips = lazy(() => import('./pages/PendingPayslips'));
const EmployeeDirectory = lazy(() => import('./pages/EmployeeDirectory'));
const MobileAppPage = lazy(() => import('./pages/MobileAppPage'));
const TeamLeaveRequests = lazy(() => import('./pages/TeamLeaveRequests'));
const LeaveCalendar = lazy(() => import('./pages/LeaveCalendar'));
const Holidays = lazy(() => import('./pages/Holidays'));
const UiKit = lazy(() => import('./pages/UiKit'));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div
      className="h-8 w-8 animate-spin rounded-full border-2 border-[#800080]/20 border-t-[#800080]"
      role="status"
      aria-label="Loading page"
    />
  </div>
);

// Private Route Component
const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }
  
  if (isAuthenticated && user?.must_change_password) return <ForcePasswordChange />;

  // Remember the page they were heading to, so login can take them back to it
  return isAuthenticated ? children : <Navigate to="/login" state={{ from: location }} replace />;
};

// Role-based Dashboard Component
const RoleBasedDashboard = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  
  return isAdmin ? <Dashboard /> : <EmployeeDashboard />;
};

function App() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <Router
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <Suspense fallback={<PageLoader />}>
            <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<RoleBasedDashboard />} />
              
              {/* Admin Only Routes */}
              <Route path="employees" element={<Employees />} />
              <Route path="employees/:id" element={<EmployeeProfile />} />
              <Route path="leave-requests" element={<LeaveRequestsAdmin />} />
              <Route path="attendance" element={<AttendanceAdmin />} />
              <Route path="payslips" element={<AdminPayslips />} />
              <Route path="pending-payslips" element={<PendingPayslips />} />
              <Route path="reports" element={<Reports />} />
              <Route path="feedback" element={<AdminFeedback />} />
              <Route path="holidays" element={<Holidays />} />
              <Route path="ui-kit" element={<UiKit />} />
              
              
              {/* Employee Only Routes */}
              <Route path="my-profile" element={<MyProfile />} />
              <Route path="my-attendance" element={<MyAttendance />} />
              <Route path="my-leave-requests" element={<MyLeaveRequests />} />
              <Route path="my-payslips" element={<MyPayslips />} />
              <Route path="team-leave-requests" element={<TeamLeaveRequests />} />
              
              {/* Shared Routes */}
              <Route path="announcements" element={<Announcements />} />
              <Route path="trivia" element={<Trivia />} />
              <Route path="leave-calendar" element={<LeaveCalendar />} />
              <Route path="/policies" element={<CompanyPolicies />} />
              <Route path="/support" element={<Support />} />
              <Route path="/directory" element={<EmployeeDirectory />} />
              <Route path="/mobile-app" element={<MobileAppPage />} />

              <Route path="*" element={<NotFound />} />
            </Route>
            </Routes>
          </Suspense>
        </Router>
      </ErrorBoundary>
    </AuthProvider>
  );
}

export default App;