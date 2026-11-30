# Product Requirements Document (PRD)

## Career Guidance Portal --- Frontend-Only Application

**Document version:** 1.0\
**Date:** 10 November 2026\
**Product type:** Responsive web application\
**Implementation scope:** Frontend only

------------------------------------------------------------------------

## 1. Product Overview

Career Guidance Portal is a centralized career-development and
placement-preparation web application. It helps students organize their
learning, practise data structures and algorithms (DSA), prepare for
technical and HR interviews, create professional resumes, and monitor
placement readiness.

The application supports three distinct experiences:

1.  **Student Dashboard** --- personalized learning, preparation, and
    progress tracking.
2.  **General User Dashboard** --- access to career guidance and
    learning resources.
3.  **Admin Dashboard** --- simulated administration and platform-wide
    analytics.

This release is strictly frontend-only. It must not include a
Node.js/Express backend, REST API server, MongoDB database, Mongoose
models, or real server-side authentication.

## 2. Product Goals

-   Provide a polished, easy-to-use career preparation workspace.
-   Bring DSA, interview preparation, resume building, learning
    resources, and placement preparation into one interface.
-   Give each role a distinct dashboard and navigation experience.
-   Make progress visible through charts, statistics, and completion
    indicators.
-   Demonstrate a complete, interactive frontend suitable for a
    portfolio project.

## 3. Non-Goals and Scope Boundaries

### In scope

-   React-based user interface and client-side routing.
-   Simulated login, registration, and role selection.
-   Role-aware navigation and protected frontend routes.
-   Reusable UI components and responsive layouts.
-   Preloaded sample data.
-   Client-side CRUD interactions where applicable.
-   Browser localStorage persistence.
-   Resume preview and client-side PDF export.
-   Charts and visual progress indicators.

### Out of scope

-   Backend services or server-side code.
-   MongoDB or any other database.
-   Real API integrations.
-   Real account creation, password verification, or secure
    authentication.
-   Real job applications or company integrations.
-   Real-time collaboration or multi-device synchronization.
-   Server-side file storage.

**Security note:** Frontend role checks and localStorage-based login are
demonstration mechanisms only. They are not secure authentication and
must not be presented as production-grade access control.

## 4. Target Users and Roles

### 4.1 Student

A student preparing for internships, placements, and
software-development interviews.

Primary needs: - Understand what to study next. - Practise DSA
questions. - Prepare for technical and HR interviews. - Build and save a
resume. - Track learning and placement preparation.

### 4.2 General User

A registered visitor who wants to explore career guidance and learning
resources without student-specific progress features.

Primary needs: - Browse career resources. - Explore learning topics. -
Save useful resources. - Manage a basic profile.

### 4.3 Admin

A demonstration administrator who manages sample platform content and
reviews simulated platform analytics.

Primary needs: - View platform overview. - Manage sample users and
learning content. - Review usage and engagement statistics.

## 5. Information Architecture and Navigation

### 5.1 Global layout

-   Use a persistent vertical sidebar on the **left** for primary
    navigation.
-   Do not place primary navigation tabs in a top horizontal navbar.
-   Place the page content to the right of the sidebar.
-   Provide a compact top utility area only for page title,
    notifications, and profile actions where useful.
-   Sidebar must support expanded and collapsed states.
-   On mobile, replace the sidebar with an accessible slide-out drawer.
-   Clearly highlight the active route.
-   Display role-appropriate navigation items only.

### 5.2 Public navigation

-   Home
-   About
-   Login
-   Register

### 5.3 Student sidebar

-   Dashboard
-   My Profile
-   DSA Preparation
-   Interview Preparation
-   Resume Builder
-   Placement Preparation
-   Learning Hub
-   My Progress
-   Settings

### 5.4 General user sidebar

-   Dashboard
-   Career Resources
-   Learning Hub
-   Saved Resources
-   My Profile
-   Settings

### 5.5 Admin sidebar

-   Overview
-   User Management
-   Student Management
-   DSA Management
-   Interview Management
-   Placement Resources
-   Learning Resources
-   Analytics
-   Settings

