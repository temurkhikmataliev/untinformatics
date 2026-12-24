/* Математика: запись формул, страницы уровней, тренировка, прогресс.
   Задачи лежат в math/levels.js, игра с котом — в math/game.js, оформление — в math/math.css. */
(function(){
'use strict';
const {h, $$, plural} = ENT;
const S = ENT.state;
const M = ENT.math = {levels:[]};

/* ---------- формулы: `[3|4]`, `x^2`, `√{5}` → HTML ---------- */
const FN = /^(sin|cos|ctg|tg|log|lg|ln)/;
const closing = (s, i, o, c) => { let d = 0; for (let j = i; j < s.length; j++){ if (s[j] === o) d++; else if (s[j] === c && !--d) return j; } return -1; };
function splitTop(s, ch){ let d = 0; for (let i = 0; i < s.length; i++){ const c = s[i]; if ('[{('.includes(c)) d++; else if (']})'.includes(c)) d--; else if (c === ch && !d) return i; } return -1; }
const simple = s => /^(\d+(\.\d+)?|[a-zα]|\d+°)$/.test(s);
function f(s){
  let out = '', i = 0, prev = '';           // prev — последний значимый символ, нужен для знака «минус»
  const unary = () => prev === '' || '(=<>≤≥≠+-*:;|['.includes(prev);
  while (i < s.length){
    const c = s[i], rest = s.slice(i);
    if (rest.startsWith('<<')){             // система уравнений
      const j = s.indexOf('>>', i);
      out += '<span class="m-sys">' + s.slice(i + 2, j).split(';;').map(r => `<span>${f(r.trim())}</span>`).join('') + '</span>';
      i = j + 2; prev = ')'; continue;
    }
    if (c === '['){
      const j = closing(s, i, '[', ']'), inner = j > 0 ? s.slice(i + 1, j) : '', k = splitTop(inner, '|');
      if (k > 0){
        out += `<span class="m-fr"><span>${f(inner.slice(0, k))}</span><span>${f(inner.slice(k + 1))}</span></span>`;
        i = j + 1; prev = ')'; continue;
      }
    }
    if (rest.startsWith('√{')){
      const j = closing(s, i + 1, '{', '}');
      out += `<span class="m-rt"><span>√</span><span>${f(s.slice(i + 2, j))}</span></span>`;
      i = j + 1; prev = ')'; continue;
    }
    if (c === '^' || c === '_'){
      let a, j;
      if (s[i + 1] === '{'){ j = closing(s, i + 1, '{', '}'); a = s.slice(i + 2, j); j++; }
      else { a = /^(\d+|.)/.exec(s.slice(i + 1))[0]; j = i + 1 + a.length; }
      const t = c === '^' ? 'sup' : 'sub';
      out += `<${t}>${f(a)}</${t}>`; i = j;
      if (c === '_' || /^\^\{?\d/.test(rest)){
        const fn = /(sin|cos|ctg|tg|log)$/.test(s.slice(0, s.lastIndexOf(c, i - 1)));
        if (fn){ const r = arg(s, i); out += '\u2009' + r[0]; i = r[1]; }
      }
      prev = ')'; continue;
    }
    const fn = FN.exec(rest);
    if (fn){
      if (/[\da-zα)]/.test(prev)) out += '\u2009';
      out += fn[0]; i += fn[0].length; prev = 'x';
      if (s[i] !== '_' && s[i] !== '^'){ const r = arg(s, i); out += '\u2009' + r[0]; i = r[1]; if (r[0]) prev = ')'; }
      continue;
    }
    if (c === '('){
      const j = closing(s, i, '(', ')');
      if (j > 0 && s.slice(i, j).includes('|')){
        out += `<span class="m-big">(</span>${f(s.slice(i + 1, j))}<span class="m-big">)</span>`;
        i = j + 1; prev = ')'; continue;
      }
    }
    if (c === '-'){ out += unary() ? '−\u2060' : ' − '; }
    else if (c === '+'){ out += unary() ? '+' : ' + '; }
    else if (c === '*') out += ' · ';
    else if (c === ':') out += ' : ';
    else if (rest.startsWith('<=')){ out += ' ≤ '; i++; }
    else if (rest.startsWith('>=')){ out += ' ≥ '; i++; }
    else if (c === '=' || c === '≤' || c === '≥' || c === '≠' || c === '∪') out += ` ${c} `;
    else if (c === '<') out += ' &lt; ';
    else if (c === '>') out += ' &gt; ';
    else if (c === '&') out += '&amp;';
    else if (c === ';') out += '; ';
    else if (c === '.' && /\d/.test(prev) && /\d/.test(s[i + 1] || '')) out += ',';
    else if (/[a-zA-Zα]/.test(c)) out += `<i>${c}</i>`;
    else if (c === ' ') { if (!/ $/.test(out)) out += ' '; }
    else out += c;
    if (c !== ' ') prev = c;
    i++;
  }
  return out.replace(/ {2,}/g, ' ');
}
/* аргумент функции: у простых (число, буква, градусы) скобки не нужны */
function arg(s, i){
  if (s[i] !== '(') return ['', i];
  const j = closing(s, i, '(', ')'), a = s.slice(i + 1, j);
  return [simple(a) ? f(a) : a.includes('|') ? `<span class="m-big">(</span>${f(a)}<span class="m-big">)</span>` : `(${f(a)})`, j + 1];
}
M.f = s => `<span class="m">${f(String(s))}</span>`;
/* текст, где формулы стоят в обратных кавычках */
M.text = s => String(s).replace(/`([^`]+)`/g, (_, x) => M.f(x));

/* ---------- уровни и прогресс ---------- */
M.level = def => {
  def.items = [];
  def.groups.forEach((g, gi) => g.items.forEach((it, i) => def.items.push({id:`m${def.id}-${gi + 1}:${i}`, g, q:it[0], a:it[1], w:it.slice(2)})));
  M.levels[def.id - 1] = def;
};
const key = id => 'math:L' + id;
M.res = id => S.games[key(id)] || {st:0, best:0, n:0};
M.stars = () => M.levels.reduce((s, l) => s + (M.res(l.id).st || 0), 0);
M.isOpen = id => id === 1 || M.res(id).st > 0 || M.res(id - 1).st > 0 || !!(S.games['math:open'] || {})[id];
M.open = id => { S.games['math:open'] = Object.assign({}, S.games['math:open'], {[id]:1}); ENT.save(); };
M.current = () => (M.levels.find(l => M.isOpen(l.id) && !M.res(l.id).st) || M.levels[M.levels.length - 1]).id;
M.saveGame = (id, st, fish) => {
  const r = M.res(id);
  S.games[key(id)] = {st:Math.max(r.st || 0, st), best:Math.max(r.best || 0, fish), n:(r.n || 0) + 1, t:Date.now()};
  S.games['math:fish'] = (S.games['math:fish'] || 0) + fish;
  ENT.save();
};
M.stat = l => { let done = 0, ok = 0; l.items.forEach(q => { const a = S.ans[q.id]; if (a){ done++; if (a.s === 1) ok++; } }); return {n:l.items.length, done, ok}; };
/* сводка для базы: её видит учитель */
M.summary = () => {
  const lv = {};
  M.levels.forEach(l => { const s = M.stat(l), r = M.res(l.id); if (s.done || r.n) lv[l.id] = [r.st || 0, s.done, s.ok, s.n, r.n || 0]; });
  return {st:M.stars(), max:M.levels.length * 3, lv};
};
const starRow = n => h('span', {class:'m-stars', role:'img', 'aria-label':`${n} из 3 звёзд`}, [1, 2, 3].map(i => h('i', {class:i <= n ? 'on' : ''}, '★')));
M.starRow = starRow;
/* блок «Математика» в кабинете ученика и у учителя */
M.report = sum => {
  if (!sum || !Object.keys(sum.lv || {}).length) return h('p', {class:'muted'}, 'К математике ещё не приступали.');
  return h('div', {}, h('p', {}, 'Собрано звёзд: ', h('b', {}, `${sum.st} из ${sum.max}`)),
    h('div', {class:'tw'}, h('table', {class:'m-rep'},
      h('tr', {}, ['Уровень', 'Звёзды', 'Решено задач', 'Верно', 'Игр'].map(x => h('th', {}, x))),
      M.levels.filter(l => sum.lv[l.id]).map(l => { const [st, d, ok, n, g] = sum.lv[l.id]; return h('tr', {}, h('td', {}, `${l.id}. ${l.title}`), h('td', {}, starRow(st)), h('td', {}, `${d} / ${n}`), h('td', {}, d ? Math.round(ok / d * 100) + '%' : '—'), h('td', {}, String(g))); }))));
};

/* ---------- карта уровней ---------- */
const TITLE = 'Математика — игра с котом Синусом';
ENT.route(/^\/math$/, el => {
  ENT.setAcc({color:'#e0762f'}); document.title = TITLE;
  const cur = M.current(), stars = M.stars(), fish = S.games['math:fish'] || 0;
  const cat = M.Cat({hat:M.hat()}), started = stars > 0;
  const total = M.levels.reduce((s, l) => s + l.items.length, 0);
  el.append(h('div', {class:'wrap'},
    h('section', {class:'m-hero'},
      h('div', {class:'m-hero-cat'}, cat.svg(150, 150)),
      h('div', {class:'m-say'},
        h('h1', {}, 'Привет, я кот Синус!'),
        h('p', {}, started ? `У тебя уже ${stars} ${plural(stars, ['звезда', 'звезды', 'звёзд'])}. Дальше нас ждёт «${M.levels[cur - 1].place}».`
          : 'Помоги мне перебраться через 15 миров. Я задаю вопросы, а каждый твой верный ответ поднимает из воды новый остров.'),
        h('div', {class:'row'},
          h('a', {class:'btn pri', href:`#/math/${cur}/game`}, started ? `Играть: уровень ${cur}` : 'Начать игру'),
          h('span', {class:'pill'}, `★ ${stars} из ${M.levels.length * 3}`), h('span', {class:'pill'}, `Рыбок: ${fish}`)))),
    h('div', {class:'sec-h'}, h('h2', {}, 'Уровни'), h('span', {class:'muted small'}, `${total} ${plural(total, ['задача', 'задачи', 'задач'])}`)),
    h('div', {class:'m-map'}, M.levels.map(l => {
      const r = M.res(l.id), open = M.isOpen(l.id);
      return h('a', {class:'m-lv' + (open ? '' : ' lock') + (l.id === cur ? ' cur' : ''), href:`#/math/${l.id}`, style:`--acc:${l.color}`},
        h('span', {class:'m-ic', html:M.f(l.icon)}),
        h('span', {class:'m-lt'}, h('small', {}, `Уровень ${l.id} · ${l.place}`), h('b', {}, l.title), h('span', {class:'muted'}, l.short)),
        h('span', {class:'m-lb'}, open ? starRow(r.st || 0) : h('span', {class:'pill'}, 'игра закрыта'), l.id === cur ? h('span', {class:'pill acc'}, 'кот ждёт здесь') : null));
    })),
    h('div', {class:'sec-h'}, h('h2', {}, 'Гардероб кота'), h('span', {class:'muted small'}, 'новые вещи открываются за звёзды')),
    wardrobe(cat)));
  cat.start(); cat.mood('happy');
});
M.HATS = [['scarf', 'Шарф', 0], ['cap', 'Кепка', 5], ['glasses', 'Очки', 12], ['crown', 'Корона', 24], ['space', 'Шлем космонавта', 36]];
M.hat = () => { const w = S.games['math:hat'] || 'scarf', d = M.HATS.find(x => x[0] === w); return d && M.stars() >= d[2] ? w : 'scarf'; };
function wardrobe(cat){
  const box = h('div', {class:'m-hats'}), st = M.stars();
  M.HATS.forEach(([id, name, need]) => {
    const c = M.Cat({hat:id});
    const b = h('button', {type:'button', class:'m-hat' + (M.hat() === id ? ' on' : ''), disabled:st < need, onclick:() => {
      S.games['math:hat'] = id; ENT.save(); cat.hat(id); $$('.m-hat', box).forEach(x => x.classList.toggle('on', x === b));
    }}, c.svg(74, 74), h('b', {}, name), h('span', {}, st < need ? `нужно ★ ${need}` : 'надеть'));
    box.append(b);
  });
  return box;
}

