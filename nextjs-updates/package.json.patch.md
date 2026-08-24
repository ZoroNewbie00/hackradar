# package.json changes

Add to `"dependencies"`:
```json
"three": "^0.128.0",
"clsx": "^2.1.1",
"tailwind-merge": "^2.3.0",
```

Add to `"devDependencies"`:
```json
"@types/three": "^0.128.0",
```

`clsx`/`tailwind-merge` aren't for anything I added — `lib/utils.ts`'s `cn()`
helper already imported both, but neither was ever listed as a dependency,
so the build was failing on that before it even got to anything of mine. See
`TESTING_REPORT.md` for how I found this.

Everything else in package.json is unchanged. (`three` pinned to 0.128.0 to
exactly match what was tested; feel free to bump it, the code only uses
long-stable APIs.)