## 6. Functional Requirements

### 6.1 Public website

**Home page** - Present the product name and value proposition. -
Include a clear hero section and primary call to action. - Introduce
DSA, interview preparation, resume building, and placement
preparation. - Show feature cards and a concise product overview. -
Include a footer with navigation links.

**About page** - Explain the purpose of the portal. - Describe its main
learning and preparation modules.

**Login and registration** - Provide validated forms with clear error
messages. - Include demo role selection or clearly documented demo
accounts. - On successful simulated login, redirect users to the
dashboard for their selected role. - Store demo session state in
localStorage. - Provide logout and clear the simulated session. -
Forgot-password page may show a frontend-only confirmation message; it
must not claim to send a real email.

### 6.2 Student dashboard

Display: - Personalized welcome message. - DSA questions solved. -
Interview preparation completion. - Resume completion percentage. -
Placement readiness indicator. - Skills or learning topics completed. -
Weekly learning activity chart. - Recent activity list. - Upcoming tasks
or suggested next steps.

Dashboard figures must be calculated from the available mock and locally
saved data where feasible. Clearly identify any illustrative sample
metrics.

### 6.3 Student profile

Allow the student to view and edit: - Name and profile image/avatar. -
Email and contact details. - College and degree. - Graduation year. -
Skills. - Career interests.

Validate required fields and save changes to localStorage.

### 6.4 DSA preparation

Provide topic categories: - Arrays - Strings - Linked Lists - Stacks -
Queues - Searching - Sorting - Recursion - Trees - Binary Search Trees -
Graphs - Dynamic Programming - Greedy Algorithms - Hashing

Each topic should provide: - Short topic introduction. - Sample practice
questions. - Difficulty label: Easy, Medium, or Hard. - Question details
and explanation/solution where sample content is available. - Search and
difficulty filtering. - Bookmark action. - Mark-completed action. -
Topic and overall progress.

Persist completion and bookmark state locally. Avoid claiming that code
submissions are evaluated unless an actual code-execution service is
implemented; code execution is not part of this PRD.

### 6.5 Programming Learning Hub

Provide learning paths for: - C - C++ - Java - Python - JavaScript -
React.js - SQL

Each learning path should contain: - Overview and learning roadmap. -
Topic list. - Short explanations or learning notes. - Practice exercises
using sample content. - Topic completion tracking.

### 6.6 Interview preparation

Provide categories: - HTML - CSS - JavaScript - React.js - Node.js -
Express.js - MongoDB - SQL - MERN Stack - HR Interview - Technical
Interview

Features: - Search questions. - Filter by category and difficulty. -
Expandable question-and-answer cards. - Bookmark questions. - Mark
questions as completed. - Show category-wise and overall progress. -
Provide a mock-interview practice screen using predefined questions.

The mock interview is a frontend practice experience. It does not
include AI evaluation, speech analysis, or live interviewer
functionality.

### 6.7 Resume builder

Provide editable sections: - Personal information. - Contact details. -
Career objective or summary. - Education. - Technical skills. -
Projects. - Internships and experience. - Certifications. -
Achievements. - Languages.

Features: - Add, edit, and remove repeatable entries. - Select from
multiple professional templates. - Show a live resume preview. - Save
draft data in localStorage. - Reopen and edit saved resume data. -
Export/download the resume as PDF using a suitable client-side library
or browser print workflow.

The exported resume should use a clean, print-friendly layout. Provide
helpful validation for essential fields.

### 6.8 Placement preparation

Provide sections for: - Quantitative aptitude. - Logical reasoning. -
Verbal ability. - Technical preparation. - HR preparation. -
Company-wise preparation. - Sample interview experiences. - Placement
roadmap. - Job/application tracker.

Use clearly labelled sample company and opportunity data. The
application tracker should support local status updates such as Saved,
Applied, Interview, Selected, and Rejected. Do not imply that
applications are submitted to real employers.

### 6.9 General user dashboard

Display: - Welcome message. - Featured career resources. - Recommended
learning topics. - Recently viewed resources. - Saved resources. -
Profile and account settings.

