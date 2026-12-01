import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import publicRoute from './routes/publicRoute.js';
import visitorRoute from './routes/visitorRoute.js';
import authRoute from './routes/authRoute.js';
import accountsRoute from './routes/accountsRoute.js';
import staffRoute from './routes/staffRoute.js';
import adminRoute from './routes/adminRoute.js';
import narrationService from './services/narrationService.js';
import narrationClient from './services/narrationClient.js';
import uploadsService from './services/uploadsService.js';
import jobsService from './services/jobsService.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// File thuyết minh + ảnh/audio do admin upload
app.use('/audio', express.static(narrationService.audioDirectory()));
app.use('/uploads', express.static(uploadsService.uploadDirectory()));

app.get('/api/health', async (_req, res) => {
  res.json({
    ok: true,
    narrationService: narrationService.available()
      ? await narrationClient.health()
      : { ok: false, reason: 'chưa cấu hình' },
  });
});

app.use('/api/visitor', visitorRoute);
app.use('/api', publicRoute);
app.use('/api/auth', authRoute);
app.use('/api/accounts', accountsRoute);
app.use('/api/staff', staffRoute);
app.use('/api/admin', adminRoute);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File quá lớn (tối đa 20 MB)' });
  }
  res.status(500).json({ error: 'Lỗi máy chủ: ' + err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => console.log(`API listening on :${PORT}`));

// Docker compose chạy worker riêng (JOB_WORKER=external); chạy nội bộ khi dev
if (jobsService.queueEnabled() && process.env.JOB_WORKER !== 'external') {
  jobsService.startWorker();
  console.log('[jobs] worker chạy trong tiến trình API');
}
