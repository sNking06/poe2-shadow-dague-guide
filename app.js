(() => {
  "use strict";

  const STORAGE_KEY = "poe2_shadow_dague_v1_progress";
  const ARCHETYPE_KEY = "poe2_shadow_dague_v1_archetype";

  // =========================================================================
  // 1. Live Countdown to PoE 2 1.0 Release (11 Dec 2026 — 20:00 CET)
  // =========================================================================
  const countdownEl = document.getElementById("launch-countdown");
  const releaseTimestamp = new Date("2026-12-11T20:00:00+01:00").getTime();

  function updateCountdown() {
    if (!countdownEl) return;
    const diff = releaseTimestamp - Date.now();
    if (diff <= 0) {
      countdownEl.textContent = "1.0 EN LIGNE !";
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    countdownEl.textContent = `J-${days} • ${String(hours).padStart(2, "0")}h${String(mins).padStart(2, "0")}`;
  }
  updateCountdown();
  setInterval(updateCountdown, 30000);

  // =========================================================================
  // 2. Interactive Combat Loop Inspector
  // =========================================================================
  const loopData = {
    shroud: {
      badge: "1 • Entrée furtive",
      title: "Shroud (Stealth + Blind + Shade)",
      desc: "Interrompt votre animation en cours, vous propulse en Stealth sans malus de vitesse, aveugle les monstres proches et laisse un clone (Shade) qui attire l'aggro.",
      tip: "<strong>Astuce 1.0 :</strong> Vous pouvez lancer <code>Whispers of the Damned</code> ou <code>Ethereal Knives</code> en Ambush <em>sans briser</em> votre Stealth. Ne sprintez jamais dans un cône de détection ennemi !"
    },
    ambush: {
      badge: "2 • Frappe d'Embuscade",
      title: "Ambush (Viper Strike / Blade of Night)",
      desc: "Attaquer depuis le Stealth déclenche une Ambush : dash automatique sur la cible, <em>Virulent Burst</em> sur Viper Strike ou large cleave +40 % more Attack Speed et <em>Engulf in Darkness</em> sur Blade of Night.",
      tip: "<strong>Dual Wield :</strong> Toujours jouer avec deux dagues pour gagner +1 poison simultané (Viper Strike) et +30 % more AS (Blade of Night)."
    },
    darkness: {
      badge: "3 • Moteur de Ressources (Patch 1.0 Final)",
      title: "Darkness & Glory (Grim Bargain / Dark Fortune)",
      desc: "La Darkness (cap 30) amplifie vos Ambushes et charge votre Glory jusqu'à 100. Générez-la via les Remnants de <code>Blade of Night</code> (<em>Grasp of Darkness</em>), <code>Dark Fortune</code> (+3 Darkness/s + 5 <em>Shadowcloak</em>) et <code>Grim Bargain</code> (<strong>+3 Darkness/s</strong> si Crit récent + 10–22 % Darkness consommée).",
      tip: "<strong>Combo Bossing 1.0 :</strong> <code>Dark Fortune</code> (+3/s) + <code>Grim Bargain</code> (+3/s sur Crit récent) assurent +6 Darkness/s constants même sans adds !"
    },
    reset: {
      badge: "Boucle Mapping",
      title: "Kill Reset & Soul Collector",
      desc: "Tuer un ennemi hors Stealth réinitialise instantanément le cooldown de <code>Shroud</code> (9 s de base en 1.0). En Assassin, <code>Reaper's Touch</code> (+15 % More vs <strong>Rares &amp; Uniques</strong>) one-shot les blancs/bleus et <code>Soul Collector</code> monte vos paliers Killstreak (25 → 400).",
      tip: "<strong>Rythme idéal :</strong> <code>Shroud</code> (ou <code>Bloodstalker</code>) → Ambush → kill d'un mob faible → <code>Shroud</code> prêt pour le pack suivant."
    },
    cloak: {
      badge: "Couche Défensive • 60 Spirit",
      title: "Cloak of Darkness (10–22 Guard)",
      desc: "Débloquée au niveau 58 (60 Spirit). Chaque point de Darkness consommé est converti en <strong>10 à 22 de Guard pendant 4 secondes</strong> selon le niveau de la gemme.",
      tip: "<strong>Synergie :</strong> Combinez <code>Grim Bargain</code> (60) + <code>Cloak of Darkness</code> (60) = 120 Spirit pour transformer votre DPS en bouclier permanent."
    },
    eclipse: {
      badge: "Ultime Boss • 100 Glory",
      title: "Eclipse (Fenêtre de Burst Intense)",
      desc: "À 100 Glory, <code>Eclipse</code> fait compter <strong>chaque attaque</strong> comme lancée depuis le Stealth et fige vos Shades. <strong>Patch 1.0 final :</strong> après <strong>3 s</strong>, draine 7,3–8 Darkness/s (+100 %/s) avec <strong>80 % less Darkness gained</strong> pendant l'effet.",
      tip: "<strong>Timing critique :</strong> Arrivez à <strong>Darkness pleine</strong>, posez <code>Whispers of the Damned</code> en Stealth, puis claquez <code>Eclipse</code> pour une fenêtre de burst maximale."
    }
  };

  const loopNodes = Array.from(document.querySelectorAll(".loop-node"));
  const loopBadge = document.getElementById("loop-badge");
  const loopTitle = document.getElementById("loop-title");
  const loopDesc = document.getElementById("loop-desc");
  const loopTip = document.getElementById("loop-tip");

  function selectLoopNode(key) {
    const item = loopData[key];
    if (!item) return;
    loopNodes.forEach((node) => {
      node.classList.toggle("is-active", node.dataset.loop === key);
    });
    loopBadge.textContent = item.badge;
    loopTitle.textContent = item.title;
    loopDesc.innerHTML = item.desc;
    loopTip.innerHTML = item.tip;
    if (typeof enhanceSpellsIn === "function") {
      enhanceSpellsIn(loopDesc);
      enhanceSpellsIn(loopTip);
    }
  }

  loopNodes.forEach((node) => {
    node.addEventListener("click", () => selectLoopNode(node.dataset.loop));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectLoopNode(node.dataset.loop);
      }
    });
  });

  // =========================================================================
  // 3. Accessible Tabs with hidden="until-found" & beforematch sync
  // =========================================================================
  const tabContainer = document.getElementById("leveling-tabs");
  if (tabContainer) {
    const tablist = tabContainer.querySelector('[role="tablist"]');
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = Array.from(tabContainer.querySelectorAll('[role="tabpanel"]'));

    function activateTab(selectedTab, { scrollIntoView = true } = {}) {
      const idx = tabs.indexOf(selectedTab);
      if (idx === -1) return;

      tabs.forEach((tab, i) => {
        const isSelected = i === idx;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.toggleAttribute("focusgroupstart", isSelected);
      });

      panels.forEach((panel, i) => {
        const isSelected = i === idx;
        if (isSelected) {
          panel.removeAttribute("hidden");
          panel.setAttribute("tabindex", "0");
        } else {
          panel.setAttribute("hidden", "until-found");
          panel.removeAttribute("tabindex");
        }
      });

      if (scrollIntoView) {
        selectedTab.scrollIntoView({ block: "nearest", inline: "nearest", container: "nearest" });
      }
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (e) => {
        const currentIndex = tabs.indexOf(tab);
        let nextIndex = null;
        if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIndex = 0;
        else if (e.key === "End") nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          e.preventDefault();
          tabs[nextIndex].focus();
          activateTab(tabs[nextIndex]);
        }
      });
    });

    // Sync tab selection when native Ctrl/Cmd+F opens a hidden="until-found" panel
    panels.forEach((panel, i) => {
      panel.addEventListener("beforematch", () => {
        activateTab(tabs[i]);
      });
    });
  }

  // =========================================================================
  // 4. Persistent Leveling Checklist + Live Spirit Gauge
  // =========================================================================
  const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"][data-check-id]'));
  const progressLabel = document.getElementById("campaign-progress-label");
  const progressBar = document.getElementById("campaign-progressbar");
  const progressFill = document.getElementById("campaign-progress-fill");
  const topbarProgressText = document.getElementById("topbar-progress-text");
  const topbarProgressBar = document.getElementById("topbar-progress-bar");
  const spiritTotalLabel = document.getElementById("spirit-total-label");
  const pillGrim = document.getElementById("pill-grim");
  const pillCloak = document.getElementById("pill-cloak");
  const resetBtn = document.getElementById("reset-progress-btn");

  const TOTAL_OBJECTIVES = 19;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      checkboxes.forEach((cb) => {
        cb.checked = Boolean(saved[cb.dataset.checkId]);
      });
      // Even on pages without checkboxes, keep topbar progress badge synced!
      if (!checkboxes.length) {
        const checkedCount = Object.values(saved).filter(Boolean).length;
        const pct = Math.min(100, Math.round((checkedCount / TOTAL_OBJECTIVES) * 100));
        if (topbarProgressText) topbarProgressText.textContent = `${pct}%`;
        if (topbarProgressBar) topbarProgressBar.style.width = `${pct}%`;
      }
    } catch {
      // Ignore storage read errors
    }
  }

  function saveAndRenderProgress() {
    if (!checkboxes.length) return;
    const state = {};
    let checkedCount = 0;
    let totalSpirit = 0;

    checkboxes.forEach((cb) => {
      state[cb.dataset.checkId] = cb.checked;
      if (cb.checked) {
        checkedCount += 1;
        if (cb.dataset.spiritValue) {
          totalSpirit += Number(cb.dataset.spiritValue);
        }
      }
      const seg = document.querySelector(`[data-spirit-seg="${cb.dataset.checkId}"]`);
      if (seg) {
        seg.classList.toggle("filled", cb.checked);
      }
    });

    const pct = checkboxes.length ? Math.round((checkedCount / checkboxes.length) * 100) : 0;

    if (progressLabel) progressLabel.textContent = `${checkedCount} / ${checkboxes.length} objectifs`;
    if (progressBar) progressBar.setAttribute("aria-valuenow", String(pct));
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (topbarProgressText) topbarProgressText.textContent = `${pct}%`;
    if (topbarProgressBar) topbarProgressBar.style.width = `${pct}%`;

    if (spiritTotalLabel) spiritTotalLabel.textContent = `${totalSpirit} / 120 Spirit`;
    if (pillGrim) pillGrim.classList.toggle("unlocked", totalSpirit >= 60);
    if (pillCloak) pillCloak.classList.toggle("unlocked", totalSpirit >= 120);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }

  checkboxes.forEach((cb) => cb.addEventListener("change", saveAndRenderProgress));

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      checkboxes.forEach((cb) => {
        cb.checked = false;
      });
      saveAndRenderProgress();
      showToast("Progression de leveling réinitialisée.");
    });
  }

  loadProgress();
  saveAndRenderProgress();

  // =========================================================================
  // 5. Archetype Selector + Filterable & Searchable Dagger Arsenal
  // =========================================================================
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const skillCards = Array.from(document.querySelectorAll(".skill-card"));
  const arsenalSearch = document.getElementById("arsenal-search");
  const archetypeCards = Array.from(document.querySelectorAll(".archetype-grid .card"));
  const archetypeBtns = Array.from(document.querySelectorAll(".select-archetype-btn"));
  let currentFilter = "all";

  function applyArsenalFilter(filter = currentFilter) {
    currentFilter = filter;
    const query = (arsenalSearch ? arsenalSearch.value : "").trim().toLowerCase();
    filterBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
    });
    skillCards.forEach((card) => {
      const tags = (card.dataset.tags || "").split(" ");
      const matchesTag = filter === "all" || tags.includes(filter);
      const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
      card.hidden = !(matchesTag && matchesQuery);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyArsenalFilter(btn.dataset.filter));
  });

  if (arsenalSearch) {
    arsenalSearch.addEventListener("input", () => applyArsenalFilter(currentFilter));
  }

  function selectArchetype(type, { notify = false } = {}) {
    archetypeCards.forEach((card) => {
      const isActive = card.dataset.archetype === type;
      card.classList.toggle("is-selected", isActive);
    });
    archetypeBtns.forEach((btn) => {
      const isActive = btn.dataset.targetArchetype === type;
      btn.textContent = isActive
        ? type === "poison"
          ? "Actif : Poison"
          : "Actif : Crit / Eclipse"
        : "Mettre en avant";
    });
    try {
      localStorage.setItem(ARCHETYPE_KEY, type);
    } catch {
      // Ignore storage write errors
    }
    if (notify) {
      applyArsenalFilter(type);
      showToast(
        type === "poison"
          ? "Archétype Poison actif — arsenal filtré !"
          : "Archétype Crit / Darkness actif — arsenal filtré !"
      );
    }
  }

  archetypeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectArchetype(btn.dataset.targetArchetype, { notify: true });
    });
  });

  try {
    const savedArchetype = localStorage.getItem(ARCHETYPE_KEY);
    if (savedArchetype === "poison" || savedArchetype === "eclipse") {
      selectArchetype(savedArchetype);
    }
  } catch {
    // Ignore storage read errors
  }

  // =========================================================================
  // 6. Copyable Vendor Regex + Auto-Injected Toast & PoE2DB Hovercard
  // =========================================================================
  let toastEl = document.getElementById("toast");
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.id = "toast";
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);
  }
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, 2400);
  }

  document.querySelectorAll(".copy-regex-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.regex || "";
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Regex copiée : ${text}`);
      } catch {
        // Fallback if clipboard API unavailable
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast(`Regex copiée : ${text}`);
      }
    });
  });

  // =========================================================================
  // 7. PoE2DB Inline Icons & Interactive Hovercard System
  // =========================================================================
  const SPELLS = window.POE2DB_SPELLS || {};
  const aliasToSlug = new Map();

  Object.entries(SPELLS).forEach(([slug, entry]) => {
    aliasToSlug.set(entry.name.toLowerCase(), slug);
    (entry.aliases || []).forEach((alias) => {
      aliasToSlug.set(alias.toLowerCase(), slug);
    });
  });
  // Extra shorthand aliases used in the guide
  if (SPELLS.Whispers_of_the_Damned) aliasToSlug.set("whispers", "Whispers_of_the_Damned");

  function findSpellSlug(rawText) {
    if (!rawText) return null;
    const cleaned = rawText.trim().toLowerCase();
    if (aliasToSlug.has(cleaned)) return aliasToSlug.get(cleaned);
    // Match prefixes like "Grim Bargain (Niv. 26)" or "Corrosion (Armor Break)"
    for (const [alias, slug] of aliasToSlug.entries()) {
      if (cleaned === alias || cleaned.startsWith(`${alias} (`)) {
        return slug;
      }
    }
    return null;
  }

  function createSpellLink(slug, labelText, { extraClass = "", iconSize = 18 } = {}) {
    const entry = SPELLS[slug];
    if (!entry) return null;
    const a = document.createElement("a");
    a.href = entry.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.dataset.spell = slug;
    a.className = `poe-spell cat-${entry.category || "gold"} ${extraClass}`.trim();
    a.setAttribute("aria-describedby", "poe2db-hovercard");

    if (entry.icon) {
      const img = document.createElement("img");
      img.src = entry.icon;
      img.alt = "";
      img.width = iconSize;
      img.height = iconSize;
      img.loading = "lazy";
      img.decoding = "async";
      img.className = "poe-spell-icon";
      a.appendChild(img);
    }

    const span = document.createElement("span");
    span.textContent = labelText || entry.name;
    a.appendChild(span);
    return a;
  }

  function enhanceSpellsIn(root) {
    if (!root || !Object.keys(SPELLS).length) return;

    // 1. Upgrade inline <code> tags matching known PoE2DB spells/supports
    root.querySelectorAll("code:not(.regex-code)").forEach((codeEl) => {
      if (codeEl.closest("a")) return;
      const slug = findSpellSlug(codeEl.textContent);
      if (!slug) return;
      const link = createSpellLink(slug, codeEl.textContent.trim());
      if (link) codeEl.replaceWith(link);
    });

    // 2. Enhance Gem Link active headers (.gem-active-name)
    root.querySelectorAll(".gem-active-name").forEach((el) => {
      if (el.dataset.poeEnhanced) return;
      const raw = el.textContent.trim();
      const slug = findSpellSlug(raw);
      if (!slug) return;
      const entry = SPELLS[slug];
      el.dataset.poeEnhanced = "1";
      el.textContent = "";

      if (entry.icon) {
        const img = document.createElement("img");
        img.src = entry.icon;
        img.alt = "";
        img.width = 24;
        img.height = 24;
        img.loading = "lazy";
        img.className = "gem-active-icon";
        el.appendChild(img);
      }

      const a = document.createElement("a");
      a.href = entry.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.dataset.spell = slug;
      a.className = "skill-title-link";
      a.textContent = raw;
      a.setAttribute("aria-describedby", "poe2db-hovercard");
      el.appendChild(a);
    });

    // 3. Enhance Support socket pills (.socket-pill)
    root.querySelectorAll(".socket-pill").forEach((pill) => {
      if (pill.tagName === "A" || pill.dataset.poeEnhanced) return;
      const raw = pill.textContent.trim();
      const slug = findSpellSlug(raw);
      if (!slug) return;
      const entry = SPELLS[slug];
      const a = document.createElement("a");
      a.href = entry.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.dataset.spell = slug;
      a.dataset.poeEnhanced = "1";
      a.className = `${pill.className} poe-socket-link`;
      a.setAttribute("aria-describedby", "poe2db-hovercard");

      if (entry.icon) {
        const img = document.createElement("img");
        img.src = entry.icon;
        img.alt = "";
        img.width = 16;
        img.height = 16;
        img.loading = "lazy";
        img.className = "poe-spell-icon";
        a.appendChild(img);
      }
      const txt = document.createElement("span");
      txt.textContent = raw;
      a.appendChild(txt);
      pill.replaceWith(a);
    });

    // 4. Enhance Arsenal cards (#arsenal .skill-card) with framed 44x44 official icons
    root.querySelectorAll("#arsenal .skill-card").forEach((card) => {
      if (card.dataset.poeEnhanced) return;
      const h3 = card.querySelector("h3");
      if (!h3) return;
      const rawTitle = h3.textContent.trim();
      let slug = findSpellSlug(rawTitle);
      // Special combined Spirit card: use Grim Bargain as primary icon, make both names interactive
      if (!slug && rawTitle.includes("Grim Bargain")) {
        slug = "Grim_Bargain";
      }
      if (!slug) return;
      const entry = SPELLS[slug];
      card.dataset.poeEnhanced = "1";

      const headRow = document.createElement("div");
      headRow.className = "skill-head-row";

      if (entry.icon) {
        const img = document.createElement("img");
        img.src = entry.icon;
        img.alt = `Icône ${entry.name}`;
        img.width = 44;
        img.height = 44;
        img.loading = "lazy";
        img.className = "skill-card-icon";
        headRow.appendChild(img);
      }

      if (rawTitle.includes("Grim Bargain") && SPELLS.Cloak_of_Darkness) {
        h3.textContent = "";
        const a1 = document.createElement("a");
        a1.href = SPELLS.Grim_Bargain.url;
        a1.target = "_blank";
        a1.rel = "noopener noreferrer";
        a1.dataset.spell = "Grim_Bargain";
        a1.className = "skill-title-link";
        a1.textContent = "Grim Bargain";
        const sep = document.createTextNode(" & ");
        const a2 = document.createElement("a");
        a2.href = SPELLS.Cloak_of_Darkness.url;
        a2.target = "_blank";
        a2.rel = "noopener noreferrer";
        a2.dataset.spell = "Cloak_of_Darkness";
        a2.className = "skill-title-link";
        a2.textContent = "Cloak of Darkness";
        h3.append(a1, sep, a2);
      } else {
        const a = document.createElement("a");
        a.href = entry.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.dataset.spell = slug;
        a.className = "skill-title-link";
        a.textContent = rawTitle;
        a.setAttribute("aria-describedby", "poe2db-hovercard");
        h3.textContent = "";
        h3.appendChild(a);
      }

      h3.parentNode.insertBefore(headRow, h3);
      headRow.appendChild(h3);
    });
  }

  // Auto-inject Hovercard Popover if not present in the page HTML
  let hovercard = document.getElementById("poe2db-hovercard");
  if (!hovercard) {
    hovercard = document.createElement("div");
    hovercard.id = "poe2db-hovercard";
    hovercard.setAttribute("popover", "manual");
    hovercard.setAttribute("role", "tooltip");
    hovercard.className = "poe2db-card";
    hovercard.setAttribute("aria-hidden", "true");
    hovercard.innerHTML = `
      <div class="poe2db-head">
        <img id="poe2db-icon" class="poe2db-card-icon" src="" alt="" width="52" height="52" />
        <div class="poe2db-head-meta">
          <h4 id="poe2db-title" class="poe2db-title"></h4>
          <div id="poe2db-sub" class="poe2db-sub"></div>
        </div>
      </div>
      <div class="poe2db-body">
        <div id="poe2db-tags" class="poe2db-tags"></div>
        <div id="poe2db-props" class="poe2db-props"></div>
        <p id="poe2db-desc" class="poe2db-desc"></p>
        <ul id="poe2db-mods" class="poe2db-mods"></ul>
      </div>
      <div class="poe2db-foot">
        <span>PoE2DB • Patch 1.0</span>
        <span>Cliquer pour ouvrir ↗</span>
      </div>
    `;
    document.body.appendChild(hovercard);
  }
  const hcIcon = document.getElementById("poe2db-icon");
  const hcTitle = document.getElementById("poe2db-title");
  const hcSub = document.getElementById("poe2db-sub");
  const hcTags = document.getElementById("poe2db-tags");
  const hcProps = document.getElementById("poe2db-props");
  const hcDesc = document.getElementById("poe2db-desc");
  const hcMods = document.getElementById("poe2db-mods");

  let activeTrigger = null;
  let hideTimer = null;
  let showTimer = null;
  let isHovercardOpen = false;
  const supportsPopover = Boolean(hovercard && typeof hovercard.showPopover === "function");

  function positionHovercard(trigger) {
    if (!hovercard || !trigger) return;
    const rect = trigger.getBoundingClientRect();
    const cardW = hovercard.offsetWidth || hovercard.getBoundingClientRect().width;
    const cardH = hovercard.offsetHeight || hovercard.getBoundingClientRect().height;
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left;
    if (left + cardW > vw - pad) {
      left = Math.max(pad, vw - cardW - pad);
    }
    left = Math.max(pad, left);

    let top = rect.bottom + 10;
    if (top + cardH > vh - pad) {
      const above = rect.top - cardH - 10;
      top = above >= pad ? above : Math.max(pad, vh - cardH - pad);
    }
    top = Math.max(pad, Math.min(top, vh - cardH - pad));

    hovercard.style.left = `${Math.round(left)}px`;
    hovercard.style.top = `${Math.round(top)}px`;
  }

  function renderHovercard(slug) {
    const entry = SPELLS[slug];
    if (!entry || !hovercard) return false;

    hovercard.className = `poe2db-card cat-${entry.category || "gold"}`;
    if (hcIcon) {
      hcIcon.src = entry.icon || "";
      hcIcon.alt = `Icône ${entry.name}`;
      hcIcon.hidden = !entry.icon;
    }
    if (hcTitle) hcTitle.textContent = entry.name;
    if (hcSub) {
      const parts = [entry.type];
      if (entry.weapon) parts.push(`• ${entry.weapon}`);
      hcSub.textContent = parts.join(" ");
    }
    if (hcTags) {
      hcTags.textContent = entry.tags || "";
      hcTags.hidden = !entry.tags;
    }
    if (hcProps) {
      hcProps.textContent = "";
      (entry.props || []).forEach((p) => {
        const span = document.createElement("span");
        span.textContent = p;
        hcProps.appendChild(span);
      });
      hcProps.hidden = !(entry.props && entry.props.length);
    }
    if (hcDesc) {
      hcDesc.textContent = entry.desc || "";
      hcDesc.hidden = !entry.desc;
    }
    if (hcMods) {
      hcMods.textContent = "";
      (entry.mods || []).forEach((m) => {
        const li = document.createElement("li");
        li.textContent = m;
        hcMods.appendChild(li);
      });
      hcMods.hidden = !(entry.mods && entry.mods.length);
    }
    return true;
  }

  function openHovercard(trigger) {
    if (!hovercard || !trigger) return;
    const slug = trigger.dataset.spell;
    if (!renderHovercard(slug)) return;

    clearTimeout(hideTimer);
    activeTrigger = trigger;
    hovercard.setAttribute("aria-hidden", "false");

    if (supportsPopover) {
      if (!hovercard.matches(":popover-open")) {
        hovercard.showPopover();
      }
    } else {
      hovercard.classList.add("is-open");
    }
    isHovercardOpen = true;
    positionHovercard(trigger);
  }

  function closeHovercard() {
    if (!hovercard || !isHovercardOpen) return;
    hovercard.setAttribute("aria-hidden", "true");
    if (supportsPopover) {
      if (hovercard.matches(":popover-open")) {
        hovercard.hidePopover();
      }
    } else {
      hovercard.classList.remove("is-open");
    }
    isHovercardOpen = false;
    activeTrigger = null;
  }

  function scheduleOpen(trigger) {
    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    const delay = isHovercardOpen ? 0 : 70;
    showTimer = setTimeout(() => openHovercard(trigger), delay);
  }

  function scheduleClose() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(closeHovercard, 140);
  }

  document.addEventListener("pointerover", (e) => {
    const trigger = e.target.closest("[data-spell]");
    if (trigger) {
      scheduleOpen(trigger);
    }
  });

  document.addEventListener("pointerout", (e) => {
    const trigger = e.target.closest("[data-spell]");
    if (trigger && (!e.relatedTarget || !trigger.contains(e.relatedTarget))) {
      scheduleClose();
    }
  });

  document.addEventListener("focusin", (e) => {
    const trigger = e.target.closest("[data-spell]");
    if (trigger) {
      openHovercard(trigger);
    }
  });

  document.addEventListener("focusout", (e) => {
    const trigger = e.target.closest("[data-spell]");
    if (trigger) {
      scheduleClose();
    }
  });

  if (hovercard) {
    hovercard.addEventListener("pointerenter", () => clearTimeout(hideTimer));
    hovercard.addEventListener("pointerleave", () => scheduleClose());
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeHovercard();
  });

  window.addEventListener("scroll", () => {
    if (isHovercardOpen && activeTrigger) {
      positionHovercard(activeTrigger);
    }
  }, { passive: true });

  // Run enhancement once DOM is ready
  enhanceSpellsIn(document.body);
})();
