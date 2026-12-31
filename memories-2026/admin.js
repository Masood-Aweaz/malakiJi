import { supabase } from './supabase-client.js';

const setupMessage = document.getElementById('setup-message');
if (!supabase) {
  setupMessage.hidden = false;
  document.getElementById('login-panel').hidden = true;
} else {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const form = document.getElementById('memory-form');
  const list = document.getElementById('memory-list');
  const responseList = document.getElementById('letter-responses');
  const status = document.getElementById('status');
  let editingId = null;
  let selectedImagePath = null;
  let settings = null;
  const html = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tell = (message, bad = false) => { status.textContent = message; status.className = bad ? 'status error' : 'status'; };
  const assetUrl = path => supabase.storage.from('memory-assets').getPublicUrl(path).data.publicUrl;

  async function refresh() {
    const { data, error } = await supabase.from('memories').select('*').order('month').order('sort_order').order('memory_date');
    if (error) return tell(error.message, true);
    list.innerHTML = data.length ? data.map(row => `<article class="admin-memory"><img src="${html(assetUrl(row.image_path))}" alt=""><div><strong>${html(months[row.month - 1])} · ${html(row.title)}</strong><p>${html(row.tag)}${row.memory_date ? ` · ${html(row.memory_date)}` : ''}</p></div><div class="row-actions"><button type="button" data-edit="${row.id}">Edit</button><button type="button" data-delete="${row.id}" class="danger-button">Delete</button></div></article>`).join('') : '<p class="muted">No memories yet. Add your first one above.</p>';
    list.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => edit(button.dataset.edit, data)));
    list.querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => remove(button.dataset.delete, data)));
  }

  async function loadSettings() {
    const { data, error } = await supabase.from('site_settings').select('*').eq('id', true).maybeSingle();
    if (error) return tell(error.message, true);
    settings = data || {id:true};
    document.getElementById('intro').value = settings.intro || '';
    document.getElementById('love-letter-input').value = settings.love_letter || '';
    document.getElementById('song-title-input').value = settings.song_title || '';
    document.getElementById('song-artist-input').value = settings.song_artist || '';
    document.getElementById('current-song').textContent = settings.song_path ? `Current audio: ${settings.song_path.split('/').pop()}` : 'No song uploaded yet.';
  }

  async function loadLetterResponses() {
    const { data, error } = await supabase.from('letter_responses').select('id,response,created_at').order('created_at', {ascending:false}).limit(100);
    if (error) {
      responseList.innerHTML = `<p class="muted">Could not load replies: ${html(error.message)}</p>`;
      return;
    }
    responseList.innerHTML = data.length ? data.map(row => `<article class="letter-response"><p>${html(row.response)}</p><time datetime="${html(row.created_at)}">${html(new Date(row.created_at).toLocaleString())}</time></article>`).join('') : '<p class="muted">No replies yet.</p>';
  }

  function edit(id, rows) {
    const row = rows.find(item => item.id === id);
    if (!row) return;
    editingId = id;
    selectedImagePath = row.image_path;
    form.elements.month.value = String(row.month);
    form.elements.memory_date.value = row.memory_date || '';
    form.elements.title.value = row.title;
    form.elements.caption.value = row.caption;
    form.elements.tag.value = row.tag;
    form.elements.sort_order.value = row.sort_order;
    document.getElementById('image-label').textContent = 'Choose a new image to replace the current one, or leave blank.';
    document.getElementById('cancel-edit').hidden = false;
    form.scrollIntoView({behavior:'smooth', block:'start'});
  }

  async function upload(file, path) {
    const cleanName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9.-]+/g, '-').replace(/^-|-$/g, '');
    const key = `${path}/${crypto.randomUUID()}-${cleanName}`;
    const { error } = await supabase.storage.from('memory-assets').upload(key, file, {upsert:false, contentType:file.type});
    if (error) throw error;
    return key;
  }

  async function remove(id, rows) {
    const row = rows.find(item => item.id === id);
    if (!row || !window.confirm(`Delete “${row.title}” and its uploaded photo?`)) return;
    const { error } = await supabase.from('memories').delete().eq('id', id);
    if (error) return tell(error.message, true);
    await supabase.storage.from('memory-assets').remove([row.image_path]);
    tell('Memory deleted.');
    await refresh();
  }

  document.getElementById('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    tell('Signing in…');
    const { error } = await supabase.auth.signInWithPassword({email:document.getElementById('email').value, password:document.getElementById('password').value});
    if (error) return tell(error.message, true);
  });
  document.getElementById('logout').addEventListener('click', async () => { await supabase.auth.signOut(); });
  document.getElementById('cancel-edit').addEventListener('click', () => {
    editingId = null; selectedImagePath = null; form.reset(); document.getElementById('cancel-edit').hidden = true;
    document.getElementById('image-label').textContent = 'Choose a photo';
  });
  form.elements.image.addEventListener('change', () => {
    const file = form.elements.image.files[0];
    document.getElementById('image-label').textContent = file ? file.name : 'Choose a photo';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    tell('Saving memory…');
    try {
      const file = form.elements.image.files[0];
      if (!editingId && !file) throw new Error('Choose a photo before saving.');
      const imagePath = file ? await upload(file, 'photos') : selectedImagePath;
      const values = {
        month:Number(form.elements.month.value),
        memory_date:form.elements.memory_date.value || null,
        title:form.elements.title.value.trim(),
        caption:form.elements.caption.value.trim(),
        tag:form.elements.tag.value.trim(),
        image_path:imagePath,
        sort_order:Number(form.elements.sort_order.value || 0)
      };
      const result = editingId ? await supabase.from('memories').update(values).eq('id', editingId) : await supabase.from('memories').insert(values);
      if (result.error) throw result.error;
      tell('Memory saved.');
      form.reset(); editingId = null; selectedImagePath = null;
      document.getElementById('cancel-edit').hidden = true;
      document.getElementById('image-label').textContent = 'Choose a photo';
      await refresh();
    } catch (error) { tell(error.message || 'Could not save the memory.', true); }
  });
  document.getElementById('settings-form').addEventListener('submit', async event => {
    event.preventDefault();
    tell('Saving site settings…');
    try {
      const audio = document.getElementById('song-file').files[0];
      const songPath = audio ? await upload(audio, 'songs') : settings?.song_path || '';
      const values = {
        id:true,
        intro:document.getElementById('intro').value.trim(),
        love_letter:document.getElementById('love-letter-input').value,
        song_title:document.getElementById('song-title-input').value.trim(),
        song_artist:document.getElementById('song-artist-input').value.trim(),
        song_path:songPath,
        updated_at:new Date().toISOString()
      };
      const { data, error } = await supabase.from('site_settings').upsert(values).select().single();
      if (error) throw error;
      settings = data;
      await loadSettings();
      tell('Site settings saved.');
    } catch (error) { tell(error.message || 'Could not save settings.', true); }
  });

  async function updateSession(session) {
    document.getElementById('login-panel').hidden = Boolean(session);
    const isAdmin = session?.user?.app_metadata?.role === 'admin';
    document.getElementById('editor-panel').hidden = !isAdmin;
    document.getElementById('logout').hidden = !session;
    if (!session) return;
    if (!isAdmin) {
      tell('Signed in, but this account is not an admin yet. Add the admin role using the SQL instructions, then sign out and back in.', true);
      return;
    }
    const { data, error } = await supabase.from('site_settings').select('id').eq('id', true).maybeSingle();
    if (error) {
      tell(error.message.includes('row-level security') ? 'This account does not have admin access yet. Add the admin role using the SQL instructions.' : error.message, true);
      return;
    }
    await Promise.all([refresh(), loadSettings(), loadLetterResponses()]);
  }
  supabase.auth.onAuthStateChange((_event, session) => { window.setTimeout(() => updateSession(session), 0); });
  supabase.auth.getSession().then(({data}) => updateSession(data.session));
}
