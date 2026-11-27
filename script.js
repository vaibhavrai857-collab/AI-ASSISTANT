
/* =====================================
   SHADHOW AI - MAIN JAVASCRIPT
===================================== */

const chatArea = document.getElementById("chatArea");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const newChatBtn = document.getElementById("newChatBtn");
const voiceBtn = document.getElementById("voiceBtn");
const sendBtn = document.getElementById("sendBtn");

let conversation = [];

/* CREATE A CHAT MESSAGE */

function addMessage(message, sender) {
    const messageElement = document.createElement("div");

    messageElement.classList.add("message");

    if (sender === "user") {
        messageElement.classList.add("user-message");
    } else {
        messageElement.classList.add("ai-message");
    }

    // Use textContent to prevent HTML injection.
    messageElement.textContent = message;

    chatArea.appendChild(messageElement);

    chatArea.scrollTop = chatArea.scrollHeight;

    return messageElement;
}

/* REMOVE WELCOME SCREEN */

function removeWelcomeScreen() {
    const welcomeScreen = document.getElementById("welcomeScreen");

    if (welcomeScreen) {
        welcomeScreen.remove();
    }
}

/* SEND MESSAGE */

async function sendMessage(message) {
    const cleanMessage = message.trim();

    if (!cleanMessage) return;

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
        "SHADHOW AI is not connected yet. We will connect its AI brain in the next phase.",
        "ai"
    );

    loadingMessage.style.opacity = "0.8";

    sendBtn.disabled = false;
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

/* AUTO RESIZE TEXTAREA */

userInput.addEventListener("input", function() {
    this.style.height = "48px";
    this.style.height = Math.min(this.scrollHeight, 150) + "px";
});

/* SUGGESTED PROMPTS */

document.querySelectorAll(".suggestion").forEach(function(button) {

    button.addEventListener("click", function() {

        const prompt = this.dataset.prompt;

        sendMessage(prompt);

    });

});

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

    // Reattach suggestion button events.
    document.querySelectorAll(".suggestion").forEach(function(button) {
        button.addEventListener("click", function() {
            sendMessage(this.dataset.prompt);
        });
    });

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
            console.log("Voice recognition is already running.");
        }

    });

    recognition.onresult = function(event) {

        const transcript =
            event.results[0][0].transcript;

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
        alert("Voice recognition is not supported in this browser. Please try Chrome.");
    });

}

/* INITIALIZATION */

console.log("SHADHOW AI interface initialized successfully.");
console.log("Waiting for AI brain connection...");
