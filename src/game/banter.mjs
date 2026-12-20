// What the band says to each other between streets. One exchange at a time, never
// over anybody else, and each of them only once. `when` reads the game, nothing more.
import {dist} from './geo.mjs'

const seen = id => g => !!g.p.scenes[id]?.outcomes.length
const ended = (id, how) => g => g.p.scenes[id]?.outcomes.includes(how)
const here = id => g => g.state.district.id === id
const night = id => g => g.state.tonight.id === id

export const exchanges = [
  {id: 'slippers', lines: [['bass', 'Three pairs of slippers back there. One of them’s mine.'], ['drum', 'You’re wearing boots.'], ['bass', 'That’s how I know.']]},
  {id: 'louder', when: g => g.state.tier >= 2, lines: [['brass', 'Are we loud?'], ['bass', 'A dog left town.'], ['brass', 'Good.']]},
  {id: 'kettle', lines: [['keys', 'Did anyone else leave a kettle on?'], ['brass', 'You asked that last night.'], ['keys', 'And did I?']]},
  {id: 'flat', lines: [['brass', 'You were flat on the corner.'], ['bass', 'The corner was flat.'], ['keys', 'It did slope a bit, didn’t it?']]},
  {id: 'crane', when: g => g.p.counts.sets > 1, lines: [['drum', 'What happens if the crane starts without you?'], ['bass', 'It goes up. Then it comes down. I’ve been overpaid.']]},
  {id: 'name', lines: [['keys', 'Should we have a name?'], ['brass', 'The Inez Four.'], ['bass', 'No.'], ['brass', 'The Inez Three, and Kai.']]},
  {id: 'crowd', when: g => g.state.following > 40, lines: [['bass', 'Don’t look back.'], ['drum', 'Why?'], ['bass', 'There’s a man with a sofa.']]},
  {id: 'bed', when: g => g.state.following > 20, lines: [['keys', 'Who’s going to put all these people back to bed?'], ['brass', 'Not my department.']]},
  {id: 'cat', when: ended('cat', 'purr'), lines: [['keys', 'He’s walking in step, you know. The cat.'], ['bass', 'He’s walking in front.'], ['keys', 'Well, somebody has to lead, don’t they?']]},
  {id: 'baker', when: seen('baker'), lines: [['bass', 'Those rolls were for the ferrymen.'], ['brass', 'They were for whoever was quickest.']]},
  {id: 'window', when: seen('window'), lines: [['brass', 'Forty years for a moon. He should have bought flowers.'], ['keys', 'Would you have waited for flowers?']]},
  {id: 'statue', when: seen('statue'), lines: [['bass', 'How long could you stand still?'], ['brass', 'I’ve stood still for applause. Longest was nine minutes.']]},
  {id: 'mayor', when: seen('mayor'), lines: [['keys', 'He had ducks on his nightshirt, the Mayor.'], ['drum', 'We swore we wouldn’t mention the ducks.']]},
  {id: 'ledger', when: seen('registrar'), lines: [['keys', 'Ledger used to come to the hall on Thursdays.'], ['brass', 'Amos Ledger? Dancing?'], ['keys', 'Like a letter being folded. Beautiful.']]},
  {id: 'caught', when: g => g.p.counts.caught > 0, lines: [['bass', 'What do they write on those forms?'], ['drum', 'He put “hat: yes”.']]},
  {id: 'seal', when: g => g.p.counts.sealedSets > 1, lines: [['brass', 'So he knows somebody paid.'], ['bass', 'And not who. Or where. Or what for.'], ['brass', 'Poor man. That’s the whole story, missing.']]},
  {id: 'habit', when: g => g.p.counts.sealedSets > 3, lines: [['keys', 'Sealed or not, if we play the same stage every night he’ll just wait there.'], ['drum', 'Then we’ll be somewhere else.']]},
  {id: 'wet', when: g => g.p.counts.bridgeFalls > 0, lines: [['brass', 'There’s a fish in my horn.'], ['bass', 'Improved it.'], ['brass', 'Say that again when I find the fish.']]},
  {id: 'glass', when: here('glass'), lines: [['keys', 'All this glass, and they still go to bed at nine.'], ['brass', 'Careful with the high notes, then.'], ['bass', 'She won’t be.']]},
  {id: 'rail', when: here('rail'), lines: [['bass', 'I can hear four trains not coming.']]},
  {id: 'ferry', when: here('ferry'), lines: [['brass', 'If that whistle goes off during my solo I’m swimming out there.'], ['bass', 'It’s been told.']]},
  {id: 'salt', when: here('salt'), lines: [['keys', 'Smell that. Like the whole sea had a bath.'], ['drum', 'Walk on the dry bit.']]},
  {id: 'rain', when: here('rain'), lines: [['drum', 'Is it ever not raining here?'], ['bass', 'Tuesday. They had a party. It got rained off.']]},
  {id: 'rope', when: here('rope'), lines: [['keys', 'My mother worked the long walk here. A mile a day, backwards.'], ['bass', 'Did she ever see where she was going?'], ['keys', 'She said it was overrated.']]},
  {id: 'moonnight', when: night('moon'), lines: [['brass', 'It’s watching us.'], ['keys', 'It’s only nosy. Wave.']]},
  {id: 'fognight', when: night('fog'), lines: [['drum', 'Kai? Are you still there?'], ['bass', 'One knock if I am.'], ['drum', '…'], ['bass', 'That was it.']]},
  {id: 'windnight', when: night('wind'), lines: [['brass', 'My note went over there.'], ['bass', 'Saw it. Landed in somebody’s soup.']]},
  {id: 'inspection', when: night('inspection'), lines: [['bass', 'More clerks than people tonight.'], ['keys', 'They’re people too, aren’t they? Under the hats?']]},
  {id: 'fairnight', when: night('fair'), lines: [['keys', 'Somebody’s thrown me a whole mark. And a button.'], ['bass', 'Check whose button.']]},
  {id: 'hushnight', when: night('hush'), lines: [['bass', 'If we wake that baby I’m not here.'], ['drum', 'You’re holding a double bass.'], ['bass', 'It’s not mine.']]},
  {id: 'honest', when: g => g.profile.bond('bass') > 3 && g.profile.bond('brass') > 3, lines: [['brass', 'Kai. That low part, on the second set. That was nice.'], ['bass', '…'], ['brass', 'Don’t make a face. Nobody will believe you anyway.']]},
  {id: 'answer', when: g => g.p.stories.includes('brass4') && g.p.stories.includes('keys4'), lines: [['brass', 'Sol. That winter, on the ferry. Did you ever play out on deck?'], ['keys', 'Four notes, most nights. Somebody used to whistle back.'], ['brass', 'Oh, for heaven’s sake.']]}
]