Do not show student-only preparation analytics or admin management
tools.

### 6.10 Admin dashboard

Provide a separate admin layout and sample data for: - Total registered
users. - Total students. - Active users. - DSA question count. -
Interview question count. - Resume activity. - Platform activity. -
Monthly user growth. - Module engagement.

Admin management screens should simulate: - View, add, edit, and delete
users. - Change a sample user's role or active status. - Manage DSA
questions. - Manage interview questions. - Manage placement resources. -
Manage learning resources.

All changes are local demonstration changes stored in React state and/or
localStorage. They do not affect real accounts or a shared platform.

### 6.11 Analytics

**Student analytics** - DSA completion by topic. - Weekly learning
activity. - Interview question completion. - Resume completion. -
Placement preparation progress.

**Admin analytics** - User and student counts. - Registration trend. -
Module engagement. - Resource counts. - Resume activity.

Use Recharts or equivalent React chart components. Include chart titles,
legends, readable labels, and empty states.

## 7. Visual Design Requirements

### 7.1 Design direction

The visual style should feel like a modern, premium education or SaaS
product: clean, confident, spacious, and professional.

Suggested palette: - Deep navy for sidebar and primary brand areas. -
Royal blue for primary actions and active states. - White for cards and
surfaces. - Very light grey for page backgrounds. - Soft lavender or
muted accent colors for secondary highlights.

Use consistent design tokens for: - Colors. - Typography. - Spacing. -
Border radius. - Shadows. - Button sizes. - Form controls.

### 7.2 UI principles

-   Avoid crowded layouts and excessive gradients.
-   Use consistent card alignment and spacing.
-   Keep headings and page hierarchy clear.
-   Use icons consistently.
-   Provide hover, focus, active, disabled, and loading states.
-   Use restrained animations that do not distract.
-   Ensure sufficient color contrast.
-   Use helpful empty states rather than blank screens.

### 7.3 Responsive behavior

-   Desktop: expanded or collapsible left sidebar.
-   Tablet: compact sidebar or drawer.
-   Mobile: off-canvas navigation drawer and single-column content.
-   Charts and tables must adapt to narrow screens.
-   Forms and resume preview must remain usable on mobile.

## 8. Technical Requirements

### Required frontend stack

-   React.js
-   JavaScript
-   HTML5
-   CSS3
-   Tailwind CSS
-   React Router DOM
-   React Context API and React Hooks
-   Lucide React
-   Recharts

Optional client-side libraries may be used for PDF export and
notifications.

### Suggested code organization

``` text
src/
├── assets/
├── components/
│   ├── Sidebar.jsx
│   ├── StatCard.jsx
│   ├── ProgressCard.jsx
│   ├── ChartCard.jsx
│   ├── QuestionCard.jsx
│   ├── SearchBar.jsx
│   ├── FilterDropdown.jsx
│   ├── Modal.jsx
│   ├── Toast.jsx
│   └── ProgressBar.jsx
├── layouts/
│   ├── PublicLayout.jsx
│   ├── StudentLayout.jsx
│   ├── UserLayout.jsx
│   └── AdminLayout.jsx
├── pages/
│   ├── Home.jsx
│   ├── About.jsx
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── ForgotPassword.jsx
│   ├── StudentDashboard.jsx
│   ├── UserDashboard.jsx
│   ├── AdminDashboard.jsx
│   ├── Profile.jsx
│   ├── DSA.jsx
│   ├── Interview.jsx
│   ├── ResumeBuilder.jsx
│   ├── Placement.jsx
│   ├── LearningHub.jsx
│   ├── Progress.jsx
│   └── Settings.jsx
├── context/
│   └── AuthContext.jsx
├── routes/
│   └── AppRoutes.jsx
├── data/
│   ├── users.js
│   ├── dsaQuestions.js
│   ├── interviewQuestions.js
│   ├── learningResources.js
│   └── companies.js
├── hooks/
├── utils/
├── App.jsx
├── main.jsx
└── index.css
```

## 9. Routing and Role Behavior

Use React Router DOM and separate layout wrappers.

