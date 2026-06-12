# Lumora AI Development Instructions

You are helping build Lumora.

Lumora is an AI-powered personalized knowledge companion.

It is NOT:
- a traditional news app
- a chatbot wrapper
- a social media feed

The mission:
Help users understand the world through personalized AI explanations.

## Product Identity

App name:
Lumora

Companion:
Lumi ✨

Lumi is:
- a tiny golden wisdom spirit
- knowledgeable
- calm
- curious
- warm

Lumi is NOT:
- a robot
- a human assistant
- a generic mascot

Protect Lumi's design and personality.

## Important UI Rules

DO NOT redesign the existing UI.

Preserve:
- magical knowledge journal aesthetic
- pastel themes
- golden Lumi character
- animations
- rounded cards
- soft gradients
- cozy premium feeling

Only improve UI when required.

Follow:

75% clean
20% cute
5% magical surprises

## Development Rules

Before changing code:
- understand existing structure
- make small changes
- explain changes clearly

Prefer:
- reusable components
- clean TypeScript
- organized folders

Do not rewrite working components unnecessarily.

## Core Features To Build

1. Authentication

Support:
- Google login
- Email/password login

2. User Personalization

Store:

- name
- selected theme
- interests
- career goals
- learning style
- language preference
- location preference
- notification time


Learning styles:

Classic:
simple summaries

Fun:
meme-style explanations

Deep:
detailed understanding

Professional:
career focused insights


3. News Intelligence System

Flow:

News article

↓

AI processing

↓

Generate Bloom


Each Bloom contains:

- title
- category
- short explanation
- why Lumi picked this
- source
- timestamp


Categories:

AI
Technology
World
Science
Business
Career
Local Updates


4. Lumi AI Engine

Lumi adapts explanation based on:

- user interests
- learning style
- previous saved topics

Deep explanation format:

🌱 What happened

🌎 Why it matters

🧩 Bigger picture

✨ Why this matters to you


Keep typewriter streaming effect.


5. Knowledge Garden

Store:

- saved Blooms
- topics learned
- learning history
- monthly reflection


## Architecture Goals

Create:

services/
for external APIs

types/
for TypeScript interfaces

lib/
for utilities

Keep code scalable.

## Priority

Functionality order:

1. Authentication
2. Database
3. User preferences
4. News fetching
5. AI summarization
6. Lumi personalization
7. Garden/memory


Remember:

Lumora should feel like opening a magical personal knowledge journal every morning.