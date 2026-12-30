# Changelog

This file lists the changes that users will notice. It follows [Keep a Changelog][], and versions
follow [Semantic Versioning][].

[Keep a Changelog]: https://keepachangelog.com/en/1.1.0/
[Semantic Versioning]: https://semver.org/spec/v2.0.0.html

## [2.1.1] - 2026-12-30

`SimulatedAnnealing` still works exactly like before. Everything new is optional. This is the first
version on npm after 2.0.2, because 2.1.0 was not published.

### Added

- `anneal()`, which runs from start to end in one call and returns the best solution of the run.
- The `cooling` option, with `"geometric"` as the alternative to the linear cooling so far.
- The `random` option and `seededRandom()`, for runs that can be repeated.
- TypeScript types.
- A [website](https://doctorlai.github.io/simulated_annealling/) with a demo in 25 languages and the
  documentation. It uses Google Analytics and Google AdSense.

### Changed

- The package says which Node.js versions it supports: 14 and later.
- `sample.js` and the tests are no longer part of the package. They are in the repository.

### Fixed

- Installing the package no longer installs `chai` and its seven dependencies.
- `sample.js` runs in a copy of the repository.

## [2.0.2] - 2020-05-25

### Changed

- Shortened the README.

## [2.0.1] - 2018-01-24

- The same as 2.0.0, apart from the formatting of the code.

## [2.0.0] - 2018-01-24

- First version on npm.

[2.1.1]: https://www.npmjs.com/package/simulated_annealling/v/2.1.1
[2.0.2]: https://www.npmjs.com/package/simulated_annealling/v/2.0.2
[2.0.1]: https://www.npmjs.com/package/simulated_annealling/v/2.0.1
[2.0.0]: https://www.npmjs.com/package/simulated_annealling/v/2.0.0
