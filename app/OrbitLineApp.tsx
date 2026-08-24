"use client";

import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  ContactRound,
  Delete,
  Grid3X3,
  Info,
  MessageCircle,
  MicOff,
  MoreHorizontal,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Play,
  Plus,
  Radio,
  Satellite,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Video,
  Voicemail as VoicemailIcon,
  Volume2,
  Wifi,
  X,
} from "lucide-react";
import {
  ActiveCall,
  CallRecord,
  ConnectivitySnapshot,
  Conversation,
  E164,
  PhoneLine,
  Voicemail,
  contactForNumber,
  demoCalls,
  demoContacts,
  demoConversations,
  demoLine,
  demoVoicemails,
  formatPhoneNumber,
  isEmergencyNumber,
  normalizePhoneNumber,
  telephonyAdapter,
} from "./telephony";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Tab = "calls" | "keypad" | "messages" | "voicemail";
type Toast = { tone: "success" | "warning" | "error"; message: string };
type CallRequestSource = "demo-content" | "keypad" | "provider-history" | "confirmed";
type PendingLiveCall = {
  number: E164;
  displayName: string;
};

const DISPLAY_LOCALE = "en-US";
const DISPLAY_TIME_ZONE = "America/Los_Angeles";
const DEMO_NOW = new Date("2026-08-11T17:00:00.000Z");
const MAX_SEARCH_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 1_000;
const MAX_LOGIN_TOKEN_LENGTH = 4_096;
const MAX_PHONE_INPUT_LENGTH = 32;
const SINGLE_LINE_CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/gu;
const MESSAGE_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu;
const KEYPAD = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
  ["*", ""],
  ["0", "+"],
  ["#", ""],
] as const;

const initialConnectivity: ConnectivitySnapshot = {
  internet: "reachable",
  signaling: "ready",
  mediaPath: "ready",
  accessType: "satellite-reported",
  satelliteEvidence: "demo",
  latencyMs: 48,
};

function sanitizeSingleLineInput(value: string, maxLength: number) {
  return value.replace(SINGLE_LINE_CONTROL_CHARACTERS, "").slice(0, maxLength);
}

function sanitizeMessageBody(value: string) {
  const body = value
    .replace(/\r\n?/gu, "\n")
    .replace(MESSAGE_CONTROL_CHARACTERS, "")
    .slice(0, MAX_MESSAGE_LENGTH)
    .trim();
  return body || null;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const dateKey = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const todayKey = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(DEMO_NOW);

  return new Intl.DateTimeFormat(
    DISPLAY_LOCALE,
    dateKey === todayKey
      ? {
          timeZone: DISPLAY_TIME_ZONE,
          hour: "numeric",
          minute: "2-digit",
        }
      : {
          timeZone: DISPLAY_TIME_ZONE,
          month: "short",
          day: "numeric",
        },
  ).format(date);
}

function formatClockTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    timeZone: DISPLAY_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDuration(seconds = 0) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

function Avatar({
  name,
  color,
  size = "medium",
}: {
  name: string;
  color?: string;
  size?: "small" | "medium" | "large" | "hero";
}) {
  return (
    <span
      className={`avatar avatar--${size}`}
      style={{ "--avatar-color": color ?? "#64738d" } as React.CSSProperties}
      aria-hidden="true"
    >
      {initialsFor(name)}
    </span>
  );
}

