export type E164 = `+${number}`;

export type CallDirection = "incoming" | "outgoing" | "missed";
export type CallKind = "audio" | "video";
export type MessageState = "received" | "sent" | "delivered" | "queued";
export type ProviderMode = "demo" | "production";

export interface PhoneLine {
  id: string;
  label: string;
  number: E164;
  provider: string;
  mode: ProviderMode;
  capabilities: {
    voice: boolean;
    sms: boolean;
    mms: boolean;
    voicemail: boolean;
    emergencyCalling: boolean;
  };
}

export interface Contact {
  id: string;
  name: string;
  initials: string;
  number: E164;
  label: "mobile" | "home" | "work";
  favorite?: boolean;
  color: string;
}

export interface CallRecord {
  id: string;
  contactId?: string;
  displayName: string;
  number: E164;
  direction: CallDirection;
  kind: CallKind;
  occurredAt: string;
  durationSeconds?: number;
  source?: "demo" | "provider";
}

export interface Message {
  id: string;
  direction: "incoming" | "outgoing";
  body: string;
  sentAt: string;
  state: MessageState;
}

export interface Conversation {
  id: string;
  contactId?: string;
  displayName: string;
  number: E164;
  initials: string;
  color: string;
  unreadCount: number;
  messages: Message[];
}

export interface Voicemail {
  id: string;
  contactId?: string;
  displayName: string;
  number: E164;
  receivedAt: string;
  durationSeconds: number;
  transcript: string;
  read: boolean;
}

export interface ActiveCall {
  id: string;
  displayName: string;
  number: E164;
  direction: "incoming" | "outgoing";
  state: "ringing" | "connecting" | "active" | "ended";
  startedAt: string;
  answeredAt?: string;
}

export interface ConnectivitySnapshot {
  internet: "reachable" | "unreachable";
  signaling: "ready" | "disconnected";
  mediaPath: "ready" | "degraded" | "unavailable";
  accessType: "wifi" | "satellite-reported" | "unknown";
  satelliteEvidence: "demo" | "provider-api" | "none";
  latencyMs?: number;
}

export interface TelephonyCredentials {
  username: string;
  password: string;
  lineNumber: E164;
}

export type TelephonyEvent =
  | { type: "connectivity"; snapshot: ConnectivitySnapshot }
  | { type: "line"; line: PhoneLine }
  | { type: "call"; call: ActiveCall }
  | { type: "error"; message: string };

export type TelephonyListener = (event: TelephonyEvent) => void;

export interface TelephonyAdapter {
  readonly mode: ProviderMode;
  readonly line: PhoneLine;
  connect(credentials: TelephonyCredentials): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(listener: TelephonyListener): () => void;
  getConnectivity(): Promise<ConnectivitySnapshot>;
  dial(number: E164, displayName?: string): Promise<ActiveCall>;
  answer(callId: string): Promise<void>;
  hangup(callId: string): Promise<void>;
  sendDtmf(callId: string, digits: string): Promise<void>;
  setMuted(callId: string, muted: boolean): Promise<void>;
  sendMessage(conversationId: string, body: string): Promise<Message>;
  markVoicemailRead(voicemailId: string): Promise<void>;
}

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const demoLine: PhoneLine = {
  id: "line-primary",
  label: "Personal line",
  number: "+14155550184",
  provider: "Provider sandbox",
  mode: "demo",
  capabilities: {
    voice: true,
    sms: true,
    mms: true,
    voicemail: true,
    emergencyCalling: false,
  },
};

export const demoContacts: Contact[] = [
  {
    id: "maya",
    name: "Maya Chen",
    initials: "MC",
    number: "+14155550128",
    label: "mobile",
    favorite: true,
    color: "#6d5dfc",
  },
  {
    id: "noah",
    name: "Noah Williams",
    initials: "NW",
    number: "+12135550109",
    label: "mobile",
    favorite: true,
    color: "#f06c5f",
  },
  {
    id: "amara",
    name: "Amara Okafor",
    initials: "AO",
    number: "+442079460281",
    label: "mobile",
    color: "#27a88a",
  },
  {
    id: "leo",
    name: "Leo Martinez",
    initials: "LM",
    number: "+521555550194",
    label: "work",
    color: "#de9b35",
  },
  {
    id: "orbit-support",
    name: "OrbitLine Support",
    initials: "OS",
    number: "+14155550100",
    label: "work",
    color: "#3484e3",
  },
];

