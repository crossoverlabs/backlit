import { execFileSync } from 'node:child_process'
import type { Config } from 'release-it'
import createAngularPreset from 'conventional-changelog-angular'

/**
 * The packages that a release publishes, each one after the packages that it
 * depends on. They share one version.
 */
const PUBLISHED_PACKAGES = ['protocol', 'foundation', 'design-system', 'ui-core', 'sdk', 'ui']

/**
 * The latest release tag on the branch, such as `v0.1.0`. It is an empty
 * string before the first release.
 */
const latestTag =
  execFileSync('git', ['tag', '--list', 'v*', '--merged', 'HEAD', '--sort=-v:refname'], {
    encoding: 'utf8',
  }).split('\n')[0] ?? ''

/**
 * While the version is below 1.0, a breaking change bumps the minor version.
 */
const isPreMajor = latestTag === '' || latestTag.startsWith('v0.')

/**
 * The part of the Angular preset that this config uses. The preset declares
 * its return type as `{}`, so the config gives the shape of `whatBump`.
 */
interface AngularPreset {
  whatBump(commits: { type?: string | null; notes: { title: string }[] }[]): {
    level: 0 | 1 | 2
    reason: string
  }
}

const angular = createAngularPreset() as AngularPreset

/**
 * `publishConfig.provenance` of a package overrides an environment variable,
 * but not a flag of the command. A release that runs where no OIDC token
 * exists sets `NPM_CONFIG_PROVENANCE=false`, and this flag turns provenance off.
 */
const provenanceFlag = process.env.NPM_CONFIG_PROVENANCE === 'false' ? ' --provenance=false' : ''

export default {
  git: {
    requireBranch: '0.x',
    requireCleanWorkingDir: true,
    requireUpstream: true,
    commitMessage: 'chore(release): ${version}',
    tagName: 'v${version}',
    tagAnnotation: 'v${version}',
    push: true,
  },
  github: {
    release: true,
  },
  /**
   * The root is private and has no version. The hooks publish the packages,
   * and the version comes from the latest tag.
   */
  npm: false,
  hooks: {
    /**
     * `pnpm pack` replaces `workspace:*` with the workspace package version
     * and resolves `catalog:` from `pnpm-workspace.yaml`. npm publishes
     * each tarball before the release commit and tag.
     *
     * A release that fails after some packages are published leaves no tag,
     * so the next run gives the same version. `npm view` prints the version
     * when npm has it, and then the hook skips that package.
     */
    'after:bump': PUBLISHED_PACKAGES.flatMap((name) => [
      `pnpm --dir packages/${name} pack`,
      `npm view @usebacklit/${name}@\${version} version 2>/dev/null | grep -q . || npm publish ./packages/${name}/usebacklit-${name}-\${version}.tgz${provenanceFlag}`,
    ]),
  },
  plugins: {
    '@release-it/conventional-changelog': {
      preset: { name: 'angular' },
      whatBump(commits: Parameters<typeof angular.whatBump>[0]) {
        const recommendation = angular.whatBump(commits)
        if (isPreMajor && recommendation.level === 0) {
          return { ...recommendation, level: 1 }
        }
        return recommendation
      },
    },
    '@release-it/bumper': {
      out: PUBLISHED_PACKAGES.map((name) => ({
        file: `packages/${name}/package.json`,
        path: 'version',
      })),
    },
  },
} satisfies Config
