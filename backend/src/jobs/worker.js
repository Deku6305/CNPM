// Worker độc lập cho hàng đợi job. Chạy: node src/jobs/worker.js
import { db } from '../configs/database.js';
import { startWorker } from '../services/jobsService.js';

const stop = startWorker();
console.log('[jobs] worker đã khởi động');

const shutdown = async () => {
  stop();
  try { await db.end(); } catch { }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
