/* VerseFinder 3.0: Bible reader, study notes and offline app support. */
(() => {
  const $ = selector => document.querySelector(selector);
  const books = typeof BIBLE_BOOKS !== "undefined" ? BIBLE_BOOKS : [];
  const BIBLE_CHAPTER_COUNTS = {
    "Genesis": 50, "Exodus": 40, "Leviticus": 27, "Numbers": 36, "Deuteronomy": 34,
    "Joshua": 24, "Judges": 21, "Ruth": 4, "1 Samuel": 31, "2 Samuel": 24,
    "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36, "Ezra": 10,
    "Nehemiah": 13, "Esther": 10, "Job": 42, "Psalms": 150, "Proverbs": 31,
    "Ecclesiastes": 12, "Song of Solomon": 8, "Isaiah": 66, "Jeremiah": 52, "Lamentations": 5,
    "Ezekiel": 48, "Daniel": 12, "Hosea": 14, "Joel": 3, "Amos": 9,
    "Obadiah": 1, "Jonah": 4, "Micah": 7, "Nahum": 3, "Habakkuk": 3,
    "Zephaniah": 3, "Haggai": 2, "Zechariah": 14, "Malachi": 4,
    "Matthew": 28, "Mark": 16, "Luke": 24, "John": 21, "Acts": 28,
    "Romans": 16, "1 Corinthians": 16, "2 Corinthians": 13, "Galatians": 6, "Ephesians": 6,
    "Philippians": 4, "Colossians": 4, "1 Thessalonians": 5, "2 Thessalonians": 3, "1 Timothy": 6,
    "2 Timothy": 4, "Titus": 3, "Philemon": 1, "Hebrews": 13, "James": 5,
    "1 Peter": 5, "2 Peter": 3, "1 John": 5, "2 John": 1, "3 John": 1,
    "Jude": 1, "Revelation": 22
  };
  const readNotesStore = () => {
    try {
      const value = JSON.parse(localStorage.getItem("vf_notes") || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  };
  const readProgress = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("vf_last_read") || "null");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return null;
      const book = books.find(item => item.toLowerCase() === String(saved.book || "").toLowerCase());
      const chapter = Number(saved.chapter), verse = Number(saved.verse);
      if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > 150 || !Number.isInteger(verse) || verse < 1 || verse > 200) return null;
      return { book, chapter, verse };
    } catch { return null; }
  };
  const previousProgress = readProgress();
  let currentBook = previousProgress?.book || "Genesis", currentChapter = previousProgress?.chapter || 1, currentVerse = previousProgress?.verse || 1, currentVerses = [], currentMaxChapter = BIBLE_CHAPTER_COUNTS[currentBook] || 50, chapterLoadRequest = 0;

  const section = document.createElement("section");
  section.className = "view";
  section.id = "view-reader";
  section.innerHTML = `
    <div class="page-intro"><div class="eyebrow">READ & REFLECT</div><h1>Read the Bible.</h1><p>Explore the King James Version, chapter by chapter. Downloaded chapters remain available on this device.</p></div>
    <div class="reader-toolbar">
      <div class="reader-selectors">
        <label>Book <select id="readerBook" aria-label="Choose Bible book"></select></label>
        <label>Chapter <select id="readerChapter" aria-label="Choose chapter"></select></label>
      </div>
      <div class="reader-chapter-step" role="group" aria-label="Chapter navigation">
        <button class="action-button" id="readerPrevious" type="button">← Previous</button>
        <button class="action-button" id="readerNext" type="button">Next →</button>
      </div>
      <div class="reader-verse-jump">
        <label class="reader-jump-label">Verse <input id="readerVerseNumber" type="number" min="1" value="1" inputmode="numeric" aria-label="Verse number"></label>
        <button class="primary-button reader-jump-button" id="readerGoToVerse" type="button">Go to verse</button>
      </div>
      <form class="reader-passage-jump" id="readerPassageForm" role="search" aria-label="Jump to passage reference">
        <label for="readerPassageInput">Quick jump</label>
        <div class="reader-passage-row">
          <input id="readerPassageInput" type="search" placeholder="e.g. John 3:16 or Ps 23" autocomplete="off" aria-label="Jump to Bible passage such as John 3:16 or Psalm 23">
          <button class="action-button" id="readerPassageGo" type="submit">Go →</button>
        </div>
      </form>
      <button class="action-button reader-download-btn" id="readerDownloadBook" type="button">↓ Download book</button>
    </div>
    <section class="reader-resume" id="readerResume" aria-label="Continue reading" hidden>
      <div><span class="eyebrow">PICK UP WHERE YOU LEFT OFF</span><strong id="readerResumeReference"></strong><small id="readerResumeDate">Your last reading is saved on this device.</small></div>
      <button class="action-button" id="readerResumeButton" type="button">Continue reading →</button>
    </section>
    <div class="reader-status-bar">
      <div class="reader-status" id="readerStatus" role="status" aria-live="polite">Choose a book and chapter to begin.</div>
      <div class="reader-status-actions">
        <span class="reader-offline-badge" id="readerOfflineBadge">Checking offline status…</span>
        <button class="text-button reader-downloads-link" id="readerToggleDownloads" type="button">Offline books ↓</button>
      </div>
    </div>
    <article class="reader-page">
      <header class="reader-page-header">
        <div>
          <span class="eyebrow">KING JAMES VERSION</span>
          <h2 id="readerHeading">Genesis 1</h2>
        </div>
        <span class="reader-chapter-meta" id="readerChapterMeta"></span>
      </header>
      <div id="readerVerses" class="reader-verses"></div>
      <nav class="reader-bottom-nav" aria-label="Bottom chapter navigation">
        <button class="action-button" id="readerBottomPrev" type="button">← Previous chapter</button>
        <button class="text-button" id="readerBackToTop" type="button">Back to top ↑</button>
        <button class="action-button" id="readerBottomNext" type="button">Next chapter →</button>
      </nav>
    </article>
    <details class="downloads-drawer" id="downloadsDrawer">
      <summary class="downloads-drawer-summary">
        <span><strong>Offline Bible library</strong><small id="downloadsDrawerNote">Manage downloaded KJV books on this device</small></span>
        <span class="downloads-drawer-chevron" aria-hidden="true">▾</span>
      </summary>
      <section class="downloads-panel" aria-labelledby="downloadsHeading">
        <div class="downloads-heading"><div><div class="eyebrow">READ WITHOUT DATA</div><h2 id="downloadsHeading">Offline downloads</h2><p id="downloadSummary">Checking saved Bible books…</p></div><span class="downloads-mark" aria-hidden="true">↓</span></div>
        <div class="downloads-controls"><button class="primary-button" id="downloadAllBooks" type="button">↓ Download full Bible</button><button class="action-button" id="retryFailedBooks" type="button" hidden>Retry failed books</button><button class="action-button" id="refreshDownloads" type="button">Refresh list</button></div>
        <div class="download-progress" id="downloadProgress" role="status" aria-live="polite">Books you open or download are saved on this device.</div>
        <div class="downloaded-books" id="downloadedBooks"><p class="results-meta">Loading saved books…</p></div>
        <p class="downloads-footnote">Downloads are stored in this browser on this device. They do not sync to other devices. Browser storage can be cleared by device or browser settings.</p>
      </section>
    </details>
    <div class="language-note"><strong>Chichewa Bible</strong><p>Buku Lopatulika is protected text. VerseFinder will only add its full text after permission and a suitable digital licence are confirmed.</p><a href="https://chichewa.bible/" target="_blank" rel="noopener noreferrer">Visit the Bible Society of Malawi's Chichewa Bible resource ↗</a></div>
  `;
  const main = document.querySelector("main.main");
  const footer = main && main.querySelector("footer");
  if (main && footer) main.insertBefore(section, footer);
  // The main app owns navigation. Expose the chapter loader to its
  // single delegated navigation handler for this dynamically-created view.
  window.vfLoadReaderChapter = () => { if (!currentVerses.length) loadChapter(); };
  const bookSelect = $("#readerBook"), chapterSelect = $("#readerChapter");
  if (!bookSelect || !chapterSelect || !books.length) return;

  const oldTestamentBooks = books.slice(0, 39);
  const newTestamentBooks = books.slice(39);
  bookSelect.innerHTML =
    `<optgroup label="Old Testament">${oldTestamentBooks.map(book => `<option value="${escapeText(book)}">${escapeText(book)}</option>`).join("")}</optgroup>` +
    `<optgroup label="New Testament">${newTestamentBooks.map(book => `<option value="${escapeText(book)}">${escapeText(book)}</option>`).join("")}</optgroup>`;
  bookSelect.value = currentBook;
  updateChapters();
  if (previousProgress) {
    $("#readerResume").hidden = false;
    $("#readerResumeReference").textContent = previousProgress.book + " " + previousProgress.chapter + ":" + previousProgress.verse;
  }
  $("#readerResumeButton").addEventListener("click", () => {
    const saved = readProgress();
    if (saved) window.vfOpenReference(saved.book + " " + saved.chapter + ":" + saved.verse);
  });
  function saveReadingProgress(verse = currentVerse) {
    const progress = { book: currentBook, chapter: currentChapter, verse, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem("vf_last_read", JSON.stringify(progress));
      $("#readerResume").hidden = false;
      $("#readerResumeReference").textContent = currentBook + " " + currentChapter + ":" + verse;
      $("#readerResumeDate").textContent = "Last reading saved on this device.";
    } catch {
      $("#readerStatus").textContent = "Reading opened, but browser storage could not save your progress.";
    }
  }
  bookSelect.addEventListener("change", () => { currentBook = bookSelect.value; currentChapter = 1; currentVerse = 1; updateChapters(); loadChapter(); });
  chapterSelect.addEventListener("change", () => { currentChapter = Number(chapterSelect.value); currentVerse = 1; loadChapter(); });
  $("#readerPrevious").addEventListener("click", () => moveChapter(-1));
  $("#readerNext").addEventListener("click", () => moveChapter(1));
  $("#readerBottomPrev").addEventListener("click", () => { moveChapter(-1); section.scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("#readerBottomNext").addEventListener("click", () => { moveChapter(1); section.scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("#readerBackToTop").addEventListener("click", () => section.scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#readerToggleDownloads").addEventListener("click", () => {
    const drawer = $("#downloadsDrawer");
    if (!drawer) return;
    drawer.open = !drawer.open;
    if (drawer.open) drawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("#readerGoToVerse").addEventListener("click", goToVerse);

  function parsePassageInput(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return null;
    if (typeof window.vfNormalizeReference === "function") {
      const normalized = window.vfNormalizeReference(trimmed);
      if (normalized) return normalized;
    }
    const cleaned = trimmed.replace(/[.,]/g, " ").replace(/\b(chapter|chap)\b/gi, " ").replace(/\s+/g, " ").trim();
    const aliases = {
      "gen":"Genesis","ge":"Genesis","ex":"Exodus","exo":"Exodus","lev":"Leviticus","num":"Numbers","deut":"Deuteronomy",
      "josh":"Joshua","judg":"Judges","1 sam":"1 Samuel","2 sam":"2 Samuel","1 kgs":"1 Kings","2 kgs":"2 Kings",
      "ps":"Psalms","psa":"Psalms","psalm":"Psalms","prov":"Proverbs","pro":"Proverbs","eccl":"Ecclesiastes",
      "isa":"Isaiah","jer":"Jeremiah","lam":"Lamentations","ezek":"Ezekiel","dan":"Daniel",
      "matt":"Matthew","mt":"Matthew","mk":"Mark","mrk":"Mark","lk":"Luke","jn":"John","jhn":"John",
      "rom":"Romans","1 cor":"1 Corinthians","2 cor":"2 Corinthians","gal":"Galatians","eph":"Ephesians",
      "phil":"Philippians","php":"Philippians","col":"Colossians","1 thess":"1 Thessalonians","2 thess":"2 Thessalonians",
      "1 tim":"1 Timothy","2 tim":"2 Timothy","heb":"Hebrews","jas":"James","1 pet":"1 Peter","2 pet":"2 Peter",
      "1 jn":"1 John","2 jn":"2 John","3 jn":"3 John","rev":"Revelation"
    };
    const lower = cleaned.toLowerCase();
    let expanded = cleaned;
    for (const [shortName, fullName] of Object.entries(aliases)) {
      if (lower === shortName || lower.startsWith(shortName + " ")) {
        expanded = fullName + cleaned.slice(shortName.length);
        break;
      }
    }
    const bookChapterVerse = expanded.match(/^(.+?)\s+(\d+)(?::(\d+))?$/);
    if (bookChapterVerse) {
      const targetBook = books.find(book => book.toLowerCase() === bookChapterVerse[1].trim().toLowerCase());
      if (targetBook) return `${targetBook} ${bookChapterVerse[2]}:${bookChapterVerse[3] || 1}`;
    }
    const bookOnly = books.find(book => book.toLowerCase() === expanded.toLowerCase());
    return bookOnly ? `${bookOnly} 1:1` : null;
  }

  $("#readerPassageForm").addEventListener("submit", async event => {
    event.preventDefault();
    const input = $("#readerPassageInput");
    const reference = parsePassageInput(input.value);
    if (!reference) {
      $("#readerStatus").textContent = "Enter a Bible book or reference like John 3:16, Psalm 23, or Romans 8.";
      input.focus();
      return;
    }
    const opened = await window.vfOpenReference(reference);
    if (opened) {
      input.blur();
    } else {
      $("#readerStatus").textContent = `Could not open "${reference}". Check the chapter or verse number.`;
    }
  });

  let downloadCancelled=false, downloadRunning=false;
  let failedBooks=[];
  const downloadProgress=$("#downloadProgress"), downloadedBooks=$("#downloadedBooks");
  const retryFailedButton=$("#retryFailedBooks");

  async function updateOfflineBadge() {
    const badge = $("#readerOfflineBadge");
    if (!badge) return;
    let isCached = false;
    try {
      if (window.vfOfflineBooks && typeof window.vfOfflineBooks.has === "function") {
        isCached = await window.vfOfflineBooks.has(currentBook);
      }
    } catch {}
    badge.textContent = isCached ? "✓ Saved offline" : (navigator.onLine ? "Online · not saved" : "Offline");
    badge.classList.toggle("is-offline-ready", isCached);
    badge.classList.toggle("is-online-only", !isCached);
  }

  async function refreshDownloads(){
    try {
    const saved=await window.vfOfflineBooks.list();
    const estimate=await window.vfOfflineBooks.storage();
    const bytes=saved.reduce((total,item)=>total+item.bytes,0);
    const formatBytes=value=>value<1024?value+" B":value<1048576?(value/1024).toFixed(1)+" KB":(value/1048576).toFixed(1)+" MB";
    $("#downloadSummary").textContent=saved.length+" of "+books.length+" books saved · "+formatBytes(bytes)+" estimated Bible data";
    if(estimate&&Number.isFinite(estimate.quota))$("#downloadSummary").textContent+=" · "+formatBytes(estimate.quota)+" browser quota";
    const drawerNote=$("#downloadsDrawerNote");
    if(drawerNote)drawerNote.textContent=saved.length?saved.length+" of "+books.length+" books saved offline ("+formatBytes(bytes)+")":"Save books or the full Bible for reading without data";
    downloadedBooks.innerHTML=saved.length?saved.map(item=>'<div class="download-book-row"><div><strong>'+escapeText(item.name)+'</strong><small>'+item.verses.toLocaleString()+' verses · '+formatBytes(item.bytes)+'</small></div><div class="download-row-actions"><button class="action-button" type="button" data-open-offline-book="'+escapeText(item.name)+'">Read</button><button class="action-button download-remove" type="button" data-remove-book="'+escapeText(item.name)+'">Remove</button></div></div>').join(""):'<p class="results-meta">No complete books saved yet. Download a book or the full Bible while connected.</p>';
    const current=saved.some(item=>item.name===currentBook);
    $("#readerDownloadBook").textContent=current?"✓ Book saved":"↓ Download book";
    await updateOfflineBadge();
    } catch(error) {
      $("#downloadSummary").textContent="Could not read offline storage. Your saved books have not been changed.";
      downloadedBooks.innerHTML='<p class="results-meta">Storage is temporarily unavailable. Try refreshing this list.</p>';
      downloadProgress.textContent="Offline storage could not be read. Check browser storage settings and try again.";
    }
  }
  async function downloadOne(name){
    const rows=await window.fetchKjvBook(name);
    if(!rows.length)throw new Error("No verses returned for "+name);
    return rows.length;
  }
  $("#readerDownloadBook").addEventListener("click", async () => {
    const button=$("#readerDownloadBook"),status=$("#readerStatus");
    if(downloadRunning){status.textContent="A full Bible download is already running. Wait for it to finish or cancel it first.";return;}
    button.disabled=true;button.textContent="Saving…";status.textContent="Saving "+currentBook+" for offline reading…";
    try{const count=await downloadOne(currentBook);status.textContent=currentBook+" is ready offline ("+count.toLocaleString()+" verses).";await refreshDownloads()}
    catch(error){status.textContent="Download failed. Check your connection and try again."}
    finally{button.disabled=false}
  });
  $("#downloadAllBooks").addEventListener("click",async()=>{
    const button=$("#downloadAllBooks");
    if(downloadRunning){downloadCancelled=true;button.disabled=true;downloadProgress.textContent="Stopping after the current book…";return}
    if(!confirm("Download all 66 KJV books to this device? This uses internet data and browser storage."))return;
    const drawer=$("#downloadsDrawer");if(drawer)drawer.open=true;
    downloadRunning=true;downloadCancelled=false;button.textContent="Cancel download";
    $("#readerDownloadBook").disabled=true;
    let queue=[],completed=0,failed=[];
    try {
    const existing=new Set((await window.vfOfflineBooks.list()).map(item=>item.name));
    queue=books.filter(name=>!existing.has(name));
    for(const name of queue){
      if(downloadCancelled)break;
      downloadProgress.textContent="Downloading "+name+" · "+(completed+1)+" of "+queue.length+" remaining";
      try{await downloadOne(name)}catch(error){failed.push(name)}
      completed++;
      downloadProgress.textContent="Saved "+completed+" of "+queue.length+" remaining books"+(failed.length?" · "+failed.length+" failed":"");
      await refreshDownloads();
    }
    failedBooks=failed;
    retryFailedButton.hidden=!failedBooks.length;
    if(downloadCancelled){
      downloadProgress.textContent="Download paused after "+completed+" book(s). Your saved books are safe. Choose Download full Bible again to continue with the remaining books."+(failed.length?" "+failed.length+" book(s) also need retry.":"");
    }else{
      downloadProgress.textContent=failed.length?"Finished with "+failed.length+" unavailable book(s): "+failed.join(", "):"Download complete. "+(await window.vfOfflineBooks.list()).length+" books are saved on this device.";
    }
    } catch(error) {
      downloadProgress.textContent="The download could not start or finish because offline storage is unavailable. Try again when ready.";
    } finally {
      downloadRunning=false;downloadCancelled=false;button.disabled=false;button.textContent="↓ Download full Bible";
      $("#readerDownloadBook").disabled=false;
    }
  });
  retryFailedButton.addEventListener("click",async()=>{
    if(downloadRunning||!failedBooks.length)return;
    downloadRunning=true;downloadCancelled=false;
    retryFailedButton.disabled=true;$("#downloadAllBooks").textContent="Cancel retry";$("#readerDownloadBook").disabled=true;
    const queue=[...failedBooks],stillFailed=[];
    for(let i=0;i<queue.length;i++){
      if(downloadCancelled) { stillFailed.push(...queue.slice(i)); break; }
      const name=queue[i];downloadProgress.textContent="Retrying "+name+" · "+(i+1)+" of "+queue.length;
      try{await downloadOne(name)}catch(error){stillFailed.push(name)}
      await refreshDownloads();
    }
    failedBooks=stillFailed;retryFailedButton.hidden=!failedBooks.length;
    retryFailedButton.disabled=false;$("#downloadAllBooks").textContent="↓ Download full Bible";$("#readerDownloadBook").disabled=false;
    downloadRunning=false;
    downloadProgress.textContent=downloadCancelled
      ?"Retry paused. "+failedBooks.length+" book(s) remain in the retry list."
      :failedBooks.length?"Still unavailable: "+failedBooks.join(", "):"All previously failed books are now saved.";
  });
  $("#refreshDownloads").addEventListener("click",refreshDownloads);
  downloadedBooks.addEventListener("click",async event=>{
    const openOffline=event.target.closest("[data-open-offline-book]");
    if(openOffline){
      currentBook=openOffline.dataset.openOfflineBook;currentChapter=1;currentVerse=1;
      bookSelect.value=currentBook;updateChapters();await loadChapter();
      section.scrollIntoView({behavior:"smooth",block:"start"});
      return;
    }
    const button=event.target.closest("[data-remove-book]");if(!button)return;
    const name=button.dataset.removeBook;
    if(!confirm("Remove "+name+" from offline storage?"))return;
    button.disabled=true;
    try{await window.vfOfflineBooks.remove(name);downloadProgress.textContent=name+" removed from this device.";await refreshDownloads()}
    catch(error){downloadProgress.textContent=error.message;button.disabled=false}
  });
  refreshDownloads();
  $("#readerVerseNumber").addEventListener("keydown", event => { if (event.key === "Enter") goToVerse(); });
  function updateChapters() {
    const cached = window.vfBookMeta && window.vfBookMeta[currentBook];
    const count = cached || BIBLE_CHAPTER_COUNTS[currentBook] || 50;
    currentMaxChapter = count;
    if (currentChapter > count) currentChapter = 1;
    chapterSelect.innerHTML = Array.from({length:count}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
    chapterSelect.value = String(currentChapter);
  }
  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":'&#39;'}[char]));
  }
  function updateChapterNavState() {
    const bookIndex = books.indexOf(currentBook);
    const atStart = bookIndex === 0 && currentChapter <= 1;
    const atEnd = bookIndex === books.length - 1 && currentChapter >= currentMaxChapter;
    ["#readerPrevious", "#readerBottomPrev"].forEach(sel => { const btn = $(sel); if (btn) btn.disabled = atStart; });
    ["#readerNext", "#readerBottomNext"].forEach(sel => { const btn = $(sel); if (btn) btn.disabled = atEnd; });
  }
  async function loadChapter() {
    const request = ++chapterLoadRequest;
    const status = $("#readerStatus"), output = $("#readerVerses"), meta = $("#readerChapterMeta");
    status.textContent = "Loading " + currentBook + " " + currentChapter + "…";
    if (meta) meta.textContent = "";
    output.innerHTML = '<div class="reader-loading" aria-hidden="true"><p></p><p></p><p></p></div>';
    let wasCachedBeforeLoad = false;
    try {
      if (window.vfOfflineBooks && typeof window.vfOfflineBooks.has === "function") {
        wasCachedBeforeLoad = await window.vfOfflineBooks.has(currentBook);
      }
      const rows = await window.fetchKjvBook(currentBook);
      if (request !== chapterLoadRequest) return false;
      const selected = rows.filter(row => {
        const match = row.ref.match(/\s(\d+):\d+/);
        return match && Number(match[1]) === currentChapter;
      });
      if (!selected.length) throw new Error("This chapter could not be found in the downloaded book.");
      currentVerses = selected;
      currentMaxChapter = Math.max(...rows.map(row => { const match = row.ref.match(/\s(\d+):/); return match ? Number(match[1]) : 1; }));
      const resumeVerse = previousProgress && previousProgress.book === currentBook && previousProgress.chapter === currentChapter ? previousProgress.verse : 1;
      currentVerse = Math.min(resumeVerse, selected.length);
      saveReadingProgress(currentVerse);
      $("#readerVerseNumber").max = String(selected.length);
      $("#readerVerseNumber").value = String(currentVerse);
      if (chapterSelect.options.length !== currentMaxChapter) {
        chapterSelect.innerHTML = Array.from({length:currentMaxChapter}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
      }
      $("#readerHeading").textContent = currentBook + " " + currentChapter;
      if (meta) meta.textContent = selected.length + " verses · Ch. " + currentChapter + " of " + currentMaxChapter;
      const notes = readNotesStore();
      output.innerHTML = selected.map(row => {
        const number = Number((row.ref.match(/:(\d+)/) || [])[1]);
        const key = row.ref;
        const entry = notes[key];
        const marked = Boolean(entry && entry.highlighted);
        const colorClass = marked ? ("highlight-" + (entry.color || "gold")) : "";
        const hasNote = Boolean(entry && String(entry.note || "").trim());
        const active = number === currentVerse && currentVerse > 1;
        return `<p class="reader-verse ${marked ? "is-highlighted " + colorClass : ""} ${hasNote ? "has-study-note" : ""} ${active ? "is-active-verse" : ""}" id="reader-verse-${number}" tabindex="-1"><sup>${number}</sup> ${escapeText(row.text)} <button type="button" class="verse-note-button" data-note="${escapeText(key)}" aria-label="Add a note to ${escapeText(key)}">✎</button></p>`;
      }).join("");
      status.textContent = wasCachedBeforeLoad
        ? selected.length + " verses · KJV · Reading from offline device storage"
        : selected.length + " verses · KJV · Saved to this device for offline reading";
      chapterSelect.value = String(currentChapter);
      updateChapterNavState();
      refreshDownloads();
      return true;
    } catch (error) {
      if (request === chapterLoadRequest) {
        status.textContent = error.message + " Connect to the internet once, or open a saved offline book.";
        let offlineHtml = "";
        try {
          const saved = await window.vfOfflineBooks.list();
          if (saved.length) {
            offlineHtml = `<div class="reader-offline-recovery"><strong>${saved.length} offline ${saved.length === 1 ? "book is" : "books are"} ready on this device:</strong><div class="reader-offline-chips">${saved.slice(0, 8).map(item => `<button type="button" class="action-button" data-open-offline-book="${escapeText(item.name)}">${escapeText(item.name)}</button>`).join("")}</div></div>`;
          }
        } catch {}
        output.innerHTML = `<div class="reader-error-state"><strong>Unable to load ${escapeText(currentBook)} ${currentChapter}</strong><p>${escapeText(error.message)} Connect to the internet once to save this book for offline reading.</p>${offlineHtml}</div>`;
        updateOfflineBadge();
      }
      return false;
    }
  }
  function goToVerse() {
    const input = $("#readerVerseNumber"), number = Number(input.value);
    if (!Number.isInteger(number) || number < 1 || number > currentVerses.length) {
      $("#readerStatus").textContent = `Enter a verse number from 1 to ${currentVerses.length || 1}.`;
      input.focus();
      return false;
    }
    currentVerse = number;
    const target = $("#reader-verse-" + number);
    if (!target) return false;
    section.querySelectorAll(".reader-verse.is-active-verse").forEach(el => el.classList.remove("is-active-verse"));
    target.classList.add("is-active-verse");
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
    saveReadingProgress(number);
    $("#readerStatus").textContent = `${currentBook} ${currentChapter}:${number} · KJV · Progress saved`;
    return true;
  }
  window.vfOpenReference = async reference => {
    const match = String(reference).match(/^(.+?)\s+(\d+)(?::(\d+))?/);
    if (!match) return false;
    const targetBook = books.find(book => book.toLowerCase() === match[1].trim().toLowerCase());
    if (!targetBook) return false;
    currentBook = targetBook;
    currentChapter = Number(match[2]);
    currentVerse = Number(match[3] || 1);
    bookSelect.value = currentBook;
    updateChapters();
    chapterSelect.value = String(currentChapter);
    if (!await loadChapter()) return false;
    const clampedVerse = Math.min(currentVerse, currentVerses.length || 1);
    $("#readerVerseNumber").value = String(clampedVerse);
    return goToVerse();
  };
  async function moveChapter(direction) {
    const next = currentChapter + direction;
    if (next >= 1 && next <= currentMaxChapter) {
      currentChapter = next;
      currentVerse = 1;
      chapterSelect.value = String(next);
      await loadChapter();
      return;
    }
    const targetIndex = books.indexOf(currentBook) + (direction < 0 ? -1 : 1);
    if (targetIndex < 0 || targetIndex >= books.length) {
      $("#readerStatus").textContent = direction < 0 ? "You are at the beginning of the Bible." : "You have reached the end of the Bible.";
      return;
    }
    const targetBook = books[targetIndex];
    $("#readerStatus").textContent = "Loading " + targetBook + "…";
    try {
      const rows = await window.fetchKjvBook(targetBook);
      const targetMax = Math.max(...rows.map(row => { const match = row.ref.match(/\s(\d+):/); return match ? Number(match[1]) : 1; }));
      currentBook = targetBook;
      currentMaxChapter = targetMax;
      currentChapter = direction < 0 ? targetMax : 1;
      currentVerse = 1;
      bookSelect.value = currentBook;
      chapterSelect.innerHTML = Array.from({length:targetMax}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
      chapterSelect.value = String(currentChapter);
      await loadChapter();
    } catch (error) { $("#readerStatus").textContent = "Could not open " + targetBook + ". Connect to the internet and try again."; }
  }
  document.addEventListener("keydown", event => {
    if (!section.classList.contains("active") || !event.altKey) return;
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); moveChapter(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); moveChapter(1); }
  });
  window.vfGetReaderVerses = () => currentVerses.slice();
  window.vfRefreshReaderHighlights = () => {
    const notes = readNotesStore();
    currentVerses.forEach(row => {
      const number = Number((row.ref.match(/:(\d+)/) || [])[1]);
      const el = $("#reader-verse-" + number);
      if (!el) return;
      const entry = notes[row.ref];
      const marked = Boolean(entry && entry.highlighted);
      el.classList.remove("is-highlighted", "highlight-gold", "highlight-sage", "highlight-lavender", "has-study-note");
      if (marked) {
        el.classList.add("is-highlighted", "highlight-" + (entry.color || "gold"));
      }
      if (entry && String(entry.note || "").trim()) {
        el.classList.add("has-study-note");
      }
    });
  };
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-note]");
    if (!button) return;
    const reference = button.dataset.note;
    const notes = readNotesStore();
    const existing = notes[reference] || {};
    const note = prompt("Personal study note for " + reference + ":", existing.note || "");
    if (note === null) return;
    const highlighted = confirm("Highlight this verse? Choose Cancel to leave it unhighlighted.");
    notes[reference] = { ...existing, note: note.trim(), highlighted, updatedAt: new Date().toISOString() };
    try { localStorage.setItem("vf_notes", JSON.stringify(notes)); } catch { alert("Your browser storage is full. Export a backup or remove some items."); }
    loadChapter();
  });
  updateChapters();
  updateChapterNavState();
})();