/* ---------- страница уровня: теория, тренировка, игра ---------- */
ENT.route(/^\/math\/(\d+)(?:\/(theory|train|game|jump))?$/, (el, id, tab) => {
  const l = M.levels[id - 1]; if (!l) return location.hash = '#/math';
  tab ||= 'theory'; ENT.setAcc(l); document.title = `${l.title} — математика`;
  const s = M.stat(l), body = h('div');
  const tabs = [['theory', 'Теория'], ['train', 'Тренировка', s.n], ['game', 'Игра с котом']];
  const on = tab === 'jump' ? 'game' : tab;
  el.append(h('div', {class:'wrap', style:'max-width:920px'},
    h('div', {class:'crumbs'}, h('a', {href:'#/math'}, 'Математика'), '›', h('span', {}, `Уровень ${l.id}`)),
    on === 'game' ? null : h('div', {class:'thead'}, h('div', {class:'row'}, h('span', {class:'pill acc'}, `Уровень ${l.id} · ${l.place}`), starRow(M.res(l.id).st || 0)), h('h1', {}, l.title)),
    h('div', {class:'tabs' + (on === 'game' ? ' m-tight' : '')}, tabs.map(([k, t, n]) => h('button', {class:k === on ? 'on' : '', onclick:() => { location.hash = `#/math/${l.id}/${k}`; }}, t, n ? h('span', {}, String(n)) : null))),
    body));
  if (tab === 'theory'){
    const th = h('div', {class:'th', html:M.text(l.theory)});
    body.append(th); ENT.enhance(th);
    body.append(h('div', {class:'row', style:'margin-top:26px'}, h('a', {class:'btn pri', href:`#/math/${l.id}/game`}, 'Играть с котом'), h('a', {class:'btn', href:`#/math/${l.id}/train`}, 'Потренироваться')));
  } else if (tab === 'train') body.append(train(l));
  else if (tab === 'game' && !M.isOpen(l.id)) body.append(lockCard(l));
  else M.play(body, l, tab === 'jump' && !M.isOpen(l.id));
});
function lockCard(l){
  const c = M.Cat({hat:M.hat()}); c.mood('think'); c.start();
  return h('div', {class:'m-end'}, c.svg(130, 130), h('h2', {}, 'Сюда мы ещё не доплыли'),
    h('p', {class:'muted'}, `Получи хотя бы одну звезду на уровне ${l.id - 1}. Или ответь на 5 моих вопросов без единой ошибки, и я пущу тебя сразу.`),
    h('div', {class:'row', style:'justify-content:center'}, h('a', {class:'btn pri', href:`#/math/${l.id}/jump`}, 'Испытание: 5 вопросов'), h('a', {class:'btn', href:`#/math/${l.id - 1}/game`}, `К уровню ${l.id - 1}`)));
}
/* текст вопроса целиком: «Решите уравнение: …» */
M.qHtml = q => (q.g.ask ? `<span class="m-ask">${M.text(q.g.ask)}</span>` : '') + `<span class="${q.g.ask ? 'm-ex' : ''}">${M.text(q.q)}</span>`;
function train(l){
  const box = h('div'), list = h('div'), stat = h('span', {class:'small muted'}), seg = h('div', {class:'seg'});
  let filter = 'all';
  [['all', 'Все'], ['new', 'Нерешённые'], ['bad', 'Мои ошибки']].forEach(([k, t]) => seg.append(h('button', {type:'button', class:k === filter ? 'on' : '', onclick:e => { filter = k; $$('button', seg).forEach(b => b.classList.toggle('on', b === e.currentTarget)); draw(); }}, t)));
  const paint = () => { const s = M.stat(l); stat.textContent = `решено ${s.done} из ${s.n} · верно ${s.ok}`; };
  const draw = () => {
    list.replaceChildren(); paint();
    l.groups.forEach(g => {
      const qs = l.items.filter(q => q.g === g && (filter === 'all' || (filter === 'new' ? !S.ans[q.id] : S.ans[q.id] && S.ans[q.id].s < 1)));
      if (!qs.length) return;
      list.append(h('h3', {class:'m-gt'}, g.t));
      qs.forEach(q => list.append(ENT.renderQ({id:q.id, q:M.qHtml(q), o:[q.a, ...q.w].map(M.f), a:0, html:true, e:M.text(g.hint)}, {num:l.items.indexOf(q) + 1, onAnswer:paint})));
    });
    if (!list.children.length) list.append(h('div', {class:'empty'}, filter === 'bad' ? 'Ошибок нет — отлично!' : 'Здесь пусто: всё решено.'));
  };
  box.append(h('div', {class:'qtools'}, seg, h('div', {class:'sp'}), stat), list); draw();
  return box;
}

/* карточка на главной странице сайта */
M.homeCard = () => {
  const c = M.Cat({hat:M.hat()}); c.start(); const st = M.stars();
  return h('a', {class:'m-home', href:'#/math'}, c.svg(104, 104),
    h('div', {}, h('b', {}, 'Математика с котом Синусом'), h('span', {}, 'Игра-путешествие: 15 уровней от быстрого счёта до логарифмов.')),
    h('span', {class:'btn pri'}, st ? `Продолжить · ★ ${st}` : 'Играть'));
};
})();
