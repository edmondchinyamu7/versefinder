/* VerseFinder 3.0: Bible reader, study notes and offline app support. */
(() => {
  const $ = selector => document.querySelector(selector);
  const books = typeof BIBLE_BOOKS !== "undefined" ? BIBLE_BOOKS : [];
  const notes = (() => { try { return JSON.parse(localStorage.getItem("vf_notes") || "{}"); } catch { return {}; } })();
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
  let currentBook = previousProgress?.book || "Genesis", currentChapter = previousProgress?.chapter || 1, currentVerse = previousProgress?.verse || 1, currentVerses = [], currentMaxChapter = 50, chapterLoadRequest = 0;
  const section = document.createElement("section");
  section.className = "view";
  section.id = "view-reader";
  section.innerHTML = `
    <div class="page-intro"><div class="eyebrow">READ & REFLECT</div><h1>Read the Bible.</h1><p>Explore the King James Version, chapter by chapter. Downloaded chapters remain available on this device.</p></div>
    <div class="reader-toolbar">
      <label>Book <select id="readerBook" aria-label="Choose Bible book"></select></label>
      <label>Chapter <select id="readerChapter" aria-label="Choose chapter"></select></label>
      <button class="action-button" id="readerPrevious" type="button">← Previous</button>
      <button class="action-button" id="readerNext" type="button">Next →</button>
      <label class="reader-jump-label">Verse <input id="readerVerseNumber" type="number" min="1" value="1" inputmode="numeric" aria-label="Verse number"></label>
      <button class="primary-button reader-jump-button" id="readerGoToVerse" type="button">Go to verse</button>
      <button class="action-button" id="readerDownloadBook" type="button">↓ Download book</button>
    </div>
    <section class="reader-resume" id="readerResume" aria-label="Continue reading" hidden>
      <div><span class="eyebrow">PICK UP WHERE YOU LEFT OFF</span><strong id="readerResumeReference"></strong><small id="readerResumeDate">Your last reading is saved on this device.</small></div>
      <button class="action-button" id="readerResumeButton" type="button">Continue reading →</button>
    </section>
    <div class="reader-status" id="readerStatus" role="status">Choose a book and chapter to begin.</div>
    <section class="downloads-panel" aria-labelledby="downloadsHeading">
      <div class="downloads-heading"><div><div class="eyebrow">READ WITHOUT DATA</div><h2 id="downloadsHeading">Offline downloads</h2><p id="downloadSummary">Checking saved Bible books…</p></div><span class="downloads-mark" aria-hidden="true">↓</span></div>
      <div class="downloads-controls"><button class="primary-button" id="downloadAllBooks" type="button">↓ Download full Bible</button><button class="action-button" id="retryFailedBooks" type="button" hidden>Retry failed books</button><button class="action-button" id="refreshDownloads" type="button">Refresh list</button></div>
      <div class="download-progress" id="downloadProgress" role="status" aria-live="polite">Books you open or download are saved on this device.</div>
      <div class="downloaded-books" id="downloadedBooks"><p class="results-meta">Loading saved books…</p></div>
      <p class="downloads-footnote">Downloads are stored in this browser on this device. They do not sync to other devices. Browser storage can be cleared by device or browser settings.</p>
    </section>
    <article class="reader-page"><h2 id="readerHeading">Genesis 1</h2><div id="readerVerses" class="reader-verses"></div></article>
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
  bookSelect.innerHTML = books.map(book => `<option value="${escapeText(book)}">${escapeText(book)}</option>`).join("");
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
  $("#readerGoToVerse").addEventListener("click", goToVerse);
  let downloadCancelled=false, downloadRunning=false;
  let failedBooks=[];
  const downloadProgress=$("#downloadProgress"), downloadedBooks=$("#downloadedBooks");
  const retryFailedButton=$("#retryFailedBooks");
  async function refreshDownloads(){
    try {
    const saved=await window.vfOfflineBooks.list();
    const estimate=await window.vfOfflineBooks.storage();
    const bytes=saved.reduce((total,item)=>total+item.bytes,0);
    const formatBytes=value=>value<1024?value+" B":value<1048576?(value/1024).toFixed(1)+" KB":(value/1048576).toFixed(1)+" MB";
    $("#downloadSummary").textContent=saved.length+" of "+books.length+" books saved · "+formatBytes(bytes)+" estimated Bible data";
    if(estimate&&Number.isFinite(estimate.quota))$("#downloadSummary").textContent+=" · "+formatBytes(estimate.quota)+" browser quota";
    downloadedBooks.innerHTML=saved.length?saved.map(item=>'<div class="download-book-row"><div><strong>'+escapeText(item.name)+'</strong><small>'+item.verses.toLocaleString()+' verses · '+formatBytes(item.bytes)+'</small></div><button class="action-button download-remove" type="button" data-remove-book="'+escapeText(item.name)+'">Remove</button></div>').join(""):'<p class="results-meta">No complete books saved yet. Download a book or the full Bible while connected.</p>';
    const current=saved.some(item=>item.name===currentBook);
    $("#readerDownloadBook").textContent=current?"✓ Book saved":"↓ Download book";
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
    downloadProgress.textContent=failed.length?"Finished with "+failed.length+" unavailable book(s): "+failed.join(", "):"Download complete. "+(await window.vfOfflineBooks.list()).length+" books are saved on this device.";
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
    downloadRunning=false;downloadProgress.textContent=failedBooks.length?"Still unavailable: "+failedBooks.join(", "):"All previously failed books are now saved.";
  });
  $("#refreshDownloads").addEventListener("click",refreshDownloads);
  downloadedBooks.addEventListener("click",async event=>{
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
    const count = cached || 50;
    chapterSelect.innerHTML = Array.from({length:count}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
    chapterSelect.value = String(currentChapter);
  }
  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  async function loadChapter() {
    const request = ++chapterLoadRequest;
    const status = $("#readerStatus"), output = $("#readerVerses");
    status.textContent = "Loading " + currentBook + " " + currentChapter + "…";
    output.innerHTML = "";
    try {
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
      $("#readerVerseNumber").value = "1";
      if (chapterSelect.options.length !== currentMaxChapter) {
        chapterSelect.innerHTML = Array.from({length:currentMaxChapter}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
      }
      $("#readerHeading").textContent = currentBook + " " + currentChapter;
      output.innerHTML = selected.map(row => {
        const number = Number((row.ref.match(/:(\d+)/) || [])[1]);
        const key = row.ref;
        const marked = Boolean(notes[key] && notes[key].highlighted);
        return `<p class="reader-verse ${marked ? "is-highlighted" : ""}" id="reader-verse-${number}" tabindex="-1"><sup>${number}</sup> ${escapeText(row.text)} <button type="button" class="verse-note-button" data-note="${escapeText(key)}" aria-label="Add a note to ${escapeText(key)}">✎</button></p>`;
      }).join("");
      status.textContent = selected.length + " verses · KJV · Saved on this device for offline reading";
      chapterSelect.value = String(currentChapter);
      return true;
    } catch (error) {
      if (request === chapterLoadRequest) status.textContent = error.message + " Connect to the internet once, then try again.";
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
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
    currentVerse = number;
    saveReadingProgress(number);
    $("#readerStatus").textContent = `${currentBook} ${currentChapter}:${number} · KJV · Progress saved`;
    return true;
  }
  window.vfOpenReference = async reference => {
    const match = String(reference).match(/^(.+?)\s+(\d+):(\d+)/);
    if (!match) return false;
    const targetBook = books.find(book => book.toLowerCase() === match[1].trim().toLowerCase());
    if (!targetBook) return false;
    currentBook = targetBook;
    currentChapter = Number(match[2]);
    currentVerse = Number(match[3]);
    bookSelect.value = currentBook;
    updateChapters();
    chapterSelect.value = String(currentChapter);
    if (!await loadChapter()) return false;
    $("#readerVerseNumber").value = String(currentVerse);
    return goToVerse();
  };
  async function moveChapter(direction) {
    const next = currentChapter + direction;
    if (next >= 1 && next <= currentMaxChapter) {
      currentChapter = next;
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
      bookSelect.value = currentBook;
      chapterSelect.innerHTML = Array.from({length:targetMax}, (_, i) => `<option value="${i+1}">${i+1}</option>`).join("");
      chapterSelect.value = String(currentChapter);
      await loadChapter();
    } catch (error) { $("#readerStatus").textContent = "Could not open " + targetBook + ". Connect to the internet and try again."; }
  }
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-note]");
    if (!button) return;
    const reference = button.dataset.note;
    const existing = notes[reference] || {};
    const note = prompt("Personal study note for " + reference + ":", existing.note || "");
    if (note === null) return;
    const highlighted = confirm("Highlight this verse? Choose Cancel to leave it unhighlighted.");
    notes[reference] = { ...existing, note: note.trim(), highlighted };
    try { localStorage.setItem("vf_notes", JSON.stringify(notes)); } catch { alert("Your browser storage is full. Export a backup or remove some items."); }
    loadChapter();
  });
  updateChapters();
})();