export const demoCalls: CallRecord[] = [
  {
    id: "call-1",
    contactId: "maya",
    displayName: "Maya Chen",
    number: "+14155550128",
    direction: "incoming",
    kind: "audio",
    occurredAt: "2026-08-11T16:42:00.000Z",
    durationSeconds: 738,
  },
  {
    id: "call-2",
    contactId: "noah",
    displayName: "Noah Williams",
    number: "+12135550109",
    direction: "missed",
    kind: "audio",
    occurredAt: "2026-08-11T15:08:00.000Z",
  },
  {
    id: "call-3",
    contactId: "amara",
    displayName: "Amara Okafor",
    number: "+442079460281",
    direction: "outgoing",
    kind: "audio",
    occurredAt: "2026-08-10T20:26:00.000Z",
    durationSeconds: 284,
  },
  {
    id: "call-4",
    displayName: "San Francisco, CA",
    number: "+14155550890",
    direction: "incoming",
    kind: "audio",
    occurredAt: "2026-08-10T18:02:00.000Z",
    durationSeconds: 96,
  },
  {
    id: "call-5",
    contactId: "leo",
    displayName: "Leo Martinez",
    number: "+521555550194",
    direction: "missed",
    kind: "audio",
    occurredAt: "2026-08-09T23:31:00.000Z",
  },
];

export const demoConversations: Conversation[] = [
  {
    id: "thread-maya",
    contactId: "maya",
    displayName: "Maya Chen",
    number: "+14155550128",
    initials: "MC",
    color: "#6d5dfc",
    unreadCount: 0,
    messages: [
      {
        id: "maya-1",
        direction: "incoming",
        body: "Made it to the trailhead. Satellite data is holding up.",
        sentAt: "2026-08-11T16:14:00.000Z",
        state: "received",
      },
      {
        id: "maya-2",
        direction: "outgoing",
        body: "Perfect. Call me when you reach the north ridge.",
        sentAt: "2026-08-11T16:16:00.000Z",
        state: "delivered",
      },
      {
        id: "maya-3",
        direction: "incoming",
        body: "Will do — about 20 minutes out.",
        sentAt: "2026-08-11T16:18:00.000Z",
        state: "received",
      },
    ],
  },
  {
    id: "thread-noah",
    contactId: "noah",
    displayName: "Noah Williams",
    number: "+12135550109",
    initials: "NW",
    color: "#f06c5f",
    unreadCount: 2,
    messages: [
      {
        id: "noah-1",
        direction: "incoming",
        body: "Can you review the latest carrier requirements?",
        sentAt: "2026-08-11T15:04:00.000Z",
        state: "received",
      },
      {
        id: "noah-2",
        direction: "incoming",
        body: "I added the porting checklist to the shared folder.",
        sentAt: "2026-08-11T15:06:00.000Z",
        state: "received",
      },
    ],
  },
  {
    id: "thread-amara",
    contactId: "amara",
    displayName: "Amara Okafor",
    number: "+442079460281",
    initials: "AO",
    color: "#27a88a",
    unreadCount: 0,
    messages: [
      {
        id: "amara-1",
        direction: "outgoing",
        body: "The London test call sounded clear from my side.",
        sentAt: "2026-08-10T20:31:00.000Z",
        state: "delivered",
      },
      {
        id: "amara-2",
        direction: "incoming",
        body: "Same here. Let’s test the voicemail fallback next.",
        sentAt: "2026-08-10T20:34:00.000Z",
        state: "received",
      },
    ],
  },
  {
    id: "thread-support",
    contactId: "orbit-support",
    displayName: "OrbitLine Support",
    number: "+14155550100",
    initials: "OS",
    color: "#3484e3",
    unreadCount: 0,
    messages: [
      {
        id: "support-1",
        direction: "incoming",
        body: "Your sandbox line is ready. Calls and messages are simulated until a provider is connected.",
        sentAt: "2026-08-09T18:30:00.000Z",
        state: "received",
      },
    ],
  },
];

