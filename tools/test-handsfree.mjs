#!/usr/bin/env node
// Simulate speech events in their native order, including events that arrive after abort() or cancel().
//   node tools/test-handsfree.mjs
import assert from 'node:assert/strict';
import {mock} from 'node:test';

const mics = [], readings = [];
const toast = {setAttribute() {}, classList: {add() {}, remove() {}}};
globalThis.window = globalThis;
globalThis.Node = class {};
globalThis.document = Object.assign(new EventTarget(), {
  createElement: () => toast, getElementById: () => ({append() {}}),
});
globalThis.SpeechRecognition = class {
  start() { mics.push(this); }
  abort() { this.aborted = true; }
  hear(transcript) { this.onresult({results: [[{transcript}]]}); }
};
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) { this.text = text; }
};
globalThis.speechSynthesis = {speak(u) { readings.push(u); u.onstart(); }, cancel() {}};
const hide = (hidden) => {
  document.hidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};

const {handsFree} = await import('../src/ui/handsfree.js');
mock.timers.enable({apis: ['setTimeout']});
let done = 0;
handsFree.use({done: () => done++});
handsFree.toggle(true);
const denied = mics.at(-1);
denied.onerror({error: 'not-allowed'});
denied.onend();
mock.timers.tick(500);
assert.equal(mics.length, 1, 'permission denial followed by end must not trigger a retry');
assert.match(toast.textContent, /microphone is blocked/);
handsFree.read(1, 'First step');
readings.at(-1).onend();
hide(true);
hide(false);
assert.equal(mics.length, 1, 'step changes and foregrounding respect the denial');

handsFree.toggle(false);
handsFree.toggle(true);
assert.equal(mics.length, 2, 'a new toggle allows another attempt');
assert.ok(mics.at(-1).aborted, 'the microphone rests during speech');
const previous = readings.at(-1);
handsFree.read(2, 'Next step');
previous.onerror();
assert.equal(mics.length, 2, 'a late cancellation does not restart the microphone');
readings.at(-1).onend();
const active = mics.at(-1);
active.hear('terminé');
assert.equal(done, 1, 'French commands with a final accent are recognised');
active.onerror({error: 'no-speech'});
active.onend();
mock.timers.tick(250);
assert.equal(mics.length, 4, 'restart after an ordinary silence');

const beforeHide = mics.at(-1);
hide(true);
assert.ok(beforeHide.aborted);
beforeHide.onend();
mock.timers.tick(500);
assert.equal(mics.length, 4, 'no listening in the background');
hide(false);
assert.equal(mics.length, 5);
beforeHide.hear('done');
beforeHide.onerror({error: 'not-allowed'});
mics.at(-1).hear('stop');
assert.equal(handsFree.on, false, 'the live listener still accepts stop');
mics.at(-1).hear('done');
assert.equal(done, 1, 'late commands from closed listeners are ignored');
mock.timers.reset();
console.log('Hands-free lifecycle passed');
