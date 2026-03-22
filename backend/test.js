import { analyze } from './src/services/analyze.service.js';

const result = await analyze({
  playerA: "Jack Lisowski",
  playerB: "Cheung Ka Wai",
  tournament: 'World Open',
  round: '1/32',
  format: 'BO9',
  oddsA: 1.1,
  oddsB: 6.5,
});

console.log(JSON.stringify(result, null, 2));