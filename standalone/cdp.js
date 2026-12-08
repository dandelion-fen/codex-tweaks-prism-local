export class CDP {
  constructor(url, { WebSocketClass = WebSocket, timeout = 10000 } = {}) {
    const target = new URL(url);
    if (target.protocol !== 'ws:' || target.hostname !== '127.0.0.1' || !/^\/devtools\/(?:page|browser)\//.test(target.pathname))
      throw new Error('Only loopback DevTools connections are allowed.');
    this.next = 0; this.pending = new Map(); this.listeners = new Map(); this.timeout = timeout;
    this.socket = new WebSocketClass(target.href);
    this.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => { reject(new Error('DevTools connection timed out.')); this.socket.close(); }, timeout);
      this.socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      this.socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('DevTools connection failed.')); }, { once: true });
    });
    this.socket.addEventListener('message', event => {
      let value;
      try { value = JSON.parse(event.data); } catch { return; }
      if (value.id && this.pending.has(value.id)) {
        const request = this.pending.get(value.id); this.pending.delete(value.id); clearTimeout(request.timer);
        value.error ? request.reject(new Error('DevTools request failed: ' + request.method)) : request.resolve(value.result);
      } else if (value.method) {
        for (const listener of this.listeners.get(value.method) || []) {
          try { Promise.resolve(listener(value.params)).catch(() => {}); } catch {}
        }
      }
    });
    this.socket.addEventListener('close', () => {
      for (const request of this.pending.values()) { clearTimeout(request.timer); request.reject(new Error('DevTools disconnected.')); }
      this.pending.clear();
      for (const listener of this.listeners.get('closed') || []) listener();
    });
  }
  on(method, listener) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(listener);
    return () => this.listeners.get(method)?.delete(listener);
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.next;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('DevTools request timed out: ' + method)); }, this.timeout);
      this.pending.set(id, { resolve, reject, timer, method });
      try { this.socket.send(JSON.stringify({ id, method, params })); }
      catch { clearTimeout(timer); this.pending.delete(id); reject(new Error('DevTools send failed.')); }
    });
  }
  close() { this.socket.close(); }
}
