// DOM Element References
const chatWindow = document.getElementById('chat-window');
const textForm = document.getElementById('text-form');
const textInput = document.getElementById('text-input');
const micBtn = document.getElementById('mic-btn');
const statusBadge = document.getElementById('status-badge');
const clearBtn = document.getElementById('clear-btn');

// Web Speech API Initialization
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

// Update UI Badge State
function setStatus(state) {
  statusBadge.className = `badge ${state}`;
  statusBadge.textContent = state;
}

// 1. Web Speech Recognition Setup & Robust Error Handling
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    setStatus('listening');
  };

  recognition.onend = () => {
    isListening = false;
    if (statusBadge.textContent === 'listening') {
      setStatus('idle');
    }
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    textInput.value = transcript;
    sendQuery(transcript);
  };

  // Dedicated Microphone Error Handler
  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    isListening = false;
    setStatus('idle');

    switch (event.error) {
      case 'not-allowed':
      case 'service-not-allowed':
        renderMessage(
          'assistant',
          '⚠️ Microphone access was blocked. Please enable microphone permissions in your browser address bar and try again.'
        );
        break;

      case 'no-speech':
        // Silent timeout — reset state without nagging the user
        break;

      case 'audio-capture':
        renderMessage(
          'assistant',
          '⚠️ No microphone found. Ensure your mic is connected and properly configured.'
        );
        break;

      case 'network':
        renderMessage(
          'assistant',
          '⚠️ Network connection needed for speech recognition.'
        );
        break;

      default:
        renderMessage(
          'assistant',
          `⚠️ Speech recognition error: ${event.error}`
        );
        break;
    }
  };
} else {
  micBtn.disabled = true;
  micBtn.title = 'Speech Recognition is not supported in this browser.';
}

// 2. Text-to-Speech (TTS) Output
function speak(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel(); // Stop active speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setStatus('speaking');
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');

    window.speechSynthesis.speak(utterance);
  } else {
    setStatus('idle');
  }
}

// 3. Render Message Bubbles
function renderMessage(sender, text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `msg ${sender}`;
  msgDiv.textContent = text;
  chatWindow.appendChild(msgDiv);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// 4. Fetch Stored Conversations from SQLite
async function loadHistory() {
  try {
    const res = await fetch('/api/history');
    if (!res.ok) throw new Error('Failed to fetch history');

    const history = await res.json();
    chatWindow.innerHTML = '';

    history.forEach((msg) => {
      renderMessage(msg.sender, msg.text);
    });
  } catch (err) {
    console.error('Error loading chat history:', err);
  }
}

// Clear Chat Function
async function clearHistory() {
  const confirmed = window.confirm('Are you sure you want to clear your chat history?');
  if (!confirmed) return;

  try {
    const res = await fetch('/api/history', { method: 'DELETE' });

    if (res.ok) {
      // Stop TTS if speaking
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      
      // Wipe chat window UI immediately
      chatWindow.innerHTML = '';
      setStatus('idle');
    } else {
      console.error('Server failed to clear history');
      alert('Could not clear chat history from server.');
    }
  } catch (err) {
    console.error('Network error while clearing history:', err);
    alert('Unable to connect to server.');
  }
}

// Bind event listener safely
if (clearBtn) {
  clearBtn.onclick = clearHistory;
} else {
  console.error('clear-btn element not found in DOM!');
}

// 6. Send Prompt to Node Backend
async function sendQuery(userText) {
  if (!userText || !userText.trim()) return;

  const prompt = userText.trim();
  renderMessage('user', prompt);
  textInput.value = '';
  setStatus('thinking');

  try {
    const res = await fetch('/api/voice-query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userSpeech: prompt }),
    });

    const data = await res.json();

    if (res.ok && data.replyText) {
      renderMessage('assistant', data.replyText);
      speak(data.replyText);
    } else {
      const errorMsg = data.error || 'Something went wrong.';
      renderMessage('assistant', `⚠️ ${errorMsg}`);
      setStatus('idle');
    }
  } catch (err) {
    console.error('API Error:', err);
    renderMessage('assistant', '⚠️ Unable to connect to server.');
    setStatus('idle');
  }
}

// Event Listeners
textForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendQuery(textInput.value);
});

micBtn.addEventListener('click', () => {
  if (!recognition) return;

  if (isListening) {
    recognition.stop();
  } else {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    try {
      recognition.start();
    } catch (err) {
      // Handles rapid re-clicks while speech session is still closing
      console.warn('Recognition already started:', err);
    }
  }
});

if (clearBtn) {
  clearBtn.addEventListener('click', clearHistory);
}

// Load history when app starts
document.addEventListener('DOMContentLoaded', loadHistory);
const heroWelcome = document.getElementById('hero-welcome');

// Helper to switch view from Hero Landing to Active Chat
function showChatView() {
  if (heroWelcome && !heroWelcome.classList.contains('hidden')) {
    heroWelcome.classList.add('hidden');
    chatWindow.classList.remove('hidden');
  }
}

// Quick Prompt Handler for Feature Cards
function quickPrompt(text) {
  textInput.value = text;
  sendQuery(text);
}

// Update loadHistory to show Chat View only if messages exist
async function loadHistory() {
  try {
    const res = await fetch('/api/history');
    if (!res.ok) throw new Error('Failed to fetch history');

    const history = await res.json();
    chatWindow.innerHTML = '';

    if (history.length > 0) {
      showChatView();
      history.forEach((msg) => renderMessage(msg.sender, msg.text));
    }
  } catch (err) {
    console.error('Error loading chat history:', err);
  }
}

// Make sure clearHistory resets back to the Hero Landing View
async function clearHistory() {
  if (!confirm('Are you sure you want to clear your chat history?')) return;

  try {
    const res = await fetch('/api/history', { method: 'DELETE' });
    if (res.ok) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      chatWindow.innerHTML = '';
      chatWindow.classList.add('hidden');
      heroWelcome.classList.remove('hidden');
      setStatus('idle');
    }
  } catch (err) {
    console.error('Clear history error:', err);
  }
}