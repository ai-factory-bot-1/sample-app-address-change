import { access, copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import type { Db } from '../src/domain/types.ts';

/**
 * The app's data: one JSON file. It is created from the seed file on first use.
 * Writes are atomic (temp file + rename) and run one at a time.
 */
export class JsonStore {
  private queue: Promise<unknown> = Promise.resolve();
  private ready: Promise<void> | undefined;

  constructor(
    private readonly file: string,
    private readonly seedFile: string,
  ) {}

  async read(): Promise<Db> {
    await this.ensureFile();
    return JSON.parse(await readFile(this.file, 'utf8')) as Db;
  }

  /**
   * Runs `change` on a fresh copy of the data and saves the result.
   * If `change` throws, nothing is saved.
   */
  mutate<T>(change: (db: Db) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.read();
      const result = change(db);
      await this.save(db);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Creates the data file from the seed once, even when several requests arrive together. */
  private ensureFile(): Promise<void> {
    this.ready ??= this.createFromSeedIfMissing().catch((error: unknown) => {
      this.ready = undefined;
      throw error;
    });
    return this.ready;
  }

  private async createFromSeedIfMissing(): Promise<void> {
    try {
      await access(this.file);
      return;
    } catch {
      // Missing: copy the seed to a temp file, then rename, so readers never see a partial file.
    }
    await mkdir(dirname(this.file), { recursive: true });
    const temp = `${this.file}.${randomUUID()}.tmp`;
    try {
      await copyFile(this.seedFile, temp);
      await rename(temp, this.file);
    } finally {
      await rm(temp, { force: true });
    }
  }

  private async save(db: Db): Promise<void> {
    const temp = `${this.file}.${randomUUID()}.tmp`;
    await writeFile(temp, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
    await rename(temp, this.file);
  }
}
