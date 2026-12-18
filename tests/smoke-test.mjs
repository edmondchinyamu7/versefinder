import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

for (const file of ["app.js", "v3.js", "study.js", "platform.js", "sw.js", "tests/smoke-test.mjs"]) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert.equal(result.status, 0, `${file} syntax check failed: ${result.stderr}`);
}
const [html, manifestText, serviceWorker, reader, readme, app, styles, study, platform, readerStudy] = await Promise.all([
  readFile("index.html", "utf8"),
  readFile("manifest.webmanifest", "utf8"),
  readFile("sw.js", "utf8"),
  readFile("v3.js", "utf8"),
  readFile("README.md", "utf8"),
  readFile("app.js", "utf8"),
  readFile("styles.css", "utf8"),
  readFile("study.js", "utf8"),
  readFile("platform.js", "utf8"),
  readFile("reader-study.js", "utf8")
]);
const manifest = JSON.parse(manifestText);
assert.ok(html.includes('rel="manifest"'), "manifest must be linked");
assert.ok(html.includes('src="v3.js"'), "reader script must be loaded");
assert.ok(html.includes('src="reader-study.js"'), "guided passage study tools must be loaded");
assert.ok(serviceWorker.includes('"./reader-study.js"'), "guided passage study tools must be cached for offline use");
assert.ok(serviceWorker.includes('versefinder-v3-5-study-tools'), "reader update must use a fresh service-worker cache version");
assert.ok(study.includes('"vf_reader_saved_verses"'), "legacy reader-saved verse data must remain restorable from portable backups");
assert.ok(study.includes('"vf_saved_verse_data"'), "saved verse text snapshots must be included in portable backups");
assert.ok(app.includes('store.get("saved_verse_data",{})'), "reader-saved verse text must be restored after reload");
assert.ok(app.includes('store.set("saved_verse_data",savedVerseData)'), "saved verse text must be persisted when a verse is saved");
assert.ok(readerStudy.includes("Selecting a verse only opens the study panel"), "selecting a verse must not save it without the user's action");
assert.ok(readerStudy.includes('paragraph.setAttribute("role", "group")'), "reader verses must not expose nested interactive controls inside a button role");
assert.ok(readerStudy.includes("if (readerVerses)"), "guided study must tolerate a reader view without a verse container");

assert.ok(!html.includes("\\n"), "HTML must not contain escaped line-break text");
assert.equal(manifest.name, "VerseFinder — Discover the Word");
assert.equal(manifest.display, "standalone");
assert.ok(manifestText.includes("icon.svg"), "install icon must be configured");
assert.ok(manifest.icons.some(icon => icon.sizes === "any" && icon.type === "image/svg+xml"), "PWA manifest must declare a scalable SVG install icon");
assert.ok(serviceWorker.includes("cache.addAll(APP_SHELL.map("), "offline shell must be cached during installation");
assert.ok(serviceWorker.includes('key.startsWith("versefinder-")'), "service worker must preserve unrelated origin caches");
assert.ok(serviceWorker.includes('addEventListener("fetch"'), "offline fetch handler must exist");
assert.ok(serviceWorker.includes('"./study.js"'), "study tools must be included in the offline app shell");
assert.ok(html.includes('src="study.js"'), "personal study tools must be loaded");
assert.ok(html.includes('src="platform.js"'), "platform enhancements must be loaded");
const allViewsSelector = String.fromCharCode(36, 36, 40, 34, 46, 118, 105, 101, 119, 34, 41) + ".forEach";
const singleViewSelector = String.fromCharCode(36, 40, 34, 46, 118, 105, 101, 119, 34, 41) + ".forEach";
const navigationSource = app.slice(app.indexOf("function navigate"), app.indexOf("window.navigate"));
assert.ok(navigationSource.includes(allViewsSelector), "navigation must use the all-elements selector for every view");
assert.ok(!navigationSource.replace(allViewsSelector, "").includes(singleViewSelector), "navigation must not call forEach on the single-element selector");
assert.ok(html.includes('id="homeDashboard"') || html.includes('class="home-dashboard"'), "home dashboard must be present");
assert.ok(html.includes('id="homeSavedCount"') && html.includes('id="homePlanCount"') && html.includes('id="homeJournalCount"'), "home dashboard must show live personal-study totals");
assert.ok(app.includes("function renderHomeDashboard()"), "home dashboard summaries must be rendered from local study data");
assert.ok(app.includes("homeSavedPreview"), "home dashboard must preview saved verses");
assert.ok(html.includes('class="skip-link"'), "keyboard users must have a skip link");
assert.ok(html.includes('id="installApp" type="button">＋ Install app'), "install option must remain visible before the browser prompt is available");
assert.ok(html.includes('role="dialog" aria-modal="true"'), "mobile More menu must be announced as a modal dialog");
assert.ok(app.includes("morePanel.querySelector('button[data-view]')") || app.includes('morePanel.querySelector("button[data-view]")'), "opening the mobile menu must move focus into it");
assert.ok(app.includes('if(e.key==="Tab")return') || app.includes('if(e.key!=="Tab")return'), "mobile menu must keep keyboard focus inside the open panel");
assert.ok(app.includes('mobile-menu-open'), "mobile menu must prevent background page scrolling while open");

