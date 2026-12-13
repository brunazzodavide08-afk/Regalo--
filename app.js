const form = document.getElementById("gift-form");
const apiKeyInput = document.getElementById("api-key");
const personDescInput = document.getElementById("person-desc");
const categorySelect = document.getElementById("category-select");
const subcategorySelect = document.getElementById("subcategory-select");
const budgetSelect = document.getElementById("budget");
const selectAllBtn = document.getElementById("select-all-btn");
const clearSubcatsBtn = document.getElementById("clear-subcats-btn");
const selectedTagsBox = document.getElementById("selected-tags");
const submitBtn = document.getElementById("submit-btn");
const statusBox = document.getElementById("status-box");
const resultsContainer = document.getElementById("results");

const MODEL_NAME = "gemini-2.5-flash";

// Genera automaticamente "Compleanno 1" ... "Compleanno 100"
const birthdays1to100 = Array.from({ length: 100 }, (_, index) => `Compleanno ${index + 1}`);

// Categorie e relative sottocategorie
const CATEGORIES = {
  "Compleanni": birthdays1to100,
  "Sacramenti religiosi": [
    "Battesimo",
    "Prima Comunione",
    "Cresima",
    "Matrimonio religioso",
    "Ordinazione / Professione religiosa"
  ],
  "Festività civili e ricorrenze": [
    "Natale",
    "Capodanno",
    "Epifania",
    "San Valentino",
    "Festa della Donna",
    "Festa del Papà",
    "Festa della Mamma",
    "Festa dei Nonni",
    "Pasqua",
    "Ferragosto",
    "Halloween",
    "Black Friday / Occasione speciale"
  ],
  "Traguardi e momenti speciali": [
    "Laurea",
    "Diploma",
    "Anniversario di fidanzamento",
    "Anniversario di matrimonio",
    "Nuova casa",
    "Nuovo lavoro / Promozione",
    "Pensionamento",
    "Nascita di un bambino",
    "Onomastico",
    "Ringraziamento / Solo perché"
  ]
};

// Mappa: chiave univoca "Categoria | Sottocategoria" -> { category, subcategory }
const selectedOccasions = new Map();

const savedKey = sessionStorage.getItem("gemini_api_key");
if (savedKey) {
  apiKeyInput.value = savedKey;
}

function initCategories() {
  categorySelect.innerHTML = "";
  Object.keys(CATEGORIES).forEach((categoryName) => {
    const option = document.createElement("option");
    option.value = categoryName;
    option.textContent = categoryName;
    categorySelect.appendChild(option);
  });

  populateSubcategories(categorySelect.value);
}

function populateSubcategories(categoryName) {
  const subs = CATEGORIES[categoryName] || [];
  subcategorySelect.innerHTML = "";

  subs.forEach((subName) => {
    const option = document.createElement("option");
    option.value = subName;
    option.textContent = subName;
    const key = `${categoryName} | ${subName}`;
    if (selectedOccasions.has(key)) {
      option.selected = true;
    }
    subcategorySelect.appendChild(option);
  });
}

function renderSelectedTags() {
  selectedTagsBox.innerHTML = "";

  if (selectedOccasions.size === 0) {
    const empty = document.createElement("span");
    empty.className = "empty-tags";
    empty.textContent = "Nessuna occasione selezionata al momento.";
    selectedTagsBox.appendChild(empty);
    return;
  }

  selectedOccasions.forEach((item, key) => {
    const tag = document.createElement("span");
    tag.className = "tag";

    const label = document.createElement("span");
    label.textContent = `${item.category}: ${item.subcategory}`;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.setAttribute("aria-label", `Rimuovi ${item.subcategory}`);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      selectedOccasions.delete(key);
      // Deseleziona anche nella <select> se visibile
      Array.from(subcategorySelect.options).forEach((opt) => {
        if (`${categorySelect.value} | ${opt.value}` === key) {
          opt.selected = false;
        }
      });
      renderSelectedTags();
    });

    tag.appendChild(label);
    tag.appendChild(removeBtn);
    selectedTagsBox.appendChild(tag);
  });
}

categorySelect.addEventListener("change", () => {
  populateSubcategories(categorySelect.value);
});

subcategorySelect.addEventListener("change", () => {
  const currentCategory = categorySelect.value;
  const currentSubs = new Set(CATEGORIES[currentCategory] || []);

  // Rimuove eventuali vecchie selezioni di questa categoria e riapplica quelle attuali
  for (const [key, val] of selectedOccasions.entries()) {
    if (val.category === currentCategory && currentSubs.has(val.subcategory)) {
      selectedOccasions.delete(key);
    }
  }

  Array.from(subcategorySelect.selectedOptions).forEach((opt) => {
    const key = `${currentCategory} | ${opt.value}`;
    selectedOccasions.set(key, {
      category: currentCategory,
      subcategory: opt.value
    });
  });

  renderSelectedTags();
});

