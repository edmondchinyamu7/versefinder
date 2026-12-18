/* VerseFinder personal study notebook — local-only notes and highlights. */
(() => {
  const $ = selector => document.querySelector(selector);
  const readNotes = () => {
    try {
      const value = JSON.parse(localStorage.getItem("vf_notes") || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  };
  const safe = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  let filter = "all";
  function render() {
    const output = $("#notebookEntries"), count = $("#notebookCount");
    if (!output || !count) return;
    const query = ($("#notebookSearch")?.value || "").trim().toLowerCase();
    const entries = Object.entries(readNotes()).filter(([ref, item]) => item && typeof item === "object" && (String(item.note || "").trim() || item.highlighted))
      .filter(([ref, item]) => filter === "all" || (filter === "notes" ? String(item.note || "").trim() : !!item.highlighted))
      .filter(([ref, item]) => !query || (ref + " " + String(item.note || "")).toLowerCase().includes(query))
      .sort((a, b) => String(b[1].updatedAt || "").localeCompare(String(a[1].updatedAt || "")));
    count.textContent = entries.length + (entries.length === 1 ? " saved study item" : " saved study items");
    output.innerHTML = entries.length ? entries.map(([ref, item]) => '<article class="notebook-entry"><div class="notebook-entry-top"><strong>' + safe(ref) + '</strong><span>' + (item.highlighted ? '★ Highlighted' : '') + '</span></div>' + (item.note ? '<p>' + safe(item.note).replace(/\n/g, "<br>") + '</p>' : '<p class="notebook-no-note">Highlighted passage · no written note yet.</p>') + '<div class="notebook-entry-actions"><button type="button" class="action-button" data-notebook-open="' + safe(ref) + '">Open in Bible →</button></div></article>').join("") : '<div class="notebook-empty"><span>✧</span><h2>Your study space is ready.</h2><p>Select a verse in Read Bible to write a note or highlight a passage. Your saved items will appear here.</p><button type="button" class="outline-button" data-go="reader">Open Bible reader</button></div>';
  }
  window.vfRenderNotebook = render;
  $("#notebookSearch")?.addEventListener("input", render);
  document.addEventListener("click", async event => {
    const filterButton = event.target.closest("[data-notebook-filter]");
    if (filterButton) {
      filter = filterButton.dataset.notebookFilter;
      document.querySelectorAll("[data-notebook-filter]").forEach(button => button.classList.toggle("active", button === filterButton));
      render();
      return;
    }
    const open = event.target.closest("[data-notebook-open]");
    if (!open) return;
    const match = open.dataset.notebookOpen.match(/^(.+?):(\d+):(\d+)$/);
    if (!match) return;
    if (typeof window.navigate === "function") window.navigate("reader");
    if (typeof window.vfOpenReference !== "function") return;
    const reference = match[1] + " " + match[2] + ":" + match[3];
    const loaded = await window.vfOpenReference(reference);
    if (loaded) {
      const verse = document.querySelector("#reader-verse-" + Number(match[3]));
      if (verse) verse.click();
    }
  });
  render();
})();