function EmptyState({
  icon,
  title,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">{icon}</span>
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}

function ConnectionBadge({
  connectivity,
  liveVoice,
  onClick,
}: {
  connectivity: ConnectivitySnapshot;
  liveVoice: boolean;
  onClick: () => void;
}) {
  const online =
    connectivity.internet === "reachable" &&
    (!liveVoice || connectivity.signaling === "ready");
  return (
    <button
      className={`connection-badge ${online ? "is-online" : "is-offline"}`}
      type="button"
      onClick={onClick}
      aria-label="Open provider and network status"
    >
      {liveVoice && online ? (
        <PhoneCall size={14} strokeWidth={2.2} />
      ) : online ? (
        <Satellite size={14} strokeWidth={2.2} />
      ) : (
        <Wifi size={14} />
      )}
      <span>{online ? (liveVoice ? "Telnyx ready" : "Voice demo") : "Offline"}</span>
      <span className="connection-badge__dot" aria-hidden="true" />
    </button>
  );
}

function OrbitMark() {
  return (
    <span className="orbit-mark" aria-hidden="true">
      <span className="orbit-mark__core" />
      <span className="orbit-mark__ring" />
      <span className="orbit-mark__satellite" />
    </span>
  );
}

export default function OrbitLineApp() {
  const [tab, setTab] = useState<Tab>("calls");
  const [calls, setCalls] = useState<CallRecord[]>(demoCalls);
  const [conversations, setConversations] =
    useState<Conversation[]>(demoConversations);
  const [voicemails, setVoicemails] = useState<Voicemail[]>(demoVoicemails);
  const [connectivity, setConnectivity] =
    useState<ConnectivitySnapshot>(initialConnectivity);
  const [line, setLine] = useState<PhoneLine>(demoLine);
  const [dialValue, setDialValue] = useState("");
  const [search, setSearch] = useState("");
  const [callFilter, setCallFilter] = useState<"all" | "missed">("all");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [selectedVoicemailId, setSelectedVoicemailId] = useState<string | null>(
    null,
  );
  const [playback, setPlayback] = useState<{ id: string; seconds: number } | null>(
    null,
  );
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [showCallKeypad, setShowCallKeypad] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [newMessageTo, setNewMessageTo] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [statusTime, setStatusTime] = useState("9:41");
  const [telnyxLoginToken, setTelnyxLoginToken] = useState("");
  const [telnyxLineNumber, setTelnyxLineNumber] = useState("");
  const [telnyxConnecting, setTelnyxConnecting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [pendingLiveCall, setPendingLiveCall] = useState<PendingLiveCall | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const completedCallIdsRef = useRef(new Set<string>());
  const zeroLongPressTimerRef = useRef<number | null>(null);
  const zeroLongPressFiredRef = useRef(false);

  const showToast = useCallback((next: Toast) => {
    setToast(next);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    const updateTime = () => {
      setStatusTime(
        new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date()),
      );
    };
    updateTime();
    const timer = window.setInterval(updateTime, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = telephonyAdapter.subscribe((event) => {
      if (event.type === "connectivity") {
        setConnectivity(event.snapshot);
        return;
      }
      if (event.type === "line") {
        setLine(event.line);
        return;
      }
      if (event.type === "error") {
        showToast({ tone: "error", message: event.message });
        return;
      }

      const call = event.call;
      if (call.state === "ringing" && call.direction === "incoming") {
        setCallSeconds(0);
        setMuted(false);
        setShowCallKeypad(false);
        setShowSettings(false);
        setShowComposer(false);
        setPendingLiveCall(null);
        setAnswering(false);
      }
      if (call.state === "active") {
        const answeredAt = call.answeredAt
          ? new Date(call.answeredAt).getTime()
          : Number.NaN;
        setCallSeconds(
          Number.isFinite(answeredAt)
            ? Math.max(0, Math.floor((Date.now() - answeredAt) / 1_000))
            : 0,
        );
      }
      setActiveCall(call);
      if (call.state !== "ended") return;
      setAnswering(false);

      if (!completedCallIdsRef.current.has(call.id)) {
        completedCallIdsRef.current.add(call.id);
        setCalls((current) => [
          {
            id: `${call.id}-history`,
            displayName: call.displayName,
            number: call.number,
            direction:
              call.direction === "incoming" && !call.answeredAt
                ? "missed"
                : call.direction,
            kind: "audio",
            occurredAt: call.startedAt,
            durationSeconds: call.answeredAt
              ? Math.max(
                  0,
                  Math.floor(
                    (Date.now() - new Date(call.answeredAt).getTime()) / 1_000,
                  ),
                )
              : 0,
            source: "provider",
          },
          ...current,
        ]);
      }
      window.setTimeout(() => {
        setActiveCall((current) => (current?.id === call.id ? null : current));
        setShowCallKeypad(false);
      }, 450);
    });
    return unsubscribe;
  }, [showToast]);

  useEffect(() => {
    let disposed = false;
    const refresh = async () => {
      const snapshot = await telephonyAdapter.getConnectivity();
      if (!disposed) setConnectivity(snapshot);
    };
    const onConnectivityChange = () => void refresh();
    void refresh();
    window.addEventListener("online", onConnectivityChange);
    window.addEventListener("offline", onConnectivityChange);
    return () => {
      disposed = true;
      window.removeEventListener("online", onConnectivityChange);
      window.removeEventListener("offline", onConnectivityChange);
    };
  }, []);

  useEffect(() => {
    if (
      line.mode !== "demo" ||
      !activeCall ||
      activeCall.state !== "connecting"
    ) return;
    const timer = window.setTimeout(() => {
      setActiveCall((current) =>
        current && current.state === "connecting"
          ? {
              ...current,
              state: "active",
              answeredAt: new Date().toISOString(),
            }
          : current,
      );
      setCallSeconds(0);
    }, 1_350);
    return () => window.clearTimeout(timer);
  }, [activeCall, line.mode]);

  useEffect(() => {
    if (!activeCall || activeCall.state !== "active") return;
    const timer = window.setInterval(
      () => setCallSeconds((seconds) => seconds + 1),
      1_000,
    );
    return () => window.clearInterval(timer);
  }, [activeCall]);

  useEffect(() => {
    if (!playback) return;
    const voicemail = voicemails.find((entry) => entry.id === playback.id);
    if (!voicemail) return;
    const timer = window.setInterval(() => {
      setPlayback((current) => {
        if (!current || current.id !== voicemail.id) return current;
        if (current.seconds >= voicemail.durationSeconds) return null;
        return { ...current, seconds: current.seconds + 1 };
      });
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [playback, voicemails]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const filteredCalls = useMemo(() => {
    const term = search.trim().toLowerCase();
    return calls.filter((call) => {
      if (callFilter === "missed" && call.direction !== "missed") return false;
      if (!term) return true;
      return `${call.displayName} ${call.number}`.toLowerCase().includes(term);
    });
  }, [callFilter, calls, search]);

  const filteredConversations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.displayName} ${conversation.number} ${conversation.messages
        .map((message) => message.body)
        .join(" ")}`
        .toLowerCase()
        .includes(term),
    );
  }, [conversations, search]);

  const selectedThread = conversations.find(
    (conversation) => conversation.id === selectedThreadId,
  );
  const unreadMessages = conversations.reduce(
    (total, conversation) => total + conversation.unreadCount,
    0,
  );
  const unreadVoicemails = voicemails.filter((voicemail) => !voicemail.read).length;

  const changeTab = (next: Tab) => {
    setTab(next);
    setSearch("");
    setSelectedThreadId(null);
    setShowComposer(false);
  };

  const startCall = useCallback(
    async (
      rawNumber: string,
      displayName?: string,
      source: CallRequestSource = "demo-content",
    ) => {
      if (isEmergencyNumber(rawNumber)) {
        showToast({
          tone: "error",
          message:
            "Do not use OrbitLine for emergencies. Use the native Phone app or Emergency SOS.",
        });
        return;
      }
      const normalized = normalizePhoneNumber(rawNumber);
      if (!normalized) {
        showToast({ tone: "error", message: "Enter a valid phone number." });
        return;
      }
      const contact = contactForNumber(normalized);
      const resolvedName =
        displayName || contact?.name || formatPhoneNumber(normalized);
      if (line.mode === "production" && source === "demo-content") {
        setTab("keypad");
        setDialValue("");
        showToast({
          tone: "warning",
          message: "That is demo data. Enter an authorized destination on the keypad.",
        });
        return;
      }
      if (line.mode === "production" && source !== "confirmed") {
        setPendingLiveCall({ number: normalized, displayName: resolvedName });
        return;
      }
      try {
        const call = await telephonyAdapter.dial(
          normalized,
          resolvedName,
        );
        setActiveCall(call);
        setCallSeconds(0);
        setMuted(false);
        setShowCallKeypad(false);
      } catch (error) {
        showToast({
          tone: "error",
          message: error instanceof Error ? error.message : "Call could not start.",
        });
      }
    },
    [line.mode, showToast],
  );

  const connectTelnyx = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const lineNumber = normalizePhoneNumber(telnyxLineNumber);
    if (!lineNumber || !telnyxLineNumber.trim().startsWith("+")) {
      showToast({
        tone: "error",
        message: "Enter your verified Telnyx caller ID in +E.164 format.",
      });
      return;
    }
    setTelnyxConnecting(true);
    try {
      await telephonyAdapter.connect({
        loginToken: telnyxLoginToken,
        lineNumber,
      });
      setLine(telephonyAdapter.line);
      setConnectivity(await telephonyAdapter.getConnectivity());
      setShowSettings(false);
      showToast({
        tone: "success",
        message: "Telnyx signaling registered. You can now try a call.",
      });
    } catch (error) {
      showToast({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Telnyx registration could not be completed.",
      });
    } finally {
      setTelnyxLoginToken("");
      setTelnyxConnecting(false);
    }
  };

  const disconnectTelnyx = async () => {
    await telephonyAdapter.disconnect();
    setLine(demoLine);
    setConnectivity(await telephonyAdapter.getConnectivity());
    setActiveCall(null);
    setPendingLiveCall(null);
    setCalls((current) => current.filter((call) => call.source !== "provider"));
    setShowCallKeypad(false);
    showToast({ tone: "success", message: "Telnyx disconnected." });
  };

  const endCall = async () => {
    if (!activeCall) return;
    const finished = activeCall;
    try {
      await telephonyAdapter.hangup(activeCall.id);
    } catch (error) {
      showToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Call could not end cleanly.",
      });
    }
    if (line.mode === "production") return;
    setActiveCall((current) => (current ? { ...current, state: "ended" } : null));
    setCalls((current) => [
      {
        id: `${finished.id}-history`,
        displayName: finished.displayName,
        number: finished.number,
        direction:
          finished.direction === "incoming" && !finished.answeredAt
            ? "missed"
            : finished.direction,
        kind: "audio",
        occurredAt: finished.startedAt,
        durationSeconds: callSeconds,
        source: "demo",
      },
      ...current,
    ]);
    window.setTimeout(() => {
      setActiveCall(null);
      setShowCallKeypad(false);
    }, 380);
  };

  const acceptIncoming = async () => {
    if (!activeCall) return;
    setAnswering(true);
    try {
      await telephonyAdapter.answer(activeCall.id);
      if (line.mode === "demo") {
        setActiveCall((current) =>
          current
            ? { ...current, state: "active", answeredAt: new Date().toISOString() }
            : null,
        );
        setCallSeconds(0);
      }
    } catch (error) {
      showToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Call could not be answered.",
      });
    } finally {
      setAnswering(false);
    }
  };

  const toggleMute = async () => {
    if (!activeCall) return;
    const nextMuted = !muted;
    try {
      await telephonyAdapter.setMuted(activeCall.id, nextMuted);
      setMuted(nextMuted);
    } catch (error) {
      showToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Microphone control failed.",
      });
    }
  };

  const sendCallDtmf = async (digit: string) => {
    if (!activeCall || activeCall.state !== "active") return;
    try {
      await telephonyAdapter.sendDtmf(activeCall.id, digit);
    } catch (error) {
      showToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Keypad tone could not be sent.",
      });
    }
  };

  const simulateIncoming = () => {
    if (line.mode !== "demo") return;
    const contact = demoContacts[2];
    setShowSettings(false);
    setActiveCall({
      id: `incoming-${Date.now()}`,
      displayName: contact.name,
      number: contact.number,
      direction: "incoming",
      state: "ringing",
      startedAt: new Date().toISOString(),
    });
  };

  const handleDialSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void startCall(dialValue, undefined, "keypad");
  };

  const openThread = (conversationId: string) => {
    setSelectedThreadId(conversationId);
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, unreadCount: 0 }
          : conversation,
      ),
    );
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedThread) return;
    const body = sanitizeMessageBody(messageDraft);
    if (!body) {
      showToast({ tone: "error", message: "Enter a valid message." });
      return;
    }
    setMessageDraft("");
    try {
      const message = await telephonyAdapter.sendMessage(selectedThread.id, body);
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === selectedThread.id
            ? { ...conversation, messages: [...conversation.messages, message] }
            : conversation,
        ),
      );
      if (message.state === "queued") {
        showToast({
          tone: "warning",
          message: "Message queued until an internet path returns.",
        });
      }
    } catch (error) {
      setMessageDraft(body);
      showToast({
        tone: "warning",
        message: error instanceof Error ? error.message : "Message could not be sent.",
      });
    }
  };

  const beginConversation = (number: E164, name?: string) => {
    const existing = conversations.find(
      (conversation) => conversation.number === number,
    );
    if (existing) {
      openThread(existing.id);
      setShowComposer(false);
      return;
    }
    const contact = contactForNumber(number);
    const conversation: Conversation = {
      id: `thread-${Date.now()}`,
      contactId: contact?.id,
      displayName: name || contact?.name || formatPhoneNumber(number),
      number,
      initials: contact?.initials || initialsFor(name || number),
      color: contact?.color || "#65758b",
      unreadCount: 0,
      messages: [],
    };
    setConversations((current) => [conversation, ...current]);
    setSelectedThreadId(conversation.id);
    setShowComposer(false);
    setNewMessageTo("");
  };

  const submitNewMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizePhoneNumber(newMessageTo);
    if (!normalized) {
      showToast({ tone: "error", message: "Enter a valid recipient number." });
      return;
    }
    beginConversation(normalized);
  };

  const openVoicemail = (voicemailId: string) => {
    setSelectedVoicemailId((current) =>
      current === voicemailId ? null : voicemailId,
    );
    setVoicemails((current) =>
      current.map((voicemail) =>
        voicemail.id === voicemailId ? { ...voicemail, read: true } : voicemail,
      ),
    );
    void telephonyAdapter.markVoicemailRead(voicemailId);
  };

  const resetDemo = () => {
    setCalls(demoCalls);
    setConversations(demoConversations);
    setVoicemails(demoVoicemails);
    setSelectedThreadId(null);
    setSelectedVoicemailId(null);
    setPlayback(null);
    setShowSettings(false);
    showToast({ tone: "success", message: "Demo data reset." });
  };

  return (
    <main className="product-stage" data-app-shell="orbitline">
      <section className="product-story" aria-labelledby="product-title">
        <div className="brand-lockup">
          <OrbitMark />
          <span>
            <strong>OrbitLine</strong>
            <small>Internet-based communications</small>
          </span>
        </div>

        <div className="story-copy">
          <p className="eyebrow">One number. Compatible internet paths.</p>
          <h1 id="product-title">Your cloud phone, designed for the edge.</h1>
          <p>
            Live Telnyx voice may work through external Starlink Wi-Fi when its
            signaling and media endpoints are reachable. OrbitLine does not
            detect Starlink and does not use T-Mobile direct-to-cell service.
          </p>
        </div>

        <div className="story-status" aria-label="Prototype readiness">
          <article>
            <span className="status-icon status-icon--blue">
              <Satellite size={18} />
            </span>
            <span>
              <small>Internet transport</small>
              <strong>Path dependent</strong>
            </span>
            <Info size={17} aria-hidden="true" />
          </article>
          <article>
            <span className="status-icon status-icon--violet">
              <Radio size={18} />
            </span>
            <span>
              <small>Voice provider</small>
              <strong>{line.mode === "production" ? "Telnyx SIP connected" : "Provider sandbox"}</strong>
            </span>
            <Sparkles size={17} aria-hidden="true" />
          </article>
          <article>
            <span className="status-icon status-icon--amber">
              <ShieldCheck size={18} />
            </span>
            <span>
              <small>Emergency calling</small>
              <strong>Not configured</strong>
            </span>
            <Info size={17} aria-hidden="true" />
          </article>
        </div>

        <p className="prototype-note">
          {line.mode === "production"
            ? "Private test · Telnyx voice connected · Messages and voicemail are demo data"
            : "Prototype environment · Calls and delivery events are simulated"}
        </p>
      </section>

      <section className="device-wrap" aria-label="OrbitLine application preview">
        <div className="phone-device">
          <div className="phone-screen">
            <audio id="orbitline-remote-audio" autoPlay playsInline />
            <div className="status-bar" aria-label="Device status">
              <span>{statusTime}</span>
              <span className="dynamic-island" aria-hidden="true" />
              <span className="status-bar__icons" aria-hidden="true">
                <Radio size={13} />
                <Wifi size={14} />
                <span className="battery-icon"><span /></span>
              </span>
            </div>

            <div className="app-topbar">
              <ConnectionBadge
                connectivity={connectivity}
                liveVoice={line.mode === "production"}
                onClick={() => setShowSettings(true)}
              />
              <button
                className="profile-button"
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="Open OrbitLine settings"
              >
                OL
              </button>
            </div>

            <div className="app-content" id="app-content">
              {tab === "calls" && (
                <section className="screen-section calls-screen" aria-labelledby="calls-title">
                  <header className="screen-header">
                    <div>
                      <p className="screen-kicker">
                        {formatPhoneNumber(line.number)}
                        {line.mode === "production" ? " · live voice" : ""}
                      </p>
                      <h2 id="calls-title">Calls</h2>
                    </div>
                    <button
                      className="round-action"
                      type="button"
                      onClick={() => changeTab("keypad")}
                      aria-label="Open keypad"
                    >
                      <Grid3X3 size={20} />
                    </button>
                  </header>

                  <div className="favorite-strip" aria-label="Favorite contacts">
                    {demoContacts.filter((contact) => contact.favorite).map((contact) => (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => void startCall(contact.number, contact.name)}
                      >
                        <Avatar name={contact.name} color={contact.color} size="large" />
                        <span>{contact.name.split(" ")[0]}</span>
                      </button>
                    ))}
                    <button type="button" className="favorite-add" onClick={() => setShowSettings(true)}>
                      <span><Plus size={23} /></span>
                      <span>Add</span>
                    </button>
                  </div>

                  <label className="search-field">
                    <Search size={17} aria-hidden="true" />
                    <span className="sr-only">Search calls</span>
                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          sanitizeSingleLineInput(
                            event.target.value,
                            MAX_SEARCH_LENGTH,
                          ),
                        )
                      }
                      maxLength={MAX_SEARCH_LENGTH}
                      placeholder="Search"
                    />
                    {search && (
                      <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                        <X size={14} />
                      </button>
                    )}
                  </label>

                  <div className="section-row">
                    <div className="segmented-control" aria-label="Call history filter">
                      <button
                        type="button"
                        className={callFilter === "all" ? "is-selected" : ""}
                        onClick={() => setCallFilter("all")}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        className={callFilter === "missed" ? "is-selected" : ""}
                        onClick={() => setCallFilter("missed")}
                      >
                        Missed
                      </button>
                    </div>
                    <button type="button" className="text-button" onClick={() => setCalls([])}>
                      Clear
                    </button>
                  </div>

                  <div className="call-list">
                    {filteredCalls.length ? filteredCalls.map((call) => {
                      const contact = call.contactId
                        ? demoContacts.find((entry) => entry.id === call.contactId)
                        : undefined;
                      const DirectionIcon =
                        call.direction === "missed"
                          ? PhoneMissed
                          : call.direction === "incoming"
                            ? ArrowDownLeft
                            : ArrowUpRight;
                      return (
                        <article className="call-row" key={call.id}>
                          <button
                            className="call-row__main"
                            type="button"
                            onClick={() =>
                              void startCall(
                                call.number,
                                call.displayName,
                                call.source === "provider"
                                  ? "provider-history"
                                  : "demo-content",
                              )
                            }
                            aria-label={`Call ${call.displayName}`}
                          >
                            <Avatar name={call.displayName} color={contact?.color} />
                            <span className="call-row__copy">
                              <strong className={call.direction === "missed" ? "is-missed" : ""}>
                                {call.displayName}
                              </strong>
                              <small>
                                <DirectionIcon size={13} />
                                {call.direction === "missed" ? "Missed" : "OrbitLine audio"}
                              </small>
                            </span>
                            <time>{formatTime(call.occurredAt)}</time>
                          </button>
                          <button
                            className="call-info"
                            type="button"
                            onClick={() => showToast({ tone: "success", message: formatPhoneNumber(call.number) })}
                            aria-label={`Information for ${call.displayName}`}
                          >
                            <Info size={19} />
                          </button>
                        </article>
                      );
                    }) : (
                      <EmptyState
                        icon={<Clock3 size={28} />}
                        title="No calls here"
                        detail={search ? "Try a different search." : "Your OrbitLine call history will appear here."}
                      />
                    )}
                  </div>
                </section>
              )}

              {tab === "keypad" && (
                <section className="screen-section keypad-screen" aria-labelledby="keypad-title">
                  <header className="keypad-header">
                    <p className="screen-kicker">
                      {line.mode === "production"
                        ? "Telnyx SIP · provider restrictions apply"
                        : "Sandbox keypad · no live number connected"}
                    </p>
                    <h2 id="keypad-title">Keypad</h2>
                  </header>
                  <p className="keypad-emergency-note">
                    <ShieldCheck size={13} /> Do not use OrbitLine for emergency
                    calls. Use the native Phone app or Emergency SOS.
                  </p>
                  <form onSubmit={handleDialSubmit} className="dial-form">
                    <div className="dial-display" aria-live="polite">
                      <span>{dialValue ? formatPhoneNumber(dialValue) : "Enter a number"}</span>
                      {dialValue && (
                        <button
                          type="button"
                          onClick={() => setDialValue((value) => value.slice(0, -1))}
                          onPointerDown={(event) => {
                            const button = event.currentTarget;
                            const timer = window.setTimeout(() => setDialValue(""), 620);
                            button.addEventListener("pointerup", () => window.clearTimeout(timer), { once: true });
                          }}
                          aria-label="Delete digit"
                        >
                          <Delete size={24} />
                        </button>
                      )}
                    </div>
                    <button
                      className="add-number-button"
                      type="button"
                      disabled={!normalizePhoneNumber(dialValue)}
                      onClick={() => showToast({ tone: "success", message: "Contact creation is ready for native integration." })}
                    >
                      Add Number
                    </button>
                    <div className="dial-pad" aria-label="Phone keypad">
                      {KEYPAD.map(([digit, letters]) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => {
                            if (digit === "0" && zeroLongPressFiredRef.current) {
                              zeroLongPressFiredRef.current = false;
                              return;
                            }
                            setDialValue((value) => `${value}${digit}`);
                          }}
                          onPointerDown={
                            digit === "0"
                              ? () => {
                                  zeroLongPressFiredRef.current = false;
                                  zeroLongPressTimerRef.current = window.setTimeout(() => {
                                    zeroLongPressFiredRef.current = true;
                                    setDialValue((value) => `${value}+`);
                                  }, 500);
                                }
                              : undefined
                          }
                          onPointerUp={
                            digit === "0"
                              ? () => {
                                  if (zeroLongPressTimerRef.current !== null) {
                                    window.clearTimeout(zeroLongPressTimerRef.current);
                                    zeroLongPressTimerRef.current = null;
                                  }
                                }
                              : undefined
                          }
                          onPointerLeave={
                            digit === "0"
                              ? () => {
                                  if (zeroLongPressTimerRef.current !== null) {
                                    window.clearTimeout(zeroLongPressTimerRef.current);
                                    zeroLongPressTimerRef.current = null;
                                  }
                                }
                              : undefined
                          }
                          aria-label={letters ? `${digit} ${letters}` : digit}
                        >
                          <strong>{digit}</strong>
                          <small>{letters || "\u00A0"}</small>
                        </button>
                      ))}
                    </div>
                    <button
                      className="call-button"
                      type="submit"
                      disabled={!dialValue.trim()}
                      aria-label="Place call"
                    >
                      <Phone size={30} fill="currentColor" />
                    </button>
                  </form>
                </section>
              )}

              {tab === "messages" && !selectedThread && (
                <section className="screen-section messages-screen" aria-labelledby="messages-title">
                  <header className="screen-header">
                    <div>
                      <p className="screen-kicker">
                        {line.mode === "production"
                          ? "Demo messages · SMS not connected"
                          : "SMS through your cloud line"}
                      </p>
                      <h2 id="messages-title">Messages</h2>
                    </div>
                    <button
                      className="round-action"
                      type="button"
                      onClick={() => setShowComposer(true)}
                      aria-label="Compose new message"
                    >
                      <Plus size={23} />
                    </button>
                  </header>
                  <label className="search-field">
                    <Search size={17} aria-hidden="true" />
                    <span className="sr-only">Search messages</span>
                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          sanitizeSingleLineInput(
                            event.target.value,
                            MAX_SEARCH_LENGTH,
                          ),
                        )
                      }
                      maxLength={MAX_SEARCH_LENGTH}
                      placeholder="Search"
                    />
                    {search && (
                      <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                        <X size={14} />
                      </button>
                    )}
                  </label>
                  <div className="conversation-list">
                    {filteredConversations.map((conversation) => {
                      const lastMessage = conversation.messages.at(-1);
                      return (
                        <button
                          className="conversation-row"
                          type="button"
                          key={conversation.id}
                          onClick={() => openThread(conversation.id)}
                        >
                          <span className="conversation-avatar-wrap">
                            <Avatar name={conversation.displayName} color={conversation.color} />
                            {conversation.unreadCount > 0 && (
                              <span className="unread-dot" aria-label={`${conversation.unreadCount} unread messages`} />
                            )}
                          </span>
                          <span className="conversation-row__copy">
                            <span className="conversation-row__heading">
                              <strong>{conversation.displayName}</strong>
                              <time>{lastMessage ? formatTime(lastMessage.sentAt) : "New"}</time>
                            </span>
                            <span className={conversation.unreadCount ? "is-unread" : ""}>
                              {lastMessage?.direction === "outgoing" && <CheckCheck size={13} />}
                              {lastMessage?.body || "Start a conversation"}
                            </span>
                          </span>
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      );
                    })}
                    {!filteredConversations.length && (
                      <EmptyState
                        icon={<MessageCircle size={28} />}
                        title="No conversations"
                        detail="Demo conversations will appear here until messaging is connected."
                      />
                    )}
                  </div>
                </section>
              )}

              {tab === "messages" && selectedThread && (
                <section className="thread-screen" aria-labelledby="thread-title">
                  <header className="thread-header">
                    <button type="button" onClick={() => setSelectedThreadId(null)} aria-label="Back to messages">
                      <ArrowLeft size={22} />
                    </button>
                    <button
                      className="thread-contact"
                      type="button"
                      onClick={() => showToast({ tone: "success", message: formatPhoneNumber(selectedThread.number) })}
                    >
                      <Avatar name={selectedThread.displayName} color={selectedThread.color} size="small" />
                      <span>
                        <strong id="thread-title">{selectedThread.displayName}</strong>
                        <small>{formatPhoneNumber(selectedThread.number)}</small>
                      </span>
                    </button>
                    <button type="button" onClick={() => void startCall(selectedThread.number, selectedThread.displayName)} aria-label={`Call ${selectedThread.displayName}`}>
                      <Phone size={20} />
                    </button>
                  </header>
                  <div className="thread-body">
                    <div className="thread-date">Today</div>
                    {!selectedThread.messages.length && (
                      <div className="new-thread-intro">
                        <Avatar name={selectedThread.displayName} color={selectedThread.color} size="large" />
                        <strong>{selectedThread.displayName}</strong>
                        <span>{formatPhoneNumber(selectedThread.number)}</span>
                      </div>
                    )}
                    {selectedThread.messages.map((message) => (
                      <div
                        className={`message-bubble-row message-bubble-row--${message.direction}`}
                        key={message.id}
                      >
                        <div className="message-bubble">
                          <p>{message.body}</p>
                          <span>
                            {formatClockTime(message.sentAt)}
                            {message.direction === "outgoing" && (
                              message.state === "queued" ? <Clock3 size={11} /> : <CheckCheck size={12} />
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form className="message-composer" onSubmit={sendMessage}>
                    <button type="button" aria-label="Add attachment" onClick={() => showToast({ tone: "warning", message: "Attachments will be enabled with the messaging provider." })}>
                      <Plus size={22} />
                    </button>
                    <label>
                      <span className="sr-only">Message</span>
                      <textarea
                        rows={1}
                        value={messageDraft}
                        onChange={(event) =>
                          setMessageDraft(
                            event.target.value
                              .replace(/\r\n?/gu, "\n")
                              .replace(MESSAGE_CONTROL_CHARACTERS, "")
                              .slice(0, MAX_MESSAGE_LENGTH),
                          )
                        }
                        maxLength={MAX_MESSAGE_LENGTH}
                        placeholder={line.mode === "production" ? "Live SMS not connected" : "Message"}
                        disabled={line.mode === "production"}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            event.currentTarget.form?.requestSubmit();
                          }
                        }}
                      />
                    </label>
                    <button className="send-button" type="submit" disabled={line.mode === "production" || !messageDraft.trim()} aria-label="Send message">
                      <Send size={18} />
                    </button>
                  </form>
                </section>
              )}

              {tab === "voicemail" && (
                <section className="screen-section voicemail-screen" aria-labelledby="voicemail-title">
                  <header className="screen-header">
                    <div>
                      <p className="screen-kicker">
                        {line.mode === "production"
                          ? "Demo mailbox · voicemail not connected"
                          : "Cloud mailbox"}
                      </p>
                      <h2 id="voicemail-title">Voicemail</h2>
                    </div>
                    <button className="round-action" type="button" onClick={() => showToast({ tone: "success", message: "Greeting settings are ready for provider integration." })} aria-label="Voicemail settings">
                      <MoreHorizontal size={22} />
                    </button>
                  </header>
                  <article className="greeting-card">
                    <span className="greeting-card__icon"><VoicemailIcon size={22} /></span>
                    <span>
                      <small>{line.mode === "production" ? "Demo greeting" : "Default greeting"}</small>
                      <strong>{line.mode === "production" ? "Voicemail sample only" : "Cloud voicemail is ready"}</strong>
                    </span>
                    <button type="button" onClick={() => showToast({ tone: "success", message: "Greeting editor opened in demo mode." })}>Edit</button>
                  </article>
                  <div className="voicemail-list">
                    {voicemails.map((voicemail) => {
                      const expanded = voicemail.id === selectedVoicemailId;
                      const playing = playback?.id === voicemail.id;
                      const currentSeconds = playing ? playback.seconds : 0;
                      return (
                        <article className={`voicemail-card ${expanded ? "is-expanded" : ""}`} key={voicemail.id}>
                          <button className="voicemail-card__summary" type="button" onClick={() => openVoicemail(voicemail.id)}>
                            <span className={`voicemail-state ${voicemail.read ? "is-read" : ""}`} aria-hidden="true" />
                            <span>
                              <strong>{voicemail.displayName}</strong>
                              <small>{formatPhoneNumber(voicemail.number)}</small>
                            </span>
                            <span className="voicemail-card__time">
                              <time>{formatTime(voicemail.receivedAt)}</time>
                              <small>{formatDuration(voicemail.durationSeconds)}</small>
                            </span>
                            <ChevronRight size={17} aria-hidden="true" />
                          </button>
                          {expanded && (
                            <div className="voicemail-detail">
                              <div className="audio-player">
                                <button
                                  type="button"
                                  onClick={() => setPlayback(playing ? null : { id: voicemail.id, seconds: currentSeconds })}
                                  aria-label={playing ? "Pause voicemail" : "Play voicemail"}
                                >
                                  {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
                                </button>
                                <div className="audio-progress">
                                  <span style={{ width: `${(currentSeconds / voicemail.durationSeconds) * 100}%` }} />
                                </div>
                                <time>{formatDuration(currentSeconds)}</time>
                              </div>
                              <div className="transcript">
                                <small>TRANSCRIPT</small>
                                <p>{voicemail.transcript}</p>
                              </div>
                              <div className="voicemail-actions">
                                <button type="button" onClick={() => void startCall(voicemail.number, voicemail.displayName)}>
                                  <Phone size={17} /> Call back
                                </button>
                                <button type="button" onClick={() => {
                                  setTab("messages");
                                  beginConversation(voicemail.number, voicemail.displayName);
                                }}>
                                  <MessageCircle size={17} /> Message
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                    {!voicemails.length && (
                      <EmptyState
                        icon={<VoicemailIcon size={28} />}
                        title="No voicemail"
                        detail="Voicemail will appear here after a mailbox provider is connected."
                      />
                    )}
                  </div>
                </section>
              )}
            </div>

            {!selectedThread && !activeCall && (
              <nav className="bottom-tabs" aria-label="Primary app navigation">
                <button type="button" className={tab === "calls" ? "is-active" : ""} onClick={() => changeTab("calls")}>
                  <Clock3 size={22} />
                  <span>Calls</span>
                </button>
                <button type="button" className={tab === "keypad" ? "is-active" : ""} onClick={() => changeTab("keypad")}>
                  <Grid3X3 size={22} />
                  <span>Keypad</span>
                </button>
                <button type="button" className={tab === "messages" ? "is-active" : ""} onClick={() => changeTab("messages")}>
                  <span className="tab-icon-wrap">
                    <MessageCircle size={22} />
                    {unreadMessages > 0 && <span className="tab-badge">{unreadMessages}</span>}
                  </span>
                  <span>Messages</span>
                </button>
                <button type="button" className={tab === "voicemail" ? "is-active" : ""} onClick={() => changeTab("voicemail")}>
                  <span className="tab-icon-wrap">
                    <VoicemailIcon size={22} />
                    {unreadVoicemails > 0 && <span className="tab-badge">{unreadVoicemails}</span>}
                  </span>
                  <span>Voicemail</span>
                </button>
              </nav>
            )}

            {activeCall && (
              <section className={`call-overlay call-overlay--${activeCall.state}`} aria-label={`${activeCall.direction} call with ${activeCall.displayName}`}>
                <div className="call-overlay__background" aria-hidden="true" />
                <div className="call-overlay__content">
                  <div className="call-overlay__top">
                    <span>{activeCall.direction === "incoming" ? "OrbitLine Audio" : formatPhoneNumber(line.number)}</span>
                    <ConnectionBadge
                      connectivity={connectivity}
                      liveVoice={line.mode === "production"}
                      onClick={() => undefined}
                    />
                  </div>
                  <div className="call-identity">
                    <Avatar name={activeCall.displayName} color={contactForNumber(activeCall.number)?.color} size="hero" />
                    <h2>{activeCall.displayName}</h2>
                    <p>
                      {activeCall.state === "ringing"
                        ? "Incoming audio call"
                        : activeCall.state === "connecting"
                          ? line.mode === "production"
                            ? "Connecting through Telnyx…"
                            : "Connecting over provider sandbox…"
                          : activeCall.state === "ended"
                            ? "Call ended"
                            : formatDuration(callSeconds)}
                    </p>
                  </div>

                  {activeCall.state === "ringing" ? (
                    <div className="incoming-actions">
                      <button className="decline-call" type="button" onClick={() => void endCall()}>
                        <PhoneOff size={27} />
                        <span>Decline</span>
                      </button>
                      <button className="accept-call" type="button" disabled={answering} onClick={() => void acceptIncoming()}>
                        <Phone size={27} fill="currentColor" />
                        <span>{answering ? "Answering" : "Accept"}</span>
                      </button>
                    </div>
                  ) : showCallKeypad ? (
                    <div className="in-call-keypad">
                      <div className="in-call-keypad__grid">
                        {KEYPAD.map(([digit]) => (
                          <button
                            key={digit}
                            type="button"
                            disabled={activeCall.state !== "active"}
                            onClick={() => void sendCallDtmf(digit)}
                          >
                            {digit}
                          </button>
                        ))}
                      </div>
                      <button type="button" className="close-keypad" onClick={() => setShowCallKeypad(false)}>Hide keypad</button>
                      <button className="hangup-button" type="button" onClick={() => void endCall()} aria-label="End call">
                        <PhoneOff size={27} />
                      </button>
                    </div>
                  ) : (
                    <div className="active-call-controls">
                      <div className="call-control-grid">
                        <button type="button" className={muted ? "is-active" : ""} onClick={() => void toggleMute()}>
                          <span><MicOff size={22} /></span><small>mute</small>
                        </button>
                        <button type="button" onClick={() => setShowCallKeypad(true)}>
                          <span><Grid3X3 size={22} /></span><small>keypad</small>
                        </button>
                        <button
                          type="button"
                          onClick={() => showToast({
                            tone: "warning",
                            message: "Audio output follows your browser and device controls.",
                          })}
                        >
                          <span><Volume2 size={22} /></span><small>device audio</small>
                        </button>
                        <button type="button" onClick={() => showToast({ tone: "warning", message: "Add call requires provider conferencing support." })}>
                          <span><Plus size={22} /></span><small>add call</small>
                        </button>
                        <button type="button" onClick={() => showToast({ tone: "warning", message: "Video is not included in the current voice sandbox." })}>
                          <span><Video size={22} /></span><small>video</small>
                        </button>
                        <button type="button" onClick={() => showToast({ tone: "success", message: formatPhoneNumber(activeCall.number) })}>
                          <span><ContactRound size={22} /></span><small>contact</small>
                        </button>
                      </div>
                      <button className="hangup-button" type="button" onClick={() => void endCall()} aria-label="End call">
                        <PhoneOff size={27} />
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {pendingLiveCall && !activeCall && (
              <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => {
                if (event.target === event.currentTarget) setPendingLiveCall(null);
              }}>
                <section
                  className="bottom-sheet call-confirm-sheet"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="confirm-call-title"
                >
                  <div className="sheet-handle" aria-hidden="true" />
                  <p className="screen-kicker">Confirm live Telnyx call</p>
                  <h2 id="confirm-call-title">Call {pendingLiveCall.displayName}?</h2>
                  <strong>{pendingLiveCall.number}</strong>
                  <p>
                    Provider destination restrictions and charges apply. This is
                    not an emergency-calling service.
                  </p>
                  <div className="call-confirm-sheet__actions">
                    <button type="button" onClick={() => setPendingLiveCall(null)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const request = pendingLiveCall;
                        setPendingLiveCall(null);
                        void startCall(request.number, request.displayName, "confirmed");
                      }}
                    >
                      <Phone size={18} fill="currentColor" /> Call
                    </button>
                  </div>
                </section>
              </div>
            )}

            {showSettings && (
              <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => {
                if (event.target === event.currentTarget) setShowSettings(false);
              }}>
                <section className="bottom-sheet provider-sheet" role="dialog" aria-modal="true" aria-labelledby="provider-title">
                  <div className="sheet-handle" aria-hidden="true" />
                  <header>
                    <div>
                      <p className="screen-kicker">Account and readiness</p>
                      <h2 id="provider-title">OrbitLine status</h2>
                    </div>
                    <button type="button" onClick={() => setShowSettings(false)} aria-label="Close settings"><X size={21} /></button>
                  </header>
                  <article className="line-card">
                    <div className="line-card__mark"><OrbitMark /></div>
                    <div>
                      <small>{line.label}</small>
                      <strong>{formatPhoneNumber(line.number)}</strong>
                      <span>
                        {line.mode === "production"
                          ? "Entered caller ID · Telnyx validates each call"
                          : "Sandbox identity · not a live ported number"}
                      </span>
                    </div>
                  </article>
                  <div className="readiness-list">
                    <article>
                      <span className="status-icon status-icon--blue"><Satellite size={18} /></span>
                      <span>
                        <small>Internet transport</small>
                        <strong>{connectivity.internet === "reachable" ? "Internet reachable" : "Offline"}</strong>
                        <em>{line.mode === "production" ? "Path not identified; Starlink not detected or tested" : "Transport path is simulated"}</em>
                      </span>
                      <Info size={18} />
                    </article>
                    <article>
                      <span className="status-icon status-icon--violet"><PhoneCall size={18} /></span>
                      <span>
                        <small>VoIP provider</small>
                        <strong>
                          {line.mode === "production"
                            ? connectivity.signaling === "ready"
                              ? "Telnyx signaling registered"
                              : "Telnyx signaling disconnected"
                            : "Adapter sandbox"}
                        </strong>
                        <em>{line.mode === "production" ? "Microphone and media are verified only during a call" : "Connect a private Telnyx SIP test below"}</em>
                      </span>
                      {line.mode === "production" ? <Check size={18} /> : <Sparkles size={18} />}
                    </article>
                    <article>
                      <span className="status-icon status-icon--amber"><Bell size={18} /></span>
                      <span><small>Incoming browser calls</small><strong>Foreground and screen awake</strong><em>Native CallKit + VoIP push required for background</em></span>
                      <Info size={18} />
                    </article>
                  </div>
                  {line.mode === "demo" ? (
                    <form className="telnyx-connect" onSubmit={connectTelnyx}>
                      <div className="telnyx-connect__heading">
                        <strong>Connect live Telnyx voice</strong>
                        <span>Use a short-lived, server-issued login token. Never paste a Telnyx API key here.</span>
                      </div>
                      <label>
                        <span>Telnyx login token</span>
                        <input
                          type="password"
                          value={telnyxLoginToken}
                          onChange={(event) => {
                            setTelnyxLoginToken(
                              event.target.value
                                .replace(/[^A-Za-z0-9_.-]/gu, "")
                                .slice(0, MAX_LOGIN_TOKEN_LENGTH),
                            );
                          }}
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          maxLength={MAX_LOGIN_TOKEN_LENGTH}
                          required
                        />
                      </label>
                      <label>
                        <span>Telnyx phone number</span>
                        <input
                          type="tel"
                          inputMode="tel"
                          value={telnyxLineNumber}
                          onChange={(event) => {
                            setTelnyxLineNumber(
                              sanitizeSingleLineInput(event.target.value, MAX_PHONE_INPUT_LENGTH),
                            );
                          }}
                          maxLength={MAX_PHONE_INPUT_LENGTH}
                          placeholder="+1…"
                          required
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={
                          telnyxConnecting ||
                          !telnyxLoginToken ||
                          !telnyxLineNumber.trim().startsWith("+") ||
                          !normalizePhoneNumber(telnyxLineNumber)
                        }
                      >
                        <PhoneCall size={18} />
                        {telnyxConnecting ? "Registering…" : "Connect Telnyx"}
                      </button>
                    </form>
                  ) : (
                    <div className="sheet-actions">
                      <button type="button" onClick={() => void disconnectTelnyx()}>
                        <PhoneOff size={18} /> Disconnect Telnyx
                      </button>
                      <button type="button" onClick={resetDemo}><Settings2 size={18} /> Reset demo data</button>
                    </div>
                  )}
                  {line.mode === "demo" && (
                    <div className="sheet-actions sheet-actions--secondary">
                      <button type="button" onClick={simulateIncoming}><PhoneIncoming size={18} /> Simulate incoming call</button>
                      <button type="button" onClick={resetDemo}><Settings2 size={18} /> Reset demo data</button>
                    </div>
                  )}
                  <p className="sheet-disclaimer">
                    No emergency calling. Keep this app visible, registered, and the screen
                    awake for incoming browser calls. This is not Starlink Direct-to-Cell or
                    T-Satellite integration. Provider rules and charges apply. Live call history
                    and credentials stay in memory only and clear on reload. A hardened multi-user
                    release requires short-lived server-issued credentials.
                  </p>
                </section>
              </div>
            )}

            {showComposer && (
              <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => {
                if (event.target === event.currentTarget) setShowComposer(false);
              }}>
                <section className="bottom-sheet composer-sheet" role="dialog" aria-modal="true" aria-labelledby="compose-title">
                  <div className="sheet-handle" aria-hidden="true" />
                  <header>
                    <button type="button" onClick={() => setShowComposer(false)}>Cancel</button>
                    <h2 id="compose-title">New Message</h2>
                    <span aria-hidden="true" />
                  </header>
                  <form onSubmit={submitNewMessage}>
                    <label className="recipient-field">
                      <span>To:</span>
                      <input
                        autoFocus
                        value={newMessageTo}
                        onChange={(event) => {
                          setNewMessageTo(
                            sanitizeSingleLineInput(event.target.value, MAX_PHONE_INPUT_LENGTH),
                          );
                        }}
                        placeholder="Phone number"
                        inputMode="tel"
                        maxLength={MAX_PHONE_INPUT_LENGTH}
                      />
                      <button type="submit" disabled={!normalizePhoneNumber(newMessageTo)} aria-label="Continue to message">
                        <ChevronRight size={18} />
                      </button>
                    </label>
                  </form>
                  <div className="contact-picker">
                    <small>CONTACTS</small>
                    {demoContacts.map((contact) => (
                      <button key={contact.id} type="button" onClick={() => beginConversation(contact.number, contact.name)}>
                        <Avatar name={contact.name} color={contact.color} size="small" />
                        <span><strong>{contact.name}</strong><small>{formatPhoneNumber(contact.number)}</small></span>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {toast && (
              <div className={`toast toast--${toast.tone}`} role="status">
                {toast.tone === "success" ? <Check size={17} /> : <Info size={17} />}
                <span>{toast.message}</span>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
