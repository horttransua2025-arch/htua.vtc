document.addEventListener('DOMContentLoaded', async () => {
    const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ8RacAef2RAJYsJHBGj8m001g-m4p3kA_WnxBhYh7nKDu02ZXD7U_bSfvYEsX5hpn9g1nxe7tV8B9W/pub?output=csv';
    const grid = document.getElementById('events-grid');
    const skeleton = document.getElementById('events-skeleton');
    if (!grid) return;

    function parseCSV(text) {
        const rows = [[]];
        let cell = '', quoted = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (quoted) {
                if (c !== '"') cell += c;
                else if (text[i + 1] === '"') { cell += '"'; i++; }
                else quoted = false;
            } else if (c === '"') quoted = true;
            else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
            else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
            else if (c !== '\r') cell += c;
        }
        rows[rows.length - 1].push(cell);
        return rows;
    }

    const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const isUrl = s => /^https?:\/\//i.test(s);
    const has = s => s && !['-', '—'].includes(s);

    // Порядок стовпців у таблиці (A = 0). Якщо переставите стовпці, змініть числа.
    const COL = { date: 2, type: 3, name: 4, org: 5, gather: 6, start: 7, from: 8, to: 9, dlc: 10,
        radio: 11, server: 12, truck: 13, cargo: 14, banner: 15, slot: 16, game: 17, distance: 18,
        trailer: 19, lead: 20, link: 21, important: 22 };

    function toEvent(row) {
        const ev = {};
        for (const key in COL) ev[key] = (row[COL[key]] || '').trim();
        const m = ev.date.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (!m || !ev.name) return null;
        ev.day = new Date(+m[3], m[2] - 1, +m[1]);
        return ev;
    }

    function buildCard(ev) {
        const card = document.createElement('article');
        card.className = 'event-card' + (ev.important && !/^(false|ні|0)$/i.test(ev.important) ? ' event-card--important' : '');
        const line = (label, value) => has(value) ? `<div><b>${label}:</b> ${esc(value)}</div>` : '';
        const link = (label, url) => isUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>` : '';
        card.innerHTML = `
            <div class="event-card__cover">
                <img src="${esc(isUrl(ev.banner) ? ev.banner : 'images/logo.png')}" alt="${esc(ev.name)}" loading="lazy" referrerpolicy="no-referrer">
                ${ev.type ? `<span class="event-card__type">${esc(ev.type)}</span>` : ''}
            </div>
            <div class="event-card__body">
                <h3 class="event-card__title">${esc(ev.name)}</h3>
                ${line('Дата', ev.date)}${line('Збір', ev.gather)}${line('Старт', ev.start)}
                ${line('Звідки', ev.from)}${line('Куди', ev.to)}
                <details><summary>Вся інформація</summary>
                    ${line('Організатор', ev.org)}${line('Сервер', ev.server)}${line('Гра', ev.game)}
                    ${line('Дистанція', ev.distance)}${line('DLC', ev.dlc)}${line('Вантажівка', ev.truck)}
                    ${line('Причіп', ev.trailer)}${line('Вантаж', ev.cargo)}${line('Відповідальний', ev.lead)}
                    ${isUrl(ev.radio) ? '' : line('Радіозв’язок', ev.radio)}
                </details>
                <div class="event-card__links">
                    ${link('Подія', ev.link)}${link('Маршрут', ev.banner)}${link('Слот', ev.slot)}${link('Радіо', ev.radio)}
                </div>
            </div>`;
        const img = card.querySelector('img');
        img.onerror = () => { img.onerror = null; img.src = 'images/logo.png'; };
        return card;
    }

    try {
        const res = await fetch(CSV_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(res.status);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const events = parseCSV(await res.text()).map(toEvent)
            .filter(ev => ev && ev.day >= today)
            .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
        grid.innerHTML = events.length ? '' : '<p>Запланованих подій поки немає.</p>';
        events.forEach(ev => grid.appendChild(buildCard(ev)));
    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p>Не вдалося завантажити події. Оновіть сторінку пізніше.</p>';
    } finally {
        if (skeleton) skeleton.remove();
    }
});
