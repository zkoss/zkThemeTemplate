#!/bin/bash
# Builds iceblue and iceblue_c from ../src/main/resources/web into target/ (jars, bundles, zips)
# and target/releases/<version>/ (bundle jars, bin and src zips, CycloneDX SBOMs). Usage: ./build.sh [-c]
set -e
cd "$(dirname "$0")"

[ "$1" = "-c" ] && mvn -B clean
[ -d node_modules ] || npm ci

# $1: theme name, $2: display name, $3: profile
buildTheme() {
    mvn -B -Dtheme.name="$1" -Dtheme.display="$2" -Dtheme.profile="$3" package
}

# $1: theme name; the SBOM is made from the bundle's pom and theme jar
makeBom() {
    local pomDir=target/sbom-pom
    rm -rf $pomDir && mkdir -p $pomDir
    (cd $pomDir && jar xf "../$1-$version-bundle.jar" pom.xml "$1-$version.jar")
    mvn -B -f $pomDir/pom.xml org.cyclonedx:cyclonedx-maven-plugin:2.9.2:makeBom \
        -DoutputFormat=json -DschemaVersion=1.6 -DoutputName="$1-sbom-cyclonedx" \
        -DoutputDirectory="$(pwd)/$dest/sbom"
    node sbom-theme.js "$dest/sbom/$1-sbom-cyclonedx.json" "$pomDir/$1-$version.jar"
    rm -rf $pomDir
}

buildTheme iceblue Iceblue default
buildTheme iceblue_c "Iceblue Compact" compact

version=$(mvn -B -q help:evaluate -Dexpression=project.version -DforceStdout)
dest=target/releases/$version
rm -rf "$dest" && mkdir -p "$dest/maven" "$dest/sbom"
for theme in iceblue iceblue_c
do
    cp "target/$theme-$version-bundle.jar" "$dest/maven"
    cp "target/$theme-bin-$version.zip" "target/$theme-src-$version.zip" "$dest"
    makeBom "$theme"
done
echo "Built $dest"
