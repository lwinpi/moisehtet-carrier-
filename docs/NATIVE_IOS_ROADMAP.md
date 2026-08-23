# OrbitLine native iOS and carrier roadmap

The web prototype validates the product experience and the canonical telecom
domain. The production iPhone client should be a branded native application;
it should not attempt to copy Apple Phone or Messages pixel for pixel.

## Production topology

```text
Ported DID / PSTN / SMS
        ↕
VoIP or CPaaS provider
        ↕ webhooks and media control
OrbitLine backend
        ↕ APNs / VoIP push / short-lived tokens
Native iOS client
        ↕ IP transport
Wi-Fi, permitted Starlink broadband, or authorized direct-to-cell data
```

Cloud voicemail remains reachable when the handset is offline because the
provider or OrbitLine backend answers the call before the device. The app later
receives a normal notification and fetches an expiring playback URL.

## Native application work

1. Rebuild the validated tabs and flows in SwiftUI.
2. Integrate CallKit or LiveCommunicationKit for system call presentation and
   audio-call coordination.
3. Use PushKit only for genuine incoming-call invitations and report every
   VoIP push immediately to the system calling framework.
4. Use standard APNs notifications for new messages and voicemail events.
5. Configure AVAudioSession and a supported WebRTC/SIP/CPaaS media SDK.
6. Add the microphone, notification, contacts, and background capabilities with
   plain-language permission descriptions.
7. Store provider secrets server-side and mint short-lived device/media tokens.
8. Add the default-calling and default-internet-messaging entitlements only
   when the product qualifies and the user opts in.

OrbitLine messaging must display the cloud line's own SMS/MMS conversations.
It cannot read the Apple Messages/iMessage database or the carrier inbox under
ordinary global App Store permissions.

## Satellite-ready behavior

Direct-to-cell paths are ultra-constrained and intermittent. A native client
should monitor the current network path and:

- fall back to a low-bitrate audio profile;
- batch control traffic and minimize keepalives;
- make text-first messaging resilient to reconnects;
- delay large media attachments;
- use idempotency keys for queued messages;
- show reconnecting and degraded-media states explicitly;
- never queue a voice call for later;
- claim “Starlink connected” only from verified partner or OS evidence.

For an authorized carrier-satellite deployment, evaluate Apple's constrained
network app categories for messaging and VoIP and obtain the optimization
entitlement only after real network testing.

## Provider adapter milestones

- Portability check and port-order lifecycle
- Phone-line provisioning and caller-ID verification
- Short-lived voice credential endpoint
- Outbound dial, answer, decline, hang up, hold, mute, DTMF, and reconnect
- Signed and idempotent provider webhook processing
- SMS/MMS send, receive, status normalization, and 10DLC or local registration
- Cloud mailbox, greetings, recording retention, and transcripts
- APNs device registration and token rotation
- International destination permissions and fraud controls
- E911 or local emergency-routing eligibility, registered location, and clear
  unavailability warnings
- Tenant isolation, audit logs, consent, privacy controls, and account deletion

## Contract gates

The app should remain in sandbox mode until written provider commitments cover:

- the exact number types and countries that can be ported;
- inbound and outbound PSTN voice;
- SMS/MMS and short-code limitations;
- voicemail ownership and recording retention;
- emergency-service responsibilities;
- international origination and termination;
- direct-to-cell data eligibility and app optimization;
- service availability, rate limits, and outage notification;
- required identity checks, taxes, registrations, and lawful-access duties.
