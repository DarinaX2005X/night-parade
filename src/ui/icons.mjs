// The icon family of the interface. Every sign is cut from solid planes on a
// 48 unit square: the body takes the text colour, --i2 is the second ink and
// --i3 the knife cut. No outlines.
import {svg} from './dom.mjs'

const A='fill="var(--i2,#f4523f)"', D='fill="var(--i3,#101629)"', B='fill="currentColor"'
const art={
  drum:`<path ${A} d="M5 18Q24 33 43 18L40 37Q24 48 8 37Z"/><path ${D} d="M10 26 17 41 22 30ZM25 30 31 41 38 26Z"/><path ${B} d="M3 15Q23 3 45 14 44 21 24 26 5 23 3 15Z"/><path ${D} opacity=".25" d="M24 26Q42 22 45 14L30 20Z"/><path ${B} d="M8 37Q24 48 40 37L40 41Q24 51 8 41Z"/>`,
  bass:`<path ${B} d="M21 1 28 2 27 16Q37 17 36 26 31 30 37 36 38 47 24 47 10 47 11 36 17 30 12 26 11 17 21 16Z"/><path ${A} d="M27 16Q37 17 36 26 31 30 37 36 38 47 24 47L25 31Z"/><path ${D} d="M22.5 3H26L25.7 33H22.6ZM16 24 18.5 22 17 31ZM30 22 32.500 24 31 31ZM17 36 31 35 31 38 17 39Z"/>`,
  brass:`<path ${B} d="M2 7Q9 17 20 17L41 18 46 14V29L41 25 20 26Q9 27 3 37Z"/><path ${A} d="M2 7Q7 15 8 22L3 37Q9 27 20 26L20 17Q9 17 2 7Z"/><path fill-rule="evenodd" ${B} d="M18 24H40Q45 37 36 39H23Q14 37 18 24ZM23 27Q20 34 25 35H34Q40 34 37 27Z"/><path ${D} d="M23 8H27V17H23ZM29.500 8H33.500V17H29.500ZM36 8H40V17H36Z"/>`,
  keys:`<path ${A} d="M15 9 19 13 23 9 27 13 31 9 34 12V37L31 40 27 36 23 40 19 36 15 40Z"/><path ${D} opacity=".5" d="M19 13 23 9V40L19 36ZM27 13 31 9V40L27 36Z"/><path ${B} d="M3 11 15 7V42L3 37ZM33 7 46 11V38L33 42Z"/><path ${D} d="M6 16 11 15V18L6 19ZM6 23 11 22V25L6 26ZM6 30 11 30V33L6 32ZM36 14 46 16V18L36 17ZM36 21 46 22V24L36 24ZM36 28 46 28V30L36 31ZM36 35 46 34V36L36 38Z"/>`,
  moon:`<path ${B} d="M31 4A21 21 0 1 0 44 32 17 17 0 0 1 31 4Z"/><path ${A} d="M36 10Q37 18 45 19 37 20 36 29 35 20 27 19 35 18 36 10Z"/>`,
  seal:`<path ${A} d="M25 2Q32 2 34 6 42 6 43 14 48 19 45 26 47 35 39 39 34 47 25 45 16 48 11 41 2 38 4 29 0 22 5 16 5 7 14 6 18 1 25 2Z"/><path ${D} opacity=".32" d="M24 9A15 15 0 1 0 39 24 15 15 0 0 0 24 9Zm0 3A12 12 0 1 1 12 24 12 12 0 0 1 24 12Z"/><path ${B} d="M28 14A11 11 0 1 0 34 30 9 9 0 0 1 28 14Z"/>`,
  map:`<path ${B} d="M3 10 17 5 31 10 45 5 45 38 31 43 17 38 3 43Z"/><path ${A} d="M17 5 31 10V43L17 38Z"/><path ${D} d="M8 33 12 24 21 26 27 17 38 15 39 18 29 20 23 29 14 28 11 34Z"/>`,
  list:`<path ${B} d="M8 4 37 2 42 8 40 45 6 43Z"/><path ${A} d="M37 2 42 8 35 9Z"/><path ${D} d="M13 13 31 12V16L13 17ZM13 21 34 20.500V24.500L12 25ZM12 29.500 27 29V33L12 33.500ZM12 37 21 37V40.500L12 40.500Z"/>`,
  jacket:`<path ${B} d="M17 4 31 4 40 9 46 33 38 36 35 24 36 45 12 45 13 24 10 36 2 33 8 9Z"/><path ${A} d="M17 4 24 14 31 4 35 24 24 45 13 24Z"/><path ${D} d="M17 4 24 14 31 4 29 3H19Z"/><path ${B} d="M18 20 22 21 22 24 18 23ZM26 21 30 20 30 23 26 24ZM19 28 22 29V32L19 31ZM26 29 29 28V31L26 32Z"/>`,
  letter:`<path ${B} d="M3 13 45 9 45 39 4 41Z"/><path ${D} opacity=".3" d="M4 41 20 25 28 24 45 39Z"/><path ${D} opacity=".55" d="M3 13 45 9 25 29Z"/><path ${B} d="M3 12 45 8 25 26Z"/><circle ${A} cx="25" cy="26" r="7"/><path ${B} d="M27 22A4.500 4.500 0 1 0 29 29 3.600 3.600 0 0 1 27 22Z"/>`,
  key:`<path ${B} d="M5 6 43 4 44 15 31 16 30 45 19 45 18 16 6 17Z"/><path ${A} d="M18 16 31 16 30 45 24 45Z"/><path ${D} d="M22 37H27V41H22ZM11 9H15V13H11ZM34 8H38V12H34Z"/>`,
  pause:`<path ${B} d="M9 6 21 5 20 43 8 42ZM28 5 40 6 39 42 27 43Z"/>`,
  play:`<path ${B} d="M10 4 43 23 11 45Z"/>`,
  close:`<path ${B} d="M11 5 24 18 38 4 44 11 31 24 44 38 37 44 24 31 10 44 4 37 17 24 5 11Z"/>`,
  back:`<path ${B} d="M22 5 22 17 44 15 44 32 22 31 22 43 2 24Z"/>`,
  lantern:`<path ${B} d="M20 2H28V7L38 14 34 38 37 45H11L14 38 10 14 20 7Z"/><path ${A} d="M15 16 33 16 30 37H18Z"/><path ${D} d="M23 16H25.500V37H23ZM16 26 32 25V27.500L16 28.500Z"/>`,
  star:`<path ${B} d="M24 1Q27 20 46 23 27 26 24 47 21 26 2 23 21 20 24 1Z"/>`,
  copy:`<path ${A} d="M15 3 43 5 41 35 13 33Z"/><path ${B} d="M6 13 33 14 32 46 4 44Z"/><path ${D} d="M11 22 27 22.500V26L11 25.500ZM10 31 23 31.500V35L10 34.500Z"/>`,
  wallet:`<path ${A} d="M8 11 38 4 40 14H8Z"/><path ${B} d="M4 13 43 14 44 42 5 43Z"/><path ${D} d="M30 23 45 23V33L30 33 27 28Z"/><circle ${B} cx="34" cy="28" r="2.400"/>`,
  check:`<path ${B} d="M4 26 11 18 20 28 38 6 45 13 21 43Z"/>`,
  crack:`<path ${B} d="M4 6 22 3 17 15 27 21 18 45 6 42Z"/><path ${A} d="M29 3 45 8 42 43 25 45 35 20 25 14Z"/>`,
  chalk:`<path ${B} d="M8 30 33 4 43 14 18 40Z"/><path ${A} d="M33 4 43 14 39 18 29 8Z"/><path ${B} opacity=".6" d="M3 43 14 41 13 44ZM18 45 33 42 31 45Z"/>`,
  horn:`<path ${B} d="M4 20 14 18 37 4 42 22 36 41 14 31 5 31Z"/><path ${A} d="M37 4 42 22 36 41Q30 23 37 4Z"/><path ${D} d="M10 32 18 34 21 46H13Z"/>`,
  tap:`<path ${B} d="M17 20V7Q20 3 23 7V19L38 23Q42 25 41 31L38 46H21L9 32Q10 27 16 30Z"/><path ${A} d="M8 11 13 12 12 14ZM28 11 33 8 32 12ZM19 -1 21 -1 20 3Z"/><path ${D} opacity=".3" d="M23 19 38 23Q42 25 41 31L38 46H31Z"/>`,
  window:`<path ${B} d="M6 4 42 4 42 41H6Z"/><path ${A} d="M11 9H22V22H11ZM26 9H37V22H26ZM11 26H22V37H11ZM26 26H37V37H26Z"/><path ${B} d="M2 41H46V46H2Z"/>`,
  flag:`<path ${D} d="M9 2 14 2 13 46H8Z"/><path ${B} d="M14 5 44 9 33 18 43 29 13 27Z"/><path ${A} d="M14 5 28 7 24 28 13 27Z"/>`,
  crowd:`<path ${A} d="M5 22H17L20 45H2ZM32 22H43L46 45H29Z"/><path ${B} d="M6 9 16 9 17 20H6ZM32 9 42 9 43 20H33ZM15 25 33 25 37 46H11Z"/><path ${B} d="M18 8 30 8 31 22H18Z"/><path ${D} d="M14 8 34 7 30 3H19Z"/>`,
  beam:`<path ${A} d="M18 14 47 2 47 40 18 26Z" opacity=".85"/><path ${B} d="M6 8H16L20 14V26L16 33H6L3 26V14Z"/><path ${D} d="M8 15H15V26H8ZM8 2H14V6H8Z"/>`,
  ferry:`<path ${B} d="M3 28 45 26 39 41H11Z"/><path ${A} d="M11 17 36 16 38 27 10 28Z"/><path ${D} d="M14 20H19V25H14ZM22 20H27V25H22ZM30 19.500H34V24.500H30Z"/><path ${B} d="M20 6 27 5 27 16 20 16.500Z"/><path ${D} d="M20 6 27 5V9L20 10Z"/>`,
  bread:`<path ${B} d="M4 27Q5 11 25 11 44 11 45 26 45 38 25 39 4 39 4 27Z"/><path ${A} d="M12 18 17 15 20 29 14 30ZM23 14 28 14 31 28 25 29ZM34 16 38 19 39 27 35 28Z"/>`,
  cat:`<path ${B} d="M8 5 17 13H31L40 4 41 26Q38 41 24 42 9 41 7 26Z"/><path ${A} d="M13 22 21 24 18 29ZM35 22 27 24 30 29Z"/><path ${D} d="M22 31H27L24.500 34Z"/>`,
  rope:`<path fill-rule="evenodd" ${B} d="M24 4A17 17 0 1 0 41 21 17 17 0 0 0 24 4Zm0 10A7 7 0 1 1 17 21 7 7 0 0 1 24 14Z"/><path ${A} d="M30 5 38 11 30 18 27 14ZM7 17 17 19 17 24 8 26ZM29 28 34 35 25 38 24 28Z"/><path ${B} d="M30 33 44 44 38 46 25 37Z"/>`,
  boat:`<path ${B} d="M2 27 16 29 24 8 33 29 46 26 37 42H11Z"/><path ${A} d="M24 8 33 29 24 30Z"/><path ${D} opacity=".3" d="M2 27 16 29 33 29 46 26 42 33 24 35Z"/>`,
  fish:`<path ${B} d="M2 24Q14 9 32 20L45 10 41 24 45 38 32 28Q14 40 2 24Z"/><path ${A} d="M18 15Q26 15 32 20V28Q26 33 18 33 24 24 18 15Z"/><circle ${D} cx="10" cy="22" r="2.200"/>`,
  ladder:`<path ${B} d="M12 2 18 2 16 46H9ZM31 2H37L40 46H33Z"/><path ${A} d="M15 9H34V14H15ZM14 19H35V24H14ZM14 29H36V34H13ZM12 38H37V43H12Z"/>`,
  tram:`<path ${B} d="M8 10 40 10 43 39H5Z"/><path ${A} d="M11 15H37L38 27H10Z"/><path ${D} d="M19 15H21V27H19ZM28 15H30V27H28ZM11 31H16V35H11ZM32 31H37V35H32ZM9 40H18V45H9ZM30 40H39V45H30Z"/><path ${B} d="M15 3H33V6H26V10H22V6H15Z"/>`,
  clock:`<circle ${B} cx="24" cy="24" r="21"/><path ${A} d="M24 24 24 7A17 17 0 0 1 39 31Z"/><path ${D} d="M22.500 9H26V23L35 29 33 32 22.500 26Z"/>`,
  umbrella:`<path ${B} d="M3 24Q6 4 24 4 42 4 45 24L38 20 31 24 24 20 17 24 10 20Z"/><path ${A} d="M24 4Q31 10 31 24L24 20 17 24Q17 10 24 4Z"/><path ${D} d="M22.500 21H26V39Q25 46 18 44L17 39 21 40Z"/>`,
  note:`<path ${B} d="M17 8 41 3V33Q38 42 29 40 25 33 35 29V14L22 17V38Q20 46 10 44 6 37 17 33Z"/><path ${A} d="M17 8 41 3V10L17 15Z"/>`,
  shoe:`<path ${B} d="M5 12 19 10 25 23 43 28 45 36H5Z"/><path ${A} d="M5 12 19 10 21 15 5 17Z"/><path ${D} d="M4 36H45V41H30V38H17V42H4Z"/>`,
  heart:`<path ${B} d="M24 45 4 24Q1 7 14 6L24 14Z"/><path ${A} d="M24 45 44 22Q45 6 34 5L24 14Z"/>`,
  link:`<path fill-rule="evenodd" ${B} d="M5 19 19 5Q30 2 32 14L24 22 19 18 24 12 22 11 12 21 14 24 8 28Q3 24 5 19Z"/><path fill-rule="evenodd" ${A} d="M43 29 29 43Q18 46 16 34L24 26 29 30 24 36 26 37 36 27 34 24 40 20Q45 24 43 29Z"/><path ${B} d="M17 27 28 16 32 20 21 31Z"/>`,
  ring:`<path fill-rule="evenodd" ${B} d="M24 12Q46 12 46 25 46 38 24 38 2 38 2 25 2 12 24 12Zm0 6Q9 18 9 25 9 32 24 32 39 32 39 25 39 18 24 18Z"/><path ${A} d="M24 21Q34 21 34 25 34 29 24 29 14 29 14 25 14 21 24 21Z"/><path ${B} d="M8 5 12 13 6 13ZM40 5 42 13 36 13ZM23 1H26L25 9H24Z"/>`,
  lock:`<path ${A} fill-rule="evenodd" d="M13 22V14Q14 4 24 4 34 4 35 14V22H29V15Q28 10 24 10 20 10 19 15V22Z"/><path ${B} d="M7 20 41 19 40 44 8 45Z"/><path ${D} d="M22 28H27L26 37H23Z"/>`
}
export const names=Object.keys(art)
export function icon(name,cls='') {
  return svg(art[name]??art.star,'0 0 48 48','icon '+cls)
}

// Faces of the people who speak. Cut from the same planes as the cover.
const I='#101629'
const faces={
  drum:`<path fill="#1b1430" d="M76 34Q104 40 104 66 108 88 92 98L70 88Z"/><path fill="#304068" d="M98 60Q102 78 92 90L88 70Z"/>
   <path fill="#7d4532" d="M34 42 80 40 84 70 76 98 56 104 42 88 30 74 36 62Z"/><path fill="#5b2f27" d="M66 42 80 40 84 70 76 98 56 104 70 76Z"/>
   <path fill="#b9603a" d="M34 46 44 44 46 62 34 72 36 62Z"/><circle fill="#f4523f" opacity=".85" cx="58" cy="72" r="6"/>
   <path fill="${I}" d="M40 58Q48 63 56 57L55 60Q48 66 41 62ZM39 50 55 47 56 50 41 53Z"/><path fill="#fff3d6" d="M37 78Q46 83 55 77 51 88 42 86Z"/>
   <circle fill="none" stroke="#ffb43f" stroke-width="4" cx="82" cy="82" r="9"/>
   <path fill="#f4523f" d="M30 14 88 8 90 34 34 40Z"/><path fill="#a5263a" d="M62 11 88 8 90 34 70 36Z"/><path fill="#ffb43f" d="M33 32 90 27 91 35 34 41Z"/><path fill="${I}" d="M18 44Q50 32 92 34L92 40Q52 40 22 49Z"/>
   <path fill="#fff3d6" d="M84 30Q84 2 116 4 108 10 110 14 102 14 104 20 96 18 98 26Z"/>
   <path fill="#f4523f" d="M20 120 34 106 56 102 78 98 104 106 112 120Z"/><path fill="#ffb43f" d="M42 104 56 118 76 98 80 101 58 120H50L38 106Z"/>`,
  bass:`<path fill="#a4623f" d="M36 42H82L80 78 66 98 50 96 38 78Z"/><path fill="#7d4532" d="M62 42H82L80 78 66 98Z"/><path fill="#1b1430" d="M76 44H86L84 66 78 62Z"/>
   <path fill="${I}" d="M32 50 82 48 82 54 78 62 64 62 61 55 56 55 53 63 39 63 35 56Z"/><path fill="#72e0c0" d="M40 54 48 53 43 60ZM67 53 75 53 69 60Z"/>
   <path fill="#1b1430" d="M44 75Q52 69 58 73 64 69 72 75L67 79 58 76 48 79Z"/><path fill="#5b2f27" d="M52 84H64V87H52Z"/>
   <path fill="#1c4460" d="M36 8 82 6 84 34 34 36Z"/><path fill="#16777b" d="M36 8 58 7 56 35 34 36Z"/><path fill="${I}" d="M34 27 84 25V33L34 35Z"/><path fill="#182542" d="M14 40 60 32 106 38 84 46 34 47Z"/><path fill="#72e0c0" d="M14 40 60 32 64 33 24 42Z"/>
   <path fill="#16777b" d="M12 120 22 102 48 92 70 94 98 102 110 120Z"/><path fill="#72e0c0" d="M22 102 48 92 58 120H40Z"/><path fill="${I}" d="M48 92 70 94 66 120H56Z"/>`,
  brass:`<path fill="#1b1430" d="M34 46Q32 12 66 12 96 14 94 50L88 74 76 50Z"/><path fill="#1f9b94" d="M34 36Q42 8 72 12 94 18 94 40 70 22 34 44Z"/><path fill="#72e0c0" d="M34 36Q42 10 64 12 44 22 34 44Z"/>
   <path fill="#c98558" d="M38 44 64 34 82 44 80 78 64 98 48 94 38 78Z"/><path fill="#a4623f" d="M68 36 82 44 80 78 64 98 60 88 72 70Z"/>
   <path fill="${I}" d="M41 58 53 55 54 59 47 62ZM64 55 76 58 70 62 64 59ZM41 49 53 46 53 49 42 52ZM64 46 77 49 76 52 64 49Z"/><path fill="#f4523f" d="M50 78 59 75 68 78 59 85Z"/><path fill="#8c2443" d="M50 78 68 78 59 81Z"/>
   <path fill="#ffb43f" d="M80 72 88 74 90 92 80 94Z"/><path fill="#ffe9b1" d="M80 72 84 73 84 93 80 94Z"/>
   <path fill="#ffb43f" d="M10 120 18 100 48 92 58 104 70 94 100 102 112 120Z"/><path fill="#ffe9b1" d="M18 100 48 92 52 98 34 120H10Z"/><path fill="#d9663a" d="M70 94 100 102 112 120H80Z"/><path fill="#304068" d="M48 92 58 104 70 94 66 120H50Z"/>`,
  keys:`<path fill="#d9d4e8" d="M30 50Q26 20 60 16 94 18 92 52L86 76 36 76Z"/><path fill="#a99fce" d="M66 17Q94 20 92 52L86 76 76 70Z"/>
   <path fill="#e8ad7f" d="M36 40 60 34 84 40 82 76 66 96 52 96 38 76Z"/><path fill="#c98558" d="M66 36 84 40 82 76 66 96 62 88 72 66Z"/>
   <path fill="#d9d4e8" d="M40 70Q50 62 60 68 72 62 82 70L76 92 60 104 46 92Z"/><path fill="#fff3d6" d="M40 70Q50 62 60 68L58 102 46 92Z"/><path fill="#8c2443" d="M52 78Q60 82 70 78 66 86 60 86 54 86 52 78Z"/>
   <path fill="${I}" d="M42 54Q48 50 54 54L54 57Q48 54 42 57ZM66 54Q72 50 78 54V57Q72 54 66 57Z"/><path fill="#fff3d6" d="M40 47 54 44 54 49 41 51ZM66 44 80 47 79 51 66 49Z"/>
   <path fill="#5a3fa0" d="M28 34Q32 8 62 8 92 10 92 32L60 24Z"/><path fill="#9360bf" d="M28 34Q32 8 58 8 46 16 44 28Z"/><path fill="#3a1f5c" d="M24 38 60 24 96 36 92 40 60 30 30 42Z"/>
   <path fill="#5a3fa0" d="M10 120 20 102 46 94 60 106 76 94 102 102 112 120Z"/><path fill="#9360bf" d="M20 102 46 94 54 102 42 120H10Z"/><path fill="#f4523f" d="M50 102 60 108 72 102 70 112 60 110 50 113Z"/>`,
  registrar:`<path fill="#f3c9a0" d="M40 34H80L79 74 68 96 52 96 41 74Z"/><path fill="#c98558" d="M62 34H80L79 74 68 96 60 96 64 70Z"/><path fill="#6a2f2a" d="M38 34 46 34 45 56 40 62ZM76 34H82V62L77 56Z"/>
   <path fill="none" stroke="${I}" stroke-width="3" d="M43 52H57V63H43ZM63 52H77V63H63ZM57 56H63"/><path fill="#fff3d6" d="M45 54H55L46 61ZM65 54H75L66 61Z"/><path fill="${I}" d="M42 45 57 47V50L42 48ZM63 47 78 45V48L63 50Z"/>
   <path fill="#8a4f3a" d="M52 79 69 77V80L52 82ZM60 60 64 70H58Z"/>
   <path fill="#304068" d="M38 6H82L84 32H36Z"/><path fill="#5669a0" d="M38 6H56L54 32H36Z"/><path fill="${I}" d="M36 24H84V33H36ZM24 33H96L92 39H28Z"/><path fill="#ffb43f" d="M54 14 62 12 69 15 66 24H57Z"/>
   <path fill="#304068" d="M14 120 22 102 50 93H70L98 102 106 120Z"/><path fill="#5669a0" d="M22 102 50 93 56 120H14Z"/><path fill="#fff3d6" d="M50 93H70L60 110Z"/><path fill="#8c2443" d="M57 98H63L65 120H55Z"/>`,
  clerk:`<path fill="#e8ad7f" d="M42 38H78L76 76 66 92 54 92 43 76Z"/><path fill="#c98558" d="M62 38H78L76 76 66 92 60 90Z"/><path fill="${I}" d="M46 56H55V60H46ZM65 56H74V60H65ZM52 78 68 77V80L52 81Z"/><path fill="#304068" d="M38 18 82 18 84 38H36Z"/><path fill="#5669a0" d="M38 18H58L56 38H36Z"/><path fill="${I}" d="M30 40 84 34V42L34 46Z"/><path fill="#304068" d="M16 120 26 100 52 92H68L94 100 104 120Z"/><path fill="#5669a0" d="M26 100 52 92 58 120H16Z"/><path fill="#ffb43f" d="M70 104 78 103 79 112 71 113Z"/>`
}
// Townspeople share one head. Their colours come from the name.
function neighbour(n) {
  const skin=[['#7d4532','#5b2f27'],['#c98558','#a4623f'],['#f3c9a0','#d8a070'],['#a4623f','#7d4532'],['#e8ad7f','#c98558']][n%5]
  const coat=[['#1f9b94','#16777b'],['#f4523f','#a5263a'],['#ffb43f','#d9663a'],['#9360bf','#5a3fa0'],['#ff8f8a','#c9486a']][(n>>>4)%5]
  const hair=['#1b1430','#6a2f2a','#e7c07a','#d9d4e8','#3a1d2c'][(n>>>8)%5], cap=(n>>>12)%3
  return `<path fill="${hair}" d="M32 52Q28 14 62 14 94 16 90 54L82 72 38 72Z"/><path fill="${skin[0]}" d="M40 40 62 34 80 42 78 76 66 94 52 94 40 76Z"/><path fill="${skin[1]}" d="M66 35 80 42 78 76 66 94 60 90 70 68Z"/><path fill="${I}" d="M44 56H54V60H45ZM66 56H76L75 60H66ZM52 77Q60 82 68 77L66 81Q60 85 54 81Z"/>
   ${cap===0?`<path fill="${coat[0]}" d="M30 40Q32 4 60 2 74 -4 70 6 90 14 92 38Z"/><path fill="#ffe9b1" d="M28 36 94 34 94 44 29 46Z"/><circle fill="#ffe9b1" cx="70" cy="5" r="7"/>`:cap===1?`<path fill="${coat[1]}" d="M30 40Q36 12 64 12 90 14 92 36L60 30Z"/><path fill="${coat[0]}" d="M30 40Q36 12 60 12L52 32Z"/>`:''}
   <path fill="${coat[1]}" d="M12 120 22 100 50 92 60 100 72 92 98 100 108 120Z"/><path fill="${coat[0]}" d="M22 100 50 92 60 100 54 120H12Z"/><path fill="#ffe9b1" d="M50 92 60 100 72 92 70 88H52Z"/>`
}
const alias={mara:'drum',kai:'bass',inez:'brass',sol:'keys',ledger:'registrar',amos:'registrar'}
export function face(who,seed=0,cls='') {
  const id=String(who??'').toLowerCase()
  const key=faces[id]?id:alias[id]??Object.keys(alias).map(k=>id.includes(k)&&alias[k]).find(Boolean)
  return svg(faces[key]??neighbour(seed>>>0),'0 0 120 120','face '+cls)
}
