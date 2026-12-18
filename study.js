/* VerseFinder Phase 2: collections and portable personal-study backups. */
(() => {
  const keys=["vf_favorites","vf_journal","vf_completed","vf_notes","vf_collections","vf_reader_saved_verses","vf_saved_verse_data","vf_reading_activity","vf_reading_goal","vf_recent_searches","vf_dark","vf_personal_preferences","vf_last_read","vf_reader_font_size","vf_reader_line_height","vf_reader_focus"];
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)??JSON.stringify(fallback))}catch{return fallback}};
  const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  const form=document.querySelector("#collectionForm"),nameInput=document.querySelector("#collectionName"),manager=document.querySelector("#collectionManager");

  let collections=read("vf_collections",{}),activeCollection="";
  const safe=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function render(){if(!manager)return;collections=read("vf_collections",{});manager.innerHTML=Object.entries(collections).length?Object.entries(collections).map(([id,item])=>'<div class="collection-chip"><button type="button" data-open-collection="'+safe(id)+'">'+safe(item.name)+' ('+(item.refs||[]).length+')</button><button type="button" data-delete-collection="'+safe(id)+'" aria-label="Delete '+safe(item.name)+'">×</button></div>').join(""):'<p class="results-meta">Create a collection to organise verses by topic, theme or study.</p>';}
  form?.addEventListener("submit",event=>{event.preventDefault();const name=nameInput.value.trim();if(!name)return;const id="c_"+Date.now().toString(36);collections=read("vf_collections",{});collections[id]={name,refs:[]};try{write("vf_collections",collections);nameInput.value="";render();window.alert("Collection created: "+name)}catch{window.alert("Could not save this collection. Check your browser storage.")}});
  document.addEventListener("click",event=>{
    const add=event.target.closest("[data-collection-verse]");
    if(add){collections=read("vf_collections",{});const entries=Object.entries(collections);if(!entries.length){window.alert("Create a collection first in Saved verses.");return}const choice=window.prompt("Type the name of the collection to add this verse to:\n"+entries.map(([,x])=>x.name).join("\n"),entries[0][1].name);if(choice===null)return;const found=entries.find(([,x])=>x.name.toLowerCase()===choice.trim().toLowerCase());if(!found){window.alert("That collection was not found. Check the collection name and try again.");return}const [id,item]=found;item.refs=item.refs||[];if(!item.refs.includes(add.dataset.collectionVerse))item.refs.push(add.dataset.collectionVerse);try{write("vf_collections",collections);render();window.vfRenderNotebook?.();window.alert(add.dataset.collectionVerse+" added to "+item.name)}catch{window.alert("Could not save this collection update.")}}
    const open=event.target.closest("[data-open-collection]");if(open){collections=read("vf_collections",{});const item=collections[open.dataset.openCollection];if(!item)return;activeCollection=open.dataset.openCollection;const refs=item.refs||[];const output=document.querySelector("#favoriteResults");output.innerHTML=refs.length?refs.map(ref=>'<article class="verse-item"><div class="verse-ref">'+safe(ref)+'</div><div class="verse-actions"><button class="action-button" data-open-ref="'+safe(ref)+'" type="button">Read in Bible →</button><button class="action-button" data-remove-from-collection="'+safe(ref)+'" data-collection-id="'+safe(activeCollection)+'" type="button">Remove</button></div></article>').join(""):'<p class="results-meta">This collection is empty. Use ＋ Collection on any verse to add one.</p>';output.scrollIntoView({behavior:"smooth",block:"start"})}
    const remove=event.target.closest("[data-remove-from-collection]");if(remove){collections=read("vf_collections",{});const item=collections[remove.dataset.collectionId];if(item){item.refs=(item.refs||[]).filter(ref=>ref!==remove.dataset.removeFromCollection);write("vf_collections",collections);remove.closest(".verse-item").remove();render();window.vfRenderNotebook?.()}}
    const del=event.target.closest("[data-delete-collection]");if(del&&window.confirm("Delete this collection? Saved verses themselves will not be deleted.")){collections=read("vf_collections",{});delete collections[del.dataset.deleteCollection];write("vf_collections",collections);render();window.vfRenderNotebook?.();document.querySelector("#favoriteResults").innerHTML=""}
  });
  document.querySelector("#clearPersonalData")?.addEventListener("click",()=>{
    const status=document.querySelector("#privacyStatus");
    if(!window.confirm("Clear your personal VerseFinder data from this browser? This removes saved verses, notes, journal entries, collections, reading progress, search history and preferences. Export a backup first if you may need this information. Downloaded offline Bible books will remain."))return;
    try{
      const keysToClear=[];
      for(let index=0;index<localStorage.length;index++){
        const key=localStorage.key(index);
        if(key&&key.startsWith("vf_")&&!key.startsWith("vf_kjv_"))keysToClear.push(key);
      }
      keysToClear.forEach(key=>localStorage.removeItem(key));
      if(status)status.textContent="Personal data cleared from this browser. Refreshing VerseFinder…";
      window.location.reload();
    }catch(error){
      if(status)status.textContent="Some data could not be cleared. Check your browser storage settings.";
      window.alert("Could not clear all personal data. "+(error.message||""));
    }
  });
  document.querySelector("#exportStudyData")?.addEventListener("click",()=>{
    const status=document.querySelector("#backupStatus");
    try{
      const data={};
      for(const key of keys){const raw=localStorage.getItem(key);if(raw!==null){try{data[key]=JSON.parse(raw)}catch{data[key]=raw}}}
      const payload={format:"VerseFinder study backup",version:2,exportedAt:new Date().toISOString(),data};
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob),link=document.createElement("a");
      link.href=url;link.download="versefinder-study-backup-"+new Date().toISOString().slice(0,10)+".json";
      document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      if(status)status.textContent="Backup created. Keep the file somewhere safe.";
    }catch(error){if(status)status.textContent="Backup could not be created. Check browser storage permissions.";window.alert("Could not export your study backup. "+(error.message||""))}
  });
  function validateBackupData(data){
    if(!data||typeof data!=="object"||Array.isArray(data))throw new Error("The backup data section is invalid.");
    const arrayKeys=["vf_favorites","vf_journal","vf_completed","vf_reader_saved_verses"];
    const objectKeys=["vf_notes","vf_collections","vf_saved_verse_data","vf_reading_activity","vf_personal_preferences"];
    for(const key of arrayKeys)if(data[key]!==undefined&&!Array.isArray(data[key]))throw new Error("The backup contains invalid "+key+" data.");
    for(const key of objectKeys)if(data[key]!==undefined&&(!data[key]||typeof data[key]!=="object"||Array.isArray(data[key])))throw new Error("The backup contains invalid "+key+" data.");
    if(data.vf_collections)for(const item of Object.values(data.vf_collections))if(!item||typeof item.name!=="string"||item.name.length>160||!Array.isArray(item.refs)||item.refs.some(ref=>typeof ref!=="string"||ref.length>180))throw new Error("One of the saved collections is invalid.");
    if(data.vf_saved_verse_data)for(const item of Object.values(data.vf_saved_verse_data))if(!item||typeof item.ref!=="string"||typeof item.text!=="string")throw new Error("One of the saved verses is invalid.");
    if(data.vf_favorites&&data.vf_favorites.some(ref=>typeof ref!=="string"||ref.length>180))throw new Error("The backup contains an invalid saved-verse reference.");
    if(data.vf_journal)for(const entry of data.vf_journal)if(!entry||typeof entry!=="object"||typeof entry.text!=="string"||entry.text.length>20000||(entry.title!==undefined&&typeof entry.title!=="string")||(entry.date!==undefined&&typeof entry.date!=="string"))throw new Error("One of the journal entries is invalid.");
    if(data.vf_completed&&data.vf_completed.some(day=>!Number.isInteger(day)||day<0||day>29))throw new Error("The reading-plan progress contains an invalid day.");
    if(data.vf_notes)for(const note of Object.values(data.vf_notes))if(!note||typeof note!=="object"||Array.isArray(note)||(note.note!==undefined&&typeof note.note!=="string")||(note.highlighted!==undefined&&typeof note.highlighted!=="boolean"))throw new Error("One of the study notes is invalid.");
    if(data.vf_reader_saved_verses)for(const verse of data.vf_reader_saved_verses)if(!verse||typeof verse!=="object"||typeof verse.ref!=="string"||typeof verse.text!=="string")throw new Error("One of the saved reader verses is invalid.");
    if(data.vf_reading_goal!==undefined&&(!Number.isInteger(data.vf_reading_goal)||data.vf_reading_goal<1||data.vf_reading_goal>5))throw new Error("The daily reading goal is invalid.");
    if(data.vf_reading_activity)for(const [day,items] of Object.entries(data.vf_reading_activity))if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Array.isArray(items)||items.some(index=>!Number.isInteger(index)||index<0||index>29))throw new Error("The reading activity history is invalid.");
    if(data.vf_recent_searches!==undefined&&(!Array.isArray(data.vf_recent_searches)||data.vf_recent_searches.some(item=>typeof item!=="string"||item.length>200)))throw new Error("The recent-search history is invalid.");
    if(data.vf_dark!==undefined&&typeof data.vf_dark!=="boolean")throw new Error("The theme preference is invalid.");
    if(data.vf_last_read!==undefined&&data.vf_last_read!==null&&(typeof data.vf_last_read!=="object"||Array.isArray(data.vf_last_read)))throw new Error("The last-reading position is invalid.");
    if(data.vf_reader_font_size!==undefined&&(!Number.isFinite(Number(data.vf_reader_font_size))||Number(data.vf_reader_font_size)<12||Number(data.vf_reader_font_size)>40))throw new Error("The reader font-size preference is invalid.");
    if(data.vf_reader_line_height!==undefined&&(!Number.isFinite(Number(data.vf_reader_line_height))||Number(data.vf_reader_line_height)<1||Number(data.vf_reader_line_height)>3))throw new Error("The reader line-height preference is invalid.");
    if(data.vf_reader_focus!==undefined&&data.vf_reader_focus!=="true"&&data.vf_reader_focus!=="false")throw new Error("The reader focus preference is invalid.");
    return true;
  }
  document.querySelector("#importStudyData")?.addEventListener("change",async event=>{
    const file=event.target.files?.[0];if(!file)return;
    try{
      if(file.size>5*1024*1024)throw new Error("Backup file is larger than 5 MB.");
      const payload=JSON.parse(await file.text());
      if(payload.format!=="VerseFinder study backup"||![1,2].includes(payload.version)||!payload.data||typeof payload.data!=="object"||Array.isArray(payload.data))throw new Error("This is not a valid VerseFinder backup.");
      validateBackupData(payload.data);
      if(!window.confirm("Restore this backup? It will replace the current saved verses, notes, journal and reading progress on this device."))return;
      const entries=keys.filter(key=>payload.data[key]!==undefined).map(key=>[key,JSON.stringify(payload.data[key])]);
      const previous=entries.map(([key])=>[key,localStorage.getItem(key)]);
      try{for(const [key,value] of entries)localStorage.setItem(key,value)}
      catch(error){for(const [key,value] of previous){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}}throw new Error("Could not restore the backup. Your existing study data was preserved where browser storage allowed.");}
      collections=read("vf_collections",{});render();window.location.reload();
    }catch(error){window.alert(error.message||"Could not restore this backup.");}
    finally{event.target.value="";}
  });
  render();
})();
