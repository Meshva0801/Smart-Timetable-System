import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const loginUser = (data) => API.post('/auth/login', data);
export const registerUser = (data) => API.post('/auth/register', data);
export const getMe = () => API.get('/auth/me');
export const updateProfile = (data) => API.put('/auth/profile', data);
export const changePassword = (data) => API.put('/auth/change-password', data);
export const registerFace = (data) => API.post('/auth/face-register', data);
export const loginFace = (data) => API.post('/auth/face-login', data);
export const getAllFaceData = (role) => API.get(`/auth/face-data${role ? `?role=${role}` : ''}`);

// Dashboard
export const getDashboardStats = () => API.get('/dashboard/stats');

// Departments
export const getDepartments = (params) => API.get('/departments', { params });
export const getDepartment = (id) => API.get(`/departments/${id}`);
export const createDepartment = (data) => API.post('/departments', data);
export const updateDepartment = (id, data) => API.put(`/departments/${id}`, data);
export const deleteDepartment = (id) => API.delete(`/departments/${id}`);

// Courses
export const getCourses = (params) => API.get('/courses', { params });
export const getCourse = (id) => API.get(`/courses/${id}`);
export const createCourse = (data) => API.post('/courses', data);
export const updateCourse = (id, data) => API.put(`/courses/${id}`, data);
export const deleteCourse = (id) => API.delete(`/courses/${id}`);

// Semesters
export const getSemesters = (params) => API.get('/semesters', { params });
export const getSemester = (id) => API.get(`/semesters/${id}`);
export const createSemester = (data) => API.post('/semesters', data);
export const updateSemester = (id, data) => API.put(`/semesters/${id}`, data);
export const deleteSemester = (id) => API.delete(`/semesters/${id}`);

// Subjects
export const getSubjects = (params) => API.get('/subjects', { params });
export const getSubject = (id) => API.get(`/subjects/${id}`);
export const createSubject = (data) => API.post('/subjects', data);
export const updateSubject = (id, data) => API.put(`/subjects/${id}`, data);
export const deleteSubject = (id) => API.delete(`/subjects/${id}`);

// Faculty
export const getFaculties = (params) => API.get('/faculty', { params });
export const getFaculty = (id) => API.get(`/faculty/${id}`);
export const createFaculty = (data) => API.post('/faculty', data);
export const updateFaculty = (id, data) => API.put(`/faculty/${id}`, data);
export const deleteFaculty = (id) => API.delete(`/faculty/${id}`);

// Classrooms
export const getClassrooms = (params) => API.get('/classrooms', { params });
export const getClassroom = (id) => API.get(`/classrooms/${id}`);
export const createClassroom = (data) => API.post('/classrooms', data);
export const updateClassroom = (id, data) => API.put(`/classrooms/${id}`, data);
export const deleteClassroom = (id) => API.delete(`/classrooms/${id}`);

// Laboratories
export const getLaboratories = (params) => API.get('/laboratories', { params });
export const getLaboratory = (id) => API.get(`/laboratories/${id}`);
export const createLaboratory = (data) => API.post('/laboratories', data);
export const updateLaboratory = (id, data) => API.put(`/laboratories/${id}`, data);
export const deleteLaboratory = (id) => API.delete(`/laboratories/${id}`);

// Timetable
export const generateTimetable = (data) => API.post('/timetable/generate', data);
export const getTimetables = (params) => API.get('/timetable', { params });
export const getTimetable = (id) => API.get(`/timetable/${id}`);
export const updateTimetable = (id, data) => API.put(`/timetable/${id}`, data);
export const updateTimetableSlot = (id, data) => API.put(`/timetable/${id}/slot`, data);
export const deleteTimetable = (id) => API.delete(`/timetable/${id}`);
export const publishTimetable = (id) => API.post(`/timetable/publish/${id}`);
export const getFacultyTimetable = (id) => API.get(`/timetable/faculty/${id}`);
export const getStudentTimetable = (params) => API.get('/timetable/student', { params });

// Users
export const getUsers = (params) => API.get('/users', { params });
export const getUser = (id) => API.get(`/users/${id}`);
export const updateUser = (id, data) => API.put(`/users/${id}`, data);
export const deleteUser = (id) => API.delete(`/users/${id}`);
export const bulkCreateUsers = (data) => API.post('/users/bulk', data);
export const adminChangeUserPassword = (id, data) => API.put(`/users/${id}/change-password`, data);

// Notifications
export const getNotifications = (params) => API.get('/notifications', { params });
export const markNotificationRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.put('/notifications/read-all');
// Attendance
export const getStudentsForAttendance = (params) => API.get('/attendance/students', { params });
export const saveAttendance = (data) => API.post('/attendance', data);
export const getAttendanceRecords = (params) => API.get('/attendance', { params });
export const getAttendanceRecord = (id) => API.get(`/attendance/${id}`);
export const deleteAttendanceRecord = (id) => API.delete(`/attendance/${id}`);
export const getAttendanceSummary = (params) => API.get('/attendance/summary', { params });
export const getMyAttendance = () => API.get('/attendance/my-attendance');

// Reports
export const getReportPreview = (params) => API.get('/reports/preview', { params });
export const exportReport = (params) => API.get('/reports/export', { params, responseType: 'blob' });

export default API;
