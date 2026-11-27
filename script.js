
/* =====================================
   SHADHOW AI - CONNECTED JAVASCRIPT
===================================== */

const chatArea = document.getElementById("chatArea");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const newChatBtn = document.getElementById("newChatBtn");
const voiceBtn = document.getElementById("voiceBtn");
const sendBtn = document.getElementById("sendBtn");

let conversation = [];

/* CREATE MESSAGE */
function addMessage(message, sender) {
    const element = document.createElement("div");
    element.classList.add("message");

    element.classList.add(
        sender === "user" ? "user-message" : "ai-message"
    );

    element.textContent = message;
    chatArea.appendChild(element);
    chatArea.scrollTop = chatArea.scrollHeight;

    return element;
}

/* REMOVE WELCOME SCREEN */
function removeWelcomeScreen() {
    const welcome = document.getElementById("welcomeScreen");
    if (welcome) welcome.remove();
}

/* SEND MESSAGE TO SHADHOW */
async function sendMessage(message) {
    const cleanMessage = message.trim();

    if (!cleanMessage || sendBtn.disabled) return;

    removeWelcomeScreen();

    addMessage(cleanMessage, "user");

    conversation.push({
        role: "user",
        content: cleanMessage
    });

    userInput.value = "";
    userInput.style.height = "48px";
    sendBtn.disabled = true;

    const loadingMessage = addMessage(
        "SHADHOW is thinking... 🤔",
        "ai"
    );

    try {
        const response = await fetch("/.netlify/functions/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: cleanMessage,
                history: conversation.slice(0, -1)
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "AI request failed");
        }

        if (!data.reply) {
            throw new Error("No reply received from SHADHOW");
        }

        loadingMessage.textContent = data.reply;

        conversation.push({
            role: "assistant",
            content: data.reply
        });

    } catch (error) {
        console.error("SHADHOW connection error:", error);

        loadingMessage.textContent =
            "Sorry! I couldn't connect to my AI brain. Please try again.";

    } finally {
        sendBtn.disabled = false;
        userInput.focus();
        chatArea.scrollTop = chatArea.scrollHeight;
    }
}

/* FORM SUBMISSION */
chatForm.addEventListener("submit", function(event) {
    event.preventDefault();
    sendMessage(userInput.value);
});

/* ENTER TO SEND */
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

/* AUTO RESIZE */
userInput.addEventListener("input", function() {
    this.style.height = "48px";
    this.style.height =
        Math.min(this.scrollHeight, 150) + "px";
});

/* SUGGESTED PROMPTS */
function attachSuggestionEvents() {
    document.querySelectorAll(".suggestion").forEach(button => {
        button.addEventListener("click", function() {
            sendMessage(this.dataset.prompt);
        });
    });
}

attachSuggestionEvents();

/* NEW CONVERSATION */
newChatBtn.addEventListener("click", function() {
    chatArea.innerHTML = "";
    conversation = [];

    chatArea.innerHTML = `
        <div class="welcome-screen" id="welcomeScreen">
            <div class="assistant-orb">
                <div class="orb-inner">S</div>
            </div>

            <h1>Hello, I'm <span>SHADHOW.</span></h1>
            <p>Your personal AI assistant. What can I help you with today?</p>

            <div class="suggestions">
                <button class="suggestion"
                    data-prompt="Explain artificial intelligence">
                    ✦ Explain something
                </button>

                <button class="suggestion"
                    data-prompt="Help me write some code">
                    &lt;/&gt; Write code
                </button>

                <button class="suggestion"
                    data-prompt="Help me plan my day">
                    ◷ Plan my day
                </button>
            </div>
        </div>
    `;

    attachSuggestionEvents();
});

/* VOICE INPUT */
const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-IN";

    voiceBtn.addEventListener("click", function() {
        try {
            recognition.start();
            voiceBtn.textContent = "🔴";
        } catch (error) {
            console.log("Voice recognition already running.");
        }
    });

    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;

        userInput.value = transcript;
        userInput.focus();
        voiceBtn.textContent = "🎙";
    };

    recognition.onend = function() {
        voiceBtn.textContent = "🎙";
    };

    recognition.onerror = function(event) {
        voiceBtn.textContent = "🎙";
        console.log("Voice error:", event.error);
    };

} else {
    voiceBtn.addEventListener("click", function() {
        alert("Voice recognition is not supported. Please try Chrome.");
    });
}

/* INITIALIZATION */
console.log("SHADHOW AI connected interface initialized.");
