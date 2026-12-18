// The same 48-unit silhouettes are used for station badges and inventory chips.
const star =
  '<path fill="#ffce42" d="M24 2 31 15 46 17 35 28 38 44 24 37 10 44 13 28 2 17 17 15Z"/><path fill="#fff695" stroke="none" d="M24 6 29 18 41 19 26 23 24 14 21 21 9 20 19 18Z"/><path fill="#fa8a2e" stroke="none" d="M14 39 24 30 34 39 24 35Z"/>';

const coin = `
  <circle fill="#c46c21" cx="24" cy="24" r="22"/>
  <ellipse fill="#ffdc4f" stroke="#ffb32f" stroke-width="1.8" cx="24" cy="22.5" rx="19.7" ry="19.5"/>
  <circle fill="#f39b23" stroke="#be641a" stroke-width="1.8" cx="24" cy="22.5" r="15"/>
  <g transform="translate(11 9) scale(.54)" stroke="#b96123" stroke-width="3.4">${star}</g>
  <path fill="none" stroke="#fff9b1" stroke-width="3.5" d="M8 16Q12 6 23 5M38 34l-3 2"/>
  <circle cx="29" cy="6" r="1.8" fill="#fffbd2" stroke="none"/>
`;

const bread = `
  <g transform="rotate(-31 24 24)">
    <path fill="#bd622e" d="M.5 26C.5 15 10 10 23 10S47.5 14 47.5 25Q47.5 36 36 37H12Q.5 36 .5 26Z"/>
    <path fill="#f9a03b" stroke="none" d="M2.5 24Q5 11 23 11.6T45 23Q43 30 28 31H13Q4 31 2.5 24Z"/>
    <path d="M6 20Q10 13 21 13L31 13Q40 14 42 19Q25 15 6 20" fill="#ffd463" stroke="none"/>
    <path fill="none" stroke="#b95b27" stroke-width="4.6" d="m13 14q4 3 4 7m5-9q4 3 4 7m5-6q4 2 4 7"/>
    <path fill="none" stroke="#fff4a7" stroke-width="2.4" d="m11 15q5 3 5 7m4-9q4 3 4 7m5-6q4 2 4 7"/>
    <path stroke="#934527" d="M9 26h.1M20 29h.1M36 25h.1"/>
  </g>
`;

