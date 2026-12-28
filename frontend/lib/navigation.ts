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
import type { AreaTone } from "./tones";

export type Role = "ADMIN" | "TEACHER" | "STUDENT";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  tone: AreaTone;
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
      { href: "/dashboard", label: "Home", icon: House, tone: "teal", roles: ["ADMIN", "TEACHER", "STUDENT"], tab: "Home", keywords: "dashboard" },
      { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone, tone: "rose", roles: ["ADMIN", "TEACHER", "STUDENT"], keywords: "news" },
    ],
  },
  {
    label: "Teaching",
    items: [
      { href: "/dashboard/offerings", label: "Course offerings", icon: Presentation, tone: "teal", roles: ["TEACHER"], keywords: "classes" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", roles: ["TEACHER"], keywords: "submissions marking" },
      { href: "/dashboard/results", label: "Exams and results", icon: Award, tone: "violet", roles: ["TEACHER"], keywords: "quizzes marks grades publish" },
      { href: "/dashboard/students", label: "Students", icon: GraduationCap, tone: "blue", roles: ["TEACHER"] },
      { href: "/dashboard/enrollments", label: "Enrollments", icon: ClipboardList, tone: "blue", roles: ["TEACHER"] },
      { href: "/dashboard/courses", label: "Courses", icon: BookOpen, tone: "teal", roles: ["TEACHER"], keywords: "subjects" },
    ],
  },
  {
    label: "Learning",
    items: [
      { href: "/dashboard/my-courses", label: "My courses", icon: BookOpen, tone: "teal", roles: ["STUDENT"], tab: "Courses" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", roles: ["STUDENT"], tab: "Assignments", keywords: "submissions homework" },
      { href: "/dashboard/results", label: "Results", icon: Award, tone: "violet", roles: ["STUDENT"], tab: "Results", keywords: "grades gpa exams marks" },
      { href: "/dashboard/course-catalog", label: "Course catalog", icon: Library, tone: "teal", roles: ["STUDENT"], keywords: "subjects" },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/dashboard/people", label: "People", icon: Users, tone: "blue", roles: ["ADMIN"], keywords: "people users students teachers admins" },
      { href: "/dashboard/students", label: "Students", icon: GraduationCap, tone: "blue", roles: ["ADMIN"] },
      { href: "/dashboard/enrollments", label: "Enrollments", icon: ClipboardList, tone: "blue", roles: ["ADMIN"] },
    ],
  },
  {
    label: "Courses",
    items: [
      { href: "/dashboard/courses", label: "Courses", icon: BookOpen, tone: "teal", roles: ["ADMIN"], keywords: "subjects" },
      { href: "/dashboard/offerings", label: "Course offerings", icon: Presentation, tone: "teal", roles: ["ADMIN"], keywords: "classes" },
      { href: "/dashboard/assignments", label: "Assignments", icon: FileText, tone: "orange", roles: ["ADMIN"], keywords: "submissions" },
      { href: "/dashboard/results", label: "Exams and results", icon: Award, tone: "violet", roles: ["ADMIN"], keywords: "quizzes marks grades publish" },
    ],
  },
  {
    label: "Institute",
    items: [
      { href: "/dashboard/departments", label: "Departments", icon: Building2, tone: "slate", roles: ["ADMIN"] },
      { href: "/dashboard/programs", label: "Programs", icon: Library, tone: "slate", roles: ["ADMIN"], keywords: "curriculum semesters" },
      { href: "/dashboard/batches", label: "Batches", icon: Layers, tone: "slate", roles: ["ADMIN"] },
      { href: "/dashboard/terms", label: "Terms", icon: CalendarDays, tone: "slate", roles: ["ADMIN"], keywords: "semesters" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/profile", label: "My profile", icon: User, tone: "blue", roles: ["TEACHER", "STUDENT"], keywords: "account" },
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
