const shapes = {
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
