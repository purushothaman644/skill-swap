function getSkillId(entry) {
  return entry?.skill_id || entry?.skill?.id || entry?.id || null;
}

function normalizeSkillItem(entry) {
  return {
    id: getSkillId(entry),
    name: entry?.skill?.name || entry?.name || 'Skill',
    slug: entry?.skill?.slug || entry?.slug || '',
    category: entry?.skill?.category || entry?.category || '',
    proficiency: entry?.proficiency || 'intermediate',
  };
}

/**
 * Intelligent Skill Matching Algorithm
 * Compares Student A's teach/learn skills with Student B's learn/teach skills.
 * Mutual exchanges (A teaches what B wants AND B teaches what A wants) rank highest.
 */
export function computeSkillCompatibility(studentA, studentB) {
  const aTeach = studentA?.teachSkills || [];
  const aLearn = studentA?.learnSkills || [];
  const bTeach = studentB?.teachSkills || [];
  const bLearn = studentB?.learnSkills || [];

  const aTeachMap = new Map(aTeach.map((s) => [getSkillId(s), normalizeSkillItem(s)]));
  const aLearnMap = new Map(aLearn.map((s) => [getSkillId(s), normalizeSkillItem(s)]));
  const bTeachMap = new Map(bTeach.map((s) => [getSkillId(s), normalizeSkillItem(s)]));
  const bLearnMap = new Map(bLearn.map((s) => [getSkillId(s), normalizeSkillItem(s)]));

  // Skills B teaches that A wants to learn
  const youCanLearnFromThem = [];
  for (const [skillId, bSkill] of bTeachMap.entries()) {
    if (skillId && aLearnMap.has(skillId)) {
      youCanLearnFromThem.push({
        ...bSkill,
        desiredProficiency: aLearnMap.get(skillId)?.proficiency || 'beginner',
      });
    }
  }

  // Skills A teaches that B wants to learn
  const theyCanLearnFromYou = [];
  for (const [skillId, aSkill] of aTeachMap.entries()) {
    if (skillId && bLearnMap.has(skillId)) {
      theyCanLearnFromYou.push({
        ...aSkill,
        desiredProficiency: bLearnMap.get(skillId)?.proficiency || 'beginner',
      });
    }
  }

  const hasMutual = youCanLearnFromThem.length > 0 && theyCanLearnFromYou.length > 0;
  const hasAny = youCanLearnFromThem.length > 0 || theyCanLearnFromYou.length > 0;

  if (!hasAny) {
    return {
      compatibilityScore: 0,
      isMutualMatch: false,
      matchType: 'none',
      youCanLearnFromThem: [],
      theyCanLearnFromYou: [],
      matchingSkillsCount: 0,
    };
  }

  const aLearnCoverage = aLearnMap.size > 0 ? youCanLearnFromThem.length / aLearnMap.size : 0;
  const bLearnCoverage = bLearnMap.size > 0 ? theyCanLearnFromYou.length / bLearnMap.size : 0;

  let compatibilityScore = 0;
  if (hasMutual) {
    const avgCoverage = (aLearnCoverage + bLearnCoverage) / 2;
    const overlapBonus = Math.min(15, (youCanLearnFromThem.length + theyCanLearnFromYou.length - 2) * 5);
    compatibilityScore = Math.min(100, Math.round(55 + avgCoverage * 35 + overlapBonus));
  } else {
    const maxCoverage = Math.max(aLearnCoverage, bLearnCoverage);
    compatibilityScore = Math.min(48, Math.round(18 + maxCoverage * 30));
  }

  return {
    compatibilityScore,
    isMutualMatch: hasMutual,
    matchType: hasMutual ? 'mutual' : 'one_way',
    youCanLearnFromThem,
    theyCanLearnFromYou,
    matchingSkillsCount: youCanLearnFromThem.length + theyCanLearnFromYou.length,
  };
}
