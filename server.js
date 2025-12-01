require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// --- Groq-API-Endpunkt (KORRIGIERT) ---
app.post('/api/ask', async (req, res) => {
  try {
    const { prompt, question } = req.body;
    const userPrompt = prompt || question; // Beide Parameter akzeptieren
    
    if (!userPrompt) {
      return res.status(400).json({ error: 'Keine Frage gestellt.' });
    }

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.3-70b-versatile',
        messages: [
      { role: 'system', content: 'Du antwortest immer auf Deutsch, klar, freundlich und ausführlich.' },
      { role: 'user', content: userPrompt }
    ],
        temperature: 0.7,
        max_tokens: 1024,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const answer = response.data.choices[0].message.content;
    res.json({ answer });
  } catch (error) {
    console.error('Groq-API-Fehler:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Groq-API-Fehler',
      details: error.response?.data?.error?.message || 'Unbekannter Fehler',
    });
  }
});

// --- Parler-TTS-Endpunkt (VEREINFACHT) ---
app.post('/api/tts', (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Kein Text für TTS übergeben.' });
  }

  const ttsFile = path.join('/tmp', `tts_${Date.now()}.wav`);

  const pythonScript = `
import torch
import soundfile as sf
from parler_tts.tts import TTS

try:
    device = "cpu"
    model = TTS.from_pretrained("parler/tts").to(device)

    description = "Eine junge deutsche Frau spricht klar, warm und natürlich."
    prompt = """${text.replace(/"/g, '\\"').replace(/\n/g, ' ')}"""

    input_ids = model.generate(description=description, prompt=prompt)
    audio = model.decode(input_ids).cpu()

    sf.write("${ttsFile}", audio[0][0], samplerate=24000)
    print("TTS erfolgreich generiert")
except Exception as e:
    print(f"TTS-Fehler: {str(e)}")
    exit(1)
`;

  const scriptFile = path.join('/tmp', `tts_script_${Date.now()}.py`);
  fs.writeFileSync(scriptFile, pythonScript);

  exec(`python3 ${scriptFile}`, (err, stdout, stderr) => {
    fs.unlink(scriptFile, () => {});

    if (err) {
      console.error('TTS-Exec-Fehler:', stderr);
      return res.status(500).json({
        error: 'TTS-Generierung fehlgeschlagen',
        details: stderr || err.message,
      });
    }

    fs.access(ttsFile, fs.constants.F_OK, (accessErr) => {
      if (accessErr) {
        console.error('TTS-Datei nicht gefunden:', accessErr);
        return res.status(500).json({ 
          error: 'Generierte TTS-Datei nicht gefunden.' 
        });
      }

      res.sendFile(ttsFile, () => {
        fs.unlink(ttsFile, (unlinkErr) => {
          if (unlinkErr) {
            console.error('Konnte TTS-Datei nicht löschen:', unlinkErr);
          }
        });
      });
    });
  });
});

// --- Mock-Endpunkte für fehlende Features ---
app.post('/api/weather', async (req, res) => {
  res.json({ 
    error: 'Wetter-API noch nicht konfiguriert',
    message: 'Bitte OpenWeatherMap API-Key hinzufügen' 
  });
});

app.post('/api/calendar/list', async (req, res) => {
  res.json({ 
    error: 'Kalender noch nicht verbunden',
    events: [] 
  });
});

app.post('/api/smart-home', async (req, res) => {
  res.json({ 
    status: 'Smart-Home noch nicht konfiguriert',
    command: req.body.command 
  });
});

// --- Server starten ---
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 A.O.I. Server läuft auf http://192.168.6.13:${PORT}`);
  console.log('\n📡 Verfügbare Endpunkte:');
  console.log('   - POST /api/ask (Groq-API)');
  console.log('   - POST /api/tts (Parler-TTS)');
  console.log('   - POST /api/weather (Mock)');
  console.log('   - POST /api/calendar/list (Mock)');
  console.log('   - POST /api/smart-home (Mock)');
  console.log('\n✅ Bereit!\n');
});