# Nexora design brief

## 0. What is built now (28 December 2026)

The owner chose a more colourful look after using the first version. Where this section and the rest of the document differ, this section wins.

- **Colour per area:** teal for subjects, blue for people, orange for assignments, violet for results, rose for announcements, slate for the structure of the institute. The menu, page headers, number tiles and icons all use it. A subject, department or person also has a colour that comes from its name. The maps are in `frontend/lib/tones.ts`.
- **Menu:** light, with coloured icons, numbers for waiting work, the current term and the user at the bottom.
- **Green area with small drawings:** the welcome part of the home pages, with a photo next to it. Page headers have the drawings in the colour of their area, or a clear photo on the right half (above the text on small windows). A page about one subject has the colour and the photo of the subject.
- **Dark theme:** black page, neutral grey panels, teal as the only accent. Areas have no colour of their own; amber, red and green only carry a meaning.
- **Animation:** short and once: the parts of a page come up one after the other when it opens (`data-page`, `data-cascade`), never again when data loads anew. The start page also moves while you scroll (`reveal`, `glide`). Without support for this, or when the device asks for reduced motion, everything is simply there.
- **Empty lists:** a small picture, what is missing, and what to do next. The home pages show first steps that tick themselves. Never show invented numbers.
- **Text on a drawing:** normal text colour, or white on a cover. Drawings stay at 12% on covers and 15% on page headers, so the text keeps AA contrast.

The redesign is done. Follow this for new pages and changes.

The goal: an admin, teacher and student portal that feels like a well-made modern product, **not an AI-generated template**. Calm, dense where it helps, fast to scan, easy on a phone for students.

**Window sizes.** The pages choose their columns by the width of the content, not of the window, because the menu takes part of it: use `@lg:`, `@2xl:` or `@4xl:` in a page, not `lg:`. Below 1024 px the menu shows only its icons and opens over the page. A table that does not fit shows its rows as small blocks (`DataTable` does this by itself).

## 1. Principles

1. **Tasks first.** Every screen answers "what do I do here?" in one glance. Titles are plain nouns ("Batches"), actions are plain verbs ("Add batch").
2. **One accent, used rarely.** Colour carries meaning (primary action, selected, status), never decoration.
3. **Flat and quiet.** Borders instead of shadows. Shadows only on things that float (menus, sheets, dialogs).
4. **Real content only.** Real numbers, real names, real empty states. No stock illustrations, no placeholder marketing lines, no fake charts.
5. **Everything has four states:** loading (skeleton), empty (says what to do next), error (says what failed and how to retry), and success.

## 2. What to avoid (the AI-template tells)

Pill or bubble badges with a dot, gradients and glow, huge hero headlines, all-caps letter-spaced eyebrow labels, identical rounded cards in a grid, soft drop shadows on every card, a dark navy sidebar with a glowing active item, emoji as icons, centered marketing copy inside the app, rainbow stat tiles, decorative blobs, and generic phrases ("Unlock the power of...", "Seamless", "Empower").

## 3. Tokens

Light theme (these are already in the earlier prepared `globals.css`):

| Token | Value | Use |
|---|---|---|
| paper | `#f5f7f8` | page background |
| surface | `#ffffff` | panels, tables, inputs |
| line | `#e1e5e9` / strong `#c9d1d8` | borders |
| ink | `#1e2a32` | main text |
| muted | `#5b6872` | secondary text |
| subtle | `#7a8791` | placeholders, hints |
| accent | `#0b6e6e` (hover `#085858`, soft `#e3f1f0`) | the only brand colour |
| danger / warn / ok | `#b42318` / `#8a5a00` / `#1a7f4b`, each with a soft tint | status only |

Dark theme (add after light is done; check every pair for WCAG AA contrast before using): paper `#0e1316`, surface `#151b20`, line `#263038`, ink `#e6ecef`, muted `#9aa8b1`, accent `#3fb8b0`. Follow the system setting, with a toggle in the avatar menu.

- **Type:** Public Sans only. Scale 12 / 13 / 14 (body in tables and forms) / 16 / 20 / 24 / 30. Weights 400, 500, 600. Page titles 24 at 600. Use `tabular-nums` for every number column.
- **Spacing:** a 4px grid. Page padding 24 on desktop, 16 on phones.
- **Radii:** 6px controls and badges, 10px panels and sheets. Nothing else.
- **Motion:** 150ms ease-out for hover and focus, 200ms for sheets and menus, at most 500ms for a page that opens. Respect `prefers-reduced-motion`.
- **Focus:** a visible 2px accent outline on everything that can be focused.

