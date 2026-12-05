# PSD200 private slide access

The PSD200 Week 1 slide viewer uses Google Identity Services and a server-verified, HttpOnly session cookie. Only `iliastzouk@gmail.com` is authorized.

## Vercel configuration

Required variables in Production, Preview, and Development:

- `VITE_GOOGLE_CLIENT_ID`: OAuth 2.0 Client ID for a Web application.
- `BLOB_READ_WRITE_TOKEN`: created automatically when the private Vercel Blob store is connected to this project.

The private Blob store is named `psd200-private-slides`. The source PDF is stored at `psd200/week1/source.pdf` with private access.

In Google Cloud Console, add `https://psd115.vercel.app` to Authorized JavaScript origins. Add a Preview origin only when testing Google Sign-In on that exact Preview hostname.

## First-time PDF upload

After deploying, sign in with `iliastzouk@gmail.com`. On the PSD200 Week 1 slide panel, select the tagged Week 1 PDF and upload it once. The upload endpoint:
- validates the HttpOnly session cookie server-side;
- rejects cross-origin requests;
- accepts PDF content only and enforces an 8 MB size limit;
- writes to the private Blob store, never to `public/` or the Git repository.

## Reading slides

The viewer requests the PDF through `/api/psd200-slide`. The API route revalidates the Google ID token from the HttpOnly cookie on each request and streams the file from private Blob storage. An unauthenticated request receives 401; no public Blob URL is exposed.

## Scope

The gate is applied only to the PSD200 Week 1 slide panel and its PDF API. It does not gate the rest of the application or alter PSD115.
