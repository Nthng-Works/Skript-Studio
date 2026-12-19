# Skript Studio

Source code for [Skript Studio](https://skript.nthngworks.dev), a Minecraft Java Skript builder and testing workspace by [Nthng Works](https://nthngworks.dev).

## Provided as-is

This repository is published as a reference and for future use. We do not provide installation help, troubleshooting, code support, or any commitment to maintenance, updates, or accepting contributions. Issues and support requests are not accepted here.

Use the code at your own risk. Review generated or shared scripts before running them. A successful parser check does not guarantee gameplay behavior or compatibility with your own server.

## Source

Application files are in `public/`, `worker/`, and `vps/`. The isolated validation runner is in `validator/`. `npm run build` generates the application bundle; `npm test` runs the core checks. Private hosting configuration and deployment credentials are not part of this repository.

## License and attribution

Original application code is under the MIT license; see [LICENSE](LICENSE). Imported documentation retains its upstream terms and notices in `public/docs/`. Those materials are not relicensed by the root license. Minecraft server operators must accept the [Minecraft EULA](https://www.minecraft.net/eula) before building or starting validation servers.
