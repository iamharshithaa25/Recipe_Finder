/* ============================================================
   THE RECIPE BOX — app logic
   Data source: TheMealDB (free, no key required)
   https://www.themealdb.com/api.php
   ============================================================ */

const API = "https://www.themealdb.com/api/json/v1/1";

const els = {
  tabRow: document.getElementById("tabRow"),
  catalog: document.getElementById("catalog"),
  statusLine: document.getElementById("statusLine"),
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  shuffleBtn: document.getElementById("shuffleBtn"),
  loadMoreBtn: document.getElementById("loadMoreBtn"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  modalCard: document.getElementById("modalCard"),
  modalContent: document.getElementById("modalContent"),
  modalClose: document.getElementById("modalClose"),
};

const TAB_COLORS = [
  "var(--accent-turmeric)",
  "var(--accent-sage)",
  "var(--accent-paprika)",
  "var(--accent-plum)",
  "var(--accent-cornflower)",
];

let state = {
  activeCategory: "",
  query: "",
  meals: [],       // currently displayed (filtered/searched) list
  visibleCount: 12,
  favorites: loadFavorites(),
};

/* ---------------- favorites (localStorage) ---------------- */
function loadFavorites(){
  try{
    return JSON.parse(localStorage.getItem("recipeBoxFavorites") || "[]");
  }catch{ return []; }
}
function saveFavorites(){
  localStorage.setItem("recipeBoxFavorites", JSON.stringify(state.favorites));
}
function toggleFavorite(id){
  const i = state.favorites.indexOf(id);
  if(i === -1) state.favorites.push(id); else state.favorites.splice(i,1);
  saveFavorites();
}

/* ---------------- init ---------------- */
init();

async function init(){
  buildCategoryTabs();
  await loadRandomAssortment();
}

/* ---------------- category tabs ---------------- */
async function buildCategoryTabs(){
  try{
    const res = await fetch(`${API}/categories.php`);
    const data = await res.json();
    const cats = (data.categories || []).slice(0, 9); // keep the drawer tidy
    cats.forEach((cat, i) => {
      const btn = document.createElement("button");
      btn.className = "tab";
      btn.textContent = cat.strCategory;
      btn.dataset.cat = cat.strCategory;
      btn.style.setProperty("--tab-color", TAB_COLORS[i % TAB_COLORS.length]);
      btn.addEventListener("click", () => selectCategory(cat.strCategory, btn));
      els.tabRow.appendChild(btn);
    });
  }catch(e){
    console.error("Could not load categories", e);
  }

  els.tabRow.querySelector('.tab[data-cat=""]').addEventListener("click", (e) => {
    selectCategory("", e.target);
  });
}

function setActiveTab(activeBtn){
  els.tabRow.querySelectorAll(".tab").forEach(t => t.classList.remove("is-active"));
  activeBtn.classList.add("is-active");
}

async function selectCategory(cat, btn){
  state.activeCategory = cat;
  state.query = "";
  els.searchInput.value = "";
  setActiveTab(btn);
  state.visibleCount = 12;

  if(!cat){
    await loadRandomAssortment();
    return;
  }

  setStatus(`Filing through “${cat}”…`);
  try{
    const res = await fetch(`${API}/filter.php?c=${encodeURIComponent(cat)}`);
    const data = await res.json();
    state.meals = data.meals || [];
    render();
  }catch(e){
    setStatus("The drawer stuck. Try again in a moment.");
  }
}

/* ---------------- search ---------------- */
els.searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = els.searchInput.value.trim();
  if(!q) return;
  state.query = q;
  state.activeCategory = "";
  state.visibleCount = 12;
  setActiveTab(els.tabRow.querySelector('.tab[data-cat=""]'));
  setStatus(`Searching the box for “${q}”…`);
  try{
    const res = await fetch(`${API}/search.php?s=${encodeURIComponent(q)}`);
    const data = await res.json();
    state.meals = data.meals || [];
    render();
  }catch(e){
    setStatus("The drawer stuck. Try again in a moment.");
  }
});

/* ---------------- shuffle ---------------- */
els.shuffleBtn.addEventListener("click", loadRandomAssortment);

async function loadRandomAssortment(){
  setStatus("Pulling a fresh handful of cards…");
  state.activeCategory = "";
  state.query = "";
  state.visibleCount = 12;
  const activeAllTab = els.tabRow.querySelector('.tab[data-cat=""]');
  if(activeAllTab) setActiveTab(activeAllTab);

  try{
    const calls = Array.from({length: 12}, () => fetch(`${API}/random.php`).then(r => r.json()));
    const results = await Promise.all(calls);
    const seen = new Set();
    const meals = [];
    results.forEach(r => {
      const m = r.meals && r.meals[0];
      if(m && !seen.has(m.idMeal)){ seen.add(m.idMeal); meals.push(m); }
    });
    state.meals = meals;
    render();
  }catch(e){
    setStatus("The drawer stuck. Try again in a moment.");
  }
}

