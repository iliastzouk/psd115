/** Σύνδεσμοι προς τα επίσημα, δημόσια έγγραφα που επικαλείται ένα θέμα της Ψηφιακής Ασφάλειας. */
const eurLex = (celex) => `https://eur-lex.europa.eu/legal-content/EL/TXT/?uri=CELEX:${celex}`
const dsa = (file) => `https://dsa.cy/images/pdf-upload/${file}.pdf`

const FIXED = [
  ['Οδηγία NIS2', 'Οδηγία (ΕΕ) 2022/2555 (NIS2)', eurLex('32022L2555')],
  ['Ν. 89(Ι)/2020', 'Ν. 89(Ι)/2020', dsa('Law-89-I-2020Leginet')],
  ['Ν. 89(Ι)/2020', 'Ν. 60(Ι)/2025, που τον τροποποιεί', dsa('Law-60-I-2025Leginet')],
  ['Κ.Δ.Π. 281/2026', 'Κ.Δ.Π. 281/2026', dsa('Decision-281-2026')],
  ['Κ.Δ.Π. 389/2020', 'Κ.Δ.Π. 389/2020', dsa('Decision-389-2020')],
  ['Κανονισμός 2019/881', 'Κανονισμός (ΕΕ) 2019/881', eurLex('32019R0881')],
  ['Κανονισμός 2024/482', 'Εκτελεστικός Κανονισμός (ΕΕ) 2024/482 (EUCC)', eurLex('32024R0482')],
  ['MITRE ATT&CK', 'MITRE ATT&CK, τακτικές', 'https://attack.mitre.org/tactics/enterprise/'],
  ['CVSS v4.0', 'CVSS v4.0, προδιαγραφή', 'https://www.first.org/cvss/v4.0/specification-document'],
  ['OWASP Top 10:2025', 'OWASP Top 10:2025', 'https://owasp.org/Top10/2025/'],
]

/** «61r2» → /800/61/r2/final · «160v2r1» → /800/160/v2/r1/final */
const nistUrl = (id) => `https://csrc.nist.gov/pubs/sp/800/${id.replace(/([vr]\d+)/g, '/$1')}/final`

/** @param {string[]} citations  οι πηγές του θέματος και των στοιχείων του */
export function officialLinks(citations) {
  const text = citations.join('\n')
  const nist = [...text.matchAll(/NIST SP 800-(\d+(?:v\d+)?(?:r\d+)?)/g)].map(([label, id]) => ({ label, url: nistUrl(id) }))
  const rfc = [...text.matchAll(/RFC (\d+(?:(?:, | και )\d+)*)/g)]
    .flatMap(([, numbers]) => numbers.match(/\d+/g))
    .map((n) => ({ label: `RFC ${n}`, url: `https://www.rfc-editor.org/rfc/rfc${n}` }))
  const fixed = FIXED.filter(([needle]) => text.includes(needle)).map(([, label, url]) => ({ label, url }))
  return [...new Map([...fixed, ...nist, ...rfc].map((link) => [link.url, link])).values()]
}
