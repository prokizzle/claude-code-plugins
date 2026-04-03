# React Router v7 Configure

Fix configuration gaps in an existing React Router project.

## Step 1: Detect configuration issues

Check for problems in:
- environment variables
- backend client setup
- auth/session handling
- Vercel or hosting config
- Sentry/product analytics wiring
- rate limiting and security headers where applicable

## Step 2: Hosting configuration

If using Vercel:
- verify build output config
- ensure env sync is documented
- add preview/production variable expectations
- do not force Vercel-native add-ons if Firebase, Supabase, or external services keep the system simpler

If AWS is the primary backend:
- keep frontend deployment simple unless AWS frontend hosting is explicitly required

If Firebase and AWS both fit:
- prefer Firebase first for speed and simplicity
- choose AWS only if backend integrations, compliance, or operational requirements justify it

## Step 3: Auth + data configuration

Configure one primary auth/data owner:
- Firebase Auth + Firestore/Storage
- Supabase Auth + Postgres/Storage
- external auth + API/backend boundary

Avoid overlapping default auth systems.

## Step 4: Observability

Configure the observability baseline using the shared premium principles, but adapt the SDK setup to the actual framework/runtime:
- Sentry minimum everywhere
- PostHog where product analytics matter
- hosting analytics where useful
- AWS telemetry when AWS is the operational center of gravity

## Step 5: Integration boundaries

Set up thin adapters for services like email, rate limiting, queues, or search so provider code stays out of domain logic.

## Step 6: Verify

Run the smallest safe build/typecheck and report what was configured.