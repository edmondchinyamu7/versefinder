/* VerseFinder 3.0 — reader comfort and advanced passage study tools. */
(() => {
  const $ = selector => document.querySelector(selector);
  const reader = $("#view-reader");
  if (!reader) return;
  const toolbar = reader.querySelector(".reader-toolbar");
  const page = reader.querySelector(".reader-page");
  if (!toolbar || !page) return;

  if (!toolbar.querySelector(".reader-comfort")) {
    toolbar.insertAdjacentHTML("beforeend", `<div class="reader-comfort" aria-label="Reading comfort controls"><div class="reader-comfort-group"><strong>Text size</strong><button type="button" id="readerTextSmaller" aria-label="Decrease text size">A−</button><button type="button" id="readerTextLarger" aria-label="Increase text size">A+</button><button type="button" id="readerTextReset">Reset</button></div><div class="reader-comfort-group"><strong>Spacing</strong><button type="button" class="reader-spacing-btn" data-line-height="1.6">Compact</button><button type="button" class="reader-spacing-btn" data-line-height="1.85">Balanced</button><button type="button" class="reader-spacing-btn" data-line-height="2.15">Relaxed</button></div><button type="button" id="readerFocusToggle" class="action-button reader-focus-btn" aria-pressed="false">Focus mode</button></div>`);
  }
  page.insertAdjacentHTML("afterend", `
    <section class="passage-study" id="passageStudy" aria-labelledby="passageStudyTitle">
      <div class="passage-study-heading"><div><div class="eyebrow">PAUSE · NOTICE · RESPOND</div><h2 id="passageStudyTitle">Study this passage</h2></div><span class="study-mark">✧</span></div>
      <p class="study-intro">Select any verse above to explore context, cross-references, side-by-side comparison, highlights and personal notes.</p>
      <div class="passage-trail" id="passageTrail" hidden></div>
      <div class="selected-passage" id="selectedPassage" aria-live="polite">Choose a verse in the reader to begin.</div>
      <div class="passage-actions" id="passageActions" hidden></div>
      <div class="study-meta-controls" id="studyMetaControls" hidden>
        <div class="study-highlight-colors" role="group" aria-label="Highlight colour">
          <span>Highlight style</span>
          <button type="button" class="color-swatch swatch-gold" data-highlight-color="gold" aria-label="Gold highlight">Gold</button>
          <button type="button" class="color-swatch swatch-sage" data-highlight-color="sage" aria-label="Sage highlight">Sage</button>
          <button type="button" class="color-swatch swatch-lavender" data-highlight-color="lavender" aria-label="Lavender highlight">Lavender</button>
        </div>
        <label class="study-tag-label">Study tag
          <select id="passageTag" aria-label="Assign a study tag">
            <option value="">No tag</option>
            <option value="Promise">Promise</option>
            <option value="Prayer">Prayer</option>
            <option value="Command">Command</option>
            <option value="Wisdom">Wisdom</option>
            <option value="Gratitude">Gratitude</option>
            <option value="Question">Question</option>
          </select>
        </label>
      </div>
      <div class="passage-explore" id="passageExplore" hidden>
        <div class="passage-context" id="passageContext"></div>
        <div class="passage-crossrefs" id="passageCrossRefs"></div>
      </div>
      <div class="passage-compare" id="passageCompare" hidden>
        <div class="passage-compare-head">
          <div><span class="eyebrow">VERSE COMPARISON</span><h3>Compare side by side</h3></div>
        </div>
        <form class="compare-form" id="compareForm">
          <input id="compareInput" type="search" placeholder="Compare with e.g. Romans 8:28, Psalm 23:1…" aria-label="Enter a Bible reference to compare">
          <button class="action-button" type="submit">Compare →</button>
        </form>
        <div class="compare-quick" id="compareQuick"></div>
        <div class="compare-grid" id="compareGrid"></div>
      </div>
      <div class="study-prompts" id="studyPrompts" hidden>
        <article><span>01 · OBSERVE</span><h3>What stands out?</h3><p>Read the selected verse slowly. Which word, phrase, or idea catches your attention?</p></article>
        <article><span>02 · UNDERSTAND</span><h3>What does it mean?</h3><p>Consider the surrounding chapter and related passages above. What would you like to understand better?</p></article>
        <article><span>03 · APPLY</span><h3>How can you respond?</h3><p>Is there a belief, attitude, or practical action you can carry into today?</p></article>
      </div>
      <label class="passage-note-label" for="passageNote">My study notes</label>
      <textarea id="passageNote" rows="4" maxlength="10000" placeholder="Write what you noticed, questions you have, or how you want to respond…" disabled></textarea>
      <div class="passage-note-footer"><span id="passageNoteStatus" role="status" aria-live="polite">Select a verse to add a note.</span><span id="passageNoteCount" class="passage-note-count">0 / 10,000</span><button class="primary-button" id="savePassageNote" type="button" disabled>Save note</button></div>
      <p class="study-disclaimer">These are personal reflection prompts, not a substitute for reading the full chapter or consulting trusted Bible study resources.</p>
    </section>`);

  const CROSS_REFERENCES = {
    "Genesis 1:1": ["John 1:1", "Psalm 33:6", "Hebrews 11:3", "Colossians 1:16"],
    "Psalms 23:1": ["John 10:11", "Isaiah 40:11", "Philippians 4:19", "Psalms 84:11"],
    "Psalms 46:1": ["Isaiah 41:10", "Nahum 1:7", "Proverbs 18:10", "Hebrews 13:6"],
    "Psalms 119:105": ["Proverbs 6:23", "2 Timothy 3:16", "John 8:12", "Psalms 19:8"],
    "Proverbs 3:5": ["Proverbs 3:6", "Jeremiah 17:7", "Psalms 37:5", "Isaiah 26:3"],
    "Proverbs 3:6": ["Proverbs 3:5", "Psalms 32:8", "James 1:5", "Isaiah 30:21"],
    "Isaiah 40:31": ["Isaiah 41:10", "Philippians 4:13", "2 Corinthians 12:9", "Psalms 27:14"],
    "Isaiah 41:10": ["Joshua 1:9", "Deuteronomy 31:6", "Psalms 46:1", "Romans 8:31"],
    "Jeremiah 29:11": ["Romans 8:28", "Proverbs 19:21", "Psalms 138:8", "Ephesians 2:10"],
    "Matthew 5:9": ["Romans 12:18", "James 3:18", "Hebrews 12:14", "Colossians 3:15"],
    "Matthew 11:28": ["Psalms 55:22", "1 Peter 5:7", "John 14:27", "Isaiah 26:3"],
    "Matthew 28:19": ["Mark 16:15", "Acts 1:8", "Romans 10:14", "Isaiah 6:8"],
    "John 1:1": ["Genesis 1:1", "John 1:14", "Colossians 1:17", "1 John 1:1"],
    "John 3:16": ["Romans 5:8", "1 John 4:9", "Ephesians 2:8", "John 10:10"],
    "John 10:10": ["John 3:16", "Psalms 23:1", "John 14:6", "Romans 6:23"],
    "John 14:6": ["Acts 4:12", "1 Timothy 2:5", "John 11:25", "John 10:9"],
    "John 14:27": ["Philippians 4:7", "Isaiah 26:3", "John 16:33", "Colossians 3:15"],
    "Romans 5:8": ["John 3:16", "1 John 4:10", "Ephesians 2:4", "Romans 8:39"],
    "Romans 8:28": ["Jeremiah 29:11", "Genesis 50:20", "Romans 8:38", "Proverbs 3:5"],
    "Romans 12:2": ["Ephesians 4:23", "Colossians 3:2", "Philippians 4:8", "Psalms 1:2"],
    "Romans 12:12": ["Philippians 4:6", "1 Thessalonians 5:16", "Colossians 4:2", "James 1:2"],
    "1 Corinthians 13:4": ["Colossians 3:14", "1 Peter 4:8", "John 13:34", "Ephesians 4:32"],
    "2 Corinthians 5:17": ["Galatians 2:20", "Ephesians 4:24", "Ezekiel 36:26", "Romans 6:4"],
    "Galatians 5:22": ["John 15:5", "Colossians 3:12", "Ephesians 5:9", "1 Corinthians 13:4"],
    "Ephesians 2:8": ["Romans 3:24", "Titus 3:5", "John 3:16", "Romans 5:1"],
    "Philippians 4:6": ["1 Peter 5:7", "Matthew 6:25", "Philippians 4:7", "Psalms 55:22"],
    "Philippians 4:7": ["John 14:27", "Isaiah 26:3", "Colossians 3:15", "Philippians 4:6"],
    "Philippians 4:13": ["2 Corinthians 12:9", "Isaiah 40:31", "Ephesians 6:10", "John 15:5"],
    "Hebrews 11:1": ["2 Corinthians 5:7", "Romans 8:24", "Hebrews 11:6", "Genesis 15:6"],
    "James 1:5": ["Proverbs 2:6", "Proverbs 3:5", "Jeremiah 33:3", "Colossians 2:3"],
    "1 Peter 5:7": ["Psalms 55:22", "Matthew 6:25", "Philippians 4:6", "Matthew 11:28"],
    "1 John 4:18": ["2 Timothy 1:7", "Isaiah 41:10", "Romans 8:15", "1 John 4:9"],
    "Revelation 21:4": ["Isaiah 25:8", "1 Corinthians 15:54", "Revelation 7:17", "John 14:2"]
  };

  const noteStore = () => { try { const value = JSON.parse(localStorage.getItem("vf_notes") || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; } catch { return {}; } };
  const favStore = () => { try { const value = JSON.parse(localStorage.getItem("vf_favorites") || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
  const safe = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));

  let selected = null;
  let comparedRef = "";
  let comparedText = "";
  const refTrail = [];
  let pendingOpenRef = null;

  let fontSize = Number(localStorage.getItem("vf_reader_font_size")) || 19;
  let lineHeight = Number(localStorage.getItem("vf_reader_line_height")) || 1.85;
  let focusMode = localStorage.getItem("vf_reader_focus") === "true";
  const applySize = () => {
    fontSize = Math.max(16, Math.min(28, fontSize));
    page.style.setProperty("--reader-font-size", fontSize + "px");
    try { localStorage.setItem("vf_reader_font_size", String(fontSize)); } catch {}
    $("#readerTextSmaller").disabled = fontSize <= 16;
    $("#readerTextLarger").disabled = fontSize >= 28;
  };
  const applySpacing = () => {
    lineHeight = [1.6, 1.85, 2.15].includes(lineHeight) ? lineHeight : 1.85;
    page.style.setProperty("--reader-line-height", String(lineHeight));
    try { localStorage.setItem("vf_reader_line_height", String(lineHeight)); } catch {}
    toolbar.querySelectorAll(".reader-spacing-btn").forEach(btn => {
      const active = Number(btn.dataset.lineHeight) === lineHeight;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };
  const applyFocusMode = () => {
    document.body.classList.toggle("reader-focus-mode", focusMode);
    const focusBtn = $("#readerFocusToggle");
    if (focusBtn) {
      focusBtn.classList.toggle("active", focusMode);
      focusBtn.setAttribute("aria-pressed", String(focusMode));
      focusBtn.textContent = focusMode ? "Exit focus" : "Focus mode";
    }
    try { localStorage.setItem("vf_reader_focus", String(focusMode)); } catch {}
  };
  $("#readerTextSmaller").addEventListener("click", () => { fontSize -= 1; applySize(); });
  $("#readerTextLarger").addEventListener("click", () => { fontSize += 1; applySize(); });
  $("#readerTextReset").addEventListener("click", () => { fontSize = 19; lineHeight = 1.85; applySize(); applySpacing(); });
  toolbar.querySelectorAll(".reader-spacing-btn").forEach(btn => {
    btn.addEventListener("click", () => { lineHeight = Number(btn.dataset.lineHeight); applySpacing(); });
  });
  $("#readerFocusToggle")?.addEventListener("click", () => { focusMode = !focusMode; applyFocusMode(); });
  applySize();
  applySpacing();
  applyFocusMode();

  function renderTrail() {
    const trail = $("#passageTrail");
    if (!trail) return;
    if (!refTrail.length) {
      trail.hidden = true;
      trail.innerHTML = "";
      return;
    }
    const previous = refTrail[refTrail.length - 1];
    trail.hidden = false;
    trail.innerHTML = `<button type="button" class="action-button" id="passageTrailBack">← Back to ${safe(previous)}</button><span>${refTrail.length} step${refTrail.length === 1 ? "" : "s"} in cross-reference trail</span>`;
  }

  function findRelatedPassages(reference, text) {
    const canonical = reference.replace(/^Psalm\s+/, "Psalms ");
    const direct = CROSS_REFERENCES[reference] || CROSS_REFERENCES[canonical] || [];
    const results = [...direct];
    if (typeof verses !== "undefined" && Array.isArray(verses)) {
      const currentEntry = verses.find(item => item.ref === reference || item.ref === canonical);
      const currentTopics = currentEntry?.topics || [];
      if (currentTopics.length) {
        verses.forEach(item => {
          if (item.ref !== reference && item.ref !== canonical && item.topics?.some(t => currentTopics.includes(t)) && !results.includes(item.ref)) {
            results.push(item.ref);
          }
        });
      }
      if (!results.length && text) {
        const keywords = text.toLowerCase().split(/[^a-z]+/).filter(word => word.length >= 5);
        verses.forEach(item => {
          if (item.ref !== reference && keywords.some(kw => item.text.toLowerCase().includes(kw)) && !results.includes(item.ref)) {
            results.push(item.ref);
          }
        });
      }
    }
    return results.slice(0, 6);
  }

  async function lookupVerseText(reference) {
    const cleanRef = String(reference || "").trim();
    if (!cleanRef) return null;
    const expanded = typeof window.vfNormalizeReference === "function" ? (window.vfNormalizeReference(cleanRef) || cleanRef) : cleanRef;
    const match = expanded.match(/^(.+?)\s+(\d+):(\d+)/);
    if (match && typeof window.fetchKjvBook === "function" && typeof BIBLE_BOOKS !== "undefined") {
      const book = BIBLE_BOOKS.find(item => item.toLowerCase() === match[1].trim().toLowerCase());
      if (book) {
        try {
          const rows = await window.fetchKjvBook(book);
          const targetRef = `${book} ${Number(match[2])}:${Number(match[3])}`;
          const row = rows.find(item => item.ref.toLowerCase() === targetRef.toLowerCase());
          if (row) return { ref: row.ref, text: row.text };
        } catch {}
      }
    }
    if (typeof verses !== "undefined") {
      const local = verses.find(item => item.ref.toLowerCase() === expanded.toLowerCase());
      if (local) return { ref: local.ref, text: local.text };
    }
    const response = await fetch(`https://bible-api.com/${encodeURIComponent(expanded)}?translation=kjv`);
    if (!response.ok) throw new Error("Passage not found");
    const data = await response.json();
    const textValue = (data.verses || []).map(v => v.text.trim()).join(" ").trim() || data.text?.trim();
    if (!textValue) throw new Error("No verse text returned");
    return { ref: data.reference || expanded, text: textValue.replace(/\s+/g, " ") };
  }

  function renderContextAndCrossRefs(reference, text) {
    const explore = $("#passageExplore"), contextBox = $("#passageContext"), crossBox = $("#passageCrossRefs");
    if (!explore || !contextBox || !crossBox) return;
    explore.hidden = false;

    const chapterVerses = typeof window.vfGetReaderVerses === "function" ? window.vfGetReaderVerses() : [];
    const currentNum = Number((reference.match(/:(\d+)/) || [])[1]);
    const idx = chapterVerses.findIndex(v => Number((v.ref.match(/:(\d+)/) || [])[1]) === currentNum);
    const prevVerse = idx > 0 ? chapterVerses[idx - 1] : null;
    const nextVerse = idx >= 0 && idx < chapterVerses.length - 1 ? chapterVerses[idx + 1] : null;

    if (prevVerse || nextVerse) {
      contextBox.innerHTML = `<span class="eyebrow">SURROUNDING CONTEXT</span><div class="context-rows">${prevVerse ? `<button type="button" class="context-verse-btn" data-select-verse-num="${Number((prevVerse.ref.match(/:(\d+)/) || [])[1])}"><strong>Before · ${safe(prevVerse.ref)}</strong><span>${safe(prevVerse.text)}</span></button>` : ""}${nextVerse ? `<button type="button" class="context-verse-btn" data-select-verse-num="${Number((nextVerse.ref.match(/:(\d+)/) || [])[1])}"><strong>After · ${safe(nextVerse.ref)}</strong><span>${safe(nextVerse.text)}</span></button>` : ""}</div>`;
    } else {
      contextBox.innerHTML = "";
    }

    const related = findRelatedPassages(reference, text);
    crossBox.innerHTML = related.length
      ? `<span class="eyebrow">RELATED PASSAGES & CROSS-REFERENCES</span><div class="crossref-list">${related.map(ref => `<div class="crossref-chip"><button type="button" class="crossref-open" data-crossref-open="${safe(ref)}">${safe(ref)}</button><button type="button" class="crossref-compare" data-compare-ref="${safe(ref)}" aria-label="Compare ${safe(ref)} side by side">Compare</button></div>`).join("")}</div>`
      : `<span class="eyebrow">RELATED PASSAGES</span><p class="results-meta">Use side-by-side comparison below to explore any verse alongside ${safe(reference)}.</p>`;

    const quick = $("#compareQuick");
    if (quick) {
      const saved = favStore().filter(ref => ref !== reference).slice(0, 3);
      const suggestions = [...new Set([...related.slice(0, 3), ...saved])].slice(0, 4);
      quick.innerHTML = suggestions.length
        ? `<span class="compare-quick-label">Quick compare:</span>${suggestions.map(ref => `<button type="button" class="chip" data-compare-ref="${safe(ref)}">${safe(ref)}</button>`).join("")}`
        : "";
    }
  }

  function renderComparison() {
    const grid = $("#compareGrid");
    if (!grid || !selected) return;
    if (!comparedRef || !comparedText) {
      grid.innerHTML = `<p class="results-meta">Enter a reference above or tap <strong>Compare</strong> on any related passage to place two verses side by side.</p>`;
      return;
    }
    grid.innerHTML = `
      <article class="compare-card">
        <span class="eyebrow">SELECTED PASSAGE</span>
        <strong>${safe(selected.reference)} · KJV</strong>
        <p>${safe(selected.text)}</p>
      </article>
      <article class="compare-card compare-card-b">
        <span class="eyebrow">COMPARED PASSAGE</span>
        <strong>${safe(comparedRef)} · KJV</strong>
        <p>${safe(comparedText)}</p>
        <div class="compare-card-actions">
          <button type="button" class="action-button" data-crossref-open="${safe(comparedRef)}">Open in Bible →</button>
          <button type="button" class="action-button" id="compareSwapButton">Swap ↔</button>
        </div>
      </article>`;
  }

  async function compareWith(targetRef) {
    if (!selected) return;
    const grid = $("#compareGrid");
    if (grid) grid.innerHTML = `<p class="results-meta">Loading ${safe(targetRef)} for comparison…</p>`;
    try {
      const found = await lookupVerseText(targetRef);
      comparedRef = found.ref;
      comparedText = found.text;
      if ($("#compareInput")) $("#compareInput").value = comparedRef;
      renderComparison();
    } catch {
      if (grid) grid.innerHTML = `<p class="results-meta">Could not load "${safe(targetRef)}". Check the book, chapter and verse (for example, John 3:16).</p>`;
    }
  }

  function updateHighlightSwatches(notes, reference) {
    const entry = notes[reference] || {};
    const activeColor = entry.highlighted ? (entry.color || "gold") : "";
    reader.querySelectorAll("[data-highlight-color]").forEach(btn => {
      const active = activeColor === btn.dataset.highlightColor;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function selectVerse(paragraph) {
    const number = paragraph.querySelector("sup")?.textContent?.trim();
    const heading = $("#readerHeading")?.textContent?.trim();
    if (!number || !heading) return;
    const clone = paragraph.cloneNode(true);
    clone.querySelectorAll("button").forEach(button => button.remove());
    const text = clone.textContent.replace(number, "").trim();
    const reference = heading + ":" + number;
    selected = { reference, text };
    // Selecting a verse only opens the study panel. It is saved when the
    // user explicitly chooses “Save verse” through the existing favorites action.
    if (typeof verses !== "undefined" && !verses.some(item => item.ref === reference)) verses.push({ ref: reference, text, topics: ["Bible reader"] });
    reader.querySelectorAll(".reader-verse.study-selected").forEach(item => item.classList.remove("study-selected"));
    paragraph.classList.add("study-selected");
    const notes = noteStore();
    const saved = favStore().includes(reference);
    $("#selectedPassage").innerHTML = '<strong>' + safe(reference) + ' · KJV</strong><p>' + safe(text) + '</p>';
    $("#passageActions").hidden = false;
    $("#passageActions").innerHTML = `
      <button type="button" class="action-button ${saved ? "saved" : ""}" data-fav="${safe(reference)}">${saved ? "♥ Saved" : "♡ Save verse"}</button>
      <button type="button" class="action-button" data-collection-verse="${safe(reference)}">＋ Collection</button>
      <button type="button" class="action-button" data-copy="${safe(reference)}">Copy verse</button>
      <button type="button" class="action-button" data-share="${safe(reference)}">Share verse</button>
      <button type="button" class="action-button" id="togglePassageHighlight">${notes[reference]?.highlighted ? "★ Highlighted" : "☆ Highlight verse"}</button>`;
    $("#studyMetaControls").hidden = false;
    updateHighlightSwatches(notes, reference);
    if ($("#passageTag")) $("#passageTag").value = notes[reference]?.tag || "";
    $("#passageCompare").hidden = false;
    renderContextAndCrossRefs(reference, text);
    renderComparison();
    renderTrail();
    $("#studyPrompts").hidden = false;
    $("#passageNote").disabled = false;
    $("#passageNote").value = notes[reference]?.note || "";
    $("#passageNoteStatus").textContent = notes[reference]?.note ? "Saved on this device · ready to edit." : "Auto-saves on this device as you type.";
    $("#passageNoteCount").textContent = $("#passageNote").value.length.toLocaleString() + " / 10,000";
    $("#savePassageNote").disabled = false;
    $("#passageStudyTitle").textContent = "Study " + reference;
    $("#selectedPassage").classList.toggle("passage-is-highlighted", !!notes[reference]?.highlighted);
  }

  const makeVersesKeyboardAccessible = () => reader.querySelectorAll(".reader-verse").forEach(paragraph => {
    paragraph.tabIndex = 0;
    paragraph.setAttribute("role", "group");
    paragraph.setAttribute("aria-keyshortcuts", "Enter Space");
    const number = paragraph.querySelector("sup")?.textContent?.trim();
    paragraph.setAttribute("aria-label", "Select verse " + ($("#readerHeading")?.textContent || "") + ":" + number);
  });
  const readerVerses = $("#readerVerses");
  if (readerVerses) {
    new MutationObserver(() => {
      makeVersesKeyboardAccessible();
      if (pendingOpenRef) {
        const match = pendingOpenRef.match(/:(\d+)/);
        const target = match ? $("#reader-verse-" + Number(match[1])) : null;
        if (target) {
          pendingOpenRef = null;
          selectVerse(target);
        }
      }
    }).observe(readerVerses, { childList: true });
    makeVersesKeyboardAccessible();
    readerVerses.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && event.target.matches(".reader-verse")) {
        event.preventDefault();
        selectVerse(event.target);
      }
    });
    readerVerses.addEventListener("click", event => {
      const paragraph = event.target.closest(".reader-verse");
      if (!paragraph || event.target.closest("button")) return;
      selectVerse(paragraph);
    });
  }

  function saveCurrentNote(showConfirmation = false) {
    if (!selected) return false;
    const notes = noteStore();
    const note = $("#passageNote").value;
    const tag = $("#passageTag")?.value || "";
    const previous = notes[selected.reference] || {};
    notes[selected.reference] = { ...previous, note, tag, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem("vf_notes", JSON.stringify(notes));
      $("#passageNoteStatus").textContent = note.trim()
        ? (showConfirmation ? "Note saved on this device." : "All changes saved on this device.")
        : "Note cleared on this device.";
      if (typeof window.vfRefreshReaderHighlights === "function") window.vfRefreshReaderHighlights();
      if (typeof window.vfRenderNotebook === "function") window.vfRenderNotebook();
      return true;
    } catch {
      $("#passageNoteStatus").textContent = "Could not save. Your device storage may be full.";
      return false;
    }
  }
  $("#passageNote").addEventListener("input", () => {
    $("#passageNoteCount").textContent = $("#passageNote").value.length.toLocaleString() + " / 10,000";
    saveCurrentNote();
  });
  $("#savePassageNote").addEventListener("click", () => saveCurrentNote(true));
  $("#passageTag")?.addEventListener("change", () => {
    if (!selected) return;
    const notes = noteStore();
    const previous = notes[selected.reference] || {};
    notes[selected.reference] = { ...previous, tag: $("#passageTag").value, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem("vf_notes", JSON.stringify(notes));
      $("#passageNoteStatus").textContent = $("#passageTag").value ? `Tag "${$("#passageTag").value}" saved.` : "Study tag cleared.";
      if (typeof window.vfRenderNotebook === "function") window.vfRenderNotebook();
    } catch {}
  });
  $("#compareForm")?.addEventListener("submit", event => {
    event.preventDefault();
    const value = $("#compareInput")?.value.trim();
    if (value) compareWith(value);
  });

  document.addEventListener("click", async event => {
    const toggle = event.target.closest("#togglePassageHighlight");
    if (toggle && selected) {
      const notes = noteStore();
      const previous = notes[selected.reference] || {};
      previous.highlighted = !previous.highlighted;
      if (previous.highlighted && !previous.color) previous.color = "gold";
      previous.updatedAt = new Date().toISOString();
      notes[selected.reference] = previous;
      try {
        localStorage.setItem("vf_notes", JSON.stringify(notes));
        toggle.textContent = previous.highlighted ? "★ Highlighted" : "☆ Highlight verse";
        $("#selectedPassage").classList.toggle("passage-is-highlighted", previous.highlighted);
        updateHighlightSwatches(notes, selected.reference);
        $("#passageNoteStatus").textContent = previous.highlighted ? "Verse highlighted on this device." : "Highlight removed.";
        if (typeof window.vfRefreshReaderHighlights === "function") window.vfRefreshReaderHighlights();
        if (typeof window.vfRenderNotebook === "function") window.vfRenderNotebook();
      } catch {
        $("#passageNoteStatus").textContent = "Could not save this highlight. Check your browser storage.";
      }
      return;
    }

    const swatch = event.target.closest("[data-highlight-color]");
    if (swatch && selected) {
      const color = swatch.dataset.highlightColor;
      const notes = noteStore();
      const previous = notes[selected.reference] || {};
      previous.highlighted = true;
      previous.color = color;
      previous.updatedAt = new Date().toISOString();
      notes[selected.reference] = previous;
      try {
        localStorage.setItem("vf_notes", JSON.stringify(notes));
        const hlBtn = $("#togglePassageHighlight");
        if (hlBtn) hlBtn.textContent = "★ Highlighted";
        $("#selectedPassage").classList.add("passage-is-highlighted");
        updateHighlightSwatches(notes, selected.reference);
        $("#passageNoteStatus").textContent = `Highlighted with ${color} style.`;
        if (typeof window.vfRefreshReaderHighlights === "function") window.vfRefreshReaderHighlights();
        if (typeof window.vfRenderNotebook === "function") window.vfRenderNotebook();
      } catch {}
      return;
    }

    const selectContext = event.target.closest("[data-select-verse-num]");
    if (selectContext) {
      const target = $("#reader-verse-" + Number(selectContext.dataset.selectVerseNum));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        selectVerse(target);
      }
      return;
    }

    const compareBtn = event.target.closest("[data-compare-ref]");
    if (compareBtn) {
      await compareWith(compareBtn.dataset.compareRef);
      return;
    }

    const swapBtn = event.target.closest("#compareSwapButton");
    if (swapBtn && comparedRef && selected) {
      const targetRef = comparedRef;
      const previousRef = selected.reference;
      refTrail.push(previousRef);
      pendingOpenRef = targetRef;
      if (typeof window.vfOpenReference === "function") {
        await window.vfOpenReference(targetRef);
        await compareWith(previousRef);
      }
      return;
    }

    const crossOpen = event.target.closest("[data-crossref-open]");
    if (crossOpen) {
      const targetRef = crossOpen.dataset.crossrefOpen;
      if (selected && selected.reference !== targetRef) refTrail.push(selected.reference);
      pendingOpenRef = targetRef;
      if (typeof window.vfOpenReference === "function") await window.vfOpenReference(targetRef);
      return;
    }

    const trailBack = event.target.closest("#passageTrailBack");
    if (trailBack && refTrail.length) {
      const backRef = refTrail.pop();
      pendingOpenRef = backRef;
      if (typeof window.vfOpenReference === "function") await window.vfOpenReference(backRef);
      return;
    }
  });

  document.addEventListener("click", event => {
    const open = event.target.closest("[data-open-ref]");
    if (open) {
      const ref = open.dataset.openRef;
      pendingOpenRef = ref;
      setTimeout(() => {
        const match = ref.match(/:(\d+)/);
        const target = match ? $("#reader-verse-" + Number(match[1])) : null;
        if (target) {
          pendingOpenRef = null;
          selectVerse(target);
        }
      }, 450);
    }
  });

  document.addEventListener("click", event => {
    const fav = event.target.closest("#passageActions [data-fav]");
    if (fav) setTimeout(() => {
      const saved = favStore().includes(fav.dataset.fav);
      fav.textContent = saved ? "♥ Saved" : "♡ Save verse";
      fav.classList.toggle("saved", saved);
    }, 0);
  });
})();
