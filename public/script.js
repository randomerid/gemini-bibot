const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

const conversation = [];

function sanitizeHtml(html) {
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
}

function parseMarkdown(text) {
  let html = sanitizeHtml(text);

  // Code blocks (```code```)
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

  // Inline code (`code`)
  html = html.replace(/`([^`]+)`/g, '<code style="background:#f0f0f0; padding:2px 6px; border-radius:3px; font-family:monospace; font-size:0.9em;">$1</code>');

  // Bold (**text** or __text__)
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

  // Italic (*text* or _text_)
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.+?)_/g, '<em>$1</em>');

  // Links ([text](url))
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" style="color:#0d6efd; text-decoration:none;">$1</a>');

  // Line breaks
  html = html.replace(/\n/g, '<br>');

  return html;
}

function createMessageElement(text, sender) {
  const message = document.createElement('div');
  message.classList.add('message', sender);
  
  if (sender === 'bot') {
    message.innerHTML = parseMarkdown(text);
  } else {
    message.textContent = text;
  }
  
  return message;
}

function appendMessage(text, sender) {
  const element = createMessageElement(text, sender);
  chatBox.appendChild(element);
  chatBox.scrollTop = chatBox.scrollHeight;
  return element;
}

function createThinkingBubble() {
  const container = document.createElement('div');
  container.classList.add('message', 'thinking');
  for (let i = 0; i < 3; i++) {
    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    container.appendChild(bubble);
  }
  chatBox.appendChild(container);
  chatBox.scrollTop = chatBox.scrollHeight;
  return container;
}

async function postChatMessage(userText) {
  const payload = {
    conversation: [...conversation, { role: 'user', text: userText }]
  };

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  const data = await response.json();
  if (!data || typeof data.result !== 'string' || !data.result.trim()) {
    throw new Error('No result received');
  }

  return data.result.trim();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const userText = input.value.trim();
  if (!userText) {
    return;
  }

  input.value = '';
  appendMessage(userText, 'user');

  const thinkingMessage = createThinkingBubble();

  try {
    const aiReply = await postChatMessage(userText);
    conversation.push({ role: 'user', text: userText });
    conversation.push({ role: 'model', text: aiReply });
    thinkingMessage.innerHTML = parseMarkdown(aiReply);
    thinkingMessage.classList.remove('thinking');
    thinkingMessage.classList.add('bot');
  } catch (error) {
    console.error('Chat request failed:', error);
    const errorMsg =
      error.message === 'No result received'
        ? 'Sorry, no response received.'
        : 'Failed to get response from server.';
    thinkingMessage.textContent = errorMsg;
    thinkingMessage.classList.remove('thinking');
    thinkingMessage.classList.add('bot');
  } finally {
    chatBox.scrollTop = chatBox.scrollHeight;
  }
});
