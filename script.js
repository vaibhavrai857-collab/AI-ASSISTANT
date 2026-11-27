
/* =====================================
   SHADHOW AI - CHAT + PDF + TXT READER
===================================== */

const chatArea = document.getElementById("chatArea");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const newChatBtn = document.getElementById("newChatBtn");
const voiceBtn = document.getElementById("voiceBtn");
const sendBtn = document.getElementById("sendBtn");

let conversation = [];
let activeDocument = null;

const MAX_TEXT_LENGTH = 100000;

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
        let contextualMessage = cleanMessage;

        if (activeDocument) {
            contextualMessage +=
                "\n\nUse this uploaded document to answer my question. " +
                "If the answer is not in the document, say so honestly.\n\n" +
                "DOCUMENT: " + activeDocument.fileName +
                "\nCONTENT:\n" + activeDocument.content;
        }

        const response = await fetch("/.netlify/functions/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: contextualMessage,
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

/* =====================================
   PDF TEXT EXTRACTION USING PDF.JS
===================================== */

async function extractPdfText(file) {
    const pdfjsLib = await import(
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs"
    );

    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs";

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let extractedText = "";

    try {
        for (let pageNumber = 1;
             pageNumber <= pdf.numPages;
             pageNumber++) {

            if (extractedText.length >= MAX_TEXT_LENGTH) break;

            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();

            const pageText = content.items
                .map(item => item.str || "")
                .join(" ");

            extractedText +=
                "\n\nPAGE " + pageNumber + "\n" + pageText;
        }
    } finally {
        await pdf.destroy();
    }

    if (!extractedText.trim()) {
        throw new Error(
            "No readable text found. This may be a scanned PDF."
        );
    }

    return {
        text: extractedText.slice(0, MAX_TEXT_LENGTH),
        pages: pdf.numPages
    };
}

/* =====================================
   FILE UPLOAD SYSTEM
===================================== */

const uploadButton = document.createElement("button");
uploadButton.type = "button";
uploadButton.textContent = "📎 Upload file";

uploadButton.style.cssText =
    "padding:10px 14px;border-radius:10px;" +
    "border:1px solid #00cfff;background:#071a2c;" +
    "color:#00d9ff;cursor:pointer;margin:5px;";

const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = ".txt,.md,.pdf";
fileInput.style.display = "none";

const uploadArea =
    document.querySelector(".input-actions") || chatForm;

uploadArea.prepend(uploadButton);
uploadArea.appendChild(fileInput);

uploadButton.addEventListener("click", function() {
    fileInput.click();
});

fileInput.addEventListener("change", async function() {
    const file = this.files[0];

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["txt", "md", "pdf"].includes(extension)) {
        alert("Please upload a PDF, TXT or Markdown file.");
        this.value = "";
        return;
    }

    if (file.size > 4 * 1024 * 1024) {
        alert("Please choose a file smaller than 4 MB.");
        this.value = "";
        return;
    }

    removeWelcomeScreen();
    addMessage("📎 Uploading: " + file.name, "user");

    const loadingMessage = addMessage(
        "SHADHOW is reading your document... 📖",
        "ai"
    );

    uploadButton.disabled = true;

    try {
        let content = "";
        let pageInfo = "";

        if (extension === "pdf") {
            const result = await extractPdfText(file);
            content = result.text;
            pageInfo = "\nPages detected: " + result.pages;

        } else {
            content = await file.text();
            content = content.slice(0, MAX_TEXT_LENGTH);
        }

        if (!content.trim()) {
            throw new Error("This file appears to be empty.");
        }

        const response = await fetch(
            "/.netlify/functions/read-file",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    fileName: file.name,
                    fileType: "text/plain",
                    content: content
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "File reading failed.");
        }

        activeDocument = {
            fileName: file.name,
            content: content
        };

        loadingMessage.textContent =
            "✅ Document loaded: " + file.name +
            pageInfo +
            "\n\n" + data.reply +
            "\n\nYou can now ask me questions about this document.";

        conversation.push({
            role: "assistant",
            content: "I have read " + file.name +
                ". Its summary is: " + data.reply
        });

        uploadButton.textContent = "📎 " + file.name;

    } catch (error) {
        console.error("File upload error:", error);

        loadingMessage.textContent =
            "❌ I couldn't read this file: " + error.message;

    } finally {
        uploadButton.disabled = false;
        fileInput.value = "";
        chatArea.scrollTop = chatArea.scrollHeight;
    }
});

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
    activeDocument = null;

    uploadButton.textContent = "📎 Upload file";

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
        userInput.value = event.results[0][0].transcript;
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
console.log("SHADHOW AI chat, PDF and TXT reader initialized.");
