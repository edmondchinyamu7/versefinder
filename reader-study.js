/* VerseFinder 2.0 — reader comfort and passage study tools. */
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
      <p class="study-intro">Select any verse above to explore it, save it, and write a personal reflection.</p>
      <div class="selected-passage" id="selectedPassage" aria-live="polite">Choose a verse in the reader to begin.</div>
      <div class="passage-actions" id="passageActions" hidden></div>
      <div class="study-prompts" id="studyPrompts" hidden>
        <article><span>01 · OBSERVE</span><h3>What stands out?</h3><p>Read the selected verse slowly. Which word, phrase, or idea catches your attention?</p></article>
        <article><span>02 · UNDERSTAND</span><h3>What does it mean?</h3><p>Consider the surrounding chapter and the people, situation, or message in the passage. What would you like to understand better?</p></article>
        <article><span>03 · APPLY</span><h3>How can you respond?</h3><p>Is there a belief, attitude, or practical action you can carry into today?</p></article>
      </div>
      <label class="passage-note-label" for="passageNote">My study notes</label>
      <textarea id="passageNote" rows="4" maxlength="10000" placeholder="Write what you noticed, questions you have, or how you want to respond…" disabled></textarea>
      <div class="passage-note-footer"><span id="passageNoteStatus" role="status" aria-live="polite">Select a verse to add a note.</span><span id="passageNoteCount" class="passage-note-count">0 / 10,000</span><button class="primary-button" id="savePassageNote" type="button" disabled>Save note</button></div>
      <p class="study-disclaimer">These are personal reflection prompts, not a substitute for reading the full chapter or consulting trusted Bible study resources.</p>
    </section>`);

  const noteStore = () => { try { const value = JSON.parse(localStorage.getItem("vf_notes") || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; } catch { return {}; } };
  let selected = null;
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

  const safe = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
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
    $("#selectedPassage").innerHTML = '<strong>' + safe(reference) + ' · KJV</strong><p>' + safe(text) + '</p>';
    $("#passageActions").hidden = false;
    $("#passageActions").innerHTML = `
      <button type="button" class="action-button" data-fav="${safe(reference)}">♡ Save verse</button>
      <button type="button" class="action-button" data-copy="${safe(reference)}">Copy verse</button>
      <button type="button" class="action-button" data-share="${safe(reference)}">Share verse</button>
      <button type="button" class="action-button" id="togglePassageHighlight">${notes[reference]?.highlighted ? "★ Highlighted" : "☆ Highlight verse"}</button>`;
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
    new MutationObserver(makeVersesKeyboardAccessible).observe(readerVerses, { childList: true });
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
    const previous = notes[selected.reference] || {};
    notes[selected.reference] = { ...previous, note, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem("vf_notes", JSON.stringify(notes));
      $("#passageNoteStatus").textContent = note.trim()
        ? (showConfirmation ? "Note saved on this device." : "All changes saved on this device.")
        : "Note cleared on this device.";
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
  document.addEventListener("click", event => {
    const toggle = event.target.closest("#togglePassageHighlight");
    if (!toggle || !selected) return;
    const notes = noteStore();
    const previous = notes[selected.reference] || {};
    previous.highlighted = !previous.highlighted;
    previous.updatedAt = new Date().toISOString();
    notes[selected.reference] = previous;
    try {
      localStorage.setItem("vf_notes", JSON.stringify(notes));
      toggle.textContent = previous.highlighted ? "★ Highlighted" : "☆ Highlight verse";
      $("#selectedPassage").classList.toggle("passage-is-highlighted", previous.highlighted);
      $("#passageNoteStatus").textContent = previous.highlighted ? "Verse highlighted on this device." : "Highlight removed.";
    } catch {
      $("#passageNoteStatus").textContent = "Could not save this highlight. Check your browser storage.";
    }
  });
  document.addEventListener("click", event => {
    const open = event.target.closest("[data-open-ref]");
    if (open) {
      const ref = open.dataset.openRef;
      if (typeof window.vfOpenReference === "function") {
        setTimeout(() => {
          const target = reader.querySelector(".reader-verse:nth-child(" + Number(ref.match(/:(\d+)/)?.[1] || 0) + ")");
          if (target) selectVerse(target);
        }, 450);
      }
    }
  });
  document.addEventListener("click", event => {
    const fav = event.target.closest("#passageActions [data-fav]");
    if (fav) setTimeout(() => {
      const saved = JSON.parse(localStorage.getItem("vf_favorites") || "[]").includes(fav.dataset.fav);
      fav.textContent = saved ? "♥ Saved" : "♡ Save verse";
      fav.classList.toggle("saved", saved);
    }, 0);
  });
})();
