export default function SkillBadge({ skill, variant = 'teach', showProficiency = false }) {
  const name = skill?.name || skill?.skill?.name || 'Skill';
  const proficiency = skill?.proficiency;

  const styles =
    variant === 'teach'
      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70'
      : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/70';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles}`}
    >
      <span>{name}</span>
      {showProficiency && proficiency && (
        <span className="opacity-70 text-[10px] uppercase tracking-wider">• {proficiency}</span>
      )}
    </span>
  );
}
