# Security

## Supported versions

Security fixes go into the latest version on [npm](https://www.npmjs.com/package/simulated_annealling).

## Reporting a vulnerability

Please do not open a public issue. [Report the vulnerability in private][report] on GitHub, or send an
email to <dr.zhihua.lai@gmail.com>. Describe the problem, its effect and how to reproduce it.

You will get an answer as soon as possible. When a fix is available, it is published together with an
advisory that credits you, unless you prefer to stay anonymous.

[report]: https://github.com/DoctorLai/simulated_annealling/security/advisories/new

## What to expect from the package

- It has no dependencies, opens no network connections and reads no files.
- The options decide how long a run takes, and `anneal()` blocks the program until it is done. If the
  options come from someone you do not trust, [limit them](README.md#choosing-the-options) first.
- The numbers of `seededRandom()` can be predicted. Do not use them for passwords, tokens or keys.
