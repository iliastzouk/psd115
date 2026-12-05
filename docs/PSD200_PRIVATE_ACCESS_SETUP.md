# PSD200 private slide access

The PSD200 Week 1 slide viewer is gated by Google Identity Services. The server verifies each Google ID token with Google's tokeninfo endpoint and allows only `iliastzouk@gmail.com`.

## Required Vercel environment variable

Create `VITE_GOOGLE_CLIENT_ID` in the Vercel project for **Production, Preview, and Development**. Use the OAuth 2.0 Client ID (Web application) created in Google Cloud Console. Do not put a client secret in the browser or repository.

In Google Cloud Console, configure the authorized JavaScript origin(s) for the production domain and the Vercel Preview domain used for testing.

## Protected slide files

Do not put the copyrighted PDF or slide images in `public/` or any other statically served directory: that would bypass the Google sign-in gate. The current slide viewer remains in its “assets pending” state. Before adding the files, store them in private storage and serve them through an authenticated server endpoint that repeats the same token verification. Do not enable the slide assets until that endpoint is in place.

## Scope

This gate is applied only to the PSD200 slide viewer. It does not gate the rest of the application or alter PSD115.
