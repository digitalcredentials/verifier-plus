# verifier-plus Changelog

## Unreleased
### Changed
- The site takes the Digital Credentials Commons look: the Figtree typeface, served from the site itself, and DCC's colors for text, links, headings and buttons. Buttons have less rounded corners and darken on hover, links darken on hover, and keyboard focus shows an outline.
- The header shows the DCC mark beside "VerifierPlus, From Digital Credentials Commons" on every page, the home page included. The footer shows the DCC logo, a line about DCC, the copyright line and the version number, with links to the FAQ, dccommons.org, GitHub, the terms and the privacy policy. The Digital Credentials Consortium logo and the link to MIT's accessibility page are gone.
- The version number moves from under the home page's introduction to the footer.
- The titles of the FAQ, terms, privacy and credential not found pages, and the credential's name in the results, share one size.
- Tab titles name the page: "VerifierPlus FAQ", "VerifierPlus Terms and Conditions of Use" and "VerifierPlus Privacy Policy". Every other page stays "VerifierPlus". Before, every tab said "VerifierPlus": the pages' scripts that set "VerifierPlus Home page" were overridden and are removed.
- The search description is "Check a verifiable digital credential, such as a badge, certificate or degree. Free, with no account needed. From Digital Credentials Commons." in place of "Academic Credential Verification".
- The favicon is DCC's, as on dccommons.org, with an SVG version and an Apple touch icon. The web app manifest keeps its name and `/favicon.ico` entry and adds the DCC mark at 192 and 512 px, which also get `Access-Control-Allow-Origin: *`.
- A stored share with no credential in it shows the same credential not found message as a share that isn't there. Before, a presentation with no credential field at all left the page stuck on "Verifying…".
- The home page says what VerifierPlus checks: "Check a verifiable digital credential, such as a badge, certificate or degree. Works with W3C Verifiable Credentials and Open Badges 3.0." The introduction under it says VerifierPlus doesn't keep a copy of the credentials you check, that it's free with no account, and that it's open source from Digital Credentials Commons, with a link to the FAQ. The Digital Credentials Commons link opens in a new tab, and screen readers hear "opens in new tab". It replaces the paragraph about the Digital Credentials Consortium, and with it that paragraph's links to the FAQ's "supported" and "Why trust us?" answers. The home page's background is white.
- The home page has two sections. "Check a credential" holds the paste box (now labeled "Paste a credential or a link to one"), the file drop zone and "Scan QR code", each with a line on when to use it that screen readers read with the control. "See how a website requests a credential" holds the request from the Learner Credential Wallet mobile app, which moves from the top of the page to the end. Its button reads "Request a credential from the Learner Credential Wallet mobile app" (was "Request credentials from LCW"), and its steps are spelled out. That section, and the introduction's sentence about it, show only when exchanges are on, as the request did before.
- Each home page error shows under the control it's about. A click anywhere in the file drop zone opens the file picker, and keyboard focus on it shows an outline.
- "Scan QR Code" becomes "Scan QR code", and the scan dialog's title, "Scan a QR code", is a heading.
- Screen readers hear whether the mobile app request is open, a text alternative for its QR code, and no longer the names of the icons on the home page's buttons and errors ("qr_code_scanner", "warning").
- The FAQ is rewritten for Digital Credentials Commons. Its title is "Frequently asked questions", and it answers what you can do with VerifierPlus, whether it costs anything, whether it keeps your credential, what it checks, what the results mean, how share links from the Learner Credential Wallet mobile app work, which credentials it can check, why to trust it, and whom to contact (support@dccommons.org). The supported standards now name W3C Verifiable Credentials 1.1 and 2.0 (before, only 1.1) and Open Badges 3.0. The paragraphs about the Digital Credentials Consortium and MIT Open Learning, the MIT support address, the broken link to DCC's GitHub, and the "What is a Public Link?" answer with its two links to the lcw.app FAQ are gone. The answer about what you can do mentions the demo of a website requesting a credential only when exchanges are on, as the home page does. Each question has an id for links: `what`, `cost`, `keep`, `checks`, `results`, `links`, `supported`, `trust` and `contact`; `supported` and `trust` are kept from before. Links to other sites open in a new tab, and screen readers hear "opens in new tab". The FAQ's background is white.
- The results say "has a valid signature, so it hasn't been changed since it was signed" in place of "has a valid signature", and the button reads "Run verification" in place of "Run Verification". A link under Last Checked, "What do these results mean?", opens the FAQ's answer about results in a new tab, so the results stay open, and screen readers hear "opens in new tab". The results, the share page and their loading and credential not found messages have a white background, and the result cards have a thin border in place of a shadow. The lines between the cards' parts are the same gray as the border, and the line between their two columns shows only where the columns sit side by side. The note that a presentation had more than one credential sits on a light gray panel.
- `LICENSE` adds "Copyright (c) 2026 Digital Credentials Commons, LLC" below the Digital Credentials Consortium's 2022 line, which stays. The license stays MIT.
- The README names Digital Credentials Commons and links dccommons.org. The example docker-compose files use `example.org` addresses in place of MIT and Consortium ones, and the health check email's subject is "VerifierPlus health check". `.env.example` names `docker-compose.example.prod.yml` correctly.
### Added
- Link previews: Open Graph title, description, site name and image (the DCC mark, from verifierplus.org), for links pasted into chats, email and social sites.
- A "Page not found" page, with the site's header and footer, for addresses the site doesn't have. It still answers with status 404.
### Removed
- Dark mode. The site is light only, and a dark mode choice saved in the browser is ignored.
- The home page's "Request from web wallet via CHAPI" button, because the request doesn't work. The code behind it stays.

