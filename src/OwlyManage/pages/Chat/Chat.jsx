import React from "react";
import "./Chat.css";

export default function Chat() {
  // On mount, signal the already embedded chat widget to open maximized
  React.useEffect(() => {
    let cancelled = false;

    // Prefer global helper if available (ensures script + open/maximize)
    try {
      if (typeof window !== 'undefined' && typeof window.owlyOpenChatNow === 'function') {
        window.owlyOpenChatNow();
      }
    } catch (_) {}

    // Try to click common launcher/maximize elements injected by the embed
    const tryDomClicks = () => {
      const selectors = [
        '[data-owly-chat-launcher]',
        '.owly-chat-launcher',
        '.owly-chat-button',
        'button[aria-label*="Owly" i]',
        'button[aria-label*="chat" i]',
        '#owly-chat-launcher',
      ];
      let clicked = false;
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          try { el.click(); clicked = true; } catch (_) {}
        }
      }
      // Try maximize buttons
      const maximizeSelectors = [
        '[data-owly-chat-maximize]',
        '.owly-chat-maximize',
        'button[aria-label*="maximize" i]',
      ];
      for (const sel of maximizeSelectors) {
        const el = document.querySelector(sel);
        if (el) {
          try { el.click(); clicked = true; } catch (_) {}
        }
      }
      if (process.env.NODE_ENV !== 'production') {
        console.debug('[Chat.jsx] DOM click attempts performed, any clicked?', clicked);
      }
      return clicked;
    };

    // Handshake: wait for chat to be ready and then open/maximize
    const handleMessage = (event) => {
      try {
        const origin = event.origin || '';
        if (!origin.includes('chat.owly.aulasneo.com')) return;
        const data = event.data || {};
        if (process.env.NODE_ENV !== 'production') {
          console.debug('[Chat.jsx] Message from chat origin:', { origin, data });
        }
        // Common ready indicators
        const isReady =
          data?.type === 'owly-chat-ready' ||
          data?.type === 'CHAT_READY' ||
          data?.status === 'ready' ||
          data?.event === 'ready';
        if (isReady) {
          // Send to all iframes again upon readiness
          getAllIframes().forEach(sendToFrame);
        }
      } catch (_) {}
    };
    window.addEventListener('message', handleMessage);

    // Try to click inside open Shadow DOM roots
    const tryShadowClicks = () => {
      let clicked = false;
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT);
      const selectors = [
        '[data-owly-chat-launcher]',
        '.owly-chat-launcher',
        '.owly-chat-button',
        'button[aria-label*="Owly" i]',
        'button[aria-label*="chat" i]',
        '#owly-chat-launcher',
        '[data-owly-chat-maximize]',
        '.owly-chat-maximize',
        'button[aria-label*="maximize" i]',
      ];
      const visitShadow = (root) => {
        try {
          for (const sel of selectors) {
            const el = root.querySelector(sel);
            if (el) {
              try { el.click(); clicked = true; } catch (_) {}
            }
          }
        } catch (_) {}
      };
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node && node.shadowRoot) {
          visitShadow(node.shadowRoot);
        }
      }
      if (process.env.NODE_ENV !== 'production') {
        console.debug('[Chat.jsx] Shadow DOM click attempts performed, any clicked?', clicked);
      }
      return clicked;
    };

    const getAllIframes = () => {
      const frames = Array.from(document.querySelectorAll('iframe'));
      if (process.env.NODE_ENV !== 'production') {
        console.debug('[Chat.jsx] All iframes found:', frames.map(f => f.getAttribute('src')));
      }
      return frames;
    };

    const sendToFrame = (frame) => {
      const src = frame.getAttribute('src') || '';
      let origin = '*';
      try { origin = new URL(src).origin; } catch (_) {}
      const win = frame.contentWindow;
      if (!win) return;
      const payloads = [
        { type: 'owly-chat-open', isOpen: true, isMaximized: true },
        { type: 'OPEN_CHAT', maximize: true },
        { type: 'MAXIMIZE_CHAT' },
      ];
      if (process.env.NODE_ENV !== 'production') {
        console.debug('[Chat.jsx] Sending postMessage to chat iframe', { origin, src });
      }
      payloads.forEach((p) => {
        try { win.postMessage(p, origin); } catch (_) {}
        try { win.postMessage(p, '*'); } catch (_) {}
      });
    };

    const sendViaWindow = () => {
      // Dispatch a DOM event in case the embed listens to it
      try {
        const evt = new CustomEvent('owly-chat-open', { detail: { isOpen: true, isMaximized: true } });
        window.dispatchEvent(evt);
      } catch (_) {}
      // Also postMessage at window level as broadcast
      const payloads = [
        { type: 'owly-chat-open', isOpen: true, isMaximized: true },
        { type: 'OPEN_CHAT', maximize: true },
        { type: 'MAXIMIZE_CHAT' },
      ];
      payloads.forEach((p) => { try { window.postMessage(p, '*'); } catch (_) {} });
    };

    const tick = () => {
      // 1) PostMessage to all iframes (broad)
      const frames = getAllIframes();
      frames.forEach(sendToFrame);
      // 2) Window-level signals
      sendViaWindow()
      // 3) Try DOM clicks as fallback
      const clickedLight = tryDomClicks();
      const clickedShadow = tryShadowClicks();
      return frames.length > 0 || clickedLight || clickedShadow;
    };

    // Retry loop to ensure iframe exists/ready
    let attempts = 0;
    const maxAttempts = 40; // ~8s
    const interval = setInterval(() => {
      if (cancelled) return;
      attempts += 1;
      if (process.env.NODE_ENV !== 'production') {
        console.debug('[Chat.jsx] Open/maximize attempt', attempts);
      }
      const ok = tick();
      if (ok || attempts >= maxAttempts) {
        clearInterval(interval);
      }
    }, 200);

    // Fire once immediately
    tick();

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('message', handleMessage);
    };
  }, []);
  // Render nothing: the chat opens/maximizes via postMessage
  return null;
}
