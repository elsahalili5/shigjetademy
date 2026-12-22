# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Schools, academies, training centres and independent educators who run teaching operations. The primary day-to-day user is deliberately undecided for now (user said it is not necessary yet); the marketing site addresses all four organization types.

## Product Purpose

Shigjetademy is an education-management platform (SaaS) that lets a teaching organization run its operations in one place. Success for the homepage: a qualified visitor understands what the platform does and books a demo.

## Positioning

One platform that covers the whole operational loop of a teaching organization, from enrolment through scheduling, attendance, payments, grading and communication. Sharper differentiation is an open decision.

## Capabilities and Constraints

Confirmed capabilities (at or near launch):
- Students and enrolment: student records, enrolment into courses/classes, groups.
- Scheduling and attendance: timetables, sessions, attendance tracking.
- Payments and invoicing: tuition fees, invoices, payment status.
- Grades, reports and messaging: assessments, progress reports, parent/student communication.

Stack: React 19 + TypeScript (Vite) in `client/`, Node/Express + TypeScript API in `server/`, npm workspaces.

Pricing (decided 2026-12-12): no subscriptions or plans. Shigjetademy charges a 3% platform commission on the course fee of every student enrolled and managed through it, whatever the payment method. Schools may collect fees online through Shigjetademy or record cash and bank transfer payments manually; the commission applies either way. It is a platform commission on course fees, not a payment processing fee: UI copy must say "platform commission", never "processing fee", and never describe Shigjetademy as free.

Public schools (decided 2026-12-22): a public organization (Organization.sector = PUBLIC) is never suspended or restricted because of unpaid invoices, for anyone in it: students, lecturers, school admins and owners. The platform admin can't suspend a public organization either, since its fees may be paid by a municipality; private organizations can still be suspended. Its overdue invoices are still shown as overdue, with no grace period and no date access would pause. Only private organizations pause a student's own access 30 days after a fee falls overdue. Copy must never suggest a public school's access can be paused over money.

Undecided: integrations, languages/localization, mobile apps.

## Brand Commitments

- Name: Shigjetademy (from Albanian "shigjeta", arrow).
- Logo (current, supplied by the user 2026-10-08): the "Shigjetademy Teal Graduation Logo", a lowercase wordmark "shigjetademy" with "shigjeta" in deep navy and "demy" in teal green (~#0a9a6e), and a teal graduation cap sitting over the "de". Original file (navy version, current): `client/src/assets/brand/Shigjetademy Teal Graduation Logo.png`; trimmed copy used in the site: `client/src/assets/brand/shigjetademy-wordmark.png`; favicon is the cap alone. The logo must be used as supplied (no recolouring or redrawing).
- Previous logo, retired 2026-10-08: a circular mark of a navy arc and diagonal arrow shaft with green arc segments. Its arc geometry still appears as decoration (the `Arcs` component) on navy panels; whether to keep that ornament is an open decision.
- Brand colours in use on the site: navy #142a3d and green #1fb08b, plus kraft, coral and slate accents. The new logo's teal (~#0a9a6e) is close to but not the same as the site green; aligning them is an open decision.
- The user asked for a modern, clean, premium, professional and minimal feel, with modern SaaS platforms like Deel as an explicit reference, but with its own identity.

## Evidence on Hand

- Logo image (user supplied): the teal graduation wordmark above.
- No customers, testimonials, metrics, press, or certifications exist yet. The only pricing is the 3% platform commission on course fees. Do not fabricate any of them. Product demonstration data in UI previews must be clearly illustrative.

## Product Principles

1. One place for the whole operation: every feature is shown as part of one connected loop, not a pile of modules.
2. Serves any size: from a single educator to a multi-branch academy.
3. Honest before impressive: show the product working instead of claiming results we do not have.
4. The primary action is booking a demo.
