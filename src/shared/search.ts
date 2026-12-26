// "élo" and "ELO" both find "Élodie"
const simplify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

export const matchesSearch = (name: string, query: string): boolean => simplify(name).includes(simplify(query))
