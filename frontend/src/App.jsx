import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import Layout from './components/layout/Layout';

// Auth Pages
import LandingPage from './pages/LandingPage';
import AdminLogin from './pages/Auth/AdminLogin';
import FacultyLogin from './pages/Auth/FacultyLogin';
import StudentLogin from './pages/Auth/StudentLogin';
import Register from './pages/Auth/Register';

// Admin Pages
import Dashboard from './pages/Dashboard/Dashboard';
import Departments from './pages/Departments/Departments';
import Courses from './pages/Courses/Courses';
import Semesters from './pages/Semesters/Semesters';
import Subjects from './pages/Subjects/Subjects';
import Faculty from './pages/Faculty/Faculty';
import Classrooms from './pages/Classrooms/Classrooms';
import Laboratories from './pages/Laboratories/Laboratories';
import Users from './pages/Users/Users';
import TimetableList from './pages/Timetable/TimetableList';
import TimetableView from './pages/Timetable/TimetableView';
import FacultyTimetable from './pages/Faculty/FacultyTimetable';
import FacultySubjects from './pages/Faculty/FacultySubjects';
import FacultyNotifications from './pages/Faculty/FacultyNotifications';
import FacultyAttendance from './pages/Faculty/FacultyAttendance';
import StudentAttendance from './pages/Student/StudentAttendance';
import StudentTimetable from './pages/Student/StudentTimetable';

import Reports from './pages/Reports/Reports';
import Settings from './pages/Settings/Settings';
const StudentDashboard = () => <StudentAttendance />;

// Route Guards
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  
  if (loading) return <div className="p-6 min-h-screen flex items-center justify-center bg-dark-950"><div className="p-4 spinner" /></div>;
  
  if (!isAuthenticated) return <Navigate to="/" />;
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their respective dashboard if they try to access wrong role route
    return <Navigate to={`/${user.role}/dashboard`} />;
  }
  
  return children;
};

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/faculty/login" element={<FacultyLogin />} />
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/admin/register" element={<Register />} />

          {/* Admin Protected Routes */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><Layout /></ProtectedRoute>}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="departments" element={<Departments />} />
            <Route path="courses" element={<Courses />} />
            <Route path="semesters" element={<Semesters />} />
            <Route path="subjects" element={<Subjects />} />
            <Route path="faculty" element={<Faculty />} />
            <Route path="classrooms" element={<Classrooms />} />
            <Route path="laboratories" element={<Laboratories />} />
            <Route path="users" element={<Users />} />
            <Route path="timetable" element={<TimetableList />} />
            <Route path="timetable/:id" element={<TimetableView />} />
            <Route path="attendance" element={<FacultyAttendance />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Faculty Protected Routes */}
          <Route path="/faculty" element={<ProtectedRoute allowedRoles={['faculty']}><Layout /></ProtectedRoute>}>
            <Route path="dashboard" element={<FacultyNotifications />} />
            <Route path="timetable" element={<FacultyTimetable />} />
            <Route path="subjects" element={<FacultySubjects />} />
            <Route path="attendance" element={<FacultyAttendance />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Student Protected Routes */}
          <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><Layout /></ProtectedRoute>}>
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        <ToastContainer theme="dark" position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
