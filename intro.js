/* Vorspann: Der alte Hemm erzählt, wie die Welt zerbrach, in fünf gemalten Bildern. */
(function (root) {
  'use strict';

  const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M0 0h640v280H0z" fill="url(#${id})"/>`;
  const stars = (pts) => `<g fill="#dfe8ff">${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  const house = (x, y, s, wall, roof) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0h40v-28H0z" fill="${wall}"/><path d="M-5-26L20-48 45-26z" fill="${roof}"/><path d="M8 0v-14h9V0z" fill="#2a1a14"/><path d="M24-20h9v9h-9z" fill="#ffd98a"/></g>`;
  const folk = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cy="-22" r="5"/><path d="M-7 0l3-16h8l3 16z"/></g>`;
  /* Treibende Insel: flacher Deckel, spitzer Fels darunter */
  const isle = (x, y, s, top, rock, on = '') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0L-42 24-18 30-4 58 14 30 40 22 60 0z" fill="${rock}"/><ellipse rx="60" ry="11" fill="${top}"/>${on}</g>`;
  const ship = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse rx="44" ry="17"/><path d="M-40 0l-16-14v28zM-16 22h32l-6 11h-20z"/><path d="M-18 14l6 9M18 14l-6 9" stroke="${c}" stroke-width="2"/></g>`;

  const SCENES = [
    { title: 'Davor', text: 'Du willst wissen, wie es früher war? Der Boden trug uns. Man ging los und kam an. Keiner hat darüber nachgedacht.',
      art: sky('i1', '#6d8fc4', '#f6c98a')
        + '<circle cx="480" cy="150" r="42" fill="#ffe9b0"/><path d="M0 190q120-70 250-20t220-30 170 20v120H0z" fill="#6f8a63"/><path d="M0 215q160-45 330-5t310-10v80H0z" fill="#4f6b45"/>'
        + '<path d="M300 280q10-40 80-55t40-40" stroke="#d8b98a" stroke-width="14" fill="none"/>'
        + house(90, 222, 1.3, '#e8d6b4', '#a5452f') + house(170, 214, 1, '#d9c49c', '#7d3b2c') + house(215, 224, 1.15, '#efe0c2', '#b05a34')
        + '<path d="M546 232v-44" stroke="#4a3020" stroke-width="9"/><circle cx="546" cy="172" r="30" fill="#3f5c36"/><circle cx="524" cy="188" r="18" fill="#47663d"/>'
        + folk(330, 262, 1.2, '#33241f') + folk(350, 264, 0.8, '#5a2f26') + folk(398, 224, 0.7, '#33241f') },
    { title: 'Die Schlacht', text: 'Dann kam der Krieg um den Äther. Am letzten Tag brannte der Himmel, und unter unseren Füßen riss die Welt auseinander.',
      art: sky('i2', '#1c0a14', '#a8341f')
        + ship(120, 70, 1.2, '#140a10') + ship(470, 48, 0.85, '#1d0d14') + ship(330, 105, 0.55, '#24101a')
        + '<path d="M168 76L330 105M430 56L250 190M130 90l90 150" stroke="#ffd98a" stroke-width="3" opacity=".85"/>'
        + '<g fill="#ffb24a"><path d="M330 82l9 16 19-4-12 15 12 15-20-3-8 17-7-17-19 3 12-15-12-15 18 4z"/><circle cx="250" cy="190" r="12" opacity=".8"/></g>'
        + '<path d="M0 208l150-12 90 18 46 66H0zM640 196l-170 6-82 24-34 54h286z" fill="#2a161a"/>'
        + '<path d="M240 214l46 66h68l34-54-52 12-20-26-30 22z" fill="#5ff0d0" opacity=".85"/><path d="M240 214l30 26-8 20 24 20M388 226l-30 24 10 14-14 16" stroke="#eaffff" stroke-width="3" fill="none"/>'
        + '<g fill="#2a161a"><path d="M268 176l26-8 10 20-24 10zM344 150l20 4-6 18zM312 206l18-6 4 16-16 4z"/></g>'
        + house(60, 204, 1, '#1a0d10', '#1a0d10') + folk(520, 200, 1.1, '#0e0608') + folk(545, 199, 0.8, '#0e0608') },
    { title: 'Danach', text: 'Was blieb, treibt. Inseln, Trümmer, halbe Straßen mit halben Häusern. Und da draußen lauert, was vorher nicht da war.',
      art: sky('i3', '#05061a', '#1d2350')
        + stars([[40, 40, 1.5], [110, 90, 1], [200, 30, 1.2], [290, 70, 1], [360, 24, 1.6], [430, 110, 1], [560, 34, 1.3], [610, 120, 1], [70, 230, 1], [330, 250, 1.4], [590, 240, 1]])
        + '<path d="M640 190c-60-10-60-110-140-100s-40 90-110 80-50-60-30-90c-50 30-40 130 40 130s70-70 120-80 40 90 120 100z" fill="#2c1440"/><path d="M360 80l-22-24 34 8 8-26 10 30 22-8-14 30z" fill="#3a1b52"/><circle cx="374" cy="80" r="6" fill="#ff5a7a"/>'
        + isle(140, 170, 1.5, '#4d6a58', '#2e2a40', house(-30, -2, 0.9, '#8a7d6a', '#5c2f28') + '<path d="M16-2v-22l8 6 6-10v26z" fill="#6f6456"/>')
        + isle(300, 215, 0.8, '#4a5a50', '#262238', '<path d="M-20-2v-30M8-2v-18" stroke="#8a7d6a" stroke-width="5"/>')
        + isle(520, 235, 0.9, '#44584c', '#232036') + isle(60, 70, 0.45, '#3b4c48', '#201d32')
        + '<g fill="#3a3550"><path d="M230 120l18-8 6 16-16 6zM452 210l14 2-6 14zM258 144l9-3 2 9z"/></g>' },
    { title: 'Das Leben geht weiter', text: 'Aber morgens wird wieder Brot gebacken. Kinder spielen auf den Stegen. Die Leute wollen nicht viel: ein Dach, das hält, und eine Nacht ohne Alarm.',
      art: sky('i4', '#2d3f70', '#f0a97c')
        + stars([[60, 30, 1], [180, 52, 1.2], [590, 40, 1]])
        + isle(130, 190, 1.7, '#6f8a63', '#4a3a44', house(-42, -2, 1, '#e8d6b4', '#a5452f') + house(8, -1, 0.8, '#d9c49c', '#7d3b2c'))
        + isle(505, 200, 1.6, '#6f8a63', '#4a3a44', house(-10, -2, 1.1, '#efe0c2', '#b05a34'))
        + '<path d="M228 190q95 30 180 8" stroke="#5a4030" stroke-width="9" fill="none"/><path d="M228 168q95 30 180 8M250 176v22M290 185v22M330 189v22M370 186v22" stroke="#5a4030" stroke-width="2" fill="none"/>'
        + folk(285, 200, 1, '#2c1c22') + folk(308, 204, 0.75, '#7a2f26') + folk(328, 204, 0.7, '#1f4a5c') + '<circle cx="345" cy="176" r="6" fill="#e9b95b"/>'
        + '<g fill="#e9e2ee" opacity=".65"><circle cx="103" cy="102" r="9"/><circle cx="114" cy="84" r="12"/><circle cx="132" cy="64" r="15"/></g><path d="M96 130v-20h10v26z" fill="#4a3030"/>'
        + '<path d="M522 128q40 14 80 4" stroke="#3a2a28" stroke-width="1.5" fill="none"/><path d="M537 133h14v17h-14zM562 136h11v13h-11z" fill="#e8e0d0"/>' },
    { title: 'Der Ruf', text: 'Der Rat hat nicht einmal ein Dach. Die Stadt wartet auf jemanden, der vorangeht. Vielleicht auf dich.',
      art: sky('i5', '#0a0d24', '#3b3a6e')
        + stars([[50, 40, 1.2], [140, 24, 1], [240, 66, 1.4], [450, 30, 1], [530, 80, 1.3], [604, 36, 1]])
        + '<path d="M292 280V92l28-52 28 52v188z" fill="#1b1a33"/><path d="M280 98h80v9h-80zM284 160h72v8h-72z" fill="#2b2950"/><circle cx="320" cy="34" r="9" fill="#eaffff"/><circle cx="320" cy="34" r="22" fill="#5ff0d0" opacity=".28"/><circle cx="320" cy="34" r="44" fill="#5ff0d0" opacity=".1"/>'
        + '<path d="M180 280v-86h34v-24h30v38h48v72zM348 280v-92h38v26h26v-48h30v30h34v84z" fill="#222142"/>'
        + '<g fill="#ffd98a"><path d="M314 122h12v16h-12zM314 186h12v16h-12zM196 212h9v11h-9zM226 190h9v11h-9zM262 236h9v11h-9zM366 208h9v11h-9zM420 186h9v11h-9zM454 232h9v11h-9z"/></g>'
        + ship(520, 118, 1.1, '#11112a') + '<circle cx="524" cy="146" r="3" fill="#ffd98a"/>'
        + '<g>' + [[40, 2.6], [95, 2.2], [150, 2.8], [205, 2.1], [430, 2.2], [485, 2.8], [545, 2.3], [600, 2.7]].map(([x, s]) => folk(x, 282, s, '#07071a')).join('') + '</g>' },
  ];

  /* Zeigt den Vorspann im gegebenen Dialog; done() nach dem letzten Bild oder beim Überspringen. */
  function play(modal, face, done) {
    let i = 0;
    const show = () => {
      const s = SCENES[i], last = i === SCENES.length - 1;
      const words = s.text.split(/(?<=[.?!])\s+/).map((t, n) => `<span style="animation-delay:${0.3 + n * 1.1}s">${t}</span>`).join(' ');
      modal(`<figure><svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${s.title}">${s.art}</svg></figure>
        <h2>${s.title}</h2>
        <div class="teller">${face}<p aria-live="polite">${words}</p></div>
        <div class="foot"><button data-skip class="quiet">Überspringen</button>
          <span class="dots" aria-label="Bild ${i + 1} von ${SCENES.length}">${SCENES.map((_, n) => `<i${n === i ? ' class="on"' : ''}></i>`).join('')}</span>
          <button data-next class="primary">${last ? 'Champion wählen' : 'Weiter'}</button></div>`, (b) => {
        if (b.hasAttribute('data-skip') || last) done();
        else { i++; show(); }
      }, 'intro');
      const next = document.querySelector('#dlg [data-next]');
      if (next) next.focus();
    };
    show();
  }

  root.AetherIntro = { play };
})(window);