assert.ok(styles.includes("@media(prefers-reduced-motion:reduce)"), "reduced-motion preferences must be respected");
assert.ok(platform.includes("beforeinstallprompt"), "PWA install prompt must be supported");
assert.ok(platform.includes('serviceWorker.register("./sw.js"'), "the app must register its service worker");
assert.ok(platform.includes("registration.update()"), "service-worker updates must be checked");
assert.ok(serviceWorker.includes("APP_SHELL_URL"), "offline navigation must have a stable cached homepage fallback");
assert.ok(study.includes("vf_collections"), "custom verse collections must be stored locally");
assert.ok(study.includes("VerseFinder study backup"), "personal study backup export and restore must be supported");
assert.ok(study.includes("exportStudyData") && study.includes("importStudyData"), "backup controls must be wired");
assert.ok(!study.includes('if(!form||!manager)return;'), "backup import/export must still initialize if collection controls are absent");
assert.ok(study.includes("function validateBackupData(data)"), "backup restore must validate the data schema before writing");
assert.ok(study.includes("const previous=entries.map"), "backup restore must retain prior values for rollback if storage fails");
assert.ok(study.includes("Array.isArray(data[key])"), "backup restore must reject invalid array fields");

assert.ok(app.includes("data-edit-journal"), "journal entries must support editing");
assert.ok(app.includes("data-collection-verse"), "verse cards must offer collection saving");
assert.ok(reader.includes("readerDownloadBook"), "reader must offer a book download for offline use");
assert.ok(app.includes("window.vfOfflineBooks"), "offline book storage must expose manager controls");
assert.ok(app.includes("getAllKeys()"), "downloads manager must enumerate IndexedDB book records");
assert.ok(reader.includes('id="downloadAllBooks"'), "reader must offer a full-Bible download action");
assert.ok(reader.includes('data-remove-book'), "saved books must be removable from offline storage");
assert.ok(reader.includes("refreshDownloads"), "downloads manager must refresh its saved-book list");
assert.ok(reader.includes("downloadCancelled"), "full-Bible downloads must be cancellable between books");
assert.ok(styles.includes(".downloads-panel"), "downloads manager must have responsive panel styling");
assert.ok(app.includes("if(stored)return stored"), "localStorage fallback must remain readable when IndexedDB has no matching book");
assert.ok(reader.includes("fetchKjvBook"), "reader must load real KJV book data");
assert.ok(app.includes('const BIBLE_BOOK_FILE_IDS=["Gen","Exod"'), "KJV loader must map English book names to OSIS filenames");
assert.ok(app.includes('data.englishName||data.name||name'), "KJV parser must display the full English book name");
assert.ok(app.includes('encodeURIComponent(fileId)+".json"'), "KJV loader must request the mapped book file");

assert.ok(reader.includes("vf_notes"), "reader notes must be stored locally");
assert.ok(reader.includes("async function moveChapter(direction)"), "reader must support cross-book navigation");
assert.ok(reader.includes("readerVerseNumber"), "reader must provide direct verse navigation");
assert.ok(reader.includes("window.vfOpenReference"), "reader must open a verse reference directly");
assert.ok(app.includes('data-open-ref="${escapeHtml(v.ref)}"'), "verse search cards must link into the reader");
assert.ok(app.includes("window.vfOpenReference(reference)"), "search results must open the selected reference in the reader");
assert.ok(reader.includes("scrollIntoView"), "direct verse navigation must bring the selected verse into view");
assert.ok(styles.includes(".reader-jump-label"), "reader verse navigation must have dedicated responsive styles");
assert.ok(app.includes("Continue in hope"), "30-day reading plan must be included");
assert.ok(readme.includes("permission is required"), "copyright boundary must be documented");

assert.ok(styles.includes("min-height:44px"), "primary touch controls must meet a comfortable mobile target size");
assert.ok(styles.includes("env(safe-area-inset-bottom)"), "mobile navigation must account for device safe areas");
assert.ok(styles.includes(":focus-visible"), "keyboard focus indicators must remain visible");
\nconsole.log("VerseFinder 3.0 smoke tests passed.");

assert.ok(app.includes('data-fav="${escapeHtml(v.ref)}"'), "verse references must be escaped in HTML attributes");
assert.ok(app.includes("function escapeHtml(s){return String(s).replace"), "HTML escaping must safely handle non-string backup values");
assert.ok(app.includes('<small>${escapeHtml(e.date||"")}</small>'), "journal dates must be escaped before HTML rendering");
assert.ok(study.includes("entry.text.length>20000"), "backup restore must validate journal entry content");
assert.ok(study.includes("data.vf_notes"), "backup restore must validate study note records");
