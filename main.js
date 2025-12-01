import { createApp, ref } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

// --- TTS-Funktion für Parler-TTS ---
async function speak(text) {
  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error('TTS-Fehler');
    const audioBlob = await response.blob();
    const audio = new Audio(URL.createObjectURL(audioBlob));
    audio.play();
    return true;
  } catch (error) {
    console.error('TTS-Fehler:', error);
    return false;
  }
}

// --- A.O.I.-Logik (Groq + TTS) ---
async function askAOI(prompt) {
  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const { answer } = await response.json();
    if (answer) {
      await speak(answer); // Antwort vorlesen
      return answer;
    } else {
      throw new Error('Keine Antwort von Groq');
    }
  } catch (error) {
    console.error('Groq-API-Fehler:', error);
    return `Fehler: ${error.message}`;
  }
}

// --- Vue 3 App ---
createApp({
  setup() {
    const prompt = ref('');
    const answer = ref('');
    const isLoading = ref(false);

    // Funktion für die UI
    const handleAsk = async () => {
      if (!prompt.value.trim()) return;
      isLoading.value = true;
      answer.value = 'Denke nach...';
      const result = await askAOI(prompt.value);
      answer.value = result;
      isLoading.value = false;
    };

    return { prompt, answer, isLoading, handleAsk };
  },
  template: `
    <div id="app">
      <h1>A.O.I.</h1>
      <input
        v-model="prompt"
        @keyup.enter="handleAsk"
        placeholder="Frage stellen..."
        :disabled="isLoading"
      />
      <button @click="handleAsk" :disabled="isLoading || !prompt.trim()">
        {{ isLoading ? 'Lädt...' : 'Frage stellen' }}
      </button>
      <div class="answer">{{ answer }}</div>
    </div>
  `,
}).mount('#app');