export function createBanter(game) {
  const {state, p, profile, band, lead} = game
  let wait = 70, queue = null

  // A returning player is met by name before anything else happens.
  const hello = ['Back again? I left the light on.', 'There she is. I told Mr. Pell you’d come.', 'You’re late. I’ve had my coat on since nine.', 'Sticks are on the step, love. So is a bun.'][p.night % 4]
  if (!p.intro && (p.counts.sets || p.counts.woken)) {
    game.say('nana', hello, {name: 'Nana Bea', x: 270, y: 1396})
    if (p.night > 1) game.say('town', state.tonight.line, {name: state.tonight.title, hold: 8})
  }
  const about = k => k === 'drum' || p.members.includes(k) && dist(band.find(m => m.kind === k), lead) < 420
  return {
    step(beats) {
      const free = !state.talk && !state.set && !game.falling && !game.busy && !state.echo && !game.intro?.teaching
      if (queue) {
        if (state.talk || state.set || game.falling) { queue = null; return }
        if (!free) return
        const [who, line] = queue.shift()
        game.say(who, line)
        if (!queue.length) queue = null
        return
      }
      wait -= beats
      if (wait > 0 || !free || state.scenes.some(s => s.phase !== 'after' && dist(s, lead) < 420)) return
      const choice = exchanges.filter(x => !p.seen.includes('talk:' + x.id) && x.lines.every(([who]) => about(who)) && (!x.when || x.when(game)))
      wait = 40
      if (!choice.length) return
      // Something about tonight or this street beats something about kettles.
      const pick = choice.filter(x => x.when).at(-1) ?? choice[0]
      p.seen.push('talk:' + pick.id)
      profile.touch()
      queue = [...pick.lines]
      wait = 120
    }
  }
}
