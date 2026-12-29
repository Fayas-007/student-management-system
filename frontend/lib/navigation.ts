import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  House,
  Layers,
  Library,
  Megaphone,
  Presentation,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { PhotoName } from "./photos";
import type { AreaTone } from "./tones";

export type Role = "ADMIN" | "TEACHER" | "STUDENT";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  tone: AreaTone;
  // At the top of the page
  photo: PhotoName;
  roles: Role[];
  // Shorter label for the bottom bar on a student's phone. Without it, the item is
  // only in the menu. Keep the bar at four: Home, Courses, Assignments, Results.
  tab?: string;
  // Other words that find the page in the search (Ctrl+K)
  keywords?: string;
};

// The one place to add a page: the sidebar, the phone menu, the phone's bottom bar,
// the breadcrumbs and the search all read this list. A group without a label has no
// heading, and a group is hidden when the user's role has nothing in it.
export const navigation: { label?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/dashboard", label: "Home", icon: House, tone: "teal", photo: "windows", roles: ["ADMIN", "TEACHER", "STUDENT"], tab: "Home", keywords: "dashboard" },
      { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone, tone: "rose", photo: "windows", roles: ["ADMIN", "TEACHER", "STUDENT"], keywords: "news" },
    ],
  },
  {
    label: "Teaching",
    items: [
      { href: "/dashboard/offerings", label: "Subject offerings", icon: Presentation, tone: "teal", photo: "hall", roles: ["TEACHER"], keywords: "classes" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", photo: "writing", roles: ["TEACHER"], keywords: "submissions marking" },
      { href: "/dashboard/results", label: "Exams and results", icon: Award, tone: "violet", photo: "cap", roles: ["TEACHER"], keywords: "quizzes marks grades publish" },
      { href: "/dashboard/students", label: "Students", icon: GraduationCap, tone: "blue", photo: "teamwork", roles: ["TEACHER"] },
      { href: "/dashboard/enrollments", label: "Enrollments", icon: ClipboardList, tone: "blue", photo: "meeting", roles: ["TEACHER"] },
      { href: "/dashboard/subjects", label: "Subjects", icon: BookOpen, tone: "teal", photo: "books", roles: ["TEACHER"], keywords: "courses modules" },
    ],
  },
  {
    label: "Learning",
    items: [
      { href: "/dashboard/my-subjects", label: "My subjects", icon: BookOpen, tone: "teal", photo: "books", roles: ["STUDENT"], tab: "Subjects" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", photo: "writing", roles: ["STUDENT"], tab: "Assignments", keywords: "submissions homework" },
      { href: "/dashboard/results", label: "Results", icon: Award, tone: "violet", photo: "cap", roles: ["STUDENT"], tab: "Results", keywords: "grades gpa exams marks" },
      { href: "/dashboard/subject-catalog", label: "Subject catalog", icon: Library, tone: "teal", photo: "shelves", roles: ["STUDENT"], keywords: "courses modules" },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/dashboard/people", label: "Users", icon: Users, tone: "blue", photo: "communication", roles: ["ADMIN"], keywords: "people accounts students teachers admins" },
      { href: "/dashboard/students", label: "Students", icon: GraduationCap, tone: "blue", photo: "teamwork", roles: ["ADMIN"] },
      { href: "/dashboard/enrollments", label: "Enrollments", icon: ClipboardList, tone: "blue", photo: "meeting", roles: ["ADMIN"] },
    ],
  },
  {
    label: "Subjects",
    items: [
      { href: "/dashboard/subjects", label: "Subjects", icon: BookOpen, tone: "teal", photo: "books", roles: ["ADMIN"], keywords: "courses modules" },
      { href: "/dashboard/offerings", label: "Subject offerings", icon: Presentation, tone: "teal", photo: "hall", roles: ["ADMIN"], keywords: "classes" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", photo: "writing", roles: ["ADMIN"], keywords: "submissions" },
      { href: "/dashboard/results", label: "Exams and results", icon: Award, tone: "violet", photo: "cap", roles: ["ADMIN"], keywords: "quizzes marks grades publish" },
    ],
  },
  {
    label: "Institute",
    items: [
      { href: "/dashboard/departments", label: "Departments", icon: Building2, tone: "slate", photo: "readingRoom", roles: ["ADMIN"] },
      { href: "/dashboard/programs", label: "Programs", icon: Library, tone: "slate", photo: "ideas", roles: ["ADMIN"], keywords: "degrees diplomas curriculum semesters" },
      { href: "/dashboard/batches", label: "Batches", icon: Layers, tone: "slate", photo: "management", roles: ["ADMIN"] },
      { href: "/dashboard/terms", label: "Terms", icon: CalendarDays, tone: "slate", photo: "planning", roles: ["ADMIN"], keywords: "semesters" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/profile", label: "My profile", icon: User, tone: "blue", photo: "readingRoom", roles: ["TEACHER", "STUDENT"], keywords: "account" },
    ],
  },
];

export function navigationFor(role: Role) {
  return navigation
    .map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role)) }))
    .filter((group) => group.items.length > 0);
}

// Home is only active on its own page. Other items also cover the pages under them.
export function isActive(item: NavItem, pathname: string) {
  return pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
}

// False for a page that is in the menu of other roles only. The server checks the role
// too; this shows a clear message instead of a page full of errors.
export function mayOpen(role: Role, pathname: string) {
  const owners = navigation.flatMap((group) => group.items).filter((item) => isActive(item, pathname));
  return owners.length === 0 || owners.some((item) => item.roles.includes(role));
}
