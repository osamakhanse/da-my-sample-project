import SockJS from 'sockjs-client/dist/sockjs.min.js';
import { Client } from '@stomp/stompjs';


const WS_URL = 'http://localhost:8080/ws';

const HEARTBEAT_MS = 10000;
const BASE_RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30000;
const CONNECT_TIMEOUT_MS = 15000;

let stompClient = null;
let connectPromise = null;
let reconnectAttempts = 0;
let subscriptionIdCounter = 0;

/** @type {Map<string, { destination: string, callback: Function, subscription: object | null }>} */
const subscriptionRegistry = new Map();

function getAccessToken() {
  return localStorage.getItem('accessToken');
}

function createSockJsSocket() {
  return new SockJS(WS_URL);
}

function deliverMessage(callback, message) {
  let parsed;
  try {
    parsed = JSON.parse(message.body);
  } catch (e) {
    // Do not deliver raw/invalid payloads — subscribers expect parsed JSON objects
    console.error('[WebSocket] Failed to parse message body as JSON:', e, message?.body);
    return;
  }

  try {
    callback(parsed);
  } catch (e) {
    console.error('[WebSocket] Subscriber callback error:', e);
  }
}

function resubscribeAll() {
  if (!stompClient?.connected) return;

  console.log('[WebSocket] Re-subscribing to', subscriptionRegistry.size, 'topic(s)');

  subscriptionRegistry.forEach((entry) => {
    if (entry.subscription) {
      try {
        entry.subscription.unsubscribe();
      } catch (_) {
        /* ignore stale subscription */
      }
      entry.subscription = null;
    }

    entry.subscription = stompClient.subscribe(entry.destination, (message) => {
      deliverMessage(entry.callback, message);
    });
    console.log('[WebSocket] Subscribed:', entry.destination);
  });
}

function clearSubscriptionHandles() {
  subscriptionRegistry.forEach((entry) => {
    entry.subscription = null;
  });
}

function scheduleReconnectDelay() {
  const delay = Math.min(
    BASE_RECONNECT_DELAY_MS * Math.pow(2, reconnectAttempts),
    MAX_RECONNECT_DELAY_MS,
  );
  reconnectAttempts += 1;

  if (stompClient) {
    stompClient.reconnectDelay = delay;
  }

  console.log(`[WebSocket] Reconnect scheduled in ${delay}ms (attempt ${reconnectAttempts})`);
}

function ensureClient() {
  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('No access token available');
  }

  if (stompClient?.active) {
    stompClient.connectHeaders = {
      Authorization: `Bearer ${accessToken}`,
    };
    return stompClient;
  }

  stompClient = new Client({
    webSocketFactory: () => createSockJsSocket(),
    connectHeaders: {
      Authorization: `Bearer ${accessToken}`,
    },
    reconnectDelay: BASE_RECONNECT_DELAY_MS,
    heartbeatIncoming: HEARTBEAT_MS,
    heartbeatOutgoing: HEARTBEAT_MS,
    debug: (str) => {
      if (str.includes('ERROR') || str.includes('lost') || str.includes('closed')) {
        console.warn('[WebSocket DEBUG]', str);
      }
    },
    onConnect: () => {
      console.log('[WebSocket] onConnect — STOMP session established');
      reconnectAttempts = 0;
      if (stompClient) {
        stompClient.reconnectDelay = BASE_RECONNECT_DELAY_MS;
      }
      resubscribeAll();
    },
    onStompError: (frame) => {
      console.error('[WebSocket] onStompError:', frame.headers?.message ?? frame.body ?? frame);
    },
    onWebSocketClose: (event) => {
      console.warn('[WebSocket] onWebSocketClose:', {
        code: event?.code,
        reason: event?.reason || 'none',
        wasClean: event?.wasClean,
      });
    },
    onWebSocketError: (error) => {
      console.error('[WebSocket] onWebSocketError:', error);
    },
    onDisconnect: () => {
      console.warn('[WebSocket] onDisconnect — connection lost');
      clearSubscriptionHandles();
      scheduleReconnectDelay();
    },
  });

  return stompClient;
}

function waitForConnection(client, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (client.connected) {
      resolve(true);
      return;
    }

    const startedAt = Date.now();
    const interval = setInterval(() => {
      if (client.connected) {
        clearInterval(interval);
        resolve(true);
        return;
      }

      if (Date.now() - startedAt >= timeoutMs) {
        clearInterval(interval);
        reject(new Error('WebSocket connection timeout'));
      }
    }, 100);
  });
}

export default {
  async connect() {
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('No access token available');
    }

    if (stompClient?.connected) {
      return true;
    }

    if (connectPromise) {
      return connectPromise;
    }

    connectPromise = (async () => {
      const client = ensureClient();

      if (!client.active) {
        console.log('[WebSocket] Activating STOMP client...');
        client.activate();
      }

      if (!client.connected) {
        try {
          await waitForConnection(client, CONNECT_TIMEOUT_MS);
        } catch (error) {
          console.warn(
            '[WebSocket] Initial connection timed out; auto-reconnect will continue in background',
            error,
          );
        }
      }

      return client.connected;
    })();

    try {
      return await connectPromise;
    } finally {
      connectPromise = null;
    }
  },

  subscribe(destination, callback) {
    const id = `sub-${++subscriptionIdCounter}`;
    const entry = { destination, callback, subscription: null };
    subscriptionRegistry.set(id, entry);

    if (stompClient?.connected) {
      entry.subscription = stompClient.subscribe(destination, (message) => {
        deliverMessage(callback, message);
      });
      console.log('[WebSocket] Subscribed:', destination);
    } else {
      console.log('[WebSocket] Queued subscription (pending connect):', destination);
    }

    return {
      unsubscribe: () => {
        if (entry.subscription) {
          try {
            entry.subscription.unsubscribe();
          } catch (_) {
            /* ignore */
          }
        }
        subscriptionRegistry.delete(id);
        console.log('[WebSocket] Unsubscribed:', destination);
      },
    };
  },

  send(destination, body, headers = {}) {
    if (stompClient?.connected) {
      stompClient.publish({
        destination,
        headers,
        body: JSON.stringify(body),
      });
      return true;
    }
    return false;
  },

  disconnect() {
    subscriptionRegistry.forEach((entry) => {
      if (entry.subscription) {
        try {
          entry.subscription.unsubscribe();
        } catch (_) {
          /* ignore */
        }
      }
    });
    subscriptionRegistry.clear();

    if (stompClient) {
      stompClient.deactivate();
      stompClient = null;
    }

    connectPromise = null;
    reconnectAttempts = 0;
    console.log('[WebSocket] Disconnected and cleared subscriptions');
  },

  isConnected() {
    return stompClient?.connected ?? false;
  },
};
