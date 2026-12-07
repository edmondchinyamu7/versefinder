/* VerseFinder 2.0 — reader comfort and passage study tools. */
(() => {
  const $ = selector => document.querySelector(selector);
  const reader = $("#view-reader");
  if (!reader) return;
  const toolbar = reader.querySelector(".reader-toolbar");
  const page = reader.querySelector(".reader-page");
  if (!toolbar || !page) return;

  toolbar.insertAdjacentHTML("beforeend", `
    <div class="reader-comfort" aria-label="Reading text size controls">
      <span>Text size</span>
      <button type="button" id="readerTextSmaller" aria-label="Decrease text size">A−</button>
      <button type="button" id="readerTextLarger" aria-label="Increase text size">A+</button>
      <button type="button" id="readerTextReset" aria-label="Reset text size">Reset</button>
    </div>`);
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
      <textarea id="passageNote" rows="4" placeholder="Write what you noticed, questions you have, or how you want to respond…" disabled></textarea>
      <div class="passage-note-footer"><span id="passageNoteStatus" role="status">Select a verse to add a note.</span><button class="primary-button" id="savePassageNote" type="button" disabled>Save note</button></div>
      <p class="study-disclaimer">These are personal reflection prompts, not a substitute for reading the full chapter or consulting trusted Bible study resources.</p>
    </section>`);

  const noteStore = () => { try { const value = JSON.parse(localStorage.getItem("vf_notes") || "{}"); return value && typeof value === "object" ? value : {}; } catch { return {}; } };
  let selected = null;
  let fontSize = Number(localStorage.getItem("vf_reader_font_size")) || 19;
  const applySize = () => {
    fontSize = Math.max(16, Math.min(28, fontSize));
    page.style.setProperty("--reader-font-size", fontSize + "px");
    try { localStorage.setItem("vf_reader_font_size", String(fontSize)); } catch {}
    $("#readerTextSmaller").disabled = fontSize <= 16;
    $("#readerTextLarger").disabled = fontSize >= 28;
  };
  $("#readerTextSmaller").addEventListener("click", () => { fontSize -= 1; applySize(); });
  $("#readerTextLarger").addEventListener("click", () => { fontSize += 1; applySize(); });
  $("#readerTextReset").addEventListener("click", () => { fontSize = 19; applySize(); });
  applySize();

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
    try {
      const savedVerses = JSON.parse(localStorage.getItem("vf_reader_saved_verses") || "{}");
      savedVerses[reference] = { ref: reference, text, topics: ["Bible reader"] };
      localStorage.setItem("vf_reader_saved_verses", JSON.stringify(savedVerses));
    } catch {}
    if (typeof verses !== "undefined" && !verses.some(item => item.ref === reference)) verses.push({ ref: reference, text, topics: ["Bible reader"] });
    reader.querySelectorAll(".reader-verse.study-selected").forEach(item => item.classList.remove("study-selected"));
    paragraph.classList.add("study-selected");
    $("#selectedPassage").innerHTML = '<strong>' + safe(reference) + ' · KJV</strong><p>' + safe(text) + '</p>';
    $("#passageActions").hidden = false;
    $("#passageActions").innerHTML = `
      <button type="button" class="action-button" data-fav="${safe(reference)}">♡ Save verse</button>
      <button type="button" class="action-button" data-copy="${safe(reference)}">Copy verse</button>
      <button type="button" class="action-button" data-share="${safe(reference)}">Share verse</button>`;
    $("#studyPrompts").hidden = false;
    const notes = noteStore();
    $("#passageNote").disabled = false;
    $("#passageNote").value = notes[reference]?.note || "";
    $("#passageNoteStatus").textContent = notes[reference]?.note ? "Your saved note is ready to edit." : "Your note stays on this device.";
    $("#savePassageNote").disabled = false;
    $("#passageStudyTitle").textContent = "Study " + reference;
  }

  const makeVersesKeyboardAccessible = () => reader.querySelectorAll(".reader-verse").forEach(paragraph => {
    paragraph.tabIndex = 0;
    paragraph.setAttribute("role", "button");
    const number = paragraph.querySelector("sup")?.textContent?.trim();
    paragraph.setAttribute("aria-label", "Select verse " + ($("#readerHeading")?.textContent || "") + ":" + number);
  });
  new MutationObserver(makeVersesKeyboardAccessible).observe($("#readerVerses"), { childList: true });
  makeVersesKeyboardAccessible();
  $("#readerVerses").addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches(".reader-verse")) {
      event.preventDefault();
      selectVerse(event.target);
    }
  });
  $("#readerVerses").addEventListener("click", event => {
    const paragraph = event.target.closest(".reader-verse");
    if (!paragraph || event.target.closest("button")) return;
    selectVerse(paragraph);
  });
  $("#savePassageNote").addEventListener("click", () => {
    if (!selected) return;
    const notes = noteStore();
    const note = $("#passageNote").value.trim();
    const previous = notes[selected.reference] || {};
    notes[selected.reference] = { ...previous, note, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem("vf_notes", JSON.stringify(notes));
      $("#passageNoteStatus").textContent = note ? "Note saved on this device." : "Note cleared.";
    } catch {
      $("#passageNoteStatus").textContent = "Could not save. Your device storage may be full.";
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
