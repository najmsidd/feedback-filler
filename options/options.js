const apiKeyInput = document.getElementById("api-key");
const varianceInput = document.getElementById("variance");
const quizModeInput = document.getElementById("quiz-mode");
const savedMsg = document.getElementById("saved-msg");
let currentTone = "positive";

const profileFields = ["name", "rollno", "email", "division", "year", "dept"];

chrome.storage.sync.get(
    { apiKey: "", tone: "positive", variance: true, quizMode: false, profile: {} },
    settings => {
        apiKeyInput.value = settings.apiKey;
        varianceInput.checked = settings.variance;
        quizModeInput.checked = settings.quizMode;
        currentTone = settings.tone;
        updateToneButtons(settings.tone);
        profileFields.forEach(f => {
            const el = document.getElementById(`profile-${f}`);
            if (el) el.value = settings.profile[f] || "";
        });
    }
);

document.querySelectorAll(".tone-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        currentTone = btn.dataset.tone;
        updateToneButtons(currentTone);
    });
});

function updateToneButtons(tone) {
    document.querySelectorAll(".tone-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.tone === tone);
    });
}

document.getElementById("toggle-show").addEventListener("click", () => {
    const isPassword = apiKeyInput.type === "password";
    apiKeyInput.type = isPassword ? "text" : "password";
    document.getElementById("toggle-show").textContent = isPassword ? "Hide" : "Show";
});

document.getElementById("btn-save").addEventListener("click", () => {
    const profile = {};
    profileFields.forEach(f => {
        profile[f] = document.getElementById(`profile-${f}`)?.value.trim() || "";
    });

    chrome.storage.sync.set(
        {
            apiKey: apiKeyInput.value.trim(),
            tone: currentTone,
            variance: varianceInput.checked,
            quizMode: quizModeInput.checked,
            profile
        },
        () => {
            savedMsg.classList.add("show");
            setTimeout(() => savedMsg.classList.remove("show"), 2000);
        }
    );
});