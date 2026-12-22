const results = [];
const waiting = [];
export function test(name, run) {
  const result = { name, ok: true };
  results.push(result);
  const fail = (error) => Object.assign(result, { ok: false, error: error.message });
  try { waiting.push(Promise.resolve(run()).catch(fail)); } catch (error) { fail(error); }
}
export const near = (actual, expected, slack = 1e-3) => {
  if (!(Math.abs(actual - expected) <= slack)) throw new Error(`expected ${expected}, got ${actual}`);
};
export const same = (actual, expected) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};
export async function report() {
  await Promise.all(waiting);
  globalThis.testResults = results;
  document.body.innerHTML = `<h1>${results.filter((r) => r.ok).length} of ${results.length} passed</h1>`
    + results.map((r) => `<p>${r.ok ? 'pass' : 'FAIL'}: ${r.name} ${r.error ?? ''}</p>`).join('');
}
