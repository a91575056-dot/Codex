const shapes = {
  sack: '<path fill="#f4cc88" d="M13 5L22 8L32 4L30 14Q54 43 31 44H15Q-5 41 17 14Z"/><path fill="#c44f30" d="M14 13H33V17H14Z"/><circle fill="#fff7d7" cx="23" cy="30" r="10"/><path fill="#e8a336" d="M23 36Q12 26 23 27Q23 16 28 26Z"/>',
  bowl: '<path stroke-width="6" stroke="#a85a2c" d="M37 4L21 26"/><path fill="#fff4cc" d="M5 24Q5 13 15 17Q21 5 29 17Q41 13 43 24Z"/><path fill="#35baa8" d="M3 22H45Q42 44 24 43Q7 43 3 22Z"/><path stroke="#b2ffde" stroke-width="4" d="M5 26H42"/>',
  bun: '<path fill="#d57825" d="M4 32Q0 11 21 8Q44 5 45 28Q42 40 17 41Z"/><path fill="#ffbf4b" d="M4 29Q2 10 23 8Q42 6 45 24Q32 34 4 29Z"/><path stroke="#fff3b8" stroke-width="4" d="M10 14L16 22M20 10L26 18M31 10L36 16"/>',
  box: '<path fill="#dc8a38" d="M4 13L24 4L44 12V34L23 44L4 36Z"/><path fill="#ffe0a4" d="M4 13L24 4L44 12L23 23Z"/><path fill="#ee6050" d="M12 9L31 19V40L37 37V16L18 6Z"/><path fill="#fff5c1" d="M8 20L19 25V34L8 30Z"/>',
  van: '<path fill="#ffb644" d="M2 12H28V19H38L46 28V37H2Z"/><path fill="#48b3b6" d="M2 7H27V32H2Z"/><path fill="#fff" d="M31 22H37L42 28H31Z"/><circle cx="11" cy="37" r="6" fill="#403043"/><circle cx="36" cy="37" r="6" fill="#403043"/>',
  chef: '<path fill="#fba66c" d="M10 22H38Q40 45 24 45Q8 44 10 22Z"/><path fill="#fff8dc" d="M11 24V19Q-4 9 14 6Q24-3 33 7Q51 8 37 19V24Z"/><path stroke-width="3" d="M18 27V31M30 27V31M21 35Q24 38 28 35"/>',
  dial: '<circle cx="24" cy="25" r="19" fill="#509b95"/><circle cx="24" cy="25" r="14" fill="#fff4ce"/><path stroke="#e45336" stroke-width="4" d="M24 25L34 16"/><circle cx="24" cy="25" r="4" fill="#733821"/>',
  cup: '<path fill="#f49327" d="M12 10H3Q3 28 21 28H27Q45 28 45 10H36V16H39Q37 22 29 22H17Q10 22 9 16H12Z"/><path fill="#ffc138" d="M10 6H38Q37 27 27 30V35L36 39V43H12V39L21 35V30Q10 27 10 6Z"/><path fill="#fff7b8" d="M24 10L27 16L33 17L28 21L29 26L24 23L19 26L20 21L15 17L21 16Z"/>',
  coin: '<circle cx="24" cy="25" r="20" fill="#de791d"/><circle cx="24" cy="22" r="19" fill="#ffe472"/><circle cx="24" cy="22" r="14" fill="#ffb227"/><path fill="#fffaca" d="M24 10L28 18L36 20L29 25L30 33L24 29L17 33L19 25L12 20L21 18Z"/>',
  map: '<path fill="#fff2ba" d="M6 9L18 4L31 9L43 5V37L31 43L18 38L5 42Z"/><path fill="#85c878" d="M7 14L18 8L29 13L41 9V29L28 24L17 31L7 26Z"/><path fill="#ff6740" d="M27 32Q5 6 27 5Q48 7 27 32"/><circle cx="27" cy="15" r="4" fill="#fff"/>',
  grow: '<path fill="#bf692b" d="M4 38L26 12L34 19L12 45Z"/><path fill="#98dadd" d="M12 13L24 3L42 16L45 28L36 22L30 24L18 15L15 18Z"/><path stroke="#fff" d="M23 7L36 16"/>',
  trade:
    '<path fill="#fff0bc" d="M8 17H40V41H8Z"/><path fill="#229981" d="M14 26H25V41H14Z"/><path fill="#ed6542" d="M3 16L11 6H37L45 16V22H3Z"/><path fill="ivory" d="M16 6H22V22H12ZM27 6H32L36 22H27Z"/>',
};
export function badge(name: keyof typeof shapes) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 48 48" class="badge" stroke="#763c20" stroke-linejoin="round">' +
    shapes[name] +
    "</svg>"
  );
}
export const station = ["sack", "bowl", "bun", "trade", "box", "van"] as const;
