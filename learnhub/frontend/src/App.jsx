import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomeDashboard from './pages/HomeDashboard';
import AdminDashboard from './pages/AdminDashboard';
import InstructorDashboard from './pages/InstructorDashboard';
import StudentDashboard from './pages/StudentDashboard';
import AllCoursesPage from './pages/AllCoursesPage';
import MyCoursesPage from './pages/CourseListWrapper';
import CourseDetailsPage from './pages/CourseDetailsPage';
import CreateCoursePage from './pages/CreateCoursePage';
import CourseManagementPage from './pages/CourseManagementPage';
import EnrollmentPage from './pages/EnrollmentPage';
import LearningMaterialsPage from './pages/LearningMaterialsPage';
import VideoLearningPage from './pages/VideoLearningPage';
import AssignmentsPage from './pages/AssignmentsPage';
import AssignmentSubmissionPage from './pages/AssignmentSubmissionPage';
import OnlineQuizPage from './pages/OnlineQuizPage';
import QuizResultsPage from './pages/QuizResultsPage';
import ProgressTrackingPage from './pages/ProgressTrackingPage';
import CertificatesPage from './pages/CertificatesPage';
import FeedbackPage from './pages/FeedbackPage';
import UserProfilePage from './pages/UserProfilePage';
import NotificationsPage from './pages/NotificationsPage';

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user.role === 'INSTRUCTOR') return <Navigate to="/instructor" replace />;
  return <Navigate to="/student" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/" element={<ProtectedRoute><HomeDashboard /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/instructor" element={<ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}><InstructorDashboard /></ProtectedRoute>} />
      <Route path="/instructor/create-course" element={<ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}><CreateCoursePage /></ProtectedRoute>} />
      <Route path="/instructor/manage-courses" element={<ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}><CourseManagementPage /></ProtectedRoute>} />
      <Route path="/student" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />

      <Route path="/courses" element={<ProtectedRoute><AllCoursesPage /></ProtectedRoute>} />
      <Route path="/my-courses" element={<ProtectedRoute><MyCoursesPage /></ProtectedRoute>} />
      <Route path="/courses/:id" element={<ProtectedRoute><CourseDetailsPage /></ProtectedRoute>} />
      <Route path="/courses/:id/materials" element={<ProtectedRoute><LearningMaterialsPage /></ProtectedRoute>} />
      <Route path="/courses/:id/videos" element={<ProtectedRoute><VideoLearningPage /></ProtectedRoute>} />

      <Route path="/enrollment" element={<ProtectedRoute><EnrollmentPage /></ProtectedRoute>} />
      <Route path="/assignments" element={<ProtectedRoute><AssignmentsPage /></ProtectedRoute>} />
      <Route path="/assignments/:id/submit" element={<ProtectedRoute><AssignmentSubmissionPage /></ProtectedRoute>} />
      <Route path="/quizzes" element={<ProtectedRoute><OnlineQuizPage /></ProtectedRoute>} />
      <Route path="/quiz-results" element={<ProtectedRoute><QuizResultsPage /></ProtectedRoute>} />
      <Route path="/progress" element={<ProtectedRoute><ProgressTrackingPage /></ProtectedRoute>} />
      <Route path="/certificates" element={<ProtectedRoute><CertificatesPage /></ProtectedRoute>} />
      <Route path="/feedback" element={<ProtectedRoute><FeedbackPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
