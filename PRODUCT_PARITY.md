# NovaForma — roadmap to production parity

The current application is a functional front-end prototype inspired by the workflow of IZILearn, with a different visual identity. It includes a public site, local authentication, CRM, contacts, companies, financing, billing, LMS programs, agenda, sessions, attendance, CFA, trainers, Qualiopi, BPF, audit history, messaging, and organization settings.

Demo access:

- Email: `direction@novaforma.fr`
- Password: `Demo2026!`

Data is currently stored in the browser with `localStorage`. This is useful for design and workflow validation, but it is not appropriate for production or compliance evidence.

## What is needed for real parity

### 1. Backend and database

Create a Supabase project in the EU region, then add `.env.local` with:

```text
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Do not commit service-role keys. The production schema should include at least:

- `organizations`, `profiles`, `memberships`, `roles`
- `contacts`, `companies`, `opportunities`, `activities`
- `programs`, `modules`, `lessons`, `quizzes`, `enrollments`, `progress_events`
- `sessions`, `session_slots`, `trainers`, `rooms`, `attendance_records`
- `funding_cases`, `quotes`, `invoices`, `invoice_lines`, `payments`, `credit_notes`
- `quality_indicators`, `quality_evidence`, `quality_actions`
- `apprenticeships`, `cfa_missions`, `logbook_entries`
- `notifications`, `conversations`, `messages`
- `audit_entries`, `generated_documents`, `document_signatures`

Every business table needs an `organization_id` and Row Level Security policies. Users must only read and modify organizations to which they belong.

### 2. Authentication and permissions

Replace the local demo login with Supabase Auth. Implement roles equivalent to:

- Super administrator
- Commercial administrator
- Pedagogical manager
- Trainer
- Learner / apprentice
- Company contact
- Funder

The sidebar and every server operation must enforce permissions. Hiding a menu item is not a security boundary.

### 3. Real connected workflows

Connect the modules so that a single record drives the complete process:

1. Catalogue request creates the contact and CRM opportunity.
2. A won opportunity creates an enrollment and funding case.
3. The enrollment generates the agreement, invitation, needs assessment, and session registration.
4. Session slots generate attendance sheets.
5. Signed attendance unlocks completion certificates and invoicing.
6. Every operation updates the audit history and relevant Qualiopi evidence.

### 4. Documents and electronic signatures

Generate versioned PDF/DOCX documents on the server for:

- Training programs
- Quotes and invoices
- Agreements and contracts
- Invitations
- Attendance sheets
- Completion certificates
- Satisfaction questionnaires
- BPF and audit exports

Public signing links must use short-lived, single-purpose tokens. Signed records must become immutable. Store the source data, rendered document, signer identity, timestamp, IP/user-agent where lawful, and a SHA-256 digest.

### 5. Billing and payments

Create a Stripe account and connect it through server-side functions for:

- Subscription checkout and customer portal
- Invoice payments
- Webhook-based payment status updates
- Credit notes and continuous invoice numbering

Never trust payment status returned by the browser; verify Stripe webhooks on the server.

### 6. E-mail, storage, and scheduled work

Choose an e-mail provider such as Brevo or Resend for invitations, reminders, signatures, and payment messages. Use private object storage for evidence and generated documents. Add scheduled jobs for overdue invoices, missing signatures, expiring evidence, upcoming sessions, and incomplete learner work.

### 7. Compliance and operations

Before launch, prepare:

- Privacy policy, terms, data-processing agreement, and retention rules
- EU hosting and backup policy
- Data export and deletion procedures
- Error monitoring and audit review
- Automated tests for permissions, invoice numbering, signatures, and attendance locking
- Separate staging and production environments

## Recommended implementation order

1. Supabase schema, authentication, organizations, roles, and RLS
2. CRM, contacts, companies, programs, and sessions
3. Enrollment workflow and attendance signatures
4. Quotes, invoices, payments, and document generation
5. Learner, trainer, company, and funder portals
6. Qualiopi evidence, BPF, immutable audit chain, and exports
7. Notifications, messaging, catalogue site, onboarding, and subscription billing
8. Automated tests, security review, accessibility review, and production deployment

## Decisions needed from the owner

- Final product name, logo, colors, and domain
- Legal company identity and declaration-of-activity details
- Countries and languages to support
- Exact roles and subscription plans
- Supabase, Stripe, and e-mail-provider accounts
- Required document templates and legal wording
- Whether CFA, FIPU, RNCP/RS, and public catalogue features are in the first launch

Do not copy IZILearn branding, protected content, images, or source code. Reproduce the useful workflow with your own identity, wording, templates, and implementation.
