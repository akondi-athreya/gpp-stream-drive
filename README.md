# StreamDrive

![Next.js](https://img.shields.io/badge/Next.js-16.1.6-111827?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.2.3-0f172a?style=for-the-badge&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-1d4ed8?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.2.1-0f172a?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8)
![SMB2](https://img.shields.io/badge/SMB-File_Access-334155?style=for-the-badge)
![Playwright](https://img.shields.io/badge/Playwright-E2E_Tested-14532d?style=for-the-badge&logo=playwright&logoColor=white)

StreamDrive is a modern SMB file explorer built with Next.js. It provides lazy-loaded folder navigation, inline file preview, direct downloads, ZIP downloads, uploads, and soft-delete behavior for shared-drive content through a clean web interface.

## Tech Stack

| Layer | Technology | Why it was chosen |
| --- | --- | --- |
| Frontend | Next.js 16 App Router | Fast React-based UI with colocated API routes |
| UI | React 19 + Tailwind CSS 4 | Component-driven interface with fast styling iteration |
| Language | TypeScript 5 | Type safety across API, service, and UI layers |
| SMB Access | `@marsaud/smb2` | Direct SMB share integration from Node.js |
| File Packaging | `archiver` | Streaming ZIP generation for multi-file download |
| Testing | Playwright | End-to-end verification of requirements and UI behavior |
| Runtime | Node.js route handlers | Required for SMB file access and streaming |
| Dev Environment | Docker Compose + Samba | Reproducible local SMB server for development/demo |

## Problem Solved

Traditional SMB shares are powerful, but they are not pleasant to browse from a browser-based workflow. This project solves that by exposing a structured, responsive, and testable web interface over SMB storage.

### Core capabilities

| Capability | Status | Notes |
| --- | --- | --- |
| Lazy-loaded directory tree | Implemented | Folders are fetched on demand and cached client-side |
| Breadcrumb navigation | Implemented | Users can jump back to any ancestor path |
| Inline preview sidebar | Implemented | Text, code, image, audio, video, and PDF preview |
| File download | Implemented | Uses streamed download response |
| ZIP download | Implemented | Multiple files can be bundled into one archive |
| Upload | Implemented | Multipart upload to selected SMB directory |
| Delete | Implemented | Soft delete via deletion markers |
| End-to-end tests | Implemented | Requirement-focused Playwright coverage |

## Screenshots

### Explorer Overview

![Explorer Overview](public/screenshots/explorer-overview.png)

### Text Preview Sidebar

![Text Preview Sidebar](public/screenshots/text-preview-sidebar.png)

### Image Preview Sidebar

![Image Preview Sidebar](public/screenshots/image-preview-sidebar.png)

## High-Level Architecture

```mermaid
flowchart LR
	A[Browser UI] --> B[TreeExplorer Client Component]
	B --> C[Next.js Route Handlers]
	C --> D[SMB Service Layer]
	D --> E[SMB Client]
	E --> F[Samba Share]

	C --> G[Preview Stream]
	C --> H[Download Stream]
	C --> I[ZIP Stream]
	C --> J[Upload Write]
	C --> K[Delete Marker]
```

### Preview Flow

```mermaid
sequenceDiagram
	participant U as User
	participant T as TreeExplorer
	participant P as Preview Sidebar
	participant A as /api/smb/preview
	participant S as SMB Service
	participant R as Shared Drive

	U->>T: Click file
	T->>P: Open sidebar with file path
	P->>A: GET preview stream
	A->>S: openFileStream(normalizedPath)
	S->>R: Read SMB file stream
	R-->>S: File bytes
	S-->>A: Stream + metadata
	A-->>P: Inline response
	P-->>U: Render preview by file type
```

## How the System Works

1. The home page renders `FileBrowserShell`, which dynamically loads `TreeExplorer` on the client.
2. `TreeExplorer` fetches directory listings from `/api/smb/list` and caches folder contents in memory.
3. Clicking a folder expands it immediately, then loads children lazily.
4. Clicking a file opens the right-side preview panel instead of forcing an immediate download.
5. `FilePreviewContent` detects the file type and routes the request to the right preview component.
6. The preview component requests `/api/smb/preview?path=...`, which streams the file inline.
7. Download and ZIP endpoints stream binary responses without loading entire files into browser memory.
8. Delete operations create marker files, which lets the UI hide deleted items without physically removing underlying source content.

## Why This Approach

| Decision | Reason |
| --- | --- |
| App Router + route handlers | Keeps UI and backend API in one codebase |
| SMB service abstraction | Prevents SMB-specific logic from leaking into UI code |
| Client-only file tree | Avoids SSR issues with dynamic SMB content and browser-only interaction state |
| Lazy loading + cache | Improves perceived performance and reduces repeated network calls |
| Inline preview endpoint | Supports multiple file types without duplicating file-fetch logic |
| Soft delete markers | Safer than immediate destructive deletion for shared storage |

## API Surface

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/smb/list` | `GET` | Returns directory items for a given path |
| `/api/smb/preview` | `GET` | Streams a file inline for browser preview |
| `/api/smb/download` | `GET` | Streams a file as an attachment |
| `/api/smb/download-zip` | `POST` | Bundles selected files into a ZIP stream |
| `/api/smb/upload` | `POST` | Uploads a file to the target SMB directory |
| `/api/smb/delete` | `DELETE` | Soft-deletes a file via marker creation |

## Project Structure

```text
stream_drive/
├── app/
│   ├── api/smb/
│   │   ├── delete/route.ts
│   │   ├── download/route.ts
│   │   ├── download-zip/route.ts
│   │   ├── list/route.ts
│   │   ├── preview/route.ts
│   │   └── upload/route.ts
│   ├── components/
│   │   ├── FileBrowserShell.tsx
│   │   ├── FilePreviewContent.tsx
│   │   ├── FilePreviewSidebar.tsx
│   │   ├── TreeExplorer.tsx
│   │   └── previews/
│   ├── lib/
│   │   ├── fileTypeDetector.ts
│   │   ├── http/file-mime.ts
│   │   └── smb/
│   └── page.tsx
├── public/screenshots/
├── samba-data/
├── tests/e2e/requirements.spec.ts
├── docker-compose.yml
└── VIDEO_DEMO_SCRIPT.md
```

## Important Files

| File | Responsibility |
| --- | --- |
| `app/components/TreeExplorer.tsx` | Main file browser UI, lazy loading, breadcrumb state, preview open action |
| `app/components/FilePreviewSidebar.tsx` | Animated right-side preview container |
| `app/components/FilePreviewContent.tsx` | Routes preview requests by detected file type |
| `app/lib/fileTypeDetector.ts` | Maps file extensions to preview type and MIME support |
| `app/lib/smb/service.ts` | Shared SMB business logic for listing, streaming, upload, and soft delete |
| `app/api/smb/list/route.ts` | Directory listing endpoint |
| `app/api/smb/preview/route.ts` | Inline preview streaming endpoint |
| `app/api/smb/download/route.ts` | Attachment download endpoint |
| `tests/e2e/requirements.spec.ts` | End-to-end requirement verification |

## Setup

### Prerequisites

| Requirement | Version |
| --- | --- |
| Node.js | 18+ recommended |
| npm | 9+ |
| Docker | Required for local Samba server |
| Docker Compose | Required for local SMB environment |

### Environment Variables

Copy `.env.example` to `.env.local` and update values if needed.

```bash
SMB_HOST=localhost
SMB_PORT=445
SMB_SHARE=share
SMB_USERNAME=user
SMB_PASSWORD=your_password_here
```

### Local Run

```bash
npm install
docker compose up -d
npm run dev
```

Open `http://localhost:3000`.

### Deploy on Render

Use a **Web Service** (not a Static Site), because this app depends on Next.js server route handlers and SMB network access.

Render settings:

```text
Build Command: npm ci && npm run build
Start Command: npm run start
```

Required Render environment variables:

```text
SMB_HOST=<reachable-smb-hostname-or-ip>
SMB_PORT=445
SMB_SHARE=<share-name>
SMB_USERNAME=<username>
SMB_PASSWORD=<password>
SMB_DOMAIN=WORKGROUP
```

Notes:

1. Do not set `NODE_OPTIONS=--openssl-legacy-provider` in Render environment variables. The build must run without it.
2. This repository's `docker-compose.yml` is for local development only and is not used on Render.
3. The SMB host must be reachable from Render over the network; `localhost` will not work in cloud deployment.

### Tests

```bash
npm run test:e2e
```

### Regenerate README Screenshots

```bash
node scripts/capture-doc-screenshots.mjs
```

## Real-World Use Cases

| Use case | Value |
| --- | --- |
| Internal company shared drive | Easier browser-based access without mounting SMB shares locally |
| Media review workspace | Preview images, audio, and video before downloading |
| Operations file portal | Upload, inspect, and archive shared operational files |
| Remote team collaboration | Centralized file access over a controlled web UI |
| Education or lab environments | Lightweight browser access to shared resources |

## Testing Coverage

The Playwright suite verifies:

1. Directory listing API schema.
2. Lazy-loading behavior and loading indicators.
3. Folder caching behavior to avoid duplicate API calls.
4. Breadcrumb navigation updates.
5. Client-only rendering behavior for the file browser shell.

## Limitations

| Current limitation | Impact | Possible improvement |
| --- | --- | --- |
| No authentication layer | Anyone with app access can use the share | Add RBAC and session auth |
| No search across SMB content | Harder to locate files in large shares | Add indexed search and filtering |
| Large binary previews are basic | Limited UX for huge media and PDFs | Add range requests and chunked viewers |
| No syntax highlighting engine yet | Code preview is readable but plain | Add Shiki or Monaco-based highlighting |
| No drag-and-drop upload | Upload flow is functional but basic | Add drag-and-drop and batch upload |

## Future Extensions

| Extension | Why it matters |
| --- | --- |
| Full-text search | Faster navigation in large file trees |
| Authentication and audit logs | Safer multi-user production deployment |
| Role-based permissions | Different views for admin, editor, and viewer roles |
| Folder upload and folder ZIP export | Better bulk operations |
| Media thumbnails and metadata panels | Better discovery for design/media workflows |
| Rich code preview | Syntax highlighting, minimap, copy actions |
| Version history or recycle bin | Safer file lifecycle management |
| Activity timeline | Operational visibility for shared-drive changes |

## Demo Preparation

The project includes a dedicated speaking guide in `VIDEO_DEMO_SCRIPT.md` with a complete presentation flow for your demo video.
