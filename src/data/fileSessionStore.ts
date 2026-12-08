import session, { type SessionData } from 'express-session';
import { pool } from './database.js';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class FileSessionStore extends session.Store {
  constructor(_dataDir: string) {
    super();

    if (!pool) {
      throw new Error('DATABASE_URL is not configured');
    }
  }

  private computeExpiry(sess: SessionData): Date {
    const cookie = sess.cookie;

    if (cookie?.expires) {
      const expiry = new Date(cookie.expires);

      if (!Number.isNaN(expiry.getTime())) {
        return expiry;
      }
    }

    return new Date(
      Date.now() +
      (cookie?.originalMaxAge ?? DEFAULT_TTL_MS)
    );
  }

  get = (
    sid: string,
    callback: (
      err?: unknown,
      session?: SessionData | null
    ) => void
  ): void => {
    pool!.query(
      `SELECT sess
       FROM canteenease.sessions
       WHERE sid = $1 AND expire > NOW()`,
      [sid]
    ).then((result) => {
      callback(null, result.rows[0]?.sess ?? null);
    }, (error) => callback(error));
  };

  set = (
    sid: string,
    sess: SessionData,
    callback?: (err?: unknown) => void
  ): void => {
    pool!.query(
      `INSERT INTO canteenease.sessions
       (sid, sess, expire)
       VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (sid)
       DO UPDATE SET
         sess = EXCLUDED.sess,
         expire = EXCLUDED.expire`,
      [
        sid,
        JSON.stringify(sess),
        this.computeExpiry(sess)
      ]
    ).then(
      () => callback?.(),
      (error) => callback?.(error)
    );
  };

  destroy = (
    sid: string,
    callback?: (err?: unknown) => void
  ): void => {
    pool!.query(
      'DELETE FROM canteenease.sessions WHERE sid = $1',
      [sid]
    ).then(
      () => callback?.(),
      (error) => callback?.(error)
    );
  };

  touch = (
    sid: string,
    sess: SessionData,
    callback?: (err?: unknown) => void
  ): void => {
    pool!.query(
      `UPDATE canteenease.sessions
       SET expire = $2
       WHERE sid = $1`,
      [sid, this.computeExpiry(sess)]
    ).then(
      () => callback?.(),
      (error) => callback?.(error)
    );
  };
}