/* ---------------- render ---------------- */
function setStatus(text){ els.statusLine.textContent = text; }

function render(){
  els.catalog.innerHTML = "";
  const list = state.meals;

  if(!list.length){
    setStatus("Nothing filed under that.");
    els.catalog.innerHTML = `<p class="empty-state">No cards match yet — try another search, or shuffle for inspiration.</p>`;
    els.loadMoreBtn.hidden = true;
    return;
  }

  const count = state.activeCategory
    ? `${list.length} recipe${list.length === 1 ? "" : "s"} filed under “${state.activeCategory}”`
    : state.query
      ? `${list.length} result${list.length === 1 ? "" : "s"} for “${state.query}”`
      : `${list.length} cards pulled at random`;
  setStatus(count);

  const visible = list.slice(0, state.visibleCount);
  visible.forEach((meal, i) => els.catalog.appendChild(buildCard(meal, i)));

  els.loadMoreBtn.hidden = state.visibleCount >= list.length;
}

els.loadMoreBtn.addEventListener("click", () => {
  state.visibleCount += 12;
  render();
});

function buildCard(meal, i){
  const card = document.createElement("article");
  card.className = "card";
  const pinColor = TAB_COLORS[i % TAB_COLORS.length];
  card.style.setProperty("--pin-color", pinColor);

  const isFav = state.favorites.includes(meal.idMeal);
  card.innerHTML = `
    <div class="card-media"><img loading="lazy" src="${meal.strMealThumb}" alt="${meal.strMeal}"></div>
    <div class="card-body">
      ${meal.strCategory ? `<span class="card-tag">${meal.strCategory}</span>` : ""}
      <h3 class="card-title">${meal.strMeal}</h3>
      <div class="card-meta">
        <span>${meal.strArea || "Filed"}</span>
        <span>#${meal.idMeal}</span>
      </div>
    </div>
    <button class="fav-btn ${isFav ? "is-fav" : ""}" aria-label="Pin as favorite" data-id="${meal.idMeal}">📌</button>
  `;

  card.addEventListener("click", (e) => {
    if(e.target.closest(".fav-btn")) return;
    openModal(meal.idMeal);
  });
  card.querySelector(".fav-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFavorite(meal.idMeal);
    e.currentTarget.classList.toggle("is-fav");
  });

  return card;
}

/* ---------------- modal ---------------- */
async function openModal(id){
  els.modalBackdrop.classList.add("is-open");
  els.modalContent.innerHTML = `<p style="font-family:var(--font-mono);font-size:13px;">Pulling the full card…</p>`;
  try{
    const res = await fetch(`${API}/lookup.php?i=${id}`);
    const data = await res.json();
    const meal = data.meals && data.meals[0];
    if(!meal){ els.modalContent.innerHTML = "Card not found."; return; }
    els.modalContent.innerHTML = renderModal(meal);
  }catch(e){
    els.modalContent.innerHTML = "Couldn't pull that card. Try again.";
  }
}

function renderModal(meal){
  const ingredients = [];
  for(let i = 1; i <= 20; i++){
    const ing = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if(ing && ing.trim()){
      ingredients.push(`<li><span>${measure ? measure.trim() : ""}</span><span>${ing.trim()}</span></li>`);
    }
  }
  return `
    <div class="modal-media"><img src="${meal.strMealThumb}" alt="${meal.strMeal}"></div>
    <h2 class="modal-title" id="modalTitle">${meal.strMeal}</h2>
    <p class="modal-sub">${[meal.strCategory, meal.strArea].filter(Boolean).join(" · ")} — Card #${meal.idMeal}</p>
    <div class="modal-grid">
      <div>
        <h4 class="modal-section-title">Ingredients</h4>
        <ul class="ingredient-list">${ingredients.join("")}</ul>
      </div>
      <div>
        <h4 class="modal-section-title">Method</h4>
        <p class="instructions">${meal.strInstructions || "No instructions filed."}</p>
        <div class="modal-links">
          ${meal.strYoutube ? `<a href="${meal.strYoutube}" target="_blank" rel="noopener">▶ Watch on YouTube</a>` : ""}
          ${meal.strSource ? `<a href="${meal.strSource}" target="_blank" rel="noopener">↗ Original source</a>` : ""}
        </div>
      </div>
    </div>
  `;
}

els.modalClose.addEventListener("click", closeModal);
els.modalBackdrop.addEventListener("click", (e) => {
  if(e.target === els.modalBackdrop) closeModal();
});
document.addEventListener("keydown", (e) => {
  if(e.key === "Escape") closeModal();
});
function closeModal(){ els.modalBackdrop.classList.remove("is-open"); }
