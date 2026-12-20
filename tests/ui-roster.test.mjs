import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROSTER, RANKING_METADATA } from '../src/ui/roster.mjs';
import { CHARACTERS, characterFor, characterName, portraitMarkup } from '../src/ui/characters.mjs';
import { policyFromDefinition } from '../src/agents/policies.mjs';
import { profiles } from '../src/ui/profiles.mjs';

test('each profile has a bilingual bio, observed style, table tip and valid denominators',()=>{
  assert.deepEqual(Object.keys(profiles).sort(),ROSTER.map(e=>e.definition.id).sort());
  assert.equal(ROSTER.reduce((n,e)=>n+e.play.rounds,0),2*RANKING_METADATA.rounds);
  for(const {definition,play:m} of ROSTER){
    for(const locale of ['ja','en']){
      const content=profiles[definition.id][locale];
      assert.equal(content.length,3);
      assert.ok(content.every(text=>text.length>10));
    }
    for(const [count,total] of [[m.discardDraws,m.discardDrawOpportunities],[m.knocks,m.knockOpportunities],
        [m.gins,m.rounds],[m.passes,m.openingOpportunities],[m.undercutsSuffered,m.knocks],[m.pickedByOpponent,m.discards]]){
      assert.ok(total>0 && count>=0 && count<=total);
    }
  }
});

test('all published AI settings yield their declared policies', () => {
  for(const entry of ROSTER)assert.equal(policyFromDefinition(entry.definition).policyVersion,entry.policyVersion);
});

test('approved cast is a bijection to policies and unique portrait cells, independent of rank', () => {
  assert.deepEqual(CHARACTERS.map(c => c.id).sort(), ROSTER.map(e => e.definition.id).sort());
  assert.deepEqual(CHARACTERS.map(c => c.cell).sort((a,b) => a-b), Array.from({ length:32 }, (_,i) => i));
  for (const language of ['ja', 'en']) assert.equal(new Set(CHARACTERS.map(c => c.name[language])).size, 32);
  assert.equal(characterName('candidate-028', 'ja'), 'ツバキ');
  assert.equal(characterName('candidate-028', 'en'), 'Tsubaki');
  assert.equal(characterFor('candidate-028').cell, 28);
  assert.equal(characterFor('candidate-252').cell, 9);
  assert.equal(portraitMarkup('baseline-v4'), '');
  const sheet = readFileSync(new URL('../assets/characters/cast-v1.png', import.meta.url));
  assert.equal(sheet.readUInt32BE(16), 1536); assert.equal(sheet.readUInt32BE(20), 1024);
});

test('all 32 ranks use complete current-roster round robin evidence, excluding unresolved games', () => {
  assert.equal(RANKING_METADATA.pairs, 496);
  assert.equal(RANKING_METADATA.plannedMatches, 496 * RANKING_METADATA.matchesPerOpponent);
  assert.equal(RANKING_METADATA.completedMatches + RANKING_METADATA.stoppedMatches, RANKING_METADATA.plannedMatches);
  assert.deepEqual(ROSTER.map(e => e.standing.rank), Array.from({ length:32 }, (_,i) => i+1));
  const sorted = [...ROSTER].sort((a,b) => b.standing.winRate - a.standing.winRate ||
    b.standing.averageScoreDifference - a.standing.averageScoreDifference || a.definition.id.localeCompare(b.definition.id));
  assert.deepEqual(sorted.map(e => e.definition.id), ROSTER.map(e => e.definition.id));
  for (const {standing: s} of ROSTER) {
    assert.equal(s.attempted, 31 * RANKING_METADATA.matchesPerOpponent);
    assert.equal(s.wins+s.losses, s.completed);
    assert.equal(s.completed+s.stopped, s.attempted);
    assert.equal(s.winRate, s.wins/s.completed);
  }
  assert.equal(ROSTER.reduce((n,e) => n+e.standing.wins,0), RANKING_METADATA.completedMatches);
  assert.equal(ROSTER.reduce((n,e) => n+e.standing.losses,0), RANKING_METADATA.completedMatches);
  assert.equal(ROSTER.reduce((n,e) => n+e.standing.stopped,0), 2*RANKING_METADATA.stoppedMatches);
});