## 3.2.0
### Added
- A web app manifest at `/manifest.webmanifest` and `/manifest.json` (name, short name, icon), linked from every page, so the credential handler mediator shows VerifierPlus's name and icon when a page asks a wallet for a credential.
- `Access-Control-Allow-Origin: *` on the manifest paths, `/favicon.ico` and the manifest's icons, so the mediator, on another origin, can read them. No other response gets the header.
- `PLAYWRIGHT_HOST_MAP`, which runs the end-to-end tests against a host name before public DNS points at it: the browser through Chromium's host rules, and Playwright's request client through the same map. See the README's "Testing a host name before DNS points at it".

## 3.1.1
### Changed
- `settings.contract.json` lists the settings under `functions["run.sh"].settings`, keyed by the Lambda handler, instead of a top-level `settings` list: the shape the deployment's pull request check reads. It also lists `AWS_LAMBDA_EXEC_WRAPPER` and `AWS_LWA_ENABLE_COMPRESSION`, which the Lambda deployment sets for the Lambda Web Adapter. No setting the app reads changed.

## 3.1.0
### Changed
- `/health/ready` reports `status` as `ready` or `not-ready` instead of `UP` or `DOWN`, and adds `build`, the repository and commit of the running build. Its status codes are unchanged: 200 when ready, 503 when not. Anything that reads `status` from the body must be updated; `problems` and `components` are unchanged.
### Added
- `BUILD_REPO` and `BUILD_SHA`, which name the build. Required on AWS Lambda, where the deployment's template sets them and `/health/ready` answers 503 without them; optional elsewhere.

