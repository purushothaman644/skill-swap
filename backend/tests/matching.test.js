import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSkillCompatibility } from '../src/utils/matching.js';

test('mutual match scores higher than one-way match', () => {
  const studentA = {
    teachSkills: [{ skill_id: 'py', name: 'Python', category: 'Programming' }],
    learnSkills: [{ skill_id: 'ui', name: 'UI/UX', category: 'Design' }],
  };
  const studentB = {
    teachSkills: [{ skill_id: 'ui', name: 'UI/UX', category: 'Design' }],
    learnSkills: [{ skill_id: 'py', name: 'Python', category: 'Programming' }],
  };
  const studentC = {
    teachSkills: [{ skill_id: 'ui', name: 'UI/UX', category: 'Design' }],
    learnSkills: [{ skill_id: 'aws', name: 'AWS', category: 'Cloud' }],
  };

  const mutual = computeSkillCompatibility(studentA, studentB);
  const oneWay = computeSkillCompatibility(studentA, studentC);

  assert.equal(mutual.isMutualMatch, true);
  assert.equal(mutual.matchType, 'mutual');
  assert.equal(mutual.youCanLearnFromThem.length, 1);
  assert.equal(mutual.theyCanLearnFromYou.length, 1);
  assert.ok(mutual.compatibilityScore >= 80);

  assert.equal(oneWay.isMutualMatch, false);
  assert.equal(oneWay.matchType, 'one_way');
  assert.ok(mutual.compatibilityScore > oneWay.compatibilityScore);
});

test('no overlapping skills returns 0 compatibility', () => {
  const a = {
    teachSkills: [{ skill_id: 'py', name: 'Python' }],
    learnSkills: [{ skill_id: 'ui', name: 'UI/UX' }],
  };
  const b = {
    teachSkills: [{ skill_id: 'aws', name: 'AWS' }],
    learnSkills: [{ skill_id: 'java', name: 'Java' }],
  };

  const res = computeSkillCompatibility(a, b);
  assert.equal(res.compatibilityScore, 0);
  assert.equal(res.isMutualMatch, false);
  assert.equal(res.matchType, 'none');
});
