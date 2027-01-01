import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS modules without type declarations
import { cargoVersion, versionProblems } from './check-version.mjs';
// @ts-expect-error plain JS modules without type declarations
import { buildManifest } from './update-manifest.mjs';

describe('check-version', () => {
  it('reads the package version of a Cargo.toml', () => {
    expect(
      cargoVersion(
        '[package]\nname = "a"\nversion = "1.2.3"\n[dependencies]\nx = { version = "9.9.9" }',
      ),
    ).toBe('1.2.3');
  });
  it('accepts matching manifests and a matching release branch', () => {
    const versions = { a: '0.1.0', b: '0.1.0' };
    expect(versionProblems({ versions, branch: 'release/0.1.0' })).toEqual([]);
    expect(versionProblems({ versions, branch: 'feature/x' })).toEqual([]);
  });
  it('reports disagreements, bad versions and a wrong branch', () => {
    expect(versionProblems({ versions: { a: '0.1.0', b: '0.2.0' } })).toHaveLength(1);
    expect(versionProblems({ versions: { a: '1.0' } })).toHaveLength(1);
    expect(versionProblems({ versions: { a: '0.1.0' }, branch: 'release/0.2.0' })).toHaveLength(1);
  });
});

describe('update-manifest', () => {
  const files = [
    { name: 'App_0.1.0_x64-setup.exe', signature: 'sigW\n' },
    { name: 'App_0.1.0_amd64.AppImage', signature: 'sigL' },
  ];
  it('builds the platforms of the updater manifest', () => {
    const m = buildManifest({ version: '0.1.0', repo: 'o/r', files, date: new Date(0) });
    expect(m.platforms['windows-x86_64']).toEqual({
      signature: 'sigW',
      url: 'https://github.com/o/r/releases/download/v0.1.0/App_0.1.0_x64-setup.exe',
    });
    expect(m.platforms['linux-x86_64'].signature).toBe('sigL');
  });
  it('fails when a bundle or signature is missing', () => {
    expect(() => buildManifest({ version: '1', repo: 'o/r', files: [files[0]] })).toThrow();
    expect(() =>
      buildManifest({
        version: '1',
        repo: 'o/r',
        files: [files[0], { ...files[1], signature: ' ' }],
      }),
    ).toThrow();
  });
});