export const demoVoicemails: Voicemail[] = [
  {
    id: "vm-noah",
    contactId: "noah",
    displayName: "Noah Williams",
    number: "+12135550109",
    receivedAt: "2026-08-11T15:09:00.000Z",
    durationSeconds: 32,
    transcript:
      "Hey, I missed you. I sent over the carrier checklist. Call me when you have a few minutes and we can go through the porting requirements together.",
    read: false,
  },
  {
    id: "vm-amara",
    contactId: "amara",
    displayName: "Amara Okafor",
    number: "+442079460281",
    receivedAt: "2026-08-10T19:48:00.000Z",
    durationSeconds: 19,
    transcript:
      "The international route is open for testing. I’ll stay online for the next hour.",
    read: true,
  },
  {
    id: "vm-unknown",
    displayName: "San Francisco, CA",
    number: "+14155550890",
    receivedAt: "2026-08-08T17:12:00.000Z",
    durationSeconds: 46,
    transcript:
      "Hi, this message is for the account owner. Please return my call when you’re available.",
    read: true,
  },
];

class DemoTelephonyAdapter implements TelephonyAdapter {
  readonly mode = "demo" as const;
  readonly line = demoLine;

  async connect(_credentials: TelephonyCredentials): Promise<void> {
    void _credentials;
    throw new Error("Live provider credentials are not available in demo mode.");
  }

  async disconnect(): Promise<void> {}

  subscribe(_listener: TelephonyListener): () => void {
    void _listener;
    return () => undefined;
  }

  async getConnectivity(): Promise<ConnectivitySnapshot> {
    await wait(120);
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    return {
      internet: online ? "reachable" : "unreachable",
      signaling: online ? "ready" : "disconnected",
      mediaPath: online ? "ready" : "unavailable",
      accessType: "satellite-reported",
      satelliteEvidence: "demo",
      latencyMs: online ? 48 : undefined,
    };
  }

  async dial(number: E164, displayName = number): Promise<ActiveCall> {
    const connectivity = await this.getConnectivity();
    if (connectivity.mediaPath === "unavailable") {
      throw new Error("No internet path is available for this call.");
    }
    await wait(220);
    return {
      id: id("call"),
      displayName,
      number,
      direction: "outgoing",
      state: "connecting",
      startedAt: new Date().toISOString(),
    };
  }

  async answer(_callId: string): Promise<void> {
    void _callId;
    await wait(160);
  }

  async hangup(_callId: string): Promise<void> {
    void _callId;
    await wait(100);
  }

  async sendDtmf(_callId: string, _digits: string): Promise<void> {
    void _callId;
    void _digits;
    await wait(60);
  }

  async setMuted(_callId: string, _muted: boolean): Promise<void> {
    void _callId;
    void _muted;
    await wait(40);
  }

  async sendMessage(_conversationId: string, body: string): Promise<Message> {
    void _conversationId;
    const connectivity = await this.getConnectivity();
    await wait(260);
    return {
      id: id("message"),
      direction: "outgoing",
      body,
      sentAt: new Date().toISOString(),
      state: connectivity.internet === "reachable" ? "delivered" : "queued",
    };
  }

  async markVoicemailRead(_voicemailId: string): Promise<void> {
    void _voicemailId;
    await wait(80);
  }
}

type TelnyxModule = typeof import("@telnyx/webrtc");
type TelnyxClient = InstanceType<TelnyxModule["TelnyxRTC"]>;
type TelnyxCall = import("@telnyx/webrtc").Call;
type TelnyxNotification = import("@telnyx/webrtc").INotification;
type TelnyxClientHandlers = {
  ready: () => void;
  error: (event: unknown) => void;
  notification: (notification: TelnyxNotification) => void;
  socketClose: () => void;
};

function errorMessage(value: unknown, fallback: string) {
  if (value instanceof Error && value.message) return value.message;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.message === "string" && record.message) {
      return record.message;
    }
    const nested = record.error;
    if (nested && typeof nested === "object") {
      const nestedMessage = (nested as Record<string, unknown>).message;
      if (typeof nestedMessage === "string" && nestedMessage) {
        return nestedMessage;
      }
    }
  }
  return fallback;
}

function createRingtoneDataUri() {
  const sampleRate = 8_000;
  const durationSeconds = 1.8;
  const sampleCount = Math.floor(sampleRate * durationSeconds);
  const buffer = new ArrayBuffer(44 + sampleCount);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const writeAscii = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + sampleCount, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeAscii(36, "data");
  view.setUint32(40, sampleCount, true);

  for (let index = 0; index < sampleCount; index += 1) {
    const elapsed = index / sampleRate;
    const cycle = elapsed % durationSeconds;
    const ringing = cycle < 0.38 || (cycle >= 0.55 && cycle < 0.93);
    const sample = ringing
      ? Math.sin(2 * Math.PI * 440 * elapsed) +
        0.45 * Math.sin(2 * Math.PI * 480 * elapsed)
      : 0;
    bytes[44 + index] = 128 + Math.round(sample * 28);
  }

  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return `data:audio/wav;base64,${window.btoa(binary)}`;
}

