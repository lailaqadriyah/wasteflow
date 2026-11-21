const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const apiV1Routes = require('./routes');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : '*',
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/v1', apiV1Routes);

app.get('/', (req, res) => {
  res.json({ name: 'WasteFlow API', version: 'v1', status: 'running' });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`WasteFlow backend running on port ${PORT}`);
  });
}

module.exports = app;
