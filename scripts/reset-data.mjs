// Restores the app's data file from seed/db.json. Usage: npm run reset
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const dataFile = resolve(process.env.DATA_FILE ?? 'data/db.json');
await mkdir(dirname(dataFile), { recursive: true });
await copyFile(resolve('seed/db.json'), dataFile);
console.warn(`Reset ${dataFile} from seed/db.json`);