class OrbitLineTelephonyAdapter implements TelephonyAdapter {
  private readonly demo = new DemoTelephonyAdapter();
  private readonly listeners = new Set<TelephonyListener>();
  private readonly providerCalls = new Map<string, TelnyxCall>();
  private readonly callModels = new Map<string, ActiveCall>();
  private readonly terminalCallIds = new Set<string>();
  private client: TelnyxClient | null = null;
  private clientHandlers: TelnyxClientHandlers | null = null;
  private liveLine: PhoneLine | null = null;
  private mediaVerified = false;
  private registered = false;

  get mode(): ProviderMode {
    return this.liveLine ? "production" : "demo";
  }

  get line(): PhoneLine {
    return this.liveLine ?? demoLine;
  }

  subscribe(listener: TelephonyListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: TelephonyEvent) {
    this.listeners.forEach((listener) => listener(event));
  }

  async connect(credentials: TelephonyCredentials): Promise<void> {
    const username = credentials.username.trim();
    const password = credentials.password;
    const lineNumber = normalizePhoneNumber(credentials.lineNumber);
    if (!/^[A-Za-z0-9]{4,32}$/u.test(username)) {
      throw new Error("Enter the SIP username exactly as shown in Telnyx.");
    }
    if (password.length < 8 || password.length > 128) {
      throw new Error("Enter the complete Telnyx SIP password.");
    }
    if (!lineNumber || !credentials.lineNumber.trim().startsWith("+")) {
      throw new Error("Enter your verified Telnyx caller ID in +E.164 format.");
    }

    await this.disconnect();
    const { TelnyxRTC } = await import("@telnyx/webrtc");
    const client = new TelnyxRTC({
      login: username,
      password,
      debug: false,
      ringtoneFile: createRingtoneDataUri(),
      hangupOnBeforeUnload: true,
      keepConnectionAliveOnSocketClose: true,
    });
    this.client = client;

    let settled = false;
    let timeoutId: number | null = null;
    const ready = new Promise<void>((resolve, reject) => {
      const finish = (callback: () => void) => {
        if (settled) return;
        settled = true;
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        callback();
      };
      const onReady = () => {
        if (this.client !== client) return;
        this.registered = true;
        finish(resolve);
        if (this.liveLine) {
          void this.getConnectivity().then((snapshot) => {
            this.emit({ type: "connectivity", snapshot });
          });
        }
      };
      const onError = (event: unknown) => {
        if (this.client !== client) return;
        const message = errorMessage(event, "Telnyx could not register this browser.");
        this.emit({ type: "error", message });
        if (!settled) {
          this.registered = false;
          this.mediaVerified = false;
          finish(() => reject(new Error(message)));
          return;
        }
        void client
          .getIsRegistered()
          .then((isRegistered) => {
            if (this.client !== client) return;
            this.registered = client.connected && isRegistered;
            if (!this.registered) this.mediaVerified = false;
            return this.getConnectivity();
          })
          .then((snapshot) => {
            if (snapshot && this.client === client) {
              this.emit({ type: "connectivity", snapshot });
            }
          })
          .catch(() => {
            if (this.client !== client) return;
            this.registered = false;
            this.mediaVerified = false;
            void this.getConnectivity().then((snapshot) => {
              this.emit({ type: "connectivity", snapshot });
            });
          });
      };
      const onNotification = (notification: TelnyxNotification) => {
        if (this.client === client) this.handleNotification(notification);
      };
      const onSocketClose = () => {
        if (this.client !== client) return;
        this.registered = false;
        this.mediaVerified = false;
        void this.getConnectivity().then((snapshot) => {
          this.emit({ type: "connectivity", snapshot });
        });
      };
      this.clientHandlers = {
        ready: onReady,
        error: onError,
        notification: onNotification,
        socketClose: onSocketClose,
      };
      client.on("telnyx.ready", onReady);
      client.on("telnyx.error", onError);
      client.on("telnyx.notification", onNotification);
      client.on("telnyx.socket.close", onSocketClose);
      timeoutId = window.setTimeout(
        () => finish(() => reject(new Error("Telnyx registration timed out."))),
        20_000,
      );
    });

    try {
      await Promise.all([client.connect(), ready]);
    } catch (error) {
      if (this.client === client) this.client = null;
      this.registered = false;
      this.detachClientHandlers(client);
      try {
        await client.disconnect();
      } catch {
        // The failed client may already be closed.
      }
      throw error;
    }

    this.liveLine = {
      id: "line-telnyx-sip",
      label: "Telnyx SIP line",
      number: lineNumber,
      provider: "Telnyx",
      mode: "production",
      capabilities: {
        voice: true,
        sms: false,
        mms: false,
        voicemail: false,
        emergencyCalling: false,
      },
    };
    this.emit({ type: "line", line: this.liveLine });
    this.emit({ type: "connectivity", snapshot: await this.getConnectivity() });
  }

