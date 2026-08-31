import express from 'express';

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(port, () => console.log(`Backend running on http://localhost:${port}`));
