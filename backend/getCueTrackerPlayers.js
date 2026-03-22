/**
 * Jednorazowy skrypt: scrapuje listę graczy z CueTracker (A-Z).
 * Wynik: cuetracker-players.json
 *
 * Użycie: node scrapeCuetracker.js
 * Wymaga: cheerio, "type": "module" w package.json
 */

import { load } from 'cheerio';
import { writeFileSync } from 'fs';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DELAY_MS = 1500;
const BASE_URL = 'https://cuetracker.net/players';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parsePlayers(html) {
  const $ = load(html);
  const players = [];

  $('#main_table tbody tr').each((_, row) => {
    const cells = $(row).find('td');
    if (cells.length < 3) return;

    const firstNameCell = $(cells[1]);
    const lastNameCell = $(cells[2]);

    const link =
      firstNameCell.find('a').attr('href') ||
      lastNameCell.find('a').attr('href');
    if (!link) return;

    const slug = link.replace(/^.*\/Players\//i, '');
    if (!slug) return;

    const firstName = firstNameCell.find('a').text().trim();
    const lastName = lastNameCell.find('a').text().trim();
    const fullName = `${firstName} ${lastName}`.trim();

    if (fullName) {
      players.push({ name: fullName, slug });
    }
  });

  return players;
}

async function scrapeLetter(letter) {
  const url = `${BASE_URL}/${letter}`;
  const res = await fetch(url);

  if (!res.ok) {
    console.error(`❌ ${letter}: HTTP ${res.status}`);
    return [];
  }

  const html = await res.text();
  const players = parsePlayers(html);
  console.log(`✅ ${letter}: ${players.length} graczy`);
  return players;
}

async function main() {
  console.log('🎱 Scrapuję CueTracker A-Z...\n');

  const allPlayers = [];

  for (const letter of LETTERS) {
    try {
      const players = await scrapeLetter(letter);
      allPlayers.push(...players);
    } catch (err) {
      console.error(`❌ ${letter}: ${err.message}`);
    }
    await sleep(DELAY_MS);
  }

  console.log(`\n📊 Razem: ${allPlayers.length} graczy`);

  writeFileSync('cuetracker-players.json', JSON.stringify(allPlayers, null, 2));
  console.log('💾 Zapisano: cuetracker-players.json');
}

main().catch(console.error);