  async disconnect(): Promise<void> {
    const client = this.client;
    this.client = null;
    this.registered = false;
    this.providerCalls.clear();
    this.callModels.clear();
    this.terminalCallIds.clear();
    this.mediaVerified = false;
    if (client) {
      this.detachClientHandlers(client);
      try {
        await client.disconnect();
      } catch {
        // Disconnection is best-effort when the browser network disappears.
      }
    }
    const wasLive = Boolean(this.liveLine);
    this.liveLine = null;
    if (wasLive) {
      this.emit({ type: "line", line: demoLine });
      this.emit({ type: "connectivity", snapshot: await this.demo.getConnectivity() });
    }
  }

  async getConnectivity(): Promise<ConnectivitySnapshot> {
    if (!this.liveLine) return this.demo.getConnectivity();
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    const registered = Boolean(this.client?.connected && this.registered);
    return {
      internet: online ? "reachable" : "unreachable",
      signaling: registered ? "ready" : "disconnected",
      mediaPath:
        online && registered
          ? this.mediaVerified
            ? "ready"
            : "degraded"
          : "unavailable",
      accessType: "unknown",
      satelliteEvidence: "none",
    };
  }

  async dial(number: E164, displayName = number): Promise<ActiveCall> {
    if (!this.liveLine) return this.demo.dial(number, displayName);
    if (!this.client?.connected || !this.registered) {
      throw new Error("Telnyx is not registered. Reconnect from OrbitLine status.");
    }
    if (this.providerCalls.size > 0) {
      throw new Error("Finish the current Telnyx call before starting another one.");
    }
    const model: ActiveCall = {
      id: id("telnyx-pending"),
      displayName,
      number,
      direction: "outgoing",
      state: "connecting",
      startedAt: new Date().toISOString(),
    };
    const providerCall = this.client.newCall({
      destinationNumber: number,
      callerNumber: this.liveLine.number,
      callerName: "OrbitLine",
      audio: true,
      video: false,
      remoteElement: "orbitline-remote-audio",
    });
    model.id = providerCall.id;
    this.providerCalls.set(providerCall.id, providerCall);
    this.callModels.set(providerCall.id, model);
    return model;
  }

  async answer(callId: string): Promise<void> {
    if (!this.liveLine) return this.demo.answer(callId);
    const call = this.providerCalls.get(callId);
    if (!call) throw new Error("The incoming call is no longer available.");
    await call.answer({ remoteElement: "orbitline-remote-audio" });
  }

  async hangup(callId: string): Promise<void> {
    if (!this.liveLine) return this.demo.hangup(callId);
    const call = this.providerCalls.get(callId);
    if (!call) return;
    await call.hangup();
  }

  async sendDtmf(callId: string, digits: string): Promise<void> {
    if (!this.liveLine) return this.demo.sendDtmf(callId, digits);
    const call = this.providerCalls.get(callId);
    if (!call) throw new Error("The call is no longer active.");
    call.dtmf(digits);
  }

  async setMuted(callId: string, muted: boolean): Promise<void> {
    if (!this.liveLine) return this.demo.setMuted(callId, muted);
    const call = this.providerCalls.get(callId);
    if (!call) throw new Error("The call is no longer active.");
    if (muted) call.muteAudio();
    else call.unmuteAudio();
  }

