import type {
  ActivityLogEntry,
  Category,
  Challenge,
  ChallengeAttemptRecord,
  GuestStudentProfile,
} from '../domain/models';

export interface IStorageRepository {
  init(): Promise<void>;
  isSeeded(): Promise<boolean>;
  markSeeded(): Promise<void>;

  // Challenges
  getAllChallenges(): Promise<Challenge[]>;
  getChallengeById(id: string): Promise<Challenge | null>;
  getChallengeBySlug(slug: string): Promise<Challenge | null>;
  saveChallenge(challenge: Challenge): Promise<void>;
  deleteChallenge(id: string): Promise<void>;
  clearAndSaveChallenges(challenges: Challenge[]): Promise<void>;

  // Categories
  getAllCategories(): Promise<Category[]>;
  saveCategory(category: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  clearAndSaveCategories(categories: Category[]): Promise<void>;

  // Activity / Audit Logs
  getActivityLogs(limit?: number): Promise<ActivityLogEntry[]>;
  appendActivityLog(entry: ActivityLogEntry): Promise<void>;
  clearAndSaveActivityLogs(entries: ActivityLogEntry[]): Promise<void>;

  // Guest Student Profile & Attempt History (prepared for future cloud auth)
  getGuestProfile(): Promise<GuestStudentProfile | null>;
  saveGuestProfile(profile: GuestStudentProfile): Promise<void>;
  getAttempts(): Promise<ChallengeAttemptRecord[]>;
  saveAttempt(attempt: ChallengeAttemptRecord): Promise<void>;
  clearAndSaveAttempts(attempts: ChallengeAttemptRecord[]): Promise<void>;
}

const DB_NAME = 'darsnegar_platform_db';
const DB_VERSION = 1;

const STORES = {
  META: 'meta',
  CHALLENGES: 'challenges',
  CATEGORIES: 'categories',
  ACTIVITY_LOGS: 'activity_logs',
  PROFILE: 'student_profile',
  ATTEMPTS: 'challenge_attempts',
} as const;

function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('خطای IndexedDB'));
  });
}

function awaitTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('تراکنش IndexedDB با خطا مواجه شد'));
    tx.onabort = () => reject(tx.error ?? new Error('تراکنش IndexedDB لغو شد'));
  });
}

/**
 * Primary local browser storage adapter backed by IndexedDB.
 * Note: Data stored here resides in the user's current browser profile.
 * Use the Backup Export/Import service to transfer bundles across devices or admins.
 */
