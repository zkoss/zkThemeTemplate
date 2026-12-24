## Release build of the iceblue and iceblue_c themes

This directory builds the two themes ZK ships, `org.zkoss.theme:iceblue` and `org.zkoss.theme:iceblue_c`
(the compact profile), from this repository's `src/main/resources/web`. It is independent of the
template for your own theme: `init.sh`, `mvn clean package` and the preview app in the repository root
do not use it, and it needs no checkout of any other ZK repository.

### Build
```sh
./build.sh      # add -c for `mvn clean` first
```
Prerequisites: JDK 17, Maven 3, Node.js >= 16 (`npm ci` runs on the first build and needs npm 7 or later),
`git` (the SBOM dates the copies of ColorPicker and HTML5 Boilerplate by this repository's history, so build
from a clone, not from an archive), and network access to the ZK repositories and Maven Central.

### Output
In `target/`, for each theme `<theme>`: `<theme>-<version>.jar`, `<theme>-<version>-bundle.jar`
(pom.xml, the jar and the sources jar, for the Maven repository), `<theme>-<version>-sources.jar`,
`<theme>-bin-<version>.zip` and `<theme>-src-<version>.zip`.
`target/releases/<version>/` collects what is published: `maven/*-bundle.jar`, `*-bin-*.zip`, `*-src-*.zip` and
`sbom/<theme>-sbom-cyclonedx.json` (CycloneDX 1.6, with what BSI TR-03183-2 asks for: `sbom-theme.js`).

### Version
The version is `<version>` in [`pom.xml`](pom.xml), the only place. With this repository checked out next to ZK's
as `../zkThemeTemplate`, ZK's `./gradlew upVer -PchangeVersionTo=<version>` changes it with the other modules'
versions. So does ZK's `bin/upVer`, which also accepts another path in `$ZKTHEME`.

### Licence
Both themes are LGPL-2.1 (`assembly/bundle.pom`). `src/archive/META-INF/LICENSE` and `NOTICE` list the
third-party code compiled into the themes; `sbom-theme.js` (`vendored`) and, in ZK, `sbom.gradle` (`themeCopies`)
and `zkdoc/THIRD-PARTY-LICENSES` list it by hand too, so change them all together.
