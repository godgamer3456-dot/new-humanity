
const toggle = document.getElementById("hc-toggle");
const closeBtn = document.getElementById("hc-close");
const windowBox = document.getElementById("hc-window");
const messages = document.getElementById("hc-messages");
const input = document.getElementById("hc-input");
const sendBtn = document.getElementById("hc-send");

let history = [];

toggle.addEventListener("click", () => {
  windowBox.classList.toggle("hc-hidden");
  if (!windowBox.classList.contains("hc-hidden")) {
    input.focus();
  }
});

closeBtn.addEventListener("click", () => {
  windowBox.classList.add("hc-hidden");
});

function addMessage(text, type) {
  const element = document.createElement("div");
  element.className = `hc-message ${type}`;
  element.textContent = text;
  messages.appendChild(element);
  messages.scrollTop = messages.scrollHeight;
  return element;
}

async function sendMessage() {
  const message = input.value.trim();

  if (!message || sendBtn.disabled) return;

  addMessage(message, "hc-user");
  input.value = "";
  sendBtn.disabled = true;

  const loading = addMessage("HUMANITY AI is thinking...", "hc-bot");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        history: history.slice(-12)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }

    loading.textContent = data.reply;

    history.push(
      { role: "user", text: message },
      { role: "model", text: data.reply }
    );

    history = history.slice(-12);

  } catch (error) {
    loading.textContent =
      error.message || "Unable to connect. Please try again.";
  } finally {
    sendBtn.disabled = false;
    input.focus();
    messages.scrollTop = messages.scrollHeight;
  }
}

sendBtn.addEventListener("click", sendMessage);

input.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendMessage();
  }
});
