import axe from 'axe-core'

/** Runs axe on a rendered container and returns readable violations (empty = pass). */
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    // jsdom has no layout engine, so colour contrast is checked in the Playwright e2e tests instead.
    rules: { 'color-contrast': { enabled: false } },
  })
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} node(s))`)
}
