# Private slide access (PSD200, PSD110, PSD215, PSD210 and PSD125)

The private slide viewer uses Google Identity Services and a server-verified, HttpOnly session cookie. Only `iliastzouk@gmail.com` is authorized.

## Vercel configuration

Required variables in Production, Preview, and Development:

- `VITE_GOOGLE_CLIENT_ID`: OAuth 2.0 Client ID for a Web application.
- `BLOB_READ_WRITE_TOKEN`: created automatically when the private Vercel Blob store is connected to this project.

The private Blob store is named `psd200-private-slides`. The source PDFs are stored with private access. `src/server/privateDecks.js` is the closed list of them; the client only sends a key (`?deck=`), never a path:

| Key | Blob path | Contents |
|---|---|---|
| `psd200-w01` (default) | `psd200/week1/source.pdf` | PSD200 Week 1, 41 slides |
| `psd200-w02`, `psd200-w04` … `psd200-w12` | `psd200/week<N>/source.pdf` | PSD200: one PDF per week, the platform's tagged PDF as downloaded (37, 52, 52, 39, 48, 46, 57, 51, 40, 46 slides) |
| `psd200-review` | `psd200/review/source.pdf` | PSD200: the lecturer's revision notes, 125 pages |
| `psd110` | `psd110/slides/source.pdf` | PSD110: chapter 1 notes and the presentations of chapters 2, 4–10 and 12, 36 pages |
| `psd110-code` | `psd110/code/source.pdf` | PSD110: the code of ethics used in weeks 10 and 11, 17 pages |
| `psd215` | `psd215/slides/source.pdf` | PSD215: the presentations of weeks 2–6, 9, 10 and 13, 259 pages |
| `psd215-w07` | `psd215/week7/source.pdf` | PSD215: the presentation of week 7, 31 pages |
| `psd210` | `psd210/slides/source.pdf` | PSD210: the presentations of all 13 weeks, 398 pages |
| `psd125` | `psd125/slides/source.pdf` | PSD125: the main and extra presentations of weeks 1, 2 and 4–13, 306 pages |
| `psd125-w03` | `psd125/week3/source.pdf` | PSD125: the presentation of week 3, 20 pages |
| `psd125-guide` | `psd125/guide/source.pdf` | PSD125: the study guide, 57 pages, for the one topic that has no presentation |

The page mapping lives in `content/courses/slideDeckRegistry.js` (`privateDeck`) and in the `slides.js` of each course (`content/courses/weekDecks.js` turns page counts into offsets).

In Google Cloud Console, add `https://psd115.vercel.app` to Authorized JavaScript origins. Add a Preview origin only when testing Google Sign-In on that exact Preview hostname.

## First-time PDF upload

After deploying, sign in with `iliastzouk@gmail.com`. On the slide panel of any week of the course, select its PDF and upload it once; for PSD110, PSD215, PSD210 and PSD125 one file covers all weeks, except PSD215 week 7 and PSD125 week 3: they arrived later and have their own small PDF, so the merged files stay as they are. PSD200 has one PDF per week. The browser rejects a file over 4.4 MB and checks the page count before sending, and a stored file with the wrong page count brings the upload form back. The upload endpoint:
- validates the HttpOnly session cookie server-side;
- rejects cross-origin requests;
- accepts PDF content only and enforces an 8 MB size limit (Vercel itself rejects request bodies over 4.5 MB, so keep a merged PDF below that);
- writes to the private Blob store, never to `public/` or the Git repository.

## Reading slides

The viewer requests the PDF through `/api/psd200-slide`. The API route revalidates the Google ID token from the HttpOnly cookie on each request and streams the file from private Blob storage. An unauthenticated request receives 401; no public Blob URL is exposed.

## Scope

The gate is applied only to the private slide panels (PSD200 Week 1, PSD110, PSD215, PSD210 and PSD125) and their PDF API. It does not gate the rest of the application or alter PSD115.