export class IndexedDBStorageRepository implements IStorageRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private dbName: string;

  constructor(dbName = DB_NAME) {
    this.dbName = dbName;
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('مرورگر فعلی از IndexedDB پشتیبانی نمی‌کند.'));
        return;
      }

      const req = indexedDB.open(this.dbName, DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORES.META)) {
          db.createObjectStore(STORES.META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORES.CHALLENGES)) {
          const store = db.createObjectStore(STORES.CHALLENGES, { keyPath: 'id' });
          store.createIndex('by_slug', 'slug', { unique: true });
          store.createIndex('by_published', 'published', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.CATEGORIES)) {
          db.createObjectStore(STORES.CATEGORIES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.ACTIVITY_LOGS)) {
          db.createObjectStore(STORES.ACTIVITY_LOGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.PROFILE)) {
          db.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.ATTEMPTS)) {
          db.createObjectStore(STORES.ATTEMPTS, { keyPath: 'id' });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('عدم امکان باز کردن پایگاه داده مرورگر'));
    });

    return this.dbPromise;
  }

  async init(): Promise<void> {
    await this.openDatabase();
  }

  async isSeeded(): Promise<boolean> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.META, 'readonly');
    const rec = await promisifyRequest<{ key: string; value: boolean } | undefined>(
      tx.objectStore(STORES.META).get('seeded_v1')
    );
    return Boolean(rec?.value);
  }

  async markSeeded(): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.META, 'readwrite');
    tx.objectStore(STORES.META).put({ key: 'seeded_v1', value: true });
    await awaitTransaction(tx);
  }

  async getAllChallenges(): Promise<Challenge[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readonly');
    const items = await promisifyRequest<Challenge[]>(tx.objectStore(STORES.CHALLENGES).getAll());
    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getChallengeById(id: string): Promise<Challenge | null> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readonly');
    const item = await promisifyRequest<Challenge | undefined>(
      tx.objectStore(STORES.CHALLENGES).get(id)
    );
    return item ?? null;
  }

  async getChallengeBySlug(slug: string): Promise<Challenge | null> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readonly');
    const index = tx.objectStore(STORES.CHALLENGES).index('by_slug');
    const item = await promisifyRequest<Challenge | undefined>(index.get(slug));
    return item ?? null;
  }

  async saveChallenge(challenge: Challenge): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readwrite');
    tx.objectStore(STORES.CHALLENGES).put(challenge);
    await awaitTransaction(tx);
  }

  async deleteChallenge(id: string): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readwrite');
    tx.objectStore(STORES.CHALLENGES).delete(id);
    await awaitTransaction(tx);
  }

  async clearAndSaveChallenges(challenges: Challenge[]): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CHALLENGES, 'readwrite');
    const store = tx.objectStore(STORES.CHALLENGES);
    store.clear();
    for (const ch of challenges) {
      store.put(ch);
    }
    await awaitTransaction(tx);
  }

  async getAllCategories(): Promise<Category[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CATEGORIES, 'readonly');
    const items = await promisifyRequest<Category[]>(tx.objectStore(STORES.CATEGORIES).getAll());
    return items.sort((a, b) => a.order - b.order);
  }

  async saveCategory(category: Category): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CATEGORIES, 'readwrite');
    tx.objectStore(STORES.CATEGORIES).put(category);
    await awaitTransaction(tx);
  }

  async deleteCategory(id: string): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CATEGORIES, 'readwrite');
    tx.objectStore(STORES.CATEGORIES).delete(id);
    await awaitTransaction(tx);
  }

  async clearAndSaveCategories(categories: Category[]): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.CATEGORIES, 'readwrite');
    const store = tx.objectStore(STORES.CATEGORIES);
    store.clear();
    for (const cat of categories) {
      store.put(cat);
    }
    await awaitTransaction(tx);
  }

  async getActivityLogs(limit = 40): Promise<ActivityLogEntry[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ACTIVITY_LOGS, 'readonly');
    const items = await promisifyRequest<ActivityLogEntry[]>(
      tx.objectStore(STORES.ACTIVITY_LOGS).getAll()
    );
    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  async appendActivityLog(entry: ActivityLogEntry): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ACTIVITY_LOGS, 'readwrite');
    tx.objectStore(STORES.ACTIVITY_LOGS).put(entry);
    await awaitTransaction(tx);
  }

  async clearAndSaveActivityLogs(entries: ActivityLogEntry[]): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ACTIVITY_LOGS, 'readwrite');
    const store = tx.objectStore(STORES.ACTIVITY_LOGS);
    store.clear();
    for (const entry of entries) {
      store.put(entry);
    }
    await awaitTransaction(tx);
  }

  async getGuestProfile(): Promise<GuestStudentProfile | null> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.PROFILE, 'readonly');
    const profile = await promisifyRequest<GuestStudentProfile | undefined>(
      tx.objectStore(STORES.PROFILE).get('guest-default')
    );
    return profile ?? null;
  }

  async saveGuestProfile(profile: GuestStudentProfile): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.PROFILE, 'readwrite');
    tx.objectStore(STORES.PROFILE).put({ ...profile, id: 'guest-default' });
    await awaitTransaction(tx);
  }

  async getAttempts(): Promise<ChallengeAttemptRecord[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ATTEMPTS, 'readonly');
    const items = await promisifyRequest<ChallengeAttemptRecord[]>(
      tx.objectStore(STORES.ATTEMPTS).getAll()
    );
    return items.sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  }

  async saveAttempt(attempt: ChallengeAttemptRecord): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ATTEMPTS, 'readwrite');
    tx.objectStore(STORES.ATTEMPTS).put(attempt);
    await awaitTransaction(tx);
  }

  async clearAndSaveAttempts(attempts: ChallengeAttemptRecord[]): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(STORES.ATTEMPTS, 'readwrite');
    const store = tx.objectStore(STORES.ATTEMPTS);
    store.clear();
    for (const attempt of attempts) {
      store.put(attempt);
    }
    await awaitTransaction(tx);
  }
}
