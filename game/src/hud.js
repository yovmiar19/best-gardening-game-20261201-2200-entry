// The DOM overlay for Terrace Almanac: season ribbon, the 120-day almanac
// calendar, seed tray, harvest crate, can gauge, toasts and day-end cards.
import { DAYS_PER_SEASON, SEASONS, FROST_DAY } from './calendar.js';
import { CAN_CAPACITY } from './water.js';
import { CROP_IDS } from './crops.js';

function $(id) {
  return document.getElementById(id);
}

export function createHud() {
  // Build the almanac: four rows (one per season) of thirty day cells.
  const rowsEl = $('calendar-rows');
  const cells = [];
  SEASONS.forEach((season, s) => {
    const row = document.createElement('div');
    row.className = 'cal-row';
    const label = document.createElement('span');
    label.className = 'cal-label';
    label.textContent = season.slice(0, 3).toUpperCase();
    row.appendChild(label);
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d;
      const cell = document.createElement('span');
      cell.className = `cal-cell ${season.toLowerCase()}`;
      if (day === FROST_DAY) cell.classList.add('frost');
      cell.title = `${season} Day ${d}`;
      row.appendChild(cell);
      cells.push(cell);
    }
    rowsEl.appendChild(row);
  });

  let toastTimer = 0;
  const hud = {
    last: {},
    toast(text, ms = 4000) {
      const el = $('toast');
      el.textContent = text;
      el.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => el.classList.remove('show'), ms);
    },
    update(game) {
      const { calendar, inventory, can } = game;
      const set = (key, value, apply) => {
        if (hud.last[key] !== value) {
          hud.last[key] = value;
          apply(value);
        }
      };
      set('season', calendar.seasonName(), (v) => { $('season-name').textContent = v.toUpperCase(); });
      set('dayline', `Day ${calendar.dayOfSeason()} of 30 · Year day ${calendar.day}`, (v) => { $('season-day').textContent = v; });
      set('frost', calendar.daysToFrost(), (v) => {
        $('frost-note').textContent = v > 0
          ? `\u2744 First frost in ${v} day${v === 1 ? '' : 's'}`
          : v === 0 ? '\u2744 First frost TODAY — harvest now!' : '\u2744 Frost has come — the year is ending';
      });
      set('coins', inventory.coins, (v) => { $('coins-value').textContent = String(v); });
      set('calday', calendar.day, (day) => {
        cells.forEach((cell, i) => {
          cell.classList.toggle('today', i + 1 === day);
          cell.classList.toggle('past', i + 1 < day);
        });
      });
      for (const id of CROP_IDS) {
        set(`seed-${id}`, inventory.seeds[id], (v) => {
          document.querySelector(`.seed-card[data-seed="${id}"] .seed-count`).textContent = `x${v}`;
        });
        set(`crate-${id}`, inventory.harvest[id], (v) => { $(`crate-${id}`).textContent = String(v); });
      }
      set('selected', inventory.selected, (v) => {
        document.querySelectorAll('.seed-card').forEach((el) => {
          el.classList.toggle('selected', el.dataset.seed === v);
        });
      });
      set('earned', inventory.earned, (v) => { $('crate-earned').textContent = `${v}c`; });
      set('can', can.level, (v) => {
        $('can-label').textContent = `WATERING CAN · ${v} / ${CAN_CAPACITY}`;
        $('can-fill').style.width = `${(v / CAN_CAPACITY) * 100}%`;
      });
    },
    showDayCard(summary, onContinue) {
      $('daycard-title').textContent = summary.title;
      $('daycard-lines').innerHTML = summary.lines.map((line) => `<div>${line}</div>`).join('');
      $('daycard-sub').textContent = summary.sub;
      $('daycard-btn').textContent = summary.button;
      $('daycard').classList.remove('hidden');
      const btn = $('daycard-btn');
      btn.onclick = () => {
        $('daycard').classList.add('hidden');
        onContinue();
      };
    },
    hideIntro() {
      $('intro').classList.add('hidden');
    },
    showIntro() {
      $('intro').classList.remove('hidden');
    },
  };
  return hud;
}
