import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { saveMessage, getHistory, getGeminiHistory } from './database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(express.json());
app.use(express.static('public'));

app.get('/api/history', async (req, res) => {
  try {
    const history = await getHistory();
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve conversation history.' });
  }
});

app.post('/api/voice-query', async (req, res) => {
  try {
    const { userSpeech } = req.body;

    if (!userSpeech || !userSpeech.trim()) {
      return res.status(400).json({ error: 'Speech transcript cannot be empty.' });
    }

    // 1. Fetch recent conversation context before saving the new prompt
    const recentHistory = await getGeminiHistory(10);

    // 2. Save current user message to SQLite
    await saveMessage('user', userSpeech.trim());

    // 3. Append current user input to conversation history
    const contents = [
      ...recentHistory,
      { role: 'user', parts: [{ text: userSpeech.trim() }] }
    ];

    // 4. Request Gemini with full conversational context
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        systemInstruction: "You are a concise voice assistant. Keep answers brief (1-3 sentences max) so they sound natural when spoken aloud."
      }
    });

    const replyText = response.text || "Sorry, I couldn't generate a response.";

    // 5. Save AI response to SQLite
    await saveMessage('assistant', replyText);

    res.json({ replyText });
  } catch (err) {
    console.error("Gemini API Error:", err);
    res.status(500).json({ error: 'Failed to process voice command with AI.' });
  }
});

app.listen(PORT, () => console.log(`🚀 Voice AI Hub running at http://localhost:${PORT}`));
app.delete('/api/history', (req, res) => {
  db.run('DELETE FROM messages', (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'History cleared' });
  });
});
// Clear conversation history from SQLite
app.delete('/api/history', (req, res) => {
  db.run('DELETE FROM messages', (err) => {
    if (err) {
      console.error('Failed to clear database history:', err.message);
      return res.status(500).json({ error: 'Failed to clear chat history' });
    }
    res.json({ message: 'Chat history cleared' });
  });
});