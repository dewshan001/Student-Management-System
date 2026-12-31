export type UserRole = "ADMIN" | "INSTRUCTOR" | "STUDENT";

export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED" | "SUSPENDED";

export type CourseStatus = "OPEN" | "CLOSED" | "ARCHIVED";

export type EnrollmentStatus = "ENROLLED" | "COMPLETED" | "DROPPED";

export type DashboardScope = "ADMIN" | "INSTRUCTOR";

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export interface ExtractedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface EnrollmentDto {
  id: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  instructorName: string;
  credits: number;
  semester: string;
  grade: string | null;
  status: EnrollmentStatus;
  enrolledAt: string;
}

export interface SelfEnrollRequest {
  courseId: number;
}

export interface StudentDto {
  id: number;
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  enrollmentDate: string;
  status: StudentStatus;
  gpa: number | null;
  enrolledCoursesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfileSummaryDto {
  id: number;
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  enrollmentDate: string;
  status: StudentStatus;
  gpa: number | null;
}

export interface StudentDetailDto extends StudentDto {
  enrollments: EnrollmentDto[];
}

export interface StudentPayload {
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
  enrollmentDate?: string | null;
  status?: StudentStatus;
  gpa?: number | null;
}

export interface CourseDto {
  id: number;
  courseCode: string;
  title: string;
  description: string | null;
  credits: number;
  department: string;
  instructorName: string;
  instructorUserId: number | null;
  semester: string;
  maxCapacity: number;
  enrolledCount: number;
  status: CourseStatus;
  enrolledByCurrentUser: boolean;
  currentUserEnrollmentStatus: EnrollmentStatus | null;
  taughtByCurrentUser: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CourseDetailDto extends CourseDto {
  enrollments: EnrollmentDto[];
}

export interface CourseRequest {
  courseCode: string;
  title: string;
  description?: string | null;
  credits: number;
  department: string;
  instructorName: string;
  instructorUserId?: number | null;
  semester: string;
  maxCapacity: number;
  status?: CourseStatus;
}

export type CoursePayload = CourseRequest;

export interface CreateEnrollmentPayload {
  studentId: number;
  courseId: number;
  grade?: string | null;
  status?: EnrollmentStatus;
}

export interface UpdateEnrollmentPayload {
  grade?: string | null;
  status?: EnrollmentStatus;
}

export interface TopCourseDto {
  id: number;
  courseCode: string;
  title: string;
  department: string;
  enrolledCount: number;
  maxCapacity: number;
}

export interface RecentStudentDto {
  id: number;
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  status: StudentStatus;
  gpa: number | null;
  enrollmentDate: string;
  enrolledCoursesCount: number;
}

export interface DashboardStatsDto {
  scope: DashboardScope;
  totalStudents: number;
  activeStudents: number;
  totalCourses: number;
  openCourses: number;
  totalEnrollments: number;
  averageGpa: number;
  studentsByStatus: Record<StudentStatus, number>;
  topCourses: TopCourseDto[];
  recentStudents: RecentStudentDto[];
}

export interface StudentDashboardDto {
  student: StudentProfileSummaryDto;
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  totalCredits: number;
  enrollments: EnrollmentDto[];
  availableCourses: CourseDto[];
}
