// Export the scene IDs and exact curriculum text used by the UI.
import { registerHooks } from 'node:module';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { CONVERSATIONS, SITUATIONS, LESSONS } = await import('../app/data/content.js');
const jobs = Object.entries(CONVERSATIONS).flatMap(([level, list]) => [
  ...list.map(({ id, lines }) => [id, lines]),
  ...SITUATIONS[level].map(({ lines }, i) => [`situation-${level}-${i + 1}`, lines]),
]);
for (const l of LESSONS) if (l.skill !== 'Reading') jobs.push([l.id.replace(/[^a-zA-Z0-9-]+/g, '-'), l.script]);
if (new Set(jobs.map(([id]) => id)).size !== jobs.length) throw new Error('Duplicate scene ID');
console.log(JSON.stringify(jobs));
