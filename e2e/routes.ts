import { pagePaths } from '../src/routes.ts'

// Relative to the /about-me/ base URL. Pages come from src/routes.ts, plus the not-found page.
export const routes = [...pagePaths.map((p) => `.${p}`), './this-page-does-not-exist']