  async sendMessage(conversationId: string, body: string): Promise<Message> {
    if (this.liveLine) {
      throw new Error("Live SMS is not connected yet; this Telnyx connection is voice-only.");
    }
    return this.demo.sendMessage(conversationId, body);
  }

  async markVoicemailRead(voicemailId: string): Promise<void> {
    return this.demo.markVoicemailRead(voicemailId);
  }

  private handleNotification(notification: TelnyxNotification) {
    if (notification.type !== "callUpdate" || !notification.call) return;
    const call = notification.call;
    if (this.terminalCallIds.has(call.id)) return;
    const rawState = String(call.state || "").toLowerCase();
    if (
      call.direction === "inbound" &&
      rawState === "ringing" &&
      [...this.providerCalls.keys()].some((callId) => callId !== call.id)
    ) {
      this.terminalCallIds.add(call.id);
      void call.hangup().catch(() => undefined);
      this.emit({
        type: "error",
        message: "A second incoming call was declined while another call was in progress.",
      });
      return;
    }
    if (call.recoveredCallId && call.recoveredCallId !== call.id) {
      const recoveredModel = this.callModels.get(call.recoveredCallId);
      if (recoveredModel && !this.callModels.has(call.id)) {
        this.callModels.set(call.id, { ...recoveredModel, id: call.id });
      }
      this.providerCalls.delete(call.recoveredCallId);
      this.callModels.delete(call.recoveredCallId);
    }
    this.providerCalls.set(call.id, call);
    const previous = this.callModels.get(call.id);
    const remoteNumber =
      call.options.remoteCallerNumber ||
      call.options.destinationNumber ||
      previous?.number ||
      this.line.number;
    const number = normalizePhoneNumber(remoteNumber) ?? previous?.number ?? this.line.number;
    const state: ActiveCall["state"] =
      rawState === "ringing" && call.direction === "inbound"
        ? "ringing"
        : rawState === "active" || rawState === "held"
          ? "active"
          : rawState === "hangup" || rawState === "destroy" || rawState === "destroyed" || rawState === "purge"
            ? "ended"
            : "connecting";
    const model: ActiveCall = {
      id: call.id,
      displayName:
        call.options.remoteCallerName ||
        previous?.displayName ||
        formatPhoneNumber(number),
      number,
      direction: call.direction === "inbound" ? "incoming" : "outgoing",
      state,
      startedAt: previous?.startedAt ?? new Date().toISOString(),
      ...(state === "active" || previous?.answeredAt
        ? { answeredAt: previous?.answeredAt ?? new Date().toISOString() }
        : {}),
    };
    this.callModels.set(call.id, model);
    if (state === "active" && !this.mediaVerified) {
      this.mediaVerified = true;
      void this.getConnectivity().then((snapshot) => {
        this.emit({ type: "connectivity", snapshot });
      });
    }
    this.emit({ type: "call", call: model });
    if (state === "ended") {
      this.terminalCallIds.add(call.id);
      this.providerCalls.delete(call.id);
      this.callModels.delete(call.id);
      if (call.sipCode >= 400) {
        this.emit({
          type: "error",
          message: call.sipReason || `Telnyx ended the call (SIP ${call.sipCode}).`,
        });
      }
    }
  }

  private detachClientHandlers(client: TelnyxClient) {
    const handlers = this.clientHandlers;
    this.clientHandlers = null;
    if (!handlers) return;
    client.off("telnyx.ready", handlers.ready);
    client.off("telnyx.error", handlers.error);
    client.off("telnyx.notification", handlers.notification);
    client.off("telnyx.socket.close", handlers.socketClose);
  }
}

export const telephonyAdapter: TelephonyAdapter = new OrbitLineTelephonyAdapter();

export function contactForNumber(number: string) {
  return demoContacts.find((contact) => contact.number === number);
}

export function normalizePhoneNumber(value: string): E164 | null {
  const explicitInternational = value.trim().startsWith("+");
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  const withCountryCode =
    !explicitInternational && digits.length === 10 ? `1${digits}` : digits;
  return `+${withCountryCode}` as E164;
}

const EMERGENCY_SHORT_CODES = new Set([
  "000",
  "110",
  "112",
  "118",
  "119",
  "911",
  "999",
]);

export function isEmergencyNumber(value: string) {
  return EMERGENCY_SHORT_CODES.has(value.replace(/\D/g, ""));
}

export function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return value.startsWith("+") ? value : digits;
}
