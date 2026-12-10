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
      badge: "3 • Moteur de Ressources",
      title: "Darkness & Glory (Grim Bargain / Dark Fortune)",
      desc: "La Darkness (cap 30 par défaut) donne +2 % à +3 % more Damage par point dépensé en Ambush et charge votre Glory jusqu'à 100. Générez-la via les Remnants d'<em>Engulf in Darkness</em>, <code>Dark Fortune</code> (+3 Darkness/sec + 5 stacks de Shadowcloak par Remnant) ou <code>Grim Bargain</code> (+5 Darkness/Crit).",
      tip: "<strong>Pourquoi Grim Bargain + Dark Fortune ?</strong> En bossing sans adds, ils garantissent un flux continu de Darkness, de mitigation physique (Shadowcloak) et de Glory."
    },
    reset: {
      badge: "Boucle Mapping",
      title: "Kill Reset & Soul Collector",
      desc: "Tuer un ennemi hors Stealth réinitialise instantanément le cooldown de <code>Shroud</code>. En Assassin, <code>Reaper's Touch</code> one-shot les blancs/bleus et <code>Soul Collector</code> débloque vos paliers permanents de Killstreak (25 → 400 kills).",
      tip: "<strong>Rythme idéal :</strong> Shroud → Ambush (Blade of Night / Viper Strike) → kill d'un mob faible → Shroud prêt pour le pack suivant."
    },
    cloak: {
      badge: "Couche Défensive • 60 Spirit",
      title: "Cloak of Darkness (Guard)",
      desc: "Débloquée au niveau 58 (60 Spirit). Chaque point de Darkness consommé par vos attaques est converti en <strong>10 de Guard pendant 4 secondes</strong>.",
      tip: "<strong>Synergie :</strong> Combinez <code>Grim Bargain</code> (60) + <code>Cloak of Darkness</code> (60) = 120 Spirit pour transformer votre DPS en bouclier permanent."
    },
    eclipse: {
      badge: "Ultime Boss • 100 Glory",
      title: "Eclipse (Mode Ambush Permanent)",
      desc: "À 100 Glory, <code>Eclipse</code> fait compter <strong>chaque attaque</strong> comme lancée depuis le Stealth, fige la durée de vos Shades et les force à copier vos coups de mêlée jusqu'à épuisement de votre Darkness.",
      tip: "<strong>Fenêtre de Burst :</strong> Posez <code>Whispers of the Damned</code> juste avant d'activer <code>Eclipse</code> et déchaînez vos dagues sur le boss."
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

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      checkboxes.forEach((cb) => {
        cb.checked = Boolean(saved[cb.dataset.checkId]);
      });
    } catch {
      // Ignore storage read errors
    }
  }

  function saveAndRenderProgress() {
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
  // 5. Archetype Selector + Filterable Dagger Arsenal
  // =========================================================================
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const skillCards = Array.from(document.querySelectorAll(".skill-card"));
  const archetypeCards = Array.from(document.querySelectorAll(".archetype-grid .card"));
  const archetypeBtns = Array.from(document.querySelectorAll(".select-archetype-btn"));

  function applyArsenalFilter(filter) {
    filterBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
    });
    skillCards.forEach((card) => {
      const tags = (card.dataset.tags || "").split(" ");
      card.hidden = filter !== "all" && !tags.includes(filter);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyArsenalFilter(btn.dataset.filter));
  });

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
  // 6. Copyable Vendor Regex + Toast
  // =========================================================================
  const toastEl = document.getElementById("toast");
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
})();
