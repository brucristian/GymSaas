import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db/pool.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
  const r = await pool.query('SELECT now() AS ahora');
  res.json({ ok: true, ahora: r.rows[0].ahora });
});

app.listen(process.env.PORT, () => {
  console.log(`API en http://localhost:${process.env.PORT}`);
});
