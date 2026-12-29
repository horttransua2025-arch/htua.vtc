document.addEventListener('DOMContentLoaded', async () => {
    const box = document.querySelector('[data-db]');
    if (!box) return;
    const type = box.dataset.db;
    const say = text => { box.innerHTML = `<p>${text}</p>`; };
    if (!SHEETS[type]) return say('Розділ ще не підключено.');

    const parse = text => {
        const rows = [[]];
        let cell = '', q = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (q) {
                if (c !== '"') cell += c;
                else if (text[i + 1] === '"') { cell += '"'; i++; }
                else q = false;
            } else if (c === '"') q = true;
            else if (c === ',' || c === '\n') {
                rows[rows.length - 1].push(cell.trim());
                cell = '';
                if (c === '\n') rows.push([]);
            } else if (c !== '\r') cell += c;
        }
        rows[rows.length - 1].push(cell.trim());
        return rows.slice(1).filter(r => r[0]);
    };
    const esc = s => String(s || '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const url = s => /^https?:\/\//i.test(s || '');
    const img = (src, alt) => url(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">` : '';
    const link = (href, text) => url(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';

    const view = {
        drivers: ([nick, role, joined, tmp, photo, km]) =>
            `${img(photo, nick)}<h3>${esc(nick)}</h3><p>${esc(role)}</p>
             <small>${joined ? 'У VTC з ' + esc(joined) : ''}${km ? ' · ' + esc(km) + ' км' : ''}</small>${link(tmp, 'TruckersMP')}`,
        news: ([date, title, text, photo, more]) =>
            `${img(photo, title)}<small>${esc(date)}</small><h3>${esc(title)}</h3><p>${esc(text)}</p>${link(more, 'Детальніше')}`,
        gallery: ([photo, caption, author]) =>
            `${link(photo, img(photo, caption))}<p>${esc(caption)}</p><small>${esc(author)}</small>`,
        rules: ([num, title, text]) => `<h3>${esc(num)}. ${esc(title)}</h3><p>${esc(text)}</p>`
    };

    try {
        const res = await fetch(SHEETS[type], { cache: 'no-store' });
        if (!res.ok) throw new Error(res.status);
        const rows = parse(await res.text());
        if (type === 'news') rows.reverse();
        if (!rows.length) return say('Тут поки порожньо.');
        box.innerHTML = rows.map(r => `<article class="db-card">${view[type](r)}</article>`).join('');
    } catch (e) {
        console.error(e);
        say('Не вдалося завантажити дані.');
    }
});