## 4. App shell (all roles)

- **Sidebar:** 240px, light, grouped with quiet sentence-case labels. Collapses to a 64px icon rail (remember the choice). The active item has a soft tint and medium weight. Role decides the items (see section 6).
- **Top bar:** breadcrumbs on the left, a search field that opens a **command palette** (Ctrl+K: jump to a page, a person, a batch, a subject), the **notifications bell** with an unread count, and the avatar menu (profile, theme, log out).
- **Phones:** the sidebar becomes a drawer. For **students** add a bottom tab bar (Home, Subjects, Assignments, Results) because that is where they live.
- The content area has a max width of about 1200px for forms and detail pages. Tables may use the full width.

## 5. Page patterns

**List page (people, batches, subjects, offerings, submissions):**
title and count on the left, one primary button on the right. Under it: a search field and **filter chips** (role, program, term, status). The table has a sticky header, a light header row (sentence case, 12px muted, no dark band), roomy 44px rows, hover tint, a row action menu (three dots) and checkboxes for bulk actions. Pagination at the bottom (the backend must paginate). Phones: the table becomes stacked rows or scrolls horizontally with the first column fixed.

**Create and edit:** a **side sheet** (slides in from the right) for short forms, a full page for long ones. Validation inline under the field, on blur and on submit. Destructive actions use a confirm dialog that names the thing being deleted.

**Detail page (a batch, an offering, an assignment):** header with the name and a status badge, tabs below (Overview, Students, Assignments...), a narrow side panel for metadata. Show what needs attention first.

**Status badges:** text only, small, tinted background, no dot. Draft is grey, Published is accent-soft, Due soon and Late are amber, Graded and Passed are green, Overdue and Failed are red.

## 6. Role home screens

- **Admin:** at most four plain number tiles (students, active batches, open offerings, unassigned teachers), then "Needs attention" lists: batches ending within 60 days, offerings with no teacher, students with no batch. Quick links to the common create actions.
- **Teacher:** a **"To mark" queue** (submissions waiting, oldest first), upcoming deadlines for their offerings, and their offerings as a compact list with student counts.
- **Student:** a **"Due soon" timeline** (next 7 days, with time left), current subjects with the next deadline on each, latest marks and feedback, announcements. A Results page with one row per subject, grade, and the GPA at the top.

## 7. Components to build first (shared, in `components/ui/`)

Button, IconButton, Input, Textarea, Select, Combobox, DatePicker, Checkbox, Table (with sticky header, sorting, selection), Badge, Tabs, Sheet, Dialog, ConfirmDialog, Menu, Toast, Skeleton, EmptyState, ErrorState, Avatar, Breadcrumbs, CommandPalette, FileDropzone, Progress. Prefer accessible primitives (Radix or shadcn/ui, restyled with the tokens above). **Ask the owner before adding a dependency.** A default shadcn look counts as a template tell, so always restyle it.

## 8. Public and sign-in pages

- **Home (`/`):** what Nexora is with a photo, the three roles with pictures of the app, the main functions, how a subject runs, how to start, and questions. Only things the app really does: no invented numbers, reviews or customers.
- **Sign in, register, verify, forgot, reset:** the centered narrow form already prepared (wordmark, title, one panel). Keep them as is, then polish spacing and error states.

## 9. Content and accessibility

- Sentence case everywhere. Short, plain English. Errors say what happened and what to do, not "Something went wrong".
- WCAG AA contrast, full keyboard use, labels on every field, `aria-live` for toasts, touch targets at least 40px, table headers marked up as headers.
- Dates in the institute's time zone (Asia/Colombo) with a readable format ("Fri 9 Jan, 11:59 pm"), and relative time for deadlines ("in 2 days").

## 10. Build order for the redesign

1. Tokens, font, and the app shell (sidebar, top bar, command palette skeleton).
2. The shared components in section 7.
3. Admin pages (People, Departments, Programs, Batches, Terms, Subjects, Offerings, Enrollments), one at a time, replacing the old giant pages instead of patching them.
4. Teacher pages, then student pages.
5. Home and sign-in polish, dark mode, final accessibility pass.

**A page is done when:** it has loading, empty and error states; works by keyboard; looks right at 1440px and 390px wide; has no console errors; `npx tsc --noEmit` and ESLint are clean for the files touched; and you have shown me screenshots at both widths (use Playwright or the browser; ask me before adding it as a dev dependency).
