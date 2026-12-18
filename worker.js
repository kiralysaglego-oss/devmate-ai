
<!DOCTYPE html>
<html lang="hu">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DevMate AI</title>
  <style>
    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #10131b;
      color: white;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    header {
      padding: 18px;
      background: #191f2c;
      border-bottom: 1px solid #30394b;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      width: 42px;
      height: 42px;
      border-radius: 13px;
      background: #5865f2;
      display: grid;
      place-items: center;
      font-size: 23px;
      font-weight: bold;
    }

    header h1 {
      font-size: 19px;
      margin: 0;
    }

    header p {
      margin: 4px 0 0;
      color: #9da9bd;
      font-size: 12px;
    }

    #status {
      margin-left: auto;
      color: #61df9a;
      font-size: 12px;
    }

    #chat {
      flex: 1;
      width: 100%;
      max-width: 850px;
      margin: auto;
      padding: 20px 14px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .message {
      max-width: 90%;
      padding: 13px 15px;
      border-radius: 15px;
      line-height: 1.5;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .user {
      align-self: flex-end;
      background: #5865f2;
    }

    .ai {
      align-self: flex-start;
      background: #202838;
      border: 1px solid #303b50;
    }

    .system {
      align-self: center;
      color: #ffb6b6;
      font-size: 13px;
      text-align: center;
    }

    #typing {
      color: #9da9bd;
      font-size: 13px;
      display: none;
      padding: 0 16px 10px;
      text-align: center;
    }

    footer {
      width: 100%;
      max-width: 850px;
      margin: auto;
      padding: 12px 14px 20px;
      display: flex;
      gap: 9px;
    }

    textarea {
      flex: 1;
      resize: none;
      min-height: 48px;
      max-height: 120px;
      border: 1px solid #374258;
      border-radius: 13px;
      background: #1b2331;
      color: white;
      padding: 13px;
      font: inherit;
      outline: none;
    }

    button {
      width: 52px;
      border: 0;
      border-radius: 13px;
      background: #5865f2;
      color: white;
      font-size: 22px;
      cursor: pointer;
    }

    button:disabled {
      opacity: .5;
    }
  </style>
</head>

<body>
  <header>
    <div class="logo">D</div>
    <div>
      <h1>DevMate AI</h1>
      <p>Személyes mesterséges intelligencia</p>
    </div>
    <span id="status">● Online</span>
  </header>

  <main id="chat">
    <div class="message ai">
      Szia! Én vagyok a DevMate AI. Miben segíthetek?
    </div>
  </main>

  <div id="typing">A DevMate gondolkodik...</div>

  <footer>
    <textarea
      id="input"
      placeholder="Írd ide az üzeneted..."
      rows="1"
    ></textarea>
    <button id="send" aria-label="Küldés">➤</button>
  </footer>

  <script>
    const API_URL =
      "https://noisy-dawn-a2b0.jarokrisztofer.workers.dev/api/chat";

    const chat = document.getElementById("chat");
    const input = document.getElementById("input");
    const sendButton = document.getElementById("send");
    const typing = document.getElementById("typing");
    const status = document.getElementById("status");

    let history = [];
    let busy = false;

    function addMessage(text, type) {
      const div = document.createElement("div");
      div.className = "message " + type;
      div.textContent = text;
      chat.appendChild(div);
      window.scrollTo(0, document.body.scrollHeight);
      return div;
    }

    async function sendMessage() {
      const message = input.value.trim();

      if (!message || busy) return;

      addMessage(message, "user");
      input.value = "";

      busy = true;
      sendButton.disabled = true;
      typing.style.display = "block";
      status.textContent = "● Kapcsolódás...";

      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: message,
            history: history
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || data.message || "Szerverhiba: " + response.status
          );
        }

        const answer =
          data.answer || data.response || data.text;

        if (typeof answer !== "string" || !answer.trim()) {
          throw new Error("A szerver nem küldött érvényes AI-választ.");
        }

        addMessage(answer, "ai");

        history.push(
          { role: "user", content: message },
          { role: "assistant", content: answer }
        );

        if (history.length > 20) {
          history = history.slice(-20);
        }

        status.textContent = "● Online";

      } catch (error) {
        addMessage(
          "Hiba: " + error.message,
          "system"
        );

        status.textContent = "● Hiba a kapcsolatban";

      } finally {
        busy = false;
        sendButton.disabled = false;
        typing.style.display = "none";
        input.focus();
      }
    }

    sendButton.addEventListener("click", sendMessage);

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    });
  </script>
</body>
</html>
