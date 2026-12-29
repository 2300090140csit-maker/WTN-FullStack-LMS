import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('learnhub_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem('learnhub_token');
      localStorage.removeItem('learnhub_user');
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const userAPI = {
  list: (role) => api.get('/users', { params: role ? { role } : {} }),
  get: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  toggleActive: (id) => api.patch(`/users/${id}/toggle-active`),
  remove: (id) => api.delete(`/users/${id}`),
  stats: () => api.get('/users/stats'),
};

export const courseAPI = {
  list: (params) => api.get('/courses', { params }),
  get: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  remove: (id) => api.delete(`/courses/${id}`),
  stats: () => api.get('/courses/stats'),
  getFeedback: (courseId) => api.get('/feedback', { params: courseId ? { courseId } : {} }),
  addFeedback: (data) => api.post('/feedback', data),
};

export const enrollmentAPI = {
  list: (params) => api.get('/enrollments', { params }),
  enroll: (studentId, courseId) => api.post('/enrollments', { studentId, courseId }),
  markAccessed: (id) => api.patch(`/enrollments/${id}/access`),
  updateStatus: (id, status) => api.patch(`/enrollments/${id}/status`, { status }),
  remove: (id) => api.delete(`/enrollments/${id}`),
  stats: () => api.get('/enrollments/stats'),
  getProgress: (studentId, courseId) => api.get('/progress', { params: { studentId, courseId } }),
  completeLesson: (studentId, courseId, contentId) =>
    api.post('/progress/complete', { studentId, courseId, contentId }),
};

export const contentAPI = {
  list: (courseId) => api.get('/contents', { params: courseId ? { courseId } : {} }),
  upload: (formData) => api.post('/contents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  createLink: (data) => api.post('/contents', data),
  remove: (id) => api.delete(`/contents/${id}`),
};

export const assessmentAPI = {
  listAssignments: (courseId) => api.get('/assignments', { params: courseId ? { courseId } : {} }),
  createAssignment: (data) => api.post('/assignments', data),
  deleteAssignment: (id) => api.delete(`/assignments/${id}`),
  listSubmissions: (params) => api.get('/submissions', { params }),
  submitAssignment: (data) => api.post('/submissions', data),
  gradeSubmission: (id, data) => api.put(`/submissions/${id}/grade`, data),
  listQuizzes: (courseId) => api.get('/quizzes', { params: courseId ? { courseId } : {} }),
  createQuiz: (data) => api.post('/quizzes', data),
  deleteQuiz: (id) => api.delete(`/quizzes/${id}`),
  listQuestions: (quizId) => api.get('/questions', { params: { quizId } }),
  addQuestion: (data) => api.post('/questions', data),
  deleteQuestion: (id) => api.delete(`/questions/${id}`),
  attemptQuiz: (quizId, data) => api.post(`/quizzes/${quizId}/attempt`, data),
  listAttempts: (params) => api.get('/quiz-attempts', { params }),
};

export const certificateAPI = {
  list: (studentId) => api.get('/certificates', { params: studentId ? { studentId } : {} }),
  generate: (studentId, courseId) => api.post('/certificates/generate', { studentId, courseId }),
  downloadUrl: (id) => `${API_BASE}/certificates/${id}/download`,
};

export const notificationAPI = {
  list: (userId) => api.get('/notifications', { params: { userId } }),
  unreadCount: (userId) => api.get('/notifications/unread-count', { params: { userId } }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: (userId) => api.patch('/notifications/read-all', null, { params: { userId } }),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export default api;
