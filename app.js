// FocusList — To‑Do (offline, localStorage, PWA)
(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const listEl = $('#list');
  const emptyEl = $('#empty');
  const form = $('#form');
  const title = $('#title');
  const priority = $('#priority');
  const due = $('#due');
  const tags = $('#tags');
  const notes = $('#notes');
  const q = $('#q');
  const sort = $('#sort');
  const btnExport = $('#btn-export');
  const btnClear = $('#btn-clear');
  const fileImport = $('#file-import');
  const btnInstall = $('#btn-install');

  const STORAGE_KEY = 'focuslist.tasks.v1';
  const PREFS_KEY = 'focuslist.prefs.v1';
  let tasks = loadTasks();
  let prefs = loadPrefs();

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btnInstall.style.display = 'inline-block';
  });
  btnInstall.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    btnInstall.style.display = 'none';
  });

  function loadTasks(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch(e){ return []; }
  }
  function saveTasks(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    render();
  }
  function loadPrefs(){
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {filter:'all', sort:'created_desc'}; }
    catch(e){ return {filter:'all', sort:'created_desc'}; }
  }
  function savePrefs(){
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }

  function uid(){ return Math.random().toString(36).slice(2,9); }
  function now(){ return new Date().toISOString(); }
  function todayStr(){
    const d = new Date();
    d.setHours(0,0,0,0);
    return d.toISOString().slice(0,10);
  }

  function addTask(data){
    tasks.unshift({
      id: uid(),
      title: data.title.trim(),
      notes: (data.notes||'').trim(),
      createdAt: now(),
      due: data.due || '',
      tags: (data.tags||'').split(',').map(s => s.trim()).filter(Boolean),
      priority: Number(data.priority||2),
      done: false, doneAt: null
    });
    saveTasks();
  }
  function updateTask(id, fields){
    const i = tasks.findIndex(t => t.id === id);
    if (i === -1) return;
    tasks[i] = {...tasks[i], ...fields};
    saveTasks();
  }
  function deleteTask(id){
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
  }
  function clearDone(){
    tasks = tasks.filter(t => !t.done);
    saveTasks();
  }

  function matchesFilter(t){
    const f = prefs.filter || 'all';
    if (f === 'all') return true;
    if (f === 'open') return !t.done;
    if (f === 'done') return t.done;
    if (f === 'today'){
      const td = todayStr();
      return (t.due && t.due === td && !t.done);
    }
    if (f === 'overdue'){
      const td = todayStr();
      return (t.due && t.due < td && !t.done);
    }
    return true;
  }

  function applySort(arr){
    const s = prefs.sort || 'created_desc';
    const byCreatedAsc = (a,b) => a.createdAt.localeCompare(b.createdAt);
    const byCreatedDesc = (a,b) => b.createdAt.localeCompare(a.createdAt);
    const byDueAsc = (a,b) => (a.due||'9999').localeCompare(b.due||'9999');
    const byDueDesc = (a,b) => (b.due||'0000').localeCompare(a.due||'0000');
    const byPrioAsc = (a,b) => (a.priority||0) - (b.priority||0);
    const byPrioDesc = (a,b) => (b.priority||0) - (a.priority||0);
    const map = {
      'created_asc': byCreatedAsc,
      'created_desc': byCreatedDesc,
      'due_asc': byDueAsc,
      'due_desc': byDueDesc,
      'priority_asc': byPrioAsc,
      'priority_desc': byPrioDesc
    };
    return arr.sort(map[s] || byCreatedDesc);
  }

  function render(){
    const query = (q.value||'').toLowerCase();
    let view = tasks.filter(matchesFilter).filter(t => {
      const inText = t.title.toLowerCase().includes(query) || (t.notes||'').toLowerCase().includes(query);
      const inTags = t.tags.some(tag => tag.toLowerCase().includes(query));
      return !query || inText || inTags;
    });
    view = applySort(view);
    listEl.innerHTML = '';
    if (view.length === 0){
      emptyEl.style.display = 'block';
      return;
    } else {
      emptyEl.style.display = 'none';
    }
    for (const t of view){
      const item = document.createElement('div');
      item.className = 'task';
      item.dataset.id = t.id;
      const dueBadge = t.due ? `<span class="tag">${t.due}</span>` : '';
      const prio = t.priority===3 ? 'high' : t.priority===2 ? 'med' : 'low';
      const tagsHtml = t.tags.map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('');
      item.innerHTML = `
        <div class="left">
          <input type="checkbox" ${t.done?'checked':''} aria-label="Mark done">
        </div>
        <div class="content">
          <h4 style="margin:0; ${t.done?'text-decoration:line-through; opacity:.7;':''}">${escapeHtml(t.title)}</h4>
          <div class="meta">
            <span class="priority ${prio}">● ${prio.toUpperCase()}</span>
            ${dueBadge}
            ${tagsHtml}
          </div>
          ${t.notes ? `<div style="margin-top:6px; color:#cbd5e1; white-space:pre-wrap">${escapeHtml(t.notes)}</div>` : ''}
        </div>
        <div class="actions">
          <button class="btn-edit">Edit</button>
          <button class="btn-del danger">Delete</button>
        </div>
      `;
      // Events
      item.querySelector('input[type="checkbox"]').addEventListener('change', (e)=>{
        updateTask(t.id, {done:e.target.checked, doneAt: e.target.checked ? now() : null});
      });
      item.querySelector('.btn-del').addEventListener('click', ()=>{
        if (confirm('Delete this task?')) deleteTask(t.id);
      });
      item.querySelector('.btn-edit').addEventListener('click', ()=> openEditor(t));
      listEl.appendChild(item);
    }
  }

  function escapeHtml(s){
    return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
  }

  function openEditor(t){
    const title = prompt('Title', t.title);
    if (title===null) return;
    const notes = prompt('Notes (multi-line allowed)', t.notes||'');
    if (notes===null) return;
    const due = prompt('Due (YYYY-MM-DD or empty)', t.due||'');
    if (due===null) return;
    const priority = Number(prompt('Priority 1=Low,2=Medium,3=High', String(t.priority)));
    const tagsStr = prompt('Tags (comma separated)', t.tags.join(', '));
    updateTask(t.id, {title, notes, due, priority: isNaN(priority)?2:priority, tags: tagsStr.split(',').map(s=>s.trim()).filter(Boolean)});
  }

  // Form submit
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    if (!title.value.trim()) return;
    addTask({
      title: title.value,
      priority: priority.value,
      due: due.value,
      tags: tags.value,
      notes: notes.value
    });
    form.reset();
    title.focus();
  });

  // Filters
  $$('.filters .chip').forEach(chip => {
    chip.addEventListener('click', ()=>{
      $$('.filters .chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      prefs.filter = chip.dataset.filter;
      savePrefs();
      render();
    });
  });

  // Sort
  sort.value = prefs.sort || 'created_desc';
  sort.addEventListener('change', ()=>{
    prefs.sort = sort.value;
    savePrefs();
    render();
  });

  // Search
  q.addEventListener('input', ()=> render());

  // Keyboard shortcuts
  document.addEventListener('keydown', (e)=>{
    if (e.key.toLowerCase() === 'n'){ title.focus(); }
    if (e.key === '/'){ e.preventDefault(); q.focus(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); q.focus(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e'){ e.preventDefault(); exportJson(); }
  });

  // Export / Import
  function exportJson(){
    const blob = new Blob([JSON.stringify({exportedAt: new Date().toISOString(), tasks}, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'focuslist-tasks.json';
    a.click();
    URL.revokeObjectURL(url);
  }
  btnExport.addEventListener('click', exportJson);

  fileImport.addEventListener('change', (e)=>{
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev)=>{
      try {
        const data = JSON.parse(ev.target.result);
        if (Array.isArray(data)) { tasks = data; }
        else if (data && Array.isArray(data.tasks)) { tasks = data.tasks; }
        else throw new Error('Invalid JSON format');
        saveTasks();
      } catch(err){
        alert('Import failed: ' + err.message);
      }
    };
    reader.readAsText(f);
  });

  btnClear.addEventListener('click', ()=>{
    if (confirm('Delete all completed tasks?')) clearDone();
  });

  // Initial render
  render();
})();