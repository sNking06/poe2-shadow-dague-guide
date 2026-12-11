(() => {
  "use strict";

  const TREE_STORAGE_KEY = "poe2_shadow_skilltree_v1";
  const canvas = document.getElementById("tree-canvas");
  const shell = document.getElementById("tree-canvas-shell");
  if (!canvas || !shell) return;
  const ctx = canvas.getContext("2d");

  const loadingEl = document.getElementById("tree-loading");
  const searchInput = document.getElementById("tree-search");
  const matchCountEl = document.getElementById("tree-match-count");
  const nextMatchBtn = document.getElementById("tree-next-match");
  const ptsMainEl = document.getElementById("tree-pts-main");
  const ptsAscEl = document.getElementById("tree-pts-asc");
  const ascLabelEl = document.getElementById("tree-asc-label");
  const notablesListEl = document.getElementById("tree-notables-list");
  const notablesEmptyEl = document.getElementById("tree-notables-empty");
  const statsListEl = document.getElementById("tree-stats-list");
  const statsEmptyEl = document.getElementById("tree-stats-empty");
  const shareBtn = document.getElementById("tree-share-btn");
  const resetBtn = document.getElementById("tree-reset-btn");

  const tooltip = document.getElementById("tree-tooltip");
  const ttIcon = document.getElementById("tt-icon");
  const ttName = document.getElementById("tt-name");
  const ttType = document.getElementById("tt-type");
  const ttStats = document.getElementById("tt-stats");
  const ttFoot = document.getElementById("tt-foot");

  // Lazy-loaded official GGG passive icon cache + local Ascendancy artwork emblems
  const iconCache = new Map(); // url -> { img, status: 'loading' | 'ready' | 'error' }
  const emblemImages = {};
  const EMBLEM_SOURCES = {
    Infiltrator: "./assets/ascendancy-infiltrator.jpg",
    Assassin: "./assets/hero-shadow.jpg",
    Shadow: "./assets/project-vortex.jpg"
  };

  for (const [key, src] of Object.entries(EMBLEM_SOURCES)) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      emblemImages[key] = img;
      requestDraw();
    };
    img.src = src;
  }

  function getIconUrl(iconIdx) {
    if (iconIdx === undefined || iconIdx < 0 || !treeData || !treeData.icons) return "";
    const rel = treeData.icons[iconIdx];
    if (!rel) return "";
    return rel.startsWith("Art/")
      ? `https://cdn.poe2db.tw/image/${rel}`
      : `${treeData.iconPrefix}${rel}`;
  }

  function getReadyIconImage(iconIdx) {
    const url = getIconUrl(iconIdx);
    if (!url) return null;
    let entry = iconCache.get(url);
    if (!entry) {
      const img = new Image();
      img.decoding = "async";
      entry = { img, status: "loading" };
      iconCache.set(url, entry);
      img.onload = () => {
        entry.status = "ready";
        requestDraw();
      };
      img.onerror = () => {
        entry.status = "error";
      };
      img.src = url;
      return null;
    }
    return entry.status === "ready" ? entry.img : null;
  }

  // State
  let treeData = null;
  let nodes = {}; // id -> { id, x, y, kind, asc, name, stats, searchBlob }
  let nodeList = [];
  let edges = [];
  let adj = new Map(); // id -> Set<id>
  let allocated = new Set();
  let activeAsc = ""; // "" | "Assassin" | "Infiltrator"

  // Camera (world coords at canvas center, scale = pixels per world unit)
  const cam = { x: 2600, y: -2200, scale: 0.085, targetX: 2600, targetY: -2200, targetScale: 0.085 };
  let animatingCam = false;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = 800;
  let height = 600;

  // Interaction
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let camStartX = 0;
  let camStartY = 0;
  let hoveredId = null;
  let previewPath = [];
  let lastPointerClient = { x: 0, y: 0 };

  // Pinch zoom pointers
  const activePointers = new Map();
  let lastPinchDist = null;

  // Search & Presets
  let activePreset = "none";
  let highlightedIds = new Set();
  let matchIds = [];
  let matchIndex = 0;

  const PRESETS = {
    impale: {
      names: new Set([
        "Vivisection", "Shuriken", "Lasting Anguish", "Torturer's Thrill",
        "Necrosectomy", "Sharpened Storm", "Perandus Heirloom",
        "Oath of the Brotherhood", "A Debt to Darkness", "Target: Maligaro's Workshop"
      ]),
      terms: ["impale", "dagger"]
    },
    poison: {
      names: new Set(["Lethal Venom", "Festering Wounds", "Infused Edge", "Instilled Venom", "Necrosectomy"]),
      terms: ["poison", "necrotic"]
    },
    stealth: {
      names: new Set([
        "Dark Fortune", "Oath of the Brotherhood", "A Debt to Darkness",
        "Silent Steps", "Deceptive Coin", "Dissimulation", "Veil Beyond Death",
        "First Blood", "Into the Shadows", "Perfect Crime", "Stolen Sight"
      ]),
      terms: ["stealth", "darkness", "shade", "ambushing"]
    },
    traps: {
      names: new Set([
        "Expert Planning", "Target: The Lord's Labyrinth", "Target: Maligaro's Workshop",
        "Careful Planning", "Devastating Devices", "Prospero's Pact", "Leave No Trace"
      ]),
      terms: ["trap", "hazard"]
    }
  };

  function showLocalToast(msg) {
    let t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("visible");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("visible"), 2400);
  }

  // Coordinate conversions
  function worldToScreen(wx, wy) {
    return {
      x: (wx - cam.x) * cam.scale + width / 2,
      y: (wy - cam.y) * cam.scale + height / 2
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - width / 2) / cam.scale + cam.x,
      y: (sy - height / 2) / cam.scale + cam.y
    };
  }

  function nodeRadius(kind) {
    if (kind === 4 || kind === 5) return 155;
    if (kind === 2) return 118;
    if (kind === 1) return 86;
    if (kind === 3) return 82;
    return 50;
  }

  function resize() {
    const rect = shell.getBoundingClientRect();
    width = Math.max(300, Math.floor(rect.width));
    height = Math.max(300, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    requestDraw();
  }

  // BFS shortest path from currently allocated nodes (in same partition: main vs ascendancy)
  function findShortestPath(targetId) {
    const target = nodes[targetId];
    if (!target) return [];
    if (allocated.has(targetId)) return [];

    const isAsc = Boolean(target.asc);
    const startSeeds = [];

    if (isAsc) {
      const ascStart = treeData.ascStarts[target.asc];
      if (!ascStart) return [];
      for (const id of allocated) {
        if (nodes[id] && nodes[id].asc === target.asc) startSeeds.push(id);
      }
      if (!startSeeds.length) startSeeds.push(ascStart);
    } else {
      for (const id of allocated) {
        if (nodes[id] && !nodes[id].asc) startSeeds.push(id);
      }
      if (!startSeeds.length) startSeeds.push(treeData.shadowStart);
    }

    const prev = new Map();
    const queue = [];
    for (const s of startSeeds) {
      prev.set(s, null);
      queue.push(s);
    }

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === targetId) break;
      const neighbors = adj.get(cur);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (prev.has(nxt)) continue;
        // Never traverse through another class's start node
        if (nodes[nxt].kind === 4 && nxt !== treeData.shadowStart) continue;
        prev.set(nxt, cur);
        queue.push(nxt);
      }
    }

    if (!prev.has(targetId)) return [];
    const path = [];
    let cur = targetId;
    while (cur !== null) {
      if (!allocated.has(cur) && cur !== treeData.shadowStart) {
        path.push(cur);
      }
      cur = prev.get(cur);
    }
    path.reverse();
    return path;
  }

  // Prune any nodes disconnected from shadowStart or active ascStart after removing a node
  function pruneDisconnected() {
    const keep = new Set([treeData.shadowStart]);
    const queue = [treeData.shadowStart];
    if (activeAsc && treeData.ascStarts[activeAsc]) {
      const aStart = treeData.ascStarts[activeAsc];
      if (allocated.has(aStart)) {
        keep.add(aStart);
        queue.push(aStart);
      }
    }
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const neighbors = adj.get(cur);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (allocated.has(nxt) && !keep.has(nxt)) {
          keep.add(nxt);
          queue.push(nxt);
        }
      }
    }
    allocated = keep;
    // If no ascendancy notables/minors remain besides start, clear ascStart too
    if (activeAsc) {
      const ascCount = Array.from(allocated).filter(
        (id) => nodes[id] && nodes[id].asc === activeAsc && nodes[id].kind !== 5
      ).length;
      if (ascCount === 0) {
        allocated.delete(treeData.ascStarts[activeAsc]);
        activeAsc = "";
      }
    }
  }

  function toggleNode(id) {
    const n = nodes[id];
    if (!n) return;
    if (n.kind === 4 || n.kind === 5) return;

    if (allocated.has(id)) {
      allocated.delete(id);
      pruneDisconnected();
    } else {
      // Handle Ascendancy switch if picking a node in the other Shadow Ascendancy
      if (n.asc && activeAsc && n.asc !== activeAsc) {
        for (const aid of Array.from(allocated)) {
          if (nodes[aid] && nodes[aid].asc === activeAsc) {
            allocated.delete(aid);
          }
        }
        activeAsc = n.asc;
      }
      if (n.asc) {
        activeAsc = n.asc;
        allocated.add(treeData.ascStarts[n.asc]);
      }

      const path = findShortestPath(id);
      if (!path.length) return;

      // Enforce 8 Ascendancy point cap
      if (n.asc) {
        const currentAscPts = Array.from(allocated).filter(
          (aid) => nodes[aid] && nodes[aid].asc === n.asc && nodes[aid].kind !== 5
        ).length;
        const addedAscPts = path.filter((pid) => nodes[pid].kind !== 5).length;
        if (currentAscPts + addedAscPts > 8) {
          showLocalToast("Limite de 8 points d'Ascendancy atteinte.");
          return;
        }
      }

      for (const pid of path) allocated.add(pid);
    }

    previewPath = [];
    saveTreeState();
    updateSidebar();
    requestDraw();
  }

  function saveTreeState() {
    const ids = Array.from(allocated).filter((id) => {
      const n = nodes[id];
      return n && n.kind !== 4 && n.kind !== 5;
    });
    try {
      localStorage.setItem(TREE_STORAGE_KEY, JSON.stringify({ asc: activeAsc, ids }));
    } catch {
      // Ignore storage errors
    }
  }

  function loadTreeState() {
    allocated = new Set([treeData.shadowStart]);
    activeAsc = "";

    let parsed = null;
    const hash = window.location.hash || "";
    if (hash.startsWith("#tree=")) {
      try {
        const raw = decodeURIComponent(hash.slice(6));
        const [ascPart, idPart] = raw.split(":");
        parsed = {
          asc: ascPart || "",
          ids: idPart ? idPart.split(",").filter(Boolean) : []
        };
      } catch {
        parsed = null;
      }
    }

    if (!parsed) {
      try {
        const saved = localStorage.getItem(TREE_STORAGE_KEY);
        if (saved) parsed = JSON.parse(saved);
      } catch {
        parsed = null;
      }
    }

    if (parsed && Array.isArray(parsed.ids)) {
      if (parsed.asc && treeData.ascStarts[parsed.asc]) {
        activeAsc = parsed.asc;
        allocated.add(treeData.ascStarts[activeAsc]);
      }
      for (const id of parsed.ids) {
        if (nodes[id]) {
          allocated.add(id);
          if (nodes[id].asc && !activeAsc) {
            activeAsc = nodes[id].asc;
            allocated.add(treeData.ascStarts[activeAsc]);
          }
        }
      }
      pruneDisconnected();
    }
  }

  function aggregateStats() {
    const numSums = new Map(); // template -> { sum, sign }
    const otherLines = [];
    const seenOther = new Set();

    for (const id of allocated) {
      const n = nodes[id];
      if (!n || n.kind === 4 || n.kind === 5) continue;
      for (const rawLine of n.stats) {
        for (const line of rawLine.split("\n")) {
          const clean = line.trim();
          if (!clean) continue;
          const m = clean.match(/^([+-]?\d+(?:\.\d+)?)(%?)\s+(.+)$/);
          if (m && !clean.includes("•")) {
            const val = parseFloat(m[1]);
            const pct = m[2];
            const rest = m[3];
            const key = `${pct}|${rest}`;
            const cur = numSums.get(key) || { val: 0, pct, rest, hasPlus: m[1].startsWith("+") };
            cur.val = Math.round((cur.val + val) * 100) / 100;
            numSums.set(key, cur);
          } else if (!seenOther.has(clean)) {
            seenOther.add(clean);
            otherLines.push(clean);
          }
        }
      }
    }

    const result = [];
    for (const { val, pct, rest, hasPlus } of numSums.values()) {
      const prefix = hasPlus && val > 0 ? "+" : "";
      result.push(`${prefix}${val}${pct} ${rest}`);
    }
    return [...result, ...otherLines];
  }

  function updateSidebar() {
    let mainPts = 0;
    let ascPts = 0;
    const allocNotables = [];

    for (const id of allocated) {
      const n = nodes[id];
      if (!n || n.kind === 4 || n.kind === 5) continue;
      if (n.asc) ascPts += 1;
      else mainPts += 1;
      if (n.kind === 1 || n.kind === 2 || n.kind === 3) {
        allocNotables.push(n);
      }
    }

    ptsMainEl.textContent = `${mainPts} / 123`;
    ptsAscEl.textContent = `${ascPts} / 8`;
    ascLabelEl.textContent = activeAsc ? `Ascendancy (${activeAsc})` : "Ascendancy";

    allocNotables.sort((a, b) => (b.asc ? 1 : 0) - (a.asc ? 1 : 0) || a.name.localeCompare(b.name));
    notablesListEl.textContent = "";
    notablesEmptyEl.hidden = allocNotables.length > 0;
    for (const n of allocNotables) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tree-alloc-btn ${n.asc ? "asc-" + n.asc : ""}`.trim();
      const left = document.createElement("span");
      left.className = "tree-alloc-left";
      const iconUrl = getIconUrl(n.iconIdx);
      if (iconUrl) {
        const img = document.createElement("img");
        img.src = iconUrl;
        img.alt = "";
        img.className = "tree-alloc-icon";
        img.loading = "lazy";
        left.appendChild(img);
      }
      const label = document.createElement("span");
      label.textContent = n.name;
      left.appendChild(label);

      const badge = document.createElement("span");
      badge.style.fontSize = "0.7rem";
      badge.style.color = "var(--text-muted)";
      badge.textContent = n.asc || (n.kind === 2 ? "Keystone" : n.kind === 3 ? "Jewel" : "Notable");

      btn.appendChild(left);
      btn.appendChild(badge);
      btn.addEventListener("click", () => focusWorld(n.x, n.y, 0.2));
      li.appendChild(btn);
      notablesListEl.appendChild(li);
    }

    const stats = aggregateStats();
    statsListEl.textContent = "";
    statsEmptyEl.hidden = stats.length > 0;
    for (const line of stats.slice(0, 45)) {
      const li = document.createElement("li");
      li.textContent = line;
      statsListEl.appendChild(li);
    }
  }

  function recomputeHighlights() {
    highlightedIds.clear();
    matchIds = [];
    matchIndex = 0;

    const query = (searchInput.value || "").trim().toLowerCase();
    const preset = activePreset !== "none" ? PRESETS[activePreset] : null;

    for (const n of nodeList) {
      let match = false;
      if (query) {
        if (n.searchBlob.includes(query)) match = true;
      } else if (preset) {
        if (preset.names.has(n.name)) match = true;
        else if (n.kind === 1 || n.kind === 2 || n.asc) {
          if (preset.terms.some((t) => n.searchBlob.includes(t))) match = true;
        }
      }
      if (match) {
        highlightedIds.add(n.id);
        matchIds.push(n.id);
      }
    }

    // Prioritize notables & shadow-side matches first when stepping through results
    const sx = nodes[treeData.shadowStart].x;
    const sy = nodes[treeData.shadowStart].y;
    matchIds.sort((a, b) => {
      const na = nodes[a], nb = nodes[b];
      const prioA = (na.kind === 1 || na.kind === 2 ? 0 : 1);
      const prioB = (nb.kind === 1 || nb.kind === 2 ? 0 : 1);
      if (prioA !== prioB) return prioA - prioB;
      return Math.hypot(na.x - sx, na.y - sy) - Math.hypot(nb.x - sx, nb.y - sy);
    });

    if (query || preset) {
      matchCountEl.textContent = `${matchIds.length} nœud${matchIds.length > 1 ? "s" : ""}`;
      nextMatchBtn.hidden = matchIds.length === 0;
    } else {
      matchCountEl.textContent = "";
      nextMatchBtn.hidden = true;
    }
    requestDraw();
  }

  function focusWorld(wx, wy, targetScale) {
    cam.targetX = wx;
    cam.targetY = wy;
    cam.targetScale = Math.max(0.025, Math.min(0.45, targetScale));
    if (!animatingCam) {
      animatingCam = true;
      requestAnimationFrame(stepCamera);
    }
  }

  function stepCamera() {
    const ease = 0.22;
    cam.x += (cam.targetX - cam.x) * ease;
    cam.y += (cam.targetY - cam.y) * ease;
    cam.scale += (cam.targetScale - cam.scale) * ease;
    draw();
    if (
      Math.abs(cam.targetX - cam.x) > 4 ||
      Math.abs(cam.targetY - cam.y) > 4 ||
      Math.abs(cam.targetScale - cam.scale) > 0.0005
    ) {
      requestAnimationFrame(stepCamera);
    } else {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.scale = cam.targetScale;
      animatingCam = false;
      draw();
    }
  }

  function focusZone(zone) {
    document.querySelectorAll("#focus-shadow, #focus-assassin, #focus-infiltrator, #focus-all").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.id === `focus-${zone}`));
    });
    document.querySelectorAll("[data-tree-shortcut]").forEach((c) => {
      c.classList.toggle("is-active", c.dataset.treeShortcut === zone);
    });
    if (zone === "shadow") {
      const s = nodes[treeData.shadowStart];
      focusWorld(s.x + 1500, s.y - 1300, width < 640 ? 0.055 : 0.095);
    } else if (zone === "assassin") {
      focusWorld(13220, -10560, width < 640 ? 0.12 : 0.2);
    } else if (zone === "infiltrator") {
      focusWorld(11470, -8340, width < 640 ? 0.11 : 0.18);
    } else if (zone === "all") {
      const fitScale = Math.min(width / 29000, height / 26000) * 0.94;
      focusWorld(1200, -1200, fitScale);
    }
  }

  // Rendering
  let drawQueued = false;
  function requestDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => {
      drawQueued = false;
      draw();
    });
  }

  function drawArtworkEmblem(cx, cy, r, key, title, strokeRgba, glowRgba, labelColor, veilAlpha = 0.56) {
    const p = worldToScreen(cx, cy);
    const sr = r * cam.scale;
    if (p.x + sr < -40 || p.x - sr > width + 40 || p.y + sr < -40 || p.y - sr > height + 40) return;

    ctx.save();
    // Circular clipped custom artwork
    ctx.beginPath();
    ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();

    const img = emblemImages[key];
    if (img && img.naturalWidth > 0) {
      const scale = Math.max((sr * 2) / img.naturalWidth, (sr * 2) / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, p.x - dw / 2, p.y - dh / 2, dw, dh);
      // Dark atmospheric radial veil so passive lines & icons remain razor-sharp
      const grad = ctx.createRadialGradient(p.x, p.y, sr * 0.15, p.x, p.y, sr);
      grad.addColorStop(0, `rgba(9, 11, 18, ${veilAlpha * 0.65})`);
      grad.addColorStop(1, `rgba(9, 11, 18, ${Math.min(0.88, veilAlpha + 0.24)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - sr, p.y - sr, sr * 2, sr * 2);
    } else {
      ctx.fillStyle = glowRgba;
      ctx.fill();
    }
    ctx.restore();

    // Ornate double ring border
    ctx.beginPath();
    ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, Math.min(3.5, 22 * cam.scale));
    ctx.strokeStyle = strokeRgba;
    ctx.stroke();

    if (sr > 35) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr - Math.max(4, sr * 0.03), 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(212, 175, 90, 0.28)";
      ctx.stroke();
    }

    if (title && sr > 48) {
      const fontSize = Math.max(11, Math.min(20, sr * 0.11));
      ctx.font = `700 ${fontSize}px Cinzel, serif`;
      ctx.textAlign = "center";
      const labelY = p.y - sr + Math.max(20, sr * 0.14);
      ctx.fillStyle = "rgba(9, 11, 18, 0.72)";
      const tw = ctx.measureText(title).width + 18;
      ctx.beginPath();
      ctx.roundRect(p.x - tw / 2, labelY - fontSize * 0.85, tw, fontSize * 1.25, 999);
      ctx.fill();
      ctx.fillStyle = labelColor;
      ctx.fillText(title, p.x, labelY);
    }
    ctx.restore();
  }

  function draw() {
    if (!treeData) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Illustrated circular emblems behind Shadow Start, Infiltrator & Assassin wheels
    const emb = treeData.emblems || {};
    if (emb.Shadow) {
      drawArtworkEmblem(emb.Shadow.x, emb.Shadow.y, emb.Shadow.r, "Shadow", "SHADOW", "rgba(212, 175, 90, 0.55)", "rgba(212, 175, 90, 0.08)", "#f0d58c", 0.52);
    }
    const inf = emb.Infiltrator || { x: 11466.5, y: -8338.7, r: 1560 };
    drawArtworkEmblem(inf.x, inf.y, inf.r, "Infiltrator", "INFILTRATOR • S-TIER", "rgba(180, 108, 255, 0.65)", "rgba(180, 108, 255, 0.09)", "#d8b4fe", 0.48);

    const ass = emb.Assassin || { x: 13221.5, y: -10555.9, r: 1538 };
    drawArtworkEmblem(ass.x, ass.y, ass.r, "Assassin", "ASSASSIN", "rgba(52, 211, 153, 0.55)", "rgba(52, 211, 153, 0.08)", "#6ee7b7", 0.52);

    // Precompute preview set for fast edge highlight
    const previewSet = new Set(previewPath);
    if (previewPath.length) {
      for (const id of allocated) previewSet.add(id);
    }

    // Viewport bounds in world coords for culling
    const padWorld = 300 / cam.scale;
    const minWX = cam.x - width / (2 * cam.scale) - padWorld;
    const maxWX = cam.x + width / (2 * cam.scale) + padWorld;
    const minWY = cam.y - height / (2 * cam.scale) - padWorld;
    const maxWY = cam.y + height / (2 * cam.scale) + padWorld;

    // 1. Draw unallocated edges in one batch
    ctx.beginPath();
    ctx.strokeStyle = "rgba(130, 142, 175, 0.25)";
    ctx.lineWidth = Math.max(0.8, 16 * cam.scale);
    for (let i = 0; i < edges.length; i++) {
      const a = nodes[edges[i][0]];
      const b = nodes[edges[i][1]];
      if (
        (a.x < minWX && b.x < minWX) || (a.x > maxWX && b.x > maxWX) ||
        (a.y < minWY && b.y < minWY) || (a.y > maxWY && b.y > maxWY)
      ) continue;
      if (allocated.has(a.id) && allocated.has(b.id)) continue;
      const pa = worldToScreen(a.x, a.y);
      const pb = worldToScreen(b.x, b.y);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();

    // 2. Draw preview BFS path edges
    if (previewPath.length) {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "rgba(240, 213, 140, 0.85)";
      ctx.lineWidth = Math.max(1.8, 28 * cam.scale);
      for (let i = 0; i < edges.length; i++) {
        const idA = edges[i][0];
        const idB = edges[i][1];
        if (previewSet.has(idA) && previewSet.has(idB) && !(allocated.has(idA) && allocated.has(idB))) {
          const pa = worldToScreen(nodes[idA].x, nodes[idA].y);
          const pb = worldToScreen(nodes[idB].x, nodes[idB].y);
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Draw allocated edges
    ctx.beginPath();
    ctx.strokeStyle = "#f0d58c";
    ctx.lineWidth = Math.max(2, 32 * cam.scale);
    for (let i = 0; i < edges.length; i++) {
      const idA = edges[i][0];
      const idB = edges[i][1];
      if (!allocated.has(idA) || !allocated.has(idB)) continue;
      const pa = worldToScreen(nodes[idA].x, nodes[idA].y);
      const pb = worldToScreen(nodes[idB].x, nodes[idB].y);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();

    // 4. Draw nodes
    const showNotableLabels = cam.scale >= 0.135;
    for (let i = 0; i < nodeList.length; i++) {
      const n = nodeList[i];
      if (n.x < minWX || n.x > maxWX || n.y < minWY || n.y > maxWY) continue;
      const p = worldToScreen(n.x, n.y);
      const r = Math.max(2.2, nodeRadius(n.kind) * cam.scale);
      const isAlloc = allocated.has(n.id);
      const isMatch = highlightedIds.has(n.id);
      const isHovered = n.id === hoveredId;

      // Highlight halo for search / preset matches
      if (isMatch) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + Math.max(4, 55 * cam.scale), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.22)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#34d399";
        ctx.stroke();
      }

      // Draw shape
      ctx.beginPath();
      if (n.kind === 2 || n.kind === 3) {
        // Diamond for Keystone & Jewel Socket
        ctx.moveTo(p.x, p.y - r * 1.15);
        ctx.lineTo(p.x + r * 1.15, p.y);
        ctx.lineTo(p.x, p.y + r * 1.15);
        ctx.lineTo(p.x - r * 1.15, p.y);
        ctx.closePath();
      } else {
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      }

      if (isAlloc) {
        ctx.fillStyle = n.asc === "Assassin" ? "#34d399" : n.asc === "Infiltrator" ? "#b46cff" : "#e8ca7e";
      } else if (n.id === treeData.shadowStart) {
        ctx.fillStyle = "#34d399";
      } else if (n.kind === 4 || n.kind === 5) {
        ctx.fillStyle = n.asc === "Assassin" ? "#12382b" : n.asc === "Infiltrator" ? "#29183f" : "#1d2233";
      } else if (n.kind === 2) {
        ctx.fillStyle = "#241d12";
      } else if (n.kind === 3) {
        ctx.fillStyle = "#0e2b33";
      } else if (n.kind === 1) {
        ctx.fillStyle = "#191e2e";
      } else {
        ctx.fillStyle = "#141824";
      }
      ctx.fill();

      // Official GGG passive icon clipped cleanly inside the node when large enough
      const minIconR = (n.kind === 1 || n.kind === 2 || n.asc) ? 4 : 5.5;
      if (r >= minIconR && n.iconIdx >= 0 && n.kind !== 3) {
        const iconImg = getReadyIconImage(n.iconIdx);
        if (iconImg) {
          ctx.save();
          ctx.clip();
          ctx.globalAlpha = (isAlloc || isHovered || isMatch) ? 1.0 : 0.76;
          const ir = n.kind === 2 ? r * 1.15 : r;
          ctx.drawImage(iconImg, p.x - ir, p.y - ir, ir * 2, ir * 2);
          ctx.restore();
        }
      }

      // Re-stroke crisp node border on top of the icon
      ctx.beginPath();
      if (n.kind === 2 || n.kind === 3) {
        ctx.moveTo(p.x, p.y - r * 1.15);
        ctx.lineTo(p.x + r * 1.15, p.y);
        ctx.lineTo(p.x, p.y + r * 1.15);
        ctx.lineTo(p.x - r * 1.15, p.y);
        ctx.closePath();
      } else {
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      }
      ctx.lineWidth = isHovered ? 2.8 : (isAlloc ? Math.max(2, 20 * cam.scale) : (n.kind >= 1 ? Math.max(1.3, 16 * cam.scale) : Math.max(0.8, 9 * cam.scale)));
      if (isHovered) {
        ctx.strokeStyle = "#ffffff";
      } else if (isAlloc) {
        ctx.strokeStyle = "#ffffff";
      } else if (n.kind === 2) {
        ctx.strokeStyle = "#f0d58c";
      } else if (n.kind === 3) {
        ctx.strokeStyle = "#38bdf8";
      } else if (n.kind === 1) {
        ctx.strokeStyle = n.asc === "Assassin" ? "#34d399" : n.asc === "Infiltrator" ? "#b46cff" : "#c8a355";
      } else if (n.kind === 4 || n.kind === 5) {
        ctx.strokeStyle = "#f0d58c";
      } else {
        ctx.strokeStyle = "rgba(154, 164, 194, 0.52)";
      }
      ctx.stroke();

      // Labels on notables/keystones/starts when zoomed in
      if ((showNotableLabels && (n.kind === 1 || n.kind === 2 || n.kind === 4 || n.kind === 5)) || (isMatch && cam.scale >= 0.085)) {
        ctx.font = n.kind === 2 || n.kind === 4 ? "700 11px Cinzel, serif" : "600 10px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = isAlloc || isMatch ? "#fff" : "rgba(232, 228, 218, 0.85)";
        ctx.fillText(n.name, p.x, p.y + r + 13);
      }
    }

    ctx.restore();
  }

  // Hit-testing
  function findNodeAtScreen(sx, sy) {
    const w = screenToWorld(sx, sy);
    const maxHit = 22 / cam.scale;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < nodeList.length; i++) {
      const n = nodeList[i];
      const dx = n.x - w.x;
      const dy = n.y - w.y;
      const hitR = Math.max(nodeRadius(n.kind) * 1.45, maxHit);
      const dist = Math.hypot(dx, dy);
      if (dist <= hitR && dist < bestDist) {
        bestDist = dist;
        best = n;
      }
    }
    return best;
  }

  function updateTooltip(node, clientX, clientY) {
    if (!node) {
      tooltip.classList.remove("visible");
      tooltip.setAttribute("aria-hidden", "true");
      return;
    }

    ttName.textContent = node.name || "Passif";
    if (ttIcon) {
      const iconUrl = getIconUrl(node.iconIdx);
      if (iconUrl) {
        ttIcon.src = iconUrl;
        ttIcon.hidden = false;
      } else {
        ttIcon.hidden = true;
      }
    }
    const typeLabels = ["Passif mineur", "Notable", "Keystone", "Châsse de Joyau", "Départ de classe", "Départ d'Ascendancy"];
    ttType.textContent = node.asc ? `Ascendancy ${node.asc} • ${typeLabels[node.kind]}` : typeLabels[node.kind];

    ttStats.textContent = "";
    if (node.stats.length) {
      for (const st of node.stats) {
        const div = document.createElement("div");
        div.textContent = st;
        ttStats.appendChild(div);
      }
    } else {
      const div = document.createElement("div");
      div.style.color = "var(--text-muted)";
      div.textContent = node.kind === 3 ? "Emplacement de joyau sur l'arbre passif." : "Point de départ.";
      ttStats.appendChild(div);
    }

    if (node.kind === 4 || node.kind === 5) {
      ttFoot.textContent = "Point d'ancrage";
    } else if (allocated.has(node.id)) {
      ttFoot.textContent = "Alloué • Cliquer pour retirer";
    } else if (previewPath.length) {
      ttFoot.textContent = `+${previewPath.length} point${previewPath.length > 1 ? "s" : ""} • Cliquer pour allouer le chemin`;
    } else {
      ttFoot.textContent = "Cliquer pour allouer";
    }

    tooltip.classList.add("visible");
    tooltip.setAttribute("aria-hidden", "false");

    const pad = 12;
    const tw = tooltip.offsetWidth || 320;
    const th = tooltip.offsetHeight || 160;
    let left = clientX + 16;
    let top = clientY + 16;
    if (left + tw > window.innerWidth - pad) left = Math.max(pad, clientX - tw - 16);
    if (top + th > window.innerHeight - pad) top = Math.max(pad, clientY - th - 16);
    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  // Pointer & Wheel events
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    animatingCam = false;
    if (activePointers.size === 1) {
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      camStartX = cam.x;
      camStartY = cam.y;
      canvas.classList.add("is-dragging");
    } else if (activePointers.size === 2) {
      isDragging = false;
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    lastPointerClient = { x: e.clientX, y: e.clientY };
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist && dist > 10) {
        const factor = dist / lastPinchDist;
        cam.scale = Math.max(0.02, Math.min(0.45, cam.scale * factor));
        requestDraw();
      }
      lastPinchDist = dist;
      return;
    }

    if (isDragging) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 5) dragMoved = true;
      cam.x = camStartX - dx / cam.scale;
      cam.y = camStartY - dy / cam.scale;
      updateTooltip(null);
      requestDraw();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const hit = findNodeAtScreen(e.clientX - rect.left, e.clientY - rect.top);
    const newHoverId = hit ? hit.id : null;
    if (newHoverId !== hoveredId) {
      hoveredId = newHoverId;
      previewPath = hit && !allocated.has(hit.id) && hit.kind !== 4 && hit.kind !== 5 ? findShortestPath(hit.id) : [];
      canvas.classList.toggle("is-hovering", Boolean(hit));
      requestDraw();
    }
    updateTooltip(hit, e.clientX, e.clientY);
  });

  canvas.addEventListener("pointerup", (e) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = null;
    if (isDragging) {
      isDragging = false;
      canvas.classList.remove("is-dragging");
      if (!dragMoved) {
        const rect = canvas.getBoundingClientRect();
        const hit = findNodeAtScreen(e.clientX - rect.left, e.clientY - rect.top);
        if (hit) {
          toggleNode(hit.id);
          previewPath = [];
          updateTooltip(hit, e.clientX, e.clientY);
        }
      }
    }
  });

  canvas.addEventListener("pointerleave", () => {
    if (!isDragging) {
      hoveredId = null;
      previewPath = [];
      updateTooltip(null);
      requestDraw();
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    animatingCam = false;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const before = screenToWorld(sx, sy);
    const factor = e.deltaY < 0 ? 1.16 : 0.86;
    cam.scale = Math.max(0.02, Math.min(0.45, cam.scale * factor));
    const after = screenToWorld(sx, sy);
    cam.x += before.x - after.x;
    cam.y += before.y - after.y;
    requestDraw();
  }, { passive: false });

  // Controls Wiring
  document.getElementById("focus-shadow").addEventListener("click", () => focusZone("shadow"));
  document.getElementById("focus-assassin").addEventListener("click", () => focusZone("assassin"));
  document.getElementById("focus-infiltrator").addEventListener("click", () => focusZone("infiltrator"));
  document.getElementById("focus-all").addEventListener("click", () => focusZone("all"));

  document.getElementById("zoom-in").addEventListener("click", () => focusWorld(cam.x, cam.y, cam.scale * 1.35));
  document.getElementById("zoom-out").addEventListener("click", () => focusWorld(cam.x, cam.y, cam.scale * 0.74));
  document.getElementById("zoom-reset").addEventListener("click", () => focusZone("shadow"));

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePreset = btn.dataset.preset;
      searchInput.value = "";
      document.querySelectorAll(".preset-btn").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      recomputeHighlights();
      if (matchIds.length) {
        const first = nodes[matchIds[0]];
        focusWorld(first.x, first.y, Math.max(cam.scale, 0.13));
      }
    });
  });

  searchInput.addEventListener("input", () => {
    if (searchInput.value.trim()) {
      activePreset = "none";
      document.querySelectorAll(".preset-btn").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.preset === "none"));
      });
    }
    recomputeHighlights();
  });

  nextMatchBtn.addEventListener("click", () => {
    if (!matchIds.length) return;
    const id = matchIds[matchIndex % matchIds.length];
    matchIndex = (matchIndex + 1) % matchIds.length;
    const n = nodes[id];
    focusWorld(n.x, n.y, Math.max(cam.scale, 0.16));
  });

  shareBtn.addEventListener("click", async () => {
    const ids = Array.from(allocated).filter((id) => {
      const n = nodes[id];
      return n && n.kind !== 4 && n.kind !== 5;
    });
    const hash = `#tree=${encodeURIComponent(`${activeAsc}:${ids.join(",")}`)}`;
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, "", hash);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showLocalToast("Lien de l'arbre copié dans le presse-papiers !");
    } catch {
      showLocalToast("Lien mis à jour dans la barre d'adresse.");
    }
  });

  resetBtn.addEventListener("click", () => {
    allocated = new Set([treeData.shadowStart]);
    activeAsc = "";
    previewPath = [];
    saveTreeState();
    if (window.location.hash.startsWith("#tree=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    updateSidebar();
    requestDraw();
    showLocalToast("Arbre passif réinitialisé.");
  });

  // Illustrated visual shortcut cards above toolbar
  document.querySelectorAll("[data-tree-shortcut]").forEach((card) => {
    card.addEventListener("click", () => {
      const zone = card.dataset.focus;
      const preset = card.dataset.preset;
      document.querySelectorAll("[data-tree-shortcut]").forEach((c) => {
        c.classList.toggle("is-active", c === card);
      });
      if (preset) {
        activePreset = preset;
        searchInput.value = "";
        document.querySelectorAll(".preset-btn").forEach((b) => {
          b.setAttribute("aria-pressed", String(b.dataset.preset === preset));
        });
        recomputeHighlights();
      }
      if (zone) {
        focusZone(zone);
      } else if (preset && matchIds.length) {
        const first = nodes[matchIds[0]];
        focusWorld(first.x, first.y, Math.max(cam.scale, 0.13));
      }
    });
  });

  window.addEventListener("resize", resize);

  // Boot: fetch compact GGG 1.0.0 skilltree-data.json
  async function init() {
    resize();
    try {
      const res = await fetch("./skilltree-data.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      treeData = await res.json();

      nodes = {};
      nodeList = [];
      adj = new Map();

      for (const [id, tuple] of Object.entries(treeData.nodes)) {
        const [x, y, kind, asc, name, stats, iconIdx = -1] = tuple;
        const obj = {
          id,
          x,
          y,
          kind,
          asc,
          name,
          stats,
          iconIdx,
          searchBlob: `${name} ${asc} ${stats.join(" ")}`.toLowerCase()
        };
        nodes[id] = obj;
        nodeList.push(obj);
        adj.set(id, new Set());
      }

      edges = treeData.edges;
      for (let i = 0; i < edges.length; i++) {
        const [a, b] = edges[i];
        if (adj.has(a) && adj.has(b)) {
          adj.get(a).add(b);
          adj.get(b).add(a);
        }
      }

      loadTreeState();
      updateSidebar();
      if (loadingEl) loadingEl.hidden = true;

      // Center cleanly on Shadow Start zone on first load
      const s = nodes[treeData.shadowStart];
      cam.x = cam.targetX = s.x + 1500;
      cam.y = cam.targetY = s.y - 1300;
      cam.scale = cam.targetScale = width < 640 ? 0.055 : 0.095;

      // Support deep-links: ?preset=traps|impale|poison|stealth and ?focus=infiltrator|assassin|all
      const params = new URLSearchParams(window.location.search);
      const qPreset = params.get("preset");
      if (qPreset && PRESETS[qPreset]) {
        activePreset = qPreset;
        document.querySelectorAll(".preset-btn").forEach((b) => {
          b.setAttribute("aria-pressed", String(b.dataset.preset === qPreset));
        });
        recomputeHighlights();
      }
      const qFocus = params.get("focus");
      if (qFocus && ["shadow", "infiltrator", "assassin", "all"].includes(qFocus)) {
        focusZone(qFocus);
      } else if (qPreset && matchIds.length) {
        const first = nodes[matchIds[0]];
        focusWorld(first.x, first.y, Math.max(cam.scale, 0.13));
      } else {
        draw();
      }
    } catch (err) {
      if (loadingEl) {
        loadingEl.textContent = `Erreur de chargement de l'arbre : ${err.message}`;
      }
    }
  }

  init();
})();
