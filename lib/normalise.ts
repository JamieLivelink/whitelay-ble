// Comparison key for guesses: lowercase, accents stripped, everything except letters and digits removed.
// So "Mega Man", "megaman" and "Mega-Man" all match, as do "Pokémon" and "pokemon".
export function normalise(input: string): string {
  return input
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}
