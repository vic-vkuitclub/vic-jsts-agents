"use strict";
const w = window;
const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
const deck = $('.deck');
const slides = $$('.slide');
let current = 0;
const outline = $('#outline');
function sync(index) { current = Math.max(0, Math.min(slides.length - 1, index)); $('#page-index').textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`; $('#slide-name').textContent = slides[current].dataset.title || ''; $('.progress span').style.width = `${(current + 1) / slides.length * 100}%`; $('#prev').disabled = current === 0; $('#next').disabled = current === slides.length - 1; $$('.outline-list button').forEach((b, i) => b.classList.toggle('active', i === current)); }
function go(index) { index = Math.max(0, Math.min(slides.length - 1, index)); deck.scrollTo({ top: slides[index].offsetTop, behavior: 'instant' }); sync(index); }
let frame = 0;
deck.addEventListener('scroll', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { const y = deck.scrollTop; let i = 0; slides.forEach((s, n) => { if (Math.abs(s.offsetTop - y) < Math.abs(slides[i].offsetTop - y))
    i = n; }); sync(i); }); }, { passive: true });
$('#prev').onclick = () => go(current - 1);
$('#next').onclick = () => go(current + 1);
$('#outline-open').onclick = () => outline.showModal();
$('#outline-close').onclick = () => outline.close();
slides.forEach((s, i) => { const b = document.createElement('button'); b.className = 'btn'; const n = document.createElement('small'); n.textContent = String(i + 1).padStart(2, '0'); b.append(n, document.createTextNode(s.dataset.title || '')); b.onclick = () => { outline.close(); go(i); }; $('.outline-list').append(b); });
let isDark = false;
try {
    isDark = localStorage.getItem('vic-theme') === 'dark';
}
catch { }
;
document.body.classList.toggle('dark', isDark);
$('#theme').onclick = () => { isDark = !isDark; document.body.classList.toggle('dark', isDark); try {
    localStorage.setItem('vic-theme', isDark ? 'dark' : 'light');
}
catch { } };
$('#fullscreen').onclick = async () => { try {
    if (document.fullscreenElement)
        await document.exitFullscreen();
    else
        await document.documentElement.requestFullscreen();
}
catch { } };
document.addEventListener('keydown', e => { if (outline.open || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey)
    return; if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) {
    e.preventDefault();
    go(current + 1);
}
else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
    e.preventDefault();
    go(current - 1);
}
else if (e.key === 'Home') {
    e.preventDefault();
    go(0);
}
else if (e.key === 'End') {
    e.preventDefault();
    go(slides.length - 1);
}
else if (e.key.toLowerCase() === 'm') {
    outline.showModal();
}
else if (e.key.toLowerCase() === 'f') {
    $('#fullscreen').click();
} });
sync(0);
// Real isolated JavaScript execution. No DOM access, simulated browser dialogs.
const workerCode = `self.onmessage=async ({data})=>{let lines=[],i=0;const emit=(...a)=>{if(lines.length<150)lines.push(a.map(v=>{if(typeof v==='string')return v;if(v===undefined)return 'undefined';if(typeof v==='bigint')return String(v)+'n';if(typeof v==='number'&&!Number.isFinite(v))return String(v);try{return JSON.stringify(v,null,2)}catch{return String(v)}}).join(' '));};const c={log:emit,info:(...a)=>emit('[INFO]',...a),warn:(...a)=>emit('[WARN]',...a),error:(...a)=>emit('[ERROR]',...a),table:(v)=>{if(Array.isArray(v)){v.forEach((x,i)=>emit(i+':',x))}else emit(v)},clear:()=>{lines=[]}};const p=(msg)=>{const v=data.inputs[i++];emit('[prompt]',msg||'', '→',v===undefined?'null':v);return v===undefined?null:v};const a=(msg)=>emit('[alert]',msg);const f=(msg)=>{const v=data.confirm;emit('[confirm]',msg||'', '→',v);return v};try{const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;await new AsyncFunction('console','prompt','alert','confirm','fetch','XMLHttpRequest','WebSocket','importScripts', '"use strict";\\n'+data.code)(c,p,a,f,undefined,undefined,undefined,undefined);self.postMessage({ok:true,lines});}catch(e){self.postMessage({ok:false,lines:lines.concat(String(e))})}};`;
function execute(code, inputs, confirm, done) { const url = URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' })); let worker; try {
    worker = new Worker(url);
}
catch (e) {
    URL.revokeObjectURL(url);
    done(false, [String(e)]);
    return;
} let ended = false; const finish = (ok, lines) => { if (ended)
    return; ended = true; clearTimeout(timeout); worker.terminate(); URL.revokeObjectURL(url); done(ok, lines); }; const timeout = window.setTimeout(() => finish(false, ['Dừng sau 2 giây: kiểm tra vòng lặp vô hạn hoặc mã chạy quá lâu.']), 2000); worker.onmessage = e => finish(e.data.ok, e.data.lines); worker.onerror = e => finish(false, [e.message || 'Không thể chạy Worker. Hãy mở bằng localhost.']); worker.postMessage({ code, inputs, confirm }); }
function compile(source) { const ts = w.ts, libs = w.VIC_LIBS; if (!ts || !libs)
    throw new Error('Không tải được TypeScript compiler.'); const files = { ...libs, 'lesson.ts': source }; const opts = { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None, strict: true, noLib: true, skipLibCheck: true, noEmitOnError: true }; let emitted = ''; const host = { getSourceFile: (name, lang) => { const content = files[name.replace(/^\//, '')]; return content === undefined ? undefined : ts.createSourceFile(name, content, lang, true); }, getDefaultLibFileName: () => 'lib.es5.d.ts', writeFile: (name, text) => { if (name.endsWith('.js'))
        emitted = text; }, getCurrentDirectory: () => '', getDirectories: () => [], fileExists: (name) => Object.hasOwn(files, name.replace(/^\//, '')), readFile: (name) => files[name.replace(/^\//, '')], getCanonicalFileName: (name) => name, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n' }; const program = ts.createProgram(Object.keys(files), opts, host); const diagnostics = ts.getPreEmitDiagnostics(program).filter((d) => !d.file || d.file.fileName === 'lesson.ts'); const errors = diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error); const messages = errors.map((d) => { const p = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : null; return `${p ? 'Dòng ' + (p.line + 1) + ':' + (p.character + 1) + ' · ' : ''}TS${d.code}\n${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`; }); if (errors.length)
    return { ok: false, messages, code: '' }; program.emit(); return { ok: true, messages: [], code: emitted }; }
$$('.demo').forEach(d => { const editor = $('.editor', d), output = $('.output', d), run = $('.run', d), reset = $('.reset', d), initial = editor.value, mode = d.dataset.lang || 'js'; let token = 0; function render(status, text) { output.dataset.status = status; output.textContent = text; } reset.onclick = () => { token++; editor.value = initial; run.disabled = false; render('', 'Nhấn Chạy để xem kết quả.'); const p = $('.emitted', d); if (p)
    p.textContent = ''; }; editor.addEventListener('keydown', e => { if (e.key === 'Tab') {
    e.preventDefault();
    const s = editor.selectionStart, t = editor.selectionEnd;
    editor.setRangeText('  ', s, t, 'end');
} if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    run.click();
} }); run.onclick = () => { const own = ++token; run.disabled = true; render('', 'Đang xử lý…'); setTimeout(() => { if (own !== token)
    return; let code = editor.value; let prefix = ''; try {
    if (mode === 'ts') {
        const r = compile(code);
        if (!r.ok) {
            render('error', 'TYPE ERROR · Không thực thi\n\n' + r.messages.join('\n\n'));
            run.disabled = false;
            return;
        }
        code = r.code;
        prefix = '✓ Type check thành công\n\n';
        const p = $('.emitted', d);
        if (p)
            p.textContent = code;
    }
    const field = $('.demo-input', d), check = $('.demo-confirm', d);
    execute(code, field ? field.value.split('|').map(v => v.trim()) : [], check?.value !== 'false', (ok, lines) => { if (own !== token)
        return; render(ok ? 'ok' : 'error', prefix + (lines.join('\n') || '(Không có output)')); run.disabled = false; });
}
catch (e) {
    render('error', String(e));
    run.disabled = false;
} }, 25); }; const copy = $('.copy', d); if (copy)
    copy.onclick = async () => { try {
        await navigator.clipboard.writeText(editor.value);
        copy.textContent = 'Đã sao chép';
        setTimeout(() => copy.textContent = 'Copy', 900);
    }
    catch {
        editor.select();
    } }; });
$$('[data-stage-demo]').forEach(d => { let count = 0, stage = 'html'; const preview = $('.live-preview', d), value = $('.counter', d), btn = $('.counter-btn', d); $$('[data-stage]', d).forEach(b => b.onclick = () => { stage = b.dataset.stage || 'html'; count = 0; value.textContent = '0'; preview.classList.toggle('raw-ui', stage === 'html'); $$('[data-stage]', d).forEach(x => x.classList.toggle('active', x === b)); $('.stage-explain', d).textContent = stage === 'html' ? 'HTML tạo nội dung và nút.' : stage === 'css' ? 'CSS thay đổi giao diện, nút chưa tăng số.' : 'JS xử lý click và cập nhật giá trị.'; }); btn.onclick = () => { if (stage === 'js')
    value.textContent = String(++count); }; });
$$('[data-todo]').forEach(d => {  const seed = [{ id: 1, title: 'Học JavaScript', completed: true }, { id: 2, title: 'Học TypeScript', completed: false }, { id: 3, title: 'Làm website', completed: false }]; let tasks = seed.map(x => ({ ...x })); let nextId = 4; let filter = 'all'; const list = $('.task-list', d); const input = $('.task-input', d); function draw() { list.replaceChildren(); tasks.filter(t => filter === 'all' || (filter === 'done' ? t.completed : !t.completed)).forEach(t => { const r = document.createElement('div'); r.className = 'task-row' + (t.completed ? ' done' : ''); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = t.completed; c.setAttribute('aria-label', 'Hoàn thành ' + t.title); c.onchange = () => { t.completed = c.checked; draw(); }; const s = document.createElement('span'); s.textContent = t.title; const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Xóa'; b.onclick = () => { tasks = tasks.filter(x => x.id !== t.id); draw(); }; r.append(c, s, b); list.append(r); }); if (!list.children.length)
    list.textContent = 'Không có công việc.'; $('.task-count', d).textContent = `${tasks.filter(t => t.completed).length}/${tasks.length} hoàn thành`; } ; $('.task-add', d).onclick = () => { if (input.value.trim()) {
    tasks.push({ id: nextId++, title: input.value.trim(), completed: false });
    input.value = '';
    draw();
} }; input.onkeydown = e => { if (e.key === 'Enter')
    $('.task-add', d).click(); }; $$('[data-filter]', d).forEach(b => b.onclick = () => { filter = b.dataset.filter || 'all'; $$('[data-filter]', d).forEach(x => x.classList.toggle('active', x === b)); draw(); }); $('.task-reset', d).onclick = () => { tasks = seed.map(x => ({ ...x })); nextId = 4; filter = 'all'; $$('[data-filter]', d).forEach(b => b.classList.toggle('active', b.dataset.filter === 'all')); draw(); }; draw(); });
