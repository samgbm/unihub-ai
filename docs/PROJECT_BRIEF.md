
UniHub AI — Project Brief & Hackathon Blueprint 

Elevator Pitch 

UniHub AI is an Apple-grade, privacy-first Campus Discovery & Relationship Graph that lets verified students find peers, mentors, and cross-faculty collaborators using natural language. Powered by a 3NF PostgreSQL graph in Supabase and sub-second Claude Haiku structured query planning, sensitive personal data and media remain dynamically masked at the database layer (v_directory_masked) and only unlock via institutional Magic Link auth and mutual consent. 

Core Architecture 

    Frontend: Next.js 16 App Router + React 19 + Tailwind CSS v4 + nuqs URL-synced filters 

    UI Patterns: Top Apple-style Bento Grid Spotlight, Gemini-style Collapsible Filter Sidebar (260px ↔ 64px), Card-to-Detail Profile Drawer, and ⌘K "Ask UniHub" bar 

    Database (3NF Supabase): faculty, person, student_profile, relationship_type, person_relationship, social_platform, person_social_link, person_media, unmask_requests, plus v_directory_masked 

    AI Engine: Claude Haiku (claude-3-5-haiku-latest) → Zod DirectoryQueryPlan → Parameterized Supabase query + 1-sentence match rationales 

5-Increment Delivery Plan 

    Increment 1: Next.js 16 + Tailwind v4 baseline, next-themes, structured logger, /api/health, Jest setup, and live Vercel CD from main. 

    Increment 2: Supabase 3NF migration (001_unihub_3nf.sql), v_directory_masked view, 30 synthetic students seed script, and GET /api/directory. 

    Increment 3: Apple Bento Grid, Collapsible Filter Sidebar (nuqs), Student Card Grid, and Profile Detail Drawer with locked blurred media previews. 

    Increment 4: ⌘K "Ask UniHub" bar powered by Claude Haiku + Zod structured query planning, transparent filter pills, and deterministic fallback. 

    Increment 5: Supabase Magic Link auth, daily Intro Credits, Consent-Based Unmasking (POST/PATCH /api/unmask + 1-click "Simulate Peer Approval"), and floating Raw JSON Payload Inspector + Demo Mode toggle. 

