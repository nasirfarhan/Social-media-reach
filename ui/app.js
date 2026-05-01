const form = document.getElementById("discovery-form");
const output = document.getElementById("output");
const statusEl = document.getElementById("status");
const clearBtn = document.getElementById("clear-btn");
const brandToggle = document.getElementById("brand-enabled");
const brandCategory = document.getElementById("brand-category");
const brandOffering = document.getElementById("brand-offering");
const brandKeywords = document.getElementById("brand-keywords");
const sendEmailToggle = document.getElementById("send-email");
const emailMapField = document.getElementById("email-map");

const API_URL = "http://localhost:3000/discovery/search";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusEl.textContent = "Running...";

  const keywords = document
    .getElementById("keywords")
    .value.split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const limit = Number(document.getElementById("limit").value || 50);
  const platforms = Array.from(form.querySelectorAll("input[name=platform]:checked"))
    .map((input) => input.value);

  const payload = { keywords, platforms, limit };

  if (brandToggle.checked) {
    const brandKeywordsList = brandKeywords.value
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    payload.brand = {
      category: brandCategory.value,
      offering: brandOffering.value.trim() || "custom collaboration",
      keywords: brandKeywordsList.length > 0 ? brandKeywordsList : keywords
    };

    if (sendEmailToggle.checked) {
      payload.sendEmail = true;
      payload.emailRecipients = parseEmailMap(emailMapField.value);
    }
  }

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    output.textContent = JSON.stringify(data, null, 2);
    statusEl.textContent = response.ok ? "Done" : "Error";
  } catch (error) {
    output.textContent = JSON.stringify({ error: error.message || "Request failed" }, null, 2);
    statusEl.textContent = "Error";
  }
});

clearBtn.addEventListener("click", () => {
  form.reset();
  form.classList.remove("brand-visible");
  output.textContent = JSON.stringify({ status: "waiting" }, null, 2);
  statusEl.textContent = "Idle";
});

brandToggle.addEventListener("change", () => {
  if (brandToggle.checked) {
    form.classList.add("brand-visible");
  } else {
    form.classList.remove("brand-visible");
  }
});

function parseEmailMap(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [handle, email] = line.split(",").map((part) => part.trim());
      return { handle, email };
    })
    .filter((entry) => entry.handle && entry.email);
}