## 3.0.0
### Breaking
- `CREDENTIAL_STORE` and `EXCHANGES` are required. Docker users who set only `DB_USER`, `DB_PASS` and `DB_HOST` must add `CREDENTIAL_STORE=mongodb`, and `EXCHANGES=on` to keep requesting credentials from the Learner Credential Wallet (or `EXCHANGES=off`). See the README's "Upgrading from 2.x".
- `NEXT_PUBLIC_EXCHANGE_SERVER_URL` is replaced by `EXCHANGE_SERVER_URL`, which is optional and defaults to the address the browser used to reach the page. The old name is no longer read; the server logs a warning when it is set.
- A missing or invalid setting no longer crashes the server or a request. The server starts, routes that need the setting answer 503 naming it, and `/health/ready` reports it.
- Shared credentials expire one year after they are shared (`CREDENTIAL_TTL_DAYS`). Records stored by 2.x have no expiry date and are treated as expiring one year after they were created.
- The MongoDB store creates a unique index on `id` and a TTL index on `expiresAt`. A collection that already has a different index named `id_1` cannot share credentials until that index is removed; `/health/ready` names it.
- `npm test` runs the unit tests (Vitest). The Playwright tests moved to `npm run test:e2e`.
### Added
- Credential stores: `memory` (local development and tests), `mongodb` and `dynamodb`.
- `DB_URI`, a plain `mongodb://` or `mongodb+srv://` connection string, as an alternative to `DB_HOST`, `DB_USER` and `DB_PASS`.
- A 350 KB limit on a shared credential: larger ones get 413 "Credential too large to share".
- `/health/ready`: 200 when every setting is valid and the credential store answers, otherwise 503 naming what is wrong.
- `/api/config`: whether exchanges are on, and where wallets reach them. The landing page reads it.
- Limits that keep every request inside AWS Lambda's: a 20 second deadline on `/api/verify` and on `/api/proxy`'s fetch (504), a 5 MB limit on request bodies (413), and a 5 MB limit on documents `/api/proxy` fetches (502).
- `npm run build:lambda`, which builds `dist/lambda/` for AWS Lambda with the Lambda Web Adapter.
- `settings.contract.json`, every environment variable the app reads, checked against the code by a unit test.
- CI on every pull request: unit tests, the store tests against MongoDB and DynamoDB Local, the Lambda build with a smoke test, and the Docker image with MongoDB.
### Changed
- Node 24; Next 15.5.29.
- `GET /api/credentials/{id}` no longer returns MongoDB's `_id`.
- `EXCHANGES=on` is refused on AWS Lambda: exchanges are kept in process memory.
- The Playwright tests no longer compare screenshots; they check the verification icons and that images loaded.
### Fixed
- A credential that cannot be read (unknown, unshared or expired) returns 404 with an error body, instead of 500.
- `/api/verify` answers 400 to a body that is not JSON, instead of 500.
- The Docker image listens on every interface, so `/api/healthz` works inside the container.

## 2.0.2 
### Added
- Upgrade NextJS to 15.5.7

## 2.0.1 
### Added
- Add Alignments to Open Badges 3.0 Display
- VPR: Clarify to users on V+ site how to scan QR code
### Fixed
- A did_web_unresolved error should be better explained in the UI
- Drag and drop/ file browse isn't accessible
- Browser tab no longer showing Verifier Plus

## 2.0.0 
### Added
- Updates to NextJS 15 - consequential major code rework to use latest NextJS and React
- enables scanning a QR that points at a VC
- adds Playwright tests, both UI and API
- updates libs
- switches deprecated QR scanning lib to qr-scanner
- reworks docker build
### Fixed
- Hanging mongo connections

## 1.1.0 
### Added
- [EPIC] - Presentation request link: Send link; receive wallet creds and verify
- Add API endpoint to request/receive creds
- UI: adds link and QR code
- extract SERVER_URL to env
### Fixed
- Unhandled runtime error on exchange.ts

## 1.0.1 
### Added
- Update verifier core package
- Feature/url verification query params
### Fixed
- Fix problem where app crashes during verification of pasted JSON

## 1.0.0 
### Added
- [EPIC] Design for Issuer & Issuer Registry Display #168
- Source Data & Display of Issuer Name #50
- Identify and Remove Duplicate Validation Logic #170
- Content & Design for Error Messaging Based on Updates to Verifier Core #162
- Integrate verifier-core #155
- Updating Issuer & Issuer Registry Display #182
- Update to use latest issuer-registry-client #141
- Install and Configure verifier-core in Verifier Plus #171
- Update where we get credential name from #161
- Integrate verifier-core and shared known issuer registry list. #184

## 0.5.0 
### Added
- Update buttons wording on V+ #173
- Capability to Unbake Open Badge 3.0 #142
- Add favicon to verifierplus.org production deployment #80
- Change versioning on verifier plus site #119
- Revise 404 page: Credentials not found #121
- Update where we get credential name from in V+ #156