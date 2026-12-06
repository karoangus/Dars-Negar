/**
 * DarsNegar Versioned Challenge Communication Contract (v1.0)
 *
 * Security & Isolation Design:
 * - Challenges run inside an iframe with `sandbox="allow-scripts allow-forms allow-modals allow-downloads"`.
 * - `allow-same-origin` is NEVER granted, forcing an opaque origin ("null") so untrusted HTML/JS
 *   cannot read host DOM, IndexedDB, cookies, or storage.
 * - Optional two-way communication uses structured `postMessage` validated by:
 *   1) Exact `event.source === iframe.contentWindow` check
 *   2) Allowed origin check (`"null"` opaque sandbox origin or same host origin)
 *   3) Versioned protocol schema validation (`protocol: "darsnegar-bridge"`, `version: "1.0"`)
 * - Standalone HTML challenges that do NOT implement this protocol still run 100% natively without modification.
 */

export const BRIDGE_PROTOCOL_NAME = 'darsnegar-bridge' as const;
export const BRIDGE_PROTOCOL_VERSION = '1.0' as const;

/**
 * Strict iframe sandbox flags:
 * - allow-scripts: execute internal lesson/quiz JS
 * - allow-forms: allow internal quiz entry forms
 * - allow-modals: allow internal confirm()/print() dialogs
 * - allow-downloads: allow saving report cards (e.g., PNG report canvas)
 * Intentionally omits `allow-same-origin` to enforce origin isolation!
 */
export const CHALLENGE_IFRAME_SANDBOX =
  'allow-scripts allow-forms allow-modals allow-downloads';

export type InboundChallengeMessageType =
  | 'CHALLENGE_READY'
  | 'CHALLENGE_PROGRESS'
  | 'CHALLENGE_COMPLETED'
  | 'CHALLENGE_ERROR'
  | 'REQUEST_EXIT';

export type OutboundHostMessageType = 'HOST_INIT' | 'HOST_THEME_CHANGE';

export interface ChallengeReadyPayload {
  title?: string;
  questionCount?: number;
}

export interface ChallengeProgressPayload {
  answered: number;
  total: number;
  percent: number;
}

export interface ChallengeCompletedPayload {
  score: number;
  maxScore: number;
  correctCount?: number;
  wrongCount?: number;
  unansweredCount?: number;
  durationSeconds?: number;
}

export interface ChallengeErrorPayload {
  message: string;
  code?: string;
}

export interface RequestExitPayload {
  reason?: string;
}

export interface ValidatedBridgeMessage {
  protocol: typeof BRIDGE_PROTOCOL_NAME;
  version: typeof BRIDGE_PROTOCOL_VERSION;
  type: InboundChallengeMessageType;
  payload: Record<string, unknown>;
  timestamp: number;
}

export interface OutboundHostMessage {
  protocol: typeof BRIDGE_PROTOCOL_NAME;
  version: typeof BRIDGE_PROTOCOL_VERSION;
  type: OutboundHostMessageType;
  payload: {
    challengeId: string;
    theme: 'light' | 'dark';
    studentName?: string;
  };
  timestamp: number;
}

const VALID_INBOUND_TYPES = new Set<InboundChallengeMessageType>([
  'CHALLENGE_READY',
  'CHALLENGE_PROGRESS',
  'CHALLENGE_COMPLETED',
  'CHALLENGE_ERROR',
  'REQUEST_EXIT',
]);

/**
 * Validates incoming postMessage events from a sandboxed challenge iframe.
 * Rejects forged sources, unexpected origins, and malformed payloads.
 */
export function validateInboundBridgeEvent(
  event: MessageEvent,
  expectedSource: MessageEventSource | null | undefined,
  allowedHostOrigin?: string
): ValidatedBridgeMessage | null {
  if (!expectedSource || event.source !== expectedSource) {
    return null;
  }

  const currentOrigin =
    allowedHostOrigin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  // Sandboxed iframes without allow-same-origin always emit origin === "null"
  if (event.origin !== 'null' && event.origin !== currentOrigin) {
    return null;
  }

  const raw = event.data;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  if (record.protocol !== BRIDGE_PROTOCOL_NAME) {
    return null;
  }
  if (record.version !== BRIDGE_PROTOCOL_VERSION) {
    return null;
  }
  if (
    typeof record.type !== 'string' ||
    !VALID_INBOUND_TYPES.has(record.type as InboundChallengeMessageType)
  ) {
    return null;
  }

  const payload =
    record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
      ? (record.payload as Record<string, unknown>)
      : {};

  const timestamp =
    typeof record.timestamp === 'number' && Number.isFinite(record.timestamp)
      ? record.timestamp
      : Date.now();

  return {
    protocol: BRIDGE_PROTOCOL_NAME,
    version: BRIDGE_PROTOCOL_VERSION,
    type: record.type as InboundChallengeMessageType,
    payload,
    timestamp,
  };
}

export function parseCompletedPayload(
  payload: Record<string, unknown>
): ChallengeCompletedPayload | null {
  const score = Number(payload.score);
  const maxScore = Number(payload.maxScore ?? 20);
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return null;
  }
  return {
    score: Math.max(0, Math.min(maxScore, score)),
    maxScore,
    correctCount:
      payload.correctCount !== undefined && Number.isFinite(Number(payload.correctCount))
        ? Math.max(0, Math.round(Number(payload.correctCount)))
        : undefined,
    wrongCount:
      payload.wrongCount !== undefined && Number.isFinite(Number(payload.wrongCount))
        ? Math.max(0, Math.round(Number(payload.wrongCount)))
        : undefined,
    unansweredCount:
      payload.unansweredCount !== undefined && Number.isFinite(Number(payload.unansweredCount))
        ? Math.max(0, Math.round(Number(payload.unansweredCount)))
        : undefined,
    durationSeconds:
      payload.durationSeconds !== undefined && Number.isFinite(Number(payload.durationSeconds))
        ? Math.max(0, Math.round(Number(payload.durationSeconds)))
        : undefined,
  };
}

export function createHostMessage(
  type: OutboundHostMessageType,
  payload: OutboundHostMessage['payload']
): OutboundHostMessage {
  return {
    protocol: BRIDGE_PROTOCOL_NAME,
    version: BRIDGE_PROTOCOL_VERSION,
    type,
    payload,
    timestamp: Date.now(),
  };
}
