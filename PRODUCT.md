# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual Indian landlords who rent out a few houses, flats or rooms themselves (villas split into rooms, small residencies, studio units). They are owner-operators, not companies or agents: they collect rent personally each month by UPI, cash or bank transfer, keep tenant ID copies (Aadhaar and similar), and today track it all in notebooks, WhatsApp chats, Excel sheets, a calculator and paper receipts. They use Rento on a phone as often as on a laptop, typically around the rent due date at the start of the month.

## Product Purpose

Rento is a personal rent ledger: one place to see every property and room, who lives there, what each tenant owes, what has been collected this month and what is still pending. Success means a landlord can record a payment in seconds, know at a glance who has not paid, and stop juggling chats, spreadsheets and paper.

## Positioning

Built for the small Indian owner-landlord rather than property-management companies: rooms inside a property as the core unit, rupee-first money, UPI/cash/bank as first-class payment modes, Indian ID proofs stored privately, and sharing with family, partners or an accountant as Editor or Viewer.

## Operating Context

- Monthly rhythm: rent due on a set day per property; collections cluster at the start of the month.
- Records per room: monthly rent, advance/deposit, tenant name, phone with country code, ID proof type and document.
- Payments: amount, date, mode (UPI, cash, bank or a custom mode), notes; history filtered by property, room, status and period; Excel/CSV export.
- Analytics: monthly collection trends and per-property / per-room breakdowns.
- Sharing: owner invites by email as Editor or Viewer; invite emails are sent.
- Currency: INR by default, other currencies selectable.

## Capabilities and Constraints

- Live at https://rentoforyou.vercel.app on free tiers (Vercel Hobby, Supabase Free, Gmail SMTP, Google sign-in); ongoing cost must stay at ₹0.
- Stack: React 18 + TypeScript + Vite + Tailwind; Supabase for auth, database, private file storage and an invite-email edge function.
- Sign-in by email/password (verified) or Google; first-run profile asks name, phone, location.
- Light and dark themes both exist and must keep working.
- **WhatsApp rent receipts (free stack):** After recording a payment (and from History), Rento builds a branded receipt message and opens WhatsApp via `wa.me` with the text pre-filled. The landlord taps Send. This is not server-side auto-delivery; official WhatsApp Cloud API auto-send is out of scope while staying on ₹0 tooling.

## Brand Commitments

- Name: **Rento** (keep).
- Symbol idea: **house + key** (keep the idea, redesign the mark). The current purple-to-pink gradient keyhole-house is to be replaced.
- Previous theme work: the user asked for a fully black-styled dark theme; dark mode remains a requirement, but the new identity decides its character.

## Evidence on Hand

- No real customers, testimonials, user counts, press or pricing exist. Do not invent any.
- Landing-page demo content (e.g. "Anna Nagar Villa", "Room 101 : Arun Kumar ₹14,000") is illustrative sample data and must be labelled or treated as such.
- Privacy policy at `/privacy.html`; contact rentoapp.official@gmail.com.

## Product Principles

1. The month at a glance: collected vs pending is always the first answer.
2. Rooms and tenants are the unit of work, not abstract "assets".
3. Recording money should feel instant and certain.
4. Tenant documents are private by default.
5. Honest claims only: features are described as they exist today.