selectAllBtn.addEventListener("click", () => {
  const currentCategory = categorySelect.value;
  Array.from(subcategorySelect.options).forEach((opt) => {
    opt.selected = true;
    const key = `${currentCategory} | ${opt.value}`;
    selectedOccasions.set(key, {
      category: currentCategory,
      subcategory: opt.value
    });
  });
  renderSelectedTags();
});

clearSubcatsBtn.addEventListener("click", () => {
  const currentCategory = categorySelect.value;
  Array.from(subcategorySelect.options).forEach((opt) => {
    opt.selected = false;
    const key = `${currentCategory} | ${opt.value}`;
    selectedOccasions.delete(key);
  });
  renderSelectedTags();
});

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.remove("hidden", "error");
  if (isError) {
    statusBox.classList.add("error");
  }
}

function clearStatus() {
  statusBox.textContent = "";
  statusBox.classList.add("hidden");
  statusBox.classList.remove("error");
}

function renderGifts(ideas) {
  resultsContainer.innerHTML = "";

  if (!Array.isArray(ideas) || ideas.length === 0) {
    setStatus("Non ho trovato idee da mostrare. Prova a modificare la descrizione o le occasioni.", true);
    return;
  }

  ideas.forEach((idea) => {
    const card = document.createElement("article");
    card.className = "gift-card";

    if (idea.occasione_collegata) {
      const occBadge = document.createElement("span");
      occBadge.className = "gift-occasion";
      occBadge.textContent = idea.occasione_collegata;
      card.appendChild(occBadge);
    }

    const title = document.createElement("h2");
    title.textContent = idea.titolo || "Idea regalo";

    const reason = document.createElement("p");
    reason.textContent = idea.motivo || "";

    card.appendChild(title);
    card.appendChild(reason);

    if (idea.personalizzazione) {
      const tip = document.createElement("div");
      tip.className = "gift-tip";
      tip.textContent = `Tocco extra: ${idea.personalizzazione}`;
      card.appendChild(tip);
    }

    resultsContainer.appendChild(card);
  });
}

async function generateGiftIdeas({ apiKey, description, occasionsList, budget }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const formattedOccasions = occasionsList
    .map((item) => `- ${item.category} -> ${item.subcategory}`)
    .join("\n");

  const prompt = `
Sei un assistente esperto nella scelta di regali originali, attenti e adatti alla persona.
Genera 6 idee di regalo in italiano basandoti su questi dati:
- Descrizione della persona: ${description}
- Occasioni / festività selezionate:
${formattedOccasions}
- Budget indicativo: ${budget}

Per ogni idea, indica in "occasione_collegata" a quale categoria/sottocategoria selezionata fa riferimento o come combina le selezioni, spiega in "motivo" perché è adatta e in "personalizzazione" come renderla speciale.
Rispondi rispettando lo schema JSON richiesto.
`.trim();

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              occasione_collegata: { type: "STRING" },
              titolo: { type: "STRING" },
              motivo: { type: "STRING" },
              personalizzazione: { type: "STRING" }
            },
            required: ["occasione_collegata", "titolo", "motivo", "personalizzazione"]
          }
        }
      }
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const apiMessage = errorData?.error?.message || `Errore HTTP ${response.status}`;
    throw new Error(apiMessage);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new Error("Risposta vuota dal modello.");
  }

  return JSON.parse(rawText);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const apiKey = apiKeyInput.value.trim();
  const description = personDescInput.value.trim();
  const budget = budgetSelect.value;
  const occasionsList = Array.from(selectedOccasions.values());

  if (!apiKey || !description) {
    setStatus("Compila sia la chiave API che la descrizione della persona.", true);
    return;
  }

  if (occasionsList.length === 0) {
    setStatus("Seleziona almeno una sottocategoria di occasione o festività.", true);
    return;
  }

  sessionStorage.setItem("gemini_api_key", apiKey);
  resultsContainer.innerHTML = "";
  submitBtn.disabled = true;
  submitBtn.textContent = "Sto pensando ai regali...";
  setStatus("Generazione delle idee in corso...");

  try {
    const ideas = await generateGiftIdeas({ apiKey, description, occasionsList, budget });
    clearStatus();
    renderGifts(ideas);
  } catch (error) {
    setStatus(`Impossibile generare le idee: ${error.message}`, true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Genera idee regalo";
  }
});

initCategories();
renderSelectedTags();
