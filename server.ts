import express from 'express';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.PORT || 3001;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Increase limit for base64 audio/video files
app.use(express.json({ limit: '25mb' }));

// Serve frontend build
app.use(express.static(path.join(process.cwd(), 'dist')));

// Proxy endpoint for Gemini
app.post('/api/transcribe', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const { mimeType, base64Data } = req.body;

    if (!mimeType || !base64Data) {
      return res.status(400).json({ error: 'Missing mimeType or base64Data' });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
                {
                  text: '請將這段錄音逐字逐句轉錄成廣東話文字。只輸出轉錄文字，保留廣東話口語（係、唔係、咁、喺），每句換行，唔好加任何解釋或標籤。',
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    res.json({ text: text || '' });

  } catch (err: any) {
    console.error('Proxy error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// Fallback to frontend for SPA routing
app.get('*', (_req, res) => {
  res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