const art = {
  mix: `
    <path fill="#ca7138" d="m22 23 13-18q4-6 8-2t-1 8L27 26"/>
    <path stroke="#ffce72" d="m34 10 5-5"/>
    <path fill="#268886" d="M3 23Q5 15 23 15t21 8Q44 29 24 30T3 23Z"/>
    <path fill="#fff0c5" d="M6 24Q4 16 11 16Q11 10 18 10T26 16Q34 13 35 19Q42 19 41 25L25 32Z"/>
    <path stroke="#fffdfa" fill="none" d="M10 20Q15 17 15 15L19 14M25 21l4-2"/>
    <path fill="#2ca298" d="M5 24Q6 38 15 41V44Q24 48 33 44V41Q41 38 43 24Z"/>
    <path fill="#186771" stroke="none" d="M37 27Q34 39 15 40L17 43Q25 45 31 43L32 40Q39 36 41 27"/>
    <path fill="#66dcc4" d="M2 23Q2 21 5 21Q22 25 43 21Q46 21 46 24Q46 27 42 28Q23 32 5 28Q2 27 2 23Z"/>
    <path fill="none" stroke="#c3ffe2" d="m6 24 12 2m-6 6 3 4"/>
    <path fill="#fff5da" stroke="none" d="M12 21Q17 15 24 22V27A2 2 0 0 1 20 27V24H17V30A2 2 0 0 1 13 30Z"/>
    <circle cx="7" cy="8" r="2.6" stroke-width="2" fill="#fffbea"/>
    <circle cx="24" cy="5" r="2" stroke-width="2" fill="#fffbea"/>
  `,
  bake: `
    <path fill="#bd5937" d="M29 14V5H41V19Z"/>
    <path fill="#ed9254" d="M28 3H42V8H28Z"/>
    <path fill="#c75a3d" d="M3 39V26A21 21 0 0 1 45 26V39Z"/>
    <path fill="#f59150" stroke="none" d="M5 29Q6 5 25 7Q36 8 39 15H14L8 29Z"/>
    <path fill="none" stroke="#903a2e" stroke-width="2" d="M5 23H42M9 15H37M15 15V23M34 15V23M24 7V14"/>
    <path fill="none" stroke="#ffd88b" d="M9 18Q13 10 20 10"/>
    <path fill="#ffc078" d="M7 39V29A17 17 0 0 1 41 29V39Z"/>
    <path fill="none" stroke="#ab5a3c" stroke-width="2" d="M8 29H40M14 19 34 36M34 19 14 36M24 13V21"/>
    <path fill="#4d2331" d="M13 39V30A11 11 0 0 1 35 30V39Z"/>
    <path fill="#ff6d28" stroke="none" d="M18 40Q12 35 17 28L20 32Q19 28 25 22Q25 26 29 30L31 27Q36 36 29 40Z"/>
    <path fill="#ffdf4a" stroke="none" d="M20 39Q18 35 23 30L24 34 27 29Q32 36 27 39Z"/>
    <path fill="#af5134" d="M2 38H46V44H2Z"/>
    <path stroke="#ffc06b" d="M5 40H41"/>
  `,
  sell: `
    <path fill="#8e4227" d="M3 22Q17 16 42 21L40 33H8Z"/>
    <g transform="translate(0 1) scale(.84)">${bread}</g>
    <path fill="#be642e" d="M5 25H43L37 41H11Z"/>
    <path fill="none" stroke="#fba347" stroke-width="3" d="M11 29 14 38M19 28 20 38M27 28 26 38M35 28 32 38"/>
    <path fill="#ffc15a" d="M2 22H44V28H2Z"/>
    <path stroke="#fff3a3" stroke-width="2" d="M5 24H20"/>
    <path stroke="#883a26" stroke-width="2" d="M10 34H34"/>
    <g transform="translate(21.5 20.5) scale(.54)" stroke-width="5">${coin}</g>
    <path stroke="#ffbf33" stroke-width="1.5" fill="#fffaa7" d="m9 4 2 4 4 2-4 2-2 5-2-5-5-2 5-2Z"/>
  `,
  dough: `
    <path fill="#e8b177" d="M2 28Q2 9 23 8Q42 9 46 27Q46 35 40 37Q25 43 10 38Q2 36 2 28Z"/>
    <path fill="#ffdf98" stroke="none" d="M4 29C3 19 12 10 23 10Q40 11 41 25C41 27 37 31 35 32Q18 39 4 29"/>
    <path fill="#fff1c5" stroke="none" d="M5 23C13 4 37 8 39 20Q32 17 26 24T10 27Z"/>
    <path stroke="#c7884b" stroke-width="2" fill="none" d="M12 24Q14 21 18 22M26 17Q29 15 31 18M28 28h1"/>
  `,
  bread,
  coin,
  cake: `
    <path fill="#59b0ae" d="M2 35Q21 27 46 35V39Q23 48 2 39Z"/>
    <path fill="#ffa552" d="M6 21H42V36Q24 42 6 36Z"/>
    <path stroke="#ffedce" d="M8 30Q24 34 40 30"/>
    <path fill="#fb7296" d="M6 28C-2 17 9 12 24 12Q50 12 43 26Q40 30 36 25Q33 34 27 26Q21 32 17 26Q12 31 6 28Z"/>
    <ellipse fill="#ffe1cd" cx="24" cy="17" rx="18" ry="6"/>
    <path fill="#ee4455" d="M17 11Q20 5 25 7Q30 6 32 11Q30 19 25 19Q19 17 17 11Z"/>
    <path fill="#a9d251" stroke-width="2" d="M18 4 23 5 27 2 27 6 32 6 26 10 22 8Z"/>
    <path stroke="#ffdd8b" stroke-width="2" d="M22 12h.1M26 15h.1"/>
  `,
  sun: `
    <path fill="#ffad34" d="M24 2 30 10 39 8 38 18 46 24 38 30 39 40 30 38 24 46 18 38 8 40 10 30 2 24 10 18 8 8 18 10Z"/>
    <circle cx="24" cy="24" r="13" stroke="#bc5b25" stroke-width="2" fill="#ffdb4e"/>
    <path fill="none" stroke="#fff59b" stroke-width="4" d="M16 23Q16 17 23 16"/>
  `,
  wait: `
    <path fill="#a7deda" d="M9 7Q9 17 20 24Q9 30 9 41H39Q39 30 28 24Q39 17 39 7Z"/>
    <path fill="#f6a432" stroke="#a85d2f" stroke-width="1.8" d="M16 16H32L24 23Z M12 39 24 30 36 39Z"/>
    <path stroke="#d4592a" stroke-width="2" d="M24 24V27"/>
    <path fill="#ed9850" d="M6 3H42V9H6ZM6 39H42V45H6Z"/>
    <path stroke="#ffdf87" stroke-width="2" d="M9 5H37M9 41H37"/>
  `,
  book: `
    <path fill="#bc673e" d="M2 9Q15 7 24 13Q33 7 46 9V40Q30 39 24 44Q18 39 2 40Z"/>
    <path fill="#ffe6a9" d="M5 5Q15 3 24 9Q33 3 43 5V35Q33 34 24 39Q15 34 5 35Z"/>
    <path stroke="#bc743f" fill="none" d="M24 10V36M10 14 18 16M10 21 18 23M30 16 38 14M30 23 38 21"/>
  `,
  record: `
    <circle fill="#fff5cd" cx="24" cy="24" r="21"/>
    <circle fill="#f05354" cx="24" cy="24" r="15"/>
    <path stroke="#ffaca0" d="M16 18 22 14"/>
  `,
  gear: `
    <path fill="#e99c4c" d="M19 3H29L31 9 35 10 40 8 45 17 40 21V27L45 31 40 40 35 38 31 39 29 45H19L17 39 13 38 8 40 3 31 8 27V21L3 17 8 8 13 10 17 9Z"/>
    <path fill="#ffe8b2" stroke="none" d="M20 5H28L30 11 35 12 39 10 43 16 38 20V26L43 30 39 35 34 33 29 35 27 40H21L19 35 14 33 9 35 5 30 10 26V20L5 16 9 10 14 12 19 11Z"/>
    <circle cx="24" cy="23" r="8" fill="#74402f"/>
  `,
  sound: `
    <path fill="#ffdb85" d="M3 17H12L25 6V42L12 31H3Z"/>
    <path fill="none" stroke="#fff3bd" stroke-width="4" d="M31 17Q37 24 31 31M37 10Q49 24 37 38"/>
  `,
  mute: `
    <path fill="#ffdb85" d="M3 17H12L25 6V42L12 31H3Z"/>
    <path stroke="#ff7962" stroke-width="5" d="M32 18 44 30M44 18 32 30"/>
  `,
  close:
    '<path fill="#fff0b9" d="M5 12 12 5 24 17 36 5 43 12 31 24 43 36 36 43 24 31 12 43 5 36 17 24Z"/>',
  check:
    '<path fill="#89d872" d="M3 26 10 18 19 26 37 6 45 13 20 42Z"/><path fill="none" stroke="#d6ff9b" d="m9 25 2-2 8 8L37 11"/>',
  arrow:
    '<path fill="#f68a27" d="M14 3H34V20H45L24 45 3 20H14Z"/><path fill="#ffdf36" stroke="none" d="M16 5H32V22H39L24 37 9 22H16Z"/><path fill="none" stroke="#fff998" d="M20 18V9H28"/>',
  restart:
    '<path fill="#ffdd8b" d="M5 8 11 13A18 18 0 1 1 7 32L15 29A10 10 0 1 0 18 19L24 24H4Z"/>',
  star,
};

export function item(name: keyof typeof art): string {
  return `<svg aria-hidden="true" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" stroke="#4a2631" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art[name]}</svg>`;
}