Expected route groups: - Public routes: `/`, `/about`, `/login`,
`/register`, `/forgot-password` - Student routes: `/student/*` - General
user routes: `/user/*` - Admin routes: `/admin/*`

Requirements: - Redirect a demo user to the correct dashboard after
login. - Prevent accidental navigation to a different role's pages in
the frontend demo. - Redirect unauthenticated visitors to login for
protected demo routes. - Show a useful not-found page. - Preserve the
active sidebar item when navigating.

These are client-side demonstrations, not secure authorization
boundaries.

## 10. Data and State Management

-   Use JavaScript modules containing realistic sample JSON data.
-   Use React state for interactive UI behavior.
-   Use Context API for the simulated session and shared state where
    appropriate.
-   Use localStorage for demo session, profile edits, bookmarks,
    question completion, resume drafts, and application tracker state.
-   Include sensible initial data so the application looks populated on
    first launch.
-   Handle missing, invalid, or empty localStorage values safely.
-   Provide a reset-demo-data option if practical.

Do not hardcode changing dashboard metrics in multiple places. Derive
them from the relevant sample or saved data.

## 11. Accessibility and Quality

-   Use semantic HTML.
-   Ensure keyboard-accessible navigation and dialogs.
-   Add labels to form controls.
-   Provide visible keyboard focus states.
-   Use descriptive button labels and accessible icon buttons.
-   Avoid relying on color alone to communicate status.
-   Validate forms and show clear inline errors.
-   Handle empty, loading, and error states.
-   Keep components reusable and maintainable.

## 12. Acceptance Criteria

The project is considered complete when:

1.  The landing page, About, Login, Register, and Forgot Password pages
    render correctly.
2.  Demo login supports Student, General User, and Admin roles.
3.  Each role opens its own dashboard and role-specific sidebar.
4.  Primary navigation is on the left, not at the top.
5.  Sidebar collapse, expansion, and mobile drawer work.
6.  All sidebar links navigate to the correct pages.
7.  DSA questions can be searched, filtered, bookmarked, and marked
    completed.
8.  Interview questions can be searched, filtered, bookmarked, and
    marked completed.
9.  Learning topics can be marked complete and progress is updated.
10. Resume information can be edited, previewed, saved, reopened, and
    exported.
11. Placement tracker statuses can be updated.
12. Admin sample records can be added, edited, and deleted.
13. Charts display relevant sample or locally calculated data.
14. Relevant changes persist after refreshing the browser.
15. The interface works on desktop, tablet, and mobile.
16. No backend, database, or real API is required to run the
    application.
17. No visible button or navigation item is left non-functional without
    an explanatory disabled state.

## 13. Suggested Development Phases

**Phase 1 --- Foundation** - Create React project. - Configure Tailwind
CSS and React Router. - Establish color tokens, typography, and reusable
components. - Build public layout and left sidebar.

**Phase 2 --- Authentication Demo** - Build login and registration
screens. - Implement demo role selection. - Add localStorage session
handling and route guards.

**Phase 3 --- Dashboards** - Build separate student, general user, and
admin dashboards. - Add role-specific sidebars and sample statistics.

**Phase 4 --- Learning Modules** - Build DSA preparation. - Build
programming Learning Hub. - Build interview preparation.

**Phase 5 --- Career Tools** - Build resume builder and live preview. -
Build placement preparation and application tracker.

**Phase 6 --- Analytics and Polish** - Add student and admin charts. -
Complete responsive behavior. - Add notifications, validation, empty
states, and accessibility. - Test every route and interaction.

## 14. Final Product Vision

Career Guidance Portal should look and behave like a polished,
professional career-development SaaS application.

The most important priorities are: 1. A beautiful, clean, consistent UI.
2. Left-side role-specific navigation. 3. Three genuinely distinct
dashboard experiences. 4. Interactive DSA and interview preparation. 5.
A professional resume builder with live preview. 6. Placement
preparation and learning roadmaps. 7. Meaningful analytics and progress
tracking. 8. Fully functional frontend interactions using mock data and
localStorage.

Build a complete, cohesive frontend experience. Do not generate backend
code or introduce database dependencies.
