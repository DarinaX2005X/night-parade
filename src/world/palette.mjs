// The colours of Bellwater. Hex strings in sRGB, no three.js here, so the
// rules, the interface and the renderer can all read the same names.

export const ink='#101629', shadow='#182542', indigo='#304068', petrol='#16777b',
  mint='#72e0c0', coral='#f4523f', gold='#ffb43f', butter='#ffe9b1',
  violet='#5a3fa0', plum='#3a1f5c', rose='#ff8f8a', copper='#e8744a', wine='#8c2443',
  teal='#1f9b94', cream='#fff3d6', brass='#d9963a', iron='#2a3560', bark='#6b3d3f'

// What people wear and are made of. @cast can take these or mix its own.
export const people={
  skin:['#5b2f27','#7d4532','#a4623f','#c98558','#e8ad7f','#f3c9a0'],
  hair:['#1b1430','#3a1d2c','#6a2f2a','#b65a34','#e7c07a','#d9d4e8'],
  cloth:[coral,gold,teal,violet,rose,mint,indigo,wine,butter,petrol],
  pyjama:['#f6c9c4','#bfe6da','#cfc7f5','#ffe2a6','#a9d3f2','#f2b7d4']
}

// Light. One copper moon, a blue-violet sky and warm rooms.
export const light={
  moon:'#ffb489',        // the disc at its brightest
  key:'#b9b4ff',         // what moonlight does to a wall
  rim:'#ffa06a',         // the thin edge the moon leaves on a figure
  skyFill:'#4b4fb8',     // hemisphere, from above
  groundFill:'#3a1f5c',  // hemisphere, from below
  window:'#ffb44d', lamp:'#ffc25e', ring:'#ffcf70'
}

// Ring colours by how well the drum was struck.
export const ringTint={perfect:'#ffd873',good:'#ff8f6b',off:'#7c86e0',
  bass:'#36d6b4',brass:'#ffb43f',keys:'#b58bff'}

// One colour key for each district. walls/trim/roof/shutter are picked by the
// house seed. sky runs from the zenith to the horizon.
export const districts={
  moon:{
    sky:['#0d0d30','#262470','#6b3f9c'],haze:'#5a3d96',glow:'#f0784e',water:'#0e4f66',
    ground:['#3d3f78','#5a4c92'],
    walls:['#d8523f','#2b7f86','#e79a3c','#5d4aa6','#c9486a','#3b5aa8'],
    trim:['#ffe2b0','#f6c98a','#bfe9d8'],roof:['#2b2a5e','#4a2a5a','#23506a'],
    shutter:['#1f9b94','#f4523f','#ffb43f','#304068','#8c2443'],
    cloth:['#f4523f','#ffe9b1','#1f9b94','#ffb43f'],lamp:'#ffc25e',accent:'#f4523f'},
  glass:{
    sky:['#071a30','#12506a','#3fa08f'],haze:'#2f8088',glow:'#ffc46a',water:'#0b5a5a',
    ground:['#2d5566','#3f7772'],
    walls:['#2f8f7d','#8bcfae','#e8b65a','#3d6f8e','#d86f5c','#5b9a86'],
    trim:['#f2ffe4','#c8f0d0','#ffe2b0'],roof:['#1d5a5e','#2a7a6a','#274a72'],
    shutter:['#f3c25a','#e8674f','#1d5a5e','#d8f4d8'],
    cloth:['#8ce6bd','#fff3d6','#e8674f','#f3c25a'],lamp:'#d8ffb0',accent:'#8ce6bd'},
  rail:{
    sky:['#170c2c','#5a1f4e','#d2553f'],haze:'#8a3552',glow:'#ffad55',water:'#3a2a5a',
    ground:['#4a3558','#6a4260'],
    walls:['#a83a34','#c95b36','#5a3a5e','#d98a3a','#7a2f48','#465182'],
    trim:['#ffd08a','#f2b48a','#ffe9c4'],roof:['#2d2444','#4a2338','#2f3a66'],
    shutter:['#2f3a66','#ffb43f','#e8e0d0','#1f7d80'],
    cloth:['#f4523f','#ffd08a','#465182','#ffe9b1'],lamp:'#ffb050',accent:'#ff7b3a'},
  ferry:{
    sky:['#08123a','#1b3f98','#5f86d8'],haze:'#3f62b4',glow:'#ffb07a',water:'#0d4a86',
    ground:['#39548e','#4f70a4'],
    walls:['#e9e2d6','#3f74c8','#f07a4a','#2a9aa0','#f2c063','#c94f52'],
    trim:['#ffffff','#ffe2b0','#bfe6f5'],roof:['#24407e','#c24b40','#1f5f7a'],
    shutter:['#f07a4a','#24407e','#2a9aa0','#fff3d6'],
    cloth:['#f07a4a','#ffffff','#2d66c0','#ffd27a'],lamp:'#ffd79a',accent:'#ff8a50'},
  salt:{
    sky:['#1a1038','#6a3a86','#f08f98'],haze:'#b0658e',glow:'#ffc79a',water:'#4fa7a8',
    ground:['#8a6c9e','#c79bb0'],
    walls:['#f0c8bc','#e8909a','#f7e3c8','#9a6aa8','#6fb8b4','#e07a6a'],
    trim:['#fff6ea','#ffd9c4','#c8f4ea'],roof:['#7a3f7a','#c2566a','#4f6f98'],
    shutter:['#3fa7a2','#c2566a','#fff3d6','#7a3f7a'],
    cloth:['#ff8f8a','#fff3d6','#6fd8cc','#ffc07a'],lamp:'#ffd8b0',accent:'#ff8fa0'},
  rain:{
    sky:['#0c0e2e','#27307c','#7a3f9e'],haze:'#45418e',glow:'#ff7f9a',water:'#1f3f7c',
    ground:['#2f3770','#4a3f88'],
    walls:['#2f3f9a','#b03a7c','#e09a34','#4a2f7c','#1f7f8e','#d2504a'],
    trim:['#ffd88a','#f5b0c8','#a8e4e0'],roof:['#221f54','#3f1f54','#1d4668'],
    shutter:['#e09a34','#1f9b94','#d2504a','#7a4fc0'],
    cloth:['#e83f86','#ffb43f','#2fb6b0','#5a4fd0'],lamp:'#ffb470',accent:'#ff5fa0'},
  rope:{
    sky:['#0f1430','#3a3a72','#b0705a'],haze:'#6f5578',glow:'#ffbf6a',water:'#245a5e',
    ground:['#4f4a6a','#6e5c6c'],
    walls:['#c98a3c','#8a4f3a','#5f7a4a','#b5563c','#d8b070','#4a5a80'],
    trim:['#ffe9c0','#f0c890','#cfe0b0'],roof:['#4a2f3a','#34405a','#6a3a30'],
    shutter:['#3f7a5a','#c24b36','#34405a','#f0c060'],
    cloth:['#d8603c','#f3d79a','#5f9a6a','#e8a83c'],lamp:'#ffc878',accent:'#f0a03c'}
}

// Choosable looks for the drum ring, by catalog id ending. Unknown ids fall
// back to the judged colour alone.
export const ringStyles={
  plain:{},petal:{tint:'#ff8fa0',mark:1},star:{tint:'#fff0a8',mark:2},
  tide:{tint:'#58e0d0',mark:3},ember:{tint:'#ff7040',mark:4},moon:{tint:'#d9ccff',mark:5}
}

export default {ink,shadow,indigo,petrol,mint,coral,gold,butter,violet,plum,rose,copper,
  wine,teal,cream,brass,iron,bark,people,light,ringTint,districts,ringStyles}
