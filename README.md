# OrbitLine

OrbitLine is an interactive communications-client prototype for a future
cloud phone number that can use any permitted Internet path, including
satellite connectivity. It combines calling, keypad, recent calls, SMS-style
conversations, and cloud voicemail in one installable web application.

The current private build supports foreground browser calling through a Telnyx
credential connection. The owner enters the SIP login at runtime; OrbitLine
does not compile or persist that login. Messages, voicemail, and satellite
network evidence remain explicitly simulated. No emergency service, Starlink
API, or T-Mobile/Starlink Direct-to-Cell service is connected.

## Run locally

OrbitLine requires Node.js `>=22.13.0`.

```bash
npm install
npm run dev
```

Open the local URL printed by the development server.

## Prototype features

- Recent and missed-call history with one-tap redial
- Full keypad with number normalization and live Telnyx outbound calling
- Foreground Telnyx inbound calls plus a sandbox incoming-call simulator
- Live answer, decline, hangup, mute, and DTMF controls
- Conversation list, composing, queued-message state, and local persistence
- Cloud voicemail list, transcripts, playback simulation, callback, and reply
- Provider and transport readiness sheet with explicit sandbox labeling
- Mobile-first PWA shell with a responsive product presentation on desktop
- Provider-neutral telephony interfaces for voice, messaging, voicemail, and
  connectivity state

## Connect Telnyx voice

1. Configure and test a Telnyx credential SIP connection, outbound voice
   profile, and assigned number using Telnyx's WebRTC demo first.
2. Open OrbitLine status from the badge at the top of the phone.
3. Enter the SIP username, SIP password, and Telnyx number, then select
   **Connect Telnyx**.
4. Use the keypad to dial an authorized destination. Keep OrbitLine visible in
   the foreground with the screen awake and registered to receive an inbound
   browser call. Browser audio policies may limit the audible ringtone.

OrbitLine passes the SIP password to the in-memory Telnyx SDK for the active
session and clears its own form after registration. OrbitLine does not write
the password to local storage, source code, hosted configuration, URLs, or
logs. Reloading the page requires the owner to connect again.

## Integration boundary

The UI uses the canonical types and `TelephonyAdapter` contract in
`app/telephony.ts`. The private trial adapter wraps the Telnyx WebRTC SDK and
normalizes its provider-specific events. Before multi-user or public use, the
runtime SIP-login form must be replaced by an authenticated backend that issues
short-lived, scoped media tokens. Inbound routing for those per-device tokens
also requires a Telnyx Voice API application and verified webhooks.

Starlink is treated as network transport rather than a UI API. The product may
show verified satellite status only when a carrier, operating-system, or
partner API provides trustworthy evidence. Browser heuristics alone are not
enough to claim a Starlink connection.

See `docs/NATIVE_IOS_ROADMAP.md` for the production iPhone and carrier plan.

## Deploy

OrbitLine runs on Cloudflare Workers. There are two ways to get it live,
depending on how this project reached you:

- **Through the platform that generated this project.** The presence of
  `.openai/hosting.json` means this app was likely scaffolded by an external
  site-building tool that already owns provisioning for it. Check that
  platform for its own Publish/Deploy action first — it's usually the
  fastest path.
- **Directly to your own Cloudflare account**, using `vinext`'s built-in
  deploy command:

  ```bash
  npm run deploy
  ```

  Before the first deploy, authenticate once with either `wrangler login`
  (interactive) or a `CLOUDFLARE_API_TOKEN` env var (CI), and tell Wrangler
  which account to use by setting `CLOUDFLARE_ACCOUNT_ID` (or adding
  `account_id` to a `wrangler.jsonc`). No server-side secrets are required —
  Telnyx credentials are entered client-side at runtime and never reach the
  server, as described above.

The Worker also rate-limits itself to 60 requests per 60 seconds per client
IP (see `worker/index.ts` and the `ratelimits` binding in `vite.config.ts`) —
adjust `simple.limit`/`simple.period` there if you need a different cap.

## Verification

```bash
npm run lint
npm test
```

## Safety and product limits

- Voice calls can be real only after the owner registers a working Telnyx trial
  connection; messages and voicemail remain demo-only.
- It does not provide or claim emergency calling.
- A PWA cannot guarantee background incoming calls on iPhone.
- The current browser session must remain visible, awake, and registered for
  reliable inbound-call alerts.
- Telnyx trial calls are restricted by the trial account and outbound profile.
- Real call history remains session-only and is removed when Telnyx disconnects.
- Number portability, SMS/MMS, international termination, caller ID, E911, and
  satellite traffic all require explicit provider support.
- A production design must clearly distinguish provider acceptance from handset
  delivery and verified satellite evidence from user-reported connectivity.
