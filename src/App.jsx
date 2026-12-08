import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import Employees from './pages/Employees';
import EmployeeProfile from './pages/EmployeeProfile';
import Trivia from './pages/Trivia';
import MyProfile from './pages/MyProfile';
import MyAttendance from './pages/MyAttendance';
import MyLeaveRequests from './pages/MyLeaveRequests';
import MyPayslips from './pages/MyPayslips';
import Announcements from './pages/Announcements';
import LeaveRequestsAdmin from './pages/LeaveRequestsAdmin';
import AttendanceAdmin from './pages/AttendanceAdmin';
import AdminPayslips from './pages/AdminPayslips';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Layout from './components/Layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import NotFound from './pages/NotFound';
import CompanyPolicies from './pages/CompanyPolicies';
import Support from './pages/Support';
import AdminFeedback from './pages/AdminFeedback';
import PendingPayslips from './pages/PendingPayslips';
import EmployeeDirectory from './pages/EmployeeDirectory';
import MobileAppPage from './pages/MobileAppPage';
import TeamLeaveRequests from './pages/TeamLeaveRequests';
import ForcePasswordChange from './components/Profile/ForcePasswordChange';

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
              
              
              {/* Employee Only Routes */}
              <Route path="my-profile" element={<MyProfile />} />
              <Route path="my-attendance" element={<MyAttendance />} />
              <Route path="my-leave-requests" element={<MyLeaveRequests />} />
              <Route path="my-payslips" element={<MyPayslips />} />
              <Route path="team-leave-requests" element={<TeamLeaveRequests />} />
              
              {/* Shared Routes */}
              <Route path="announcements" element={<Announcements />} />
              <Route path="trivia" element={<Trivia />} />
              <Route path="settings" element={<Settings />} />
              <Route path="/policies" element={<CompanyPolicies />} />
              <Route path="/support" element={<Support />} />
              <Route path="/directory" element={<EmployeeDirectory />} />
              <Route path="/mobile-app" element={<MobileAppPage />} />

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Router>
      </ErrorBoundary>
    </AuthProvider>
  );
}

export default App;