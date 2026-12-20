// Songs a server could return: good ones, plain ones and awkward ones.
const moods = ['tender', 'bright', 'wild'], leads = ['brass', 'keys', 'bass']
const song = (title, mood, lead, notes, more) => ({title, for: 'Ana', mood, lead, notes, lines: ['The kettle sings before you wake', 'I kept the window on the latch', 'The whole street learned your name tonight', 'Come down, the moon is nearly home'], gift: 'petals', window: 'coral', ...more})
const n = (...list) => list.map(([at, degree, len]) => ({at, degree, len}))

const written = [
  song('Kettle Song', 'tender', 'brass', n([0, 3, 1.5], [1.5, 5, .5], [2, 6, 1.5], [4, 5, 1], [5, 4, .5], [5.5, 3, 2], [8, 6, 1], [9, 7, 1], [10, 8, 2], [12, 6, 1], [13, 4, 1], [14, 3, 2])),
  song('Number Nine', 'bright', 'keys', n([0, 3, .5], [.5, 5, .5], [1, 6, 1], [2, 5, .5], [2.5, 3, 1], [4, 3, .5], [4.5, 5, .5], [5, 6, 1], [6, 7, 1.5], [8, 8, 1], [9, 7, .5], [9.5, 6, .5], [10, 5, 1.5], [12, 4, .5], [12.5, 5, .5], [13, 4, 1], [14, 3, 2])),
  song('Boots on the Stairs', 'wild', 'brass', n([0, 2, .5], [.5, 3, .5], [1, 5, 1], [2, 7, 1.5], [4, 7, .5], [4.5, 6, .5], [5, 5, .5], [5.5, 3, .5], [6, 5, 1.5], [8, 8, 1], [9, 9, .5], [9.5, 8, .5], [10, 7, 1.5], [12, 5, .5], [12.5, 4, .5], [13, 3, .5], [13.5, 1, .5], [14, 2, 2])),
  song('Low Tide Waltz', 'tender', 'bass', n([0, 5, 2], [2, 4, 1], [3, 3, 1], [4, 1, 3], [8, 5, 2], [10, 6, 1], [11, 8, 1], [12, 6, 1.5], [13.5, 4, .5], [14, 3, 2])),
  song('Moon Biscuits', 'bright', 'bass', n([0, 3, .5], [1, 3, .5], [1.5, 4, .5], [2, 5, 1], [4, 5, .5], [5, 5, .5], [5.5, 4, .5], [6, 3, 1], [8, 6, .5], [9, 6, .5], [9.5, 7, .5], [10, 8, 1.5], [12, 6, .5], [12.5, 5, .5], [13, 4, .5], [14, 3, 1.5])),
  song('The Last Landing', 'wild', 'keys', n([0, 7, 1.5], [1.5, 6, .5], [2, 5, 1], [3, 3, 1], [4, 2, 3], [8, 3, 1], [9, 5, 1], [10, 6, .5], [10.5, 7, 1.5], [12, 8, 1], [13, 4, .5], [13.5, 3, .5], [14, 2, 2]))
]
// What can go wrong and still pass, or very nearly pass, a validator.
const awkward = [
  song('One Note', 'tender', 'keys', n([0, 5, 4])),
  song('One Late Note', 'bright', 'brass', n([15.5, 9, 4])),
  song('Same Note', 'bright', 'keys', Array.from({length: 16}, (_, i) => ({at: i, degree: 4, len: 1}))),
  song('Every Half Beat', 'wild', 'brass', Array.from({length: 32}, (_, i) => ({at: i / 2, degree: (i * 7) % 10, len: .5}))),
  song('Saw', 'tender', 'brass', Array.from({length: 16}, (_, i) => ({at: i, degree: i % 2 ? 9 : 0, len: 1}))),
  song('All Overlapping', 'tender', 'keys', Array.from({length: 12}, (_, i) => ({at: i, degree: i % 10, len: 4}))),
  song('Unsorted', 'bright', 'bass', n([14, 3, 2], [0, 3, 1], [8, 8, 1], [4, 5, 2], [10, 6, 1], [2, 4, 1], [12, 4, 1])),
  song('Stacked', 'wild', 'keys', n([0, 2, 1], [0, 5, 1], [0, 7, 2], [4, 3, 1], [4, 6, 1], [8, 8, 2], [8, 5, 2], [12, 2, 4], [12, 7, 4])),
  song('Nothing', 'tender', 'brass', []),
  song('Out of Range', 'bright', 'keys', n([-1, 3, 1], [0, 14, 9], [3, -4, .01], [7.3, 5.6, 1.2], [40, 3, 1], [12, 8, 99])),
  song('Text Numbers', 'wild', 'bass', [{at: '0', degree: '4', len: '1'}, {at: '2', degree: '6', len: '2'}, {at: 'x', degree: null, len: {}}, {at: 8, degree: 'seven', len: 1}, {at: 12, degree: 2, len: 2}]),
  song('Unknown Mood', 'gloomy', 'harp', n([0, 3, 1], [2, 6, 1], [8, 5, 2], [14, 4, 1])),
  song('Big Gap', 'tender', 'brass', n([0, 3, .5], [1, 5, .5], [14, 8, 1.5])),
  song('Starts Late', 'bright', 'brass', n([8, 3, 1], [9, 5, 1], [10, 6, 2], [13, 4, 1], [14, 3, 2])),
  song('Ends on a Question', 'tender', 'keys', n([0, 3, 1], [1, 4, 1], [2, 5, 2], [6, 6, 2], [10, 7, 2], [14, 4, 2])),
  song('Ends at the Edge', 'wild', 'brass', n([0, 7, 1], [4, 5, 1], [8, 3, 1], [15.5, 9, 4])),
  song('Low Corner', 'wild', 'bass', n([0, 0, 1], [1, 0, 1], [2, 1, 2], [4, 0, 4], [8, 1, 1], [9, 0, 3], [12, 0, 4])),
  song('High Corner', 'bright', 'brass', n([0, 9, 1], [1, 8, 1], [2, 9, 2], [4, 9, 4], [8, 8, 1], [9, 9, 3], [12, 9, 4])),
  {title: 'Bare Object', notes: [{at: 0, degree: 3, len: 1}]}, {}
]
// And a spread of ordinary machine-made lines over every mood and lead.
let seed = 41
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const made = Array.from({length: 18}, (_, i) => {
  const mood = moods[i % 3], lead = leads[(i / 3 | 0) % 3], notes = []
  let degree = 3 + (rnd() * 4 | 0)
  for (let at = 0; at < 15.5;) {
    const len = [.5, .5, 1, 1, 1.5, 2][rnd() * 6 | 0]
    if (rnd() > .16) notes.push({at, degree, len})
    degree = Math.max(0, Math.min(9, degree + (rnd() * 5 | 0) - 2))
    at += len
  }
  return song('Made ' + (i + 1), mood, lead, notes)
})
export const songs = [...written, ...awkward, ...made]
