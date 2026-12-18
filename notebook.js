/* VerseFinder personal study notebook — local-only notes, highlights, tags and bookmarks. */
(() => {
  const $ = selector => document.querySelector(selector);
  const readJson = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? JSON.stringify(fallback));
      return value ?? fallback;
    } catch { return fallback; }
  };
  const readNotes = () => {
    const value = readJson("vf_notes", {});
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  };
  const readFavorites = () => {
    const value = readJson("vf_favorites", []);
    return Array.isArray(value) ? value : [];
  };
  const readCollections = () => {
    const value = readJson("vf_collections", {});
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  };
  const readSavedTexts = () => {
    const map = new Map();
    if (typeof verses !== "undefined" && Array.isArray(verses)) {
      verses.forEach(item => { if (item && item.ref && item.text) map.set(item.ref, item.text); });
    }
    const stored = readJson("vf_saved_verse_data", {});
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      Object.values(stored).forEach(item => { if (item && item.ref && item.text) map.set(item.ref, item.text); });
    }
    return map;
  };
  const safe = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const parseRefOrder = ref => {
    const match = String(ref).match(/^(.+?)(?:\s+|:)(\d+):(\d+)/);
    if (!match) return { bookIdx: 999, chapter: 0, verse: 0 };
    const bookList = typeof BIBLE_BOOKS !== "undefined" ? BIBLE_BOOKS : [];
    const idx = bookList.findIndex(book => book.toLowerCase() === match[1].trim().toLowerCase());
    return { bookIdx: idx >= 0 ? idx : 999, chapter: Number(match[2]), verse: Number(match[3]) };
  };

  let filter = "all";
  function render() {
    const output = $("#notebookEntries"), count = $("#notebookCount");
    if (!output || !count) return;
    const query = ($("#notebookSearch")?.value || "").trim().toLowerCase();
    const tagFilter = $("#notebookTagFilter")?.value || "";
    const sortMode = $("#notebookSort")?.value || "recent";
    const notes = readNotes();
    const favorites = new Set(readFavorites());
    const collections = readCollections();
    const textMap = readSavedTexts();

    const collectionsByRef = new Map();
    Object.values(collections).forEach(col => {
      if (!col || !Array.isArray(col.refs)) return;
      col.refs.forEach(ref => {
        if (!collectionsByRef.has(ref)) collectionsByRef.set(ref, []);
        collectionsByRef.get(ref).push(col.name);
      });
    });

    const allRefs = new Set([...Object.keys(notes), ...favorites]);
    const entries = [...allRefs].map(ref => {
      const item = notes[ref] && typeof notes[ref] === "object" ? notes[ref] : {};
      const noteText = String(item.note || "").trim();
      const highlighted = Boolean(item.highlighted);
      const isSaved = favorites.has(ref);
      const colNames = collectionsByRef.get(ref) || [];
      return {
        ref,
        noteText,
        highlighted,
        color: item.color || "gold",
        tag: String(item.tag || ""),
        updatedAt: String(item.updatedAt || ""),
        isSaved,
        colNames,
        verseText: textMap.get(ref) || ""
      };
    })
      .filter(entry => entry.noteText || entry.highlighted || entry.isSaved)
      .filter(entry => {
        if (filter === "notes") return Boolean(entry.noteText);
        if (filter === "highlights") return entry.highlighted;
        if (filter === "saved") return entry.isSaved;
        return true;
      })
      .filter(entry => !tagFilter || entry.tag === tagFilter)
      .filter(entry => !query || (entry.ref + " " + entry.noteText + " " + entry.tag + " " + entry.colNames.join(" ") + " " + entry.verseText).toLowerCase().includes(query))
      .sort((a, b) => {
        if (sortMode === "biblical") {
          const oa = parseRefOrder(a.ref), ob = parseRefOrder(b.ref);
          return (oa.bookIdx - ob.bookIdx) || (oa.chapter - ob.chapter) || (oa.verse - ob.verse);
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });

    count.textContent = entries.length + (entries.length === 1 ? " study item" : " study items");
    output.innerHTML = entries.length ? entries.map(entry => {
      const badges = [
        entry.highlighted ? `<span class="notebook-badge badge-${safe(entry.color)}">★ Highlighted (${safe(entry.color)})</span>` : "",
        entry.isSaved ? `<span class="notebook-badge badge-saved">♥ Bookmarked</span>` : "",
        entry.tag ? `<span class="notebook-badge badge-tag">${safe(entry.tag)}</span>` : "",
        ...entry.colNames.map(name => `<span class="notebook-badge badge-collection">${safe(name)}</span>`)
      ].filter(Boolean).join("");
      const bodyHtml = entry.noteText
        ? `<p>${safe(entry.noteText).replace(/\n/g, "<br>")}</p>`
        : entry.highlighted
          ? `<p class="notebook-no-note">Highlighted passage · no written note yet.</p>`
          : `<p class="notebook-no-note">Bookmarked passage · tap Open in Bible to add study notes.</p>`;
      const verseQuote = entry.verseText ? `<blockquote class="notebook-verse-quote">“${safe(entry.verseText.length > 180 ? entry.verseText.slice(0, 177) + "…" : entry.verseText)}”</blockquote>` : "";
      const clearBtn = (entry.noteText || entry.highlighted)
        ? `<button type="button" class="action-button notebook-clear-btn" data-notebook-delete="${safe(entry.ref)}">Clear note</button>`
        : "";
      return `<article class="notebook-entry">
        <div class="notebook-entry-top"><strong>${safe(entry.ref)}</strong><div class="notebook-badges">${badges}</div></div>
        ${verseQuote}
        ${bodyHtml}
        <div class="notebook-entry-actions">
          <button type="button" class="action-button" data-collection-verse="${safe(entry.ref)}">＋ Collection</button>
          ${clearBtn}
          <button type="button" class="action-button" data-notebook-open="${safe(entry.ref)}">Open in Bible →</button>
        </div>
      </article>`;
    }).join("") : '<div class="notebook-empty"><span>✧</span><h2>Your study space is ready.</h2><p>Select a verse in Read Bible to highlight, tag, bookmark, or write a study note. Your saved items will appear here.</p><button type="button" class="outline-button" data-go="reader">Open Bible reader</button></div>';
  }
  window.vfRenderNotebook = render;
  $("#notebookSearch")?.addEventListener("input", render);
  $("#notebookTagFilter")?.addEventListener("change", render);
  $("#notebookSort")?.addEventListener("change", render);
  document.addEventListener("click", async event => {
    const filterButton = event.target.closest("[data-notebook-filter]");
    if (filterButton) {
      filter = filterButton.dataset.notebookFilter;
      document.querySelectorAll("[data-notebook-filter]").forEach(button => button.classList.toggle("active", button === filterButton));
      render();
      return;
    }
    const del = event.target.closest("[data-notebook-delete]");
    if (del) {
      const ref = del.dataset.notebookDelete;
      if (!window.confirm("Remove the study note and highlight for " + ref + "? Bookmarks and collections will be kept.")) return;
      const notes = readNotes();
      delete notes[ref];
      try {
        localStorage.setItem("vf_notes", JSON.stringify(notes));
        render();
        if (typeof window.vfRefreshReaderHighlights === "function") window.vfRefreshReaderHighlights();
      } catch {}
      return;
    }
    const open = event.target.closest("[data-notebook-open]");
    if (!open) return;
    const raw = open.dataset.notebookOpen.trim();
    const match = raw.match(/^(.+?)(?:\s+|:)(\d+):(\d+)/);
    if (!match) return;
    if (typeof window.navigate === "function") window.navigate("reader");
    if (typeof window.vfOpenReference !== "function") return;
    const reference = match[1].trim() + " " + match[2] + ":" + match[3];
    const loaded = await window.vfOpenReference(reference);
    if (loaded) {
      const verse = document.querySelector("#reader-verse-" + Number(match[3]));
      if (verse) verse.click();
    }
  });
  render();
})();
