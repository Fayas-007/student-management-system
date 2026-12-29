export type Student = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  createdAt: string;
  // The batch of the first program
  batchId: number | null;
  batchName: string | null;
  programs: StudentProgram[];
  // Only when one student is loaded, not in lists
  pastStudies: PastStudy[] | null;
};

// A program that a student follows. finished: its batch has graduated.
export type StudentProgram = {
  // null: a batch from before programs existed
  programId: number | null;
  programCode: string | null;
  programName: string | null;
  title: string | null;
  batchId: number | null;
  batchName: string | null;
  finished: boolean;
};

// A degree, diploma or exam from before, at any institute
export type PastStudy = {
  id: number;
  title: string;
  name: string;
  institute: string | null;
  finishedYear: number | null;
};

export type Course = {
  id: number;
  departmentId: number | null;
  code: string;
  name: string;
  description: string | null;
  credits: number;
  createdAt: string;
};

export type Enrollment = {
  id: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  offeringId: number;
  termName: string;
  termStartDate: string;
  enrolledAt: string;
  grade: string | null;
};

export type Term = {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  current: boolean;
};

export type Batch = {
  id: number;
  departmentId: number;
  departmentName: string;
  name: string;
  startDate: string | null;
  status: string;
  studentCount: number;
  programId: number | null;
  programCode: string | null;
  programName: string | null;
  expectedEndDate: string | null;
};

export type Department = {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
};

export type Program = {
  id: number;
  departmentId: number;
  departmentName: string;
  code: string;
  name: string;
  // The title, such as "HND". See lib/titles.ts.
  level: string | null;
  durationMonths: number;
  description: string | null;
  status: "ACTIVE" | "ARCHIVED";
};

export type ProgramCourse = {
  courseId: number;
  courseCode: string;
  courseName: string;
  credits: number | null;
  semester: number;
  core: boolean;
};

export type Teacher = {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  departmentId: number | null;
  departmentName: string | null;
  jobTitle: string | null;
};

export type Offering = {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  credits: number | null;
  termId: number;
  termName: string;
  teacherId: number | null;
  teacherName: string | null;
  batchId: number | null;
  batchName: string | null;
  capacity: number | null;
  enrolledCount: number;
  status: string;
  startDate: string | null;
  endDate: string | null;
  durationWeeks: number | null;
};

export type MyCourse = {
  offering: Offering;
  grade: string | null;
  enrolledAt: string;
};

export type EnrollBatchResult = {
  totalStudents: number;
  enrolled: number;
  alreadyEnrolled: number;
  skippedFull: number;
};

export type FileInfo = {
  id: number;
  name: string;
  sizeBytes: number;
};

export type SubmissionInfo = {
  id: number;
  textAnswer: string | null;
  files: FileInfo[];
  status: "SUBMITTED" | "GRADED";
  submittedAt: string;
  late: boolean;
  marks: number | null;
  feedback: string | null;
  gradedAt: string | null;
};

export type Assignment = {
  id: number;
  offeringId: number;
  courseCode: string;
  courseName: string;
  termName: string;
  batchName: string | null;
  title: string;
  description: string | null;
  dueAt: string;
  maxMarks: number;
  weightPercent: number;
  allowLate: boolean;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  publishedAt: string | null;
  files: FileInfo[];
  submissionCount: number | null;
  mySubmission: SubmissionInfo | null;
};

// Work that waits for marks. id is the id of the submission.
export type WaitingWork = {
  id: number;
  assignmentId: number;
  studentName: string;
  submittedAt: string;
  late: boolean;
};

export type InstituteStats = {
  accounts: number;
  // Waiting for approval, with a confirmed email
  waitingAccounts: number;
  students: number;
  approvedStudents: number;
  teachers: number;
  admins: number;
  studentsWithoutBatch: number;
  studentsWithoutProgram: number;
  enrollments: number;
  departments: number;
  programs: number;
  courses: number;
  offeringsWithoutTeacher: number;
};

export type StudentSubmission = {
  studentId: number;
  studentName: string;
  studentEmail: string;
  enrolled: boolean;
  submission: SubmissionInfo | null;
};

export type AssessmentKind = "EXAM" | "QUIZ" | "PRACTICAL" | "OTHER";

export type Assessment = {
  id: number;
  offeringId: number;
  title: string;
  kind: AssessmentKind;
  maxMarks: number;
  weightPercent: number;
  heldOn: string | null;
  published: boolean;
  markedCount: number;
  studentCount: number;
};

export type StudentMark = {
  studentId: number;
  studentName: string;
  studentEmail: string;
  marks: number | null;
  remarks: string | null;
};

export type ResultItem = {
  id: number;
  kind: "ASSIGNMENT" | AssessmentKind;
  title: string;
  maxMarks: number;
  weightPercent: number;
};

export type ItemMark = {
  state: "MARKED" | "NOT_SUBMITTED" | "CAN_SUBMIT" | "NOT_MARKED";
  marks: number | null;
};

// marks has one entry per item of the offering, in the same order.
export type ResultRow = {
  studentId: number;
  studentName: string;
  studentEmail: string;
  marks: ItemMark[];
  totalPercent: number | null;
  grade: string | null;
  gradePoints: number | null;
  published: {
    totalPercent: number;
    grade: string;
    gradePoints: number;
    publishedAt: string;
  } | null;
  outOfDate: boolean;
};

export type OfferingResults = {
  offeringId: number;
  courseCode: string;
  courseName: string;
  termName: string;
  batchName: string | null;
  weightTotal: number;
  items: ResultItem[];
  rows: ResultRow[];
  problems: string[];
};

export type MyResult = {
  offeringId: number;
  courseCode: string;
  courseName: string;
  termName: string;
  credits: number;
  totalPercent: number;
  grade: string;
  gradePoints: number;
  publishedAt: string;
  countsInGpa: boolean;
};

export type MyExam = {
  id: number;
  courseCode: string;
  courseName: string;
  termName: string;
  title: string;
  kind: AssessmentKind;
  heldOn: string | null;
  maxMarks: number;
  weightPercent: number;
  marks: number | null;
  remarks: string | null;
};

export type MyResults = {
  gpa: number | null;
  gpaCredits: number;
  results: MyResult[];
  exams: MyExam[];
};

// An account. Students and teachers also have a profile, with a name.
export type User = {
  id: number;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  createdAt: string;
  // False: the person made this account, and it waits for an administrator.
  approved: boolean;
  emailVerified: boolean;
  // A new login token, when administrators change their own email.
  token: string | null;
  studentId: number | null;
  teacherId: number | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  departmentId: number | null;
  jobTitle: string | null;
};
