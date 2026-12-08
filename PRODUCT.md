# Product

<!-- impeccable:product-schema 1 -->

> Written 2026-12-08 without a live interview (session was unattended). Facts come from `../question_answers.md` (source of truth), the user's messages, and saved project memory. Lines marked *(inferred)* were not confirmed in an interview.

## Platform

web

## Users

- **Primary:** a rural Telugu-speaking family (often low literacy) trying to understand its government insurance papers: PMFBY crop insurance, Ayushman Bharat health cover, PMJJBY life cover. Didi talks to the family, not to the field volunteer.
- **Secondary, for this prototype:** the hackathon judges (PBMT Suraksha Saathi, build day 2026-12-09, presentations 2026-12-10). *(inferred: judges see the landing first)*

## Product Purpose

Suraksha Saathi turns insurance documents into plain spoken Telugu. The family uploads a photo or PDF of a paper and asks Didi questions. Didi answers: what the paper covers, how much money, and which deadlines apply (for example, the 72-hour crop-loss intimation). It works even with no signal. Success means a family meets its deadlines and claims what it is owed.

## Positioning

A 3D character, **Didi**, acts as the educated elder sister in the house. She speaks Telugu (via Gemini Live), explains with pictures instead of charts, and always shows the source passage from the document she read. A deterministic layer owns every number, so Didi never invents an amount.

## Operating Context

- Desktop first, mobile later.
- Network is weak or absent. Work is saved on the phone and travels later by trust-campus Wi-Fi or by SMS for urgent intimations. With no network, the app falls back to normal mode showing cached documents.
- Daily batch ingestion keeps only the important facts from uploaded documents.
- Voice: Gemini Live with barge-in. On a weak network the plan is push-to-talk.

## Capabilities and Constraints

- Telugu is the primary language. A Telugu/English toggle was requested on 2026-12-08 for the demo. Kannada and Tamil are out of scope.
- Seven expressions (neutral, happy, reassuring, thinking, concerned, worried, apologetic). Gemini may never set *worried*.
- Numbers appear on cards and are spoken from pre-generated clips.
- Didi never says "sent" without a server acknowledgement (ACK).
- Telugu copy is a machine draft until a native speaker reviews it.
- **Open:** who uploads documents (the family or the volunteer).

## Brand Commitments

- Trust: Prashanti Balamandira Trust (PBMT). Product name: సురక్ష సాథి (Suraksha Saathi).
- PBMT saffron and maroon palette (PRODUCT spec §10). Black body text.
- Character name in Telugu script: దీదీ (Didi). She is a 3D GLB in salwar kameez.

## Evidence on Hand

- Didi GLB model and the presentation study: `../didi-3d-presentation.md`.
- Pre-generated Telugu voice clips: `src/didi/voice.ts`.
- All family, policy and document data is **sample data** and must be labelled as such.
- There are no real testimonials, user counts or partner logos. Never fabricate them.

## Product Principles

1. Show the source: every answer points at the paper it came from.
2. Pictures and voice before text. No charts.
3. Offline is a normal state, not an error.
4. Numbers come from code, never from the model.
5. Didi is family, not a salesperson.

## Accessibility & Inclusion

Low-literacy users: large Telugu type (18px body or larger), icons paired with words, audio for every key fact, 44px or larger targets, and reduced-motion support.
