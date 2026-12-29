# Release candidate checklist

The verification workflow is read-only. It has no deployment step or registry credentials. Run these checks from the candidate repository.

1. Check the version and repository URL in both package manifests, README, recipes, release notes and issue links. Verify the project owns the destination, domain and npm scope before authorizing distribution.
2. Reproduce the workflow in a clean clone. Use the pinned pnpm version. Run `pnpm install --frozen-lockfile`, `pnpm typecheck` and `pnpm test`.
3. Set `COMPANION_ORIGIN` to the final HTTPS URL including any project path and run `pnpm build`. The default is a local development URL. Verify the registry homepage, preview image, tarball checksums, license and notices. Serve the contents of `site/dist` at that path. Routes use URL fragments. Use HTTPS for browser APIs. Do not expose the Vite dev server.
4. Run `pnpm test:release` and `bash scripts/check-host.sh --next`. Verify the home, docs, keyboard focus, 320 px layout, agent handoff, approval, voice permissions and reduced motion. For integrations see [the adapter recipes](recipes/G3.md). Review generated changes before tagging.
5. Run `node scripts/package.mjs --prepare-release` to stage the npm archives under `node_modules/.companion-release`. This does not upload them. Inspect with `tar -tf`, verify SHA256SUMS, and check that the public manifests specify 0BSD and the correct dist-tag. Keep the workspace and the downloadable preview manifests private.
6. Confirm ownership, branch protection, private vulnerability reporting, support channel, trademark review, dependencies and release approval. A public release requires separate authorization. Configure [trusted publishing](https://docs.npmjs.com/trusted-publishers/) where supported, with a protected environment and no registry secret in the source tree. Release the core before the matching React package. A beta uses the beta tag. Test the exact registry versions in a new consumer before advertising installation.
7. Verify links, previews, license, hosted examples and the shadcn installer against the approved host. Record the signed tag, checksums and tested URLs. Restore the last known good site on regressions. Deprecate affected packages and ship a new version instead of reusing a version number.

## Compatibility

The beta targets React 19, ESM and modern browsers. The host owns persistence, permission enforcement and runtime integration. Treat experimental voice and workflow adapters as examples until tested with your own services. Document breaking prop, event and style changes in [CHANGELOG](site/public/CHANGELOG.md) with a migration example. Prefer additive changes within the beta series.
