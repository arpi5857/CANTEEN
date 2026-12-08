import fs from 'node:fs';
import path from 'node:path';
import session, { type SessionData } from 'express-session';

interface StoredSessionEntry {
  session: SessionData;
  expiresAtMs: number;
}

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class FileSessionStore extends session.Store {
  private filePath: string;
  private sessions: Map<string, StoredSessionEntry>;

  constructor(dataDir: string) {
    super();
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, 'sessions.json');
    this.sessions = new Map();
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Record<string, StoredSessionEntry>;
      const now = Date.now();
      for (const [sid, entry] of Object.entries(parsed)) {
        if (entry && entry.session && entry.expiresAtMs > now) {
          this.sessions.set(sid, entry);
        }
      }
    } catch {
      this.sessions.clear();
    }
  }

  private flushToDisk(): void {
    try {
      const now = Date.now();
      const plain: Record<string, StoredSessionEntry> = {};
      for (const [sid, entry] of this.sessions.entries()) {
        if (entry.expiresAtMs > now) {
          plain[sid] = entry;
        } else {
          this.sessions.delete(sid);
        }
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(plain), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Keep in-memory session state intact even if disk flush skips
    }
  }

  private computeExpiry(sess: SessionData): number {
    const cookie = sess?.cookie as { expires?: string | Date; maxAge?: number; originalMaxAge?: number } | undefined;
    if (cookie?.expires) {
      const ts = new Date(cookie.expires).getTime();
      if (!Number.isNaN(ts)) return ts;
    }
    const maxAge = cookie?.maxAge ?? cookie?.originalMaxAge;
    if (typeof maxAge === 'number' && maxAge > 0) {
      return Date.now() + maxAge;
    }
    return Date.now() + DEFAULT_TTL_MS;
  }

  get = (sid: string, callback: (err?: unknown, session?: SessionData | null) => void): void => {
    const entry = this.sessions.get(sid);
    if (!entry) {
      callback(null, null);
      return;
    }
    if (entry.expiresAtMs <= Date.now()) {
      this.sessions.delete(sid);
      this.flushToDisk();
      callback(null, null);
      return;
    }
    callback(null, entry.session);
  };

  set = (sid: string, sess: SessionData, callback?: (err?: unknown) => void): void => {
    this.sessions.set(sid, {
      session: sess,
      expiresAtMs: this.computeExpiry(sess),
    });
    this.flushToDisk();
    callback?.();
  };

  destroy = (sid: string, callback?: (err?: unknown) => void): void => {
    this.sessions.delete(sid);
    this.flushToDisk();
    callback?.();
  };

  touch = (sid: string, sess: SessionData, callback?: (err?: unknown) => void): void => {
    const existing = this.sessions.get(sid);
    this.sessions.set(sid, {
      session: existing ? { ...existing.session, ...sess } : sess,
      expiresAtMs: this.computeExpiry(sess),
    });
    this.flushToDisk();
    callback?.();
  };
}
