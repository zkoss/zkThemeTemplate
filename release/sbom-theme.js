// node sbom-theme.js <SBOM json> <theme jar> (ZK-6120): completes the cyclonedx-maven-plugin SBOM per TR-03183-2, as ../../zk/sbom.gradle does,
// and adds the third-party code listed in src/archive/META-INF/LICENSE
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {execFileSync} = require('child_process');
const [file, jar] = process.argv.slice(2);
const potix = {name: 'Potix Corporation', url: ['https://www.zkoss.org']};
const cml = 'LicenseRef-Potix-ZK-Open-Source-License-Agreement OR LicenseRef-Potix-ZK-Commercial-License-Agreement';
// the ZK modules a theme depends on, optionally: the application it goes into already has them, and their own SBOMs list what they depend on
const zkLicences = {zul: () => 'LGPL-2.1-only', zkmax: v => v.endsWith('-Eval') ? 'LicenseRef-Potix-ZK-Trial-License-Agreement' : cml};
const vendored = [ // upstream: the version it was taken from; when unknown, the date of Potix's last commit to `file` in this repository; adapted: false for an unmodified copy
	{name: '@fortawesome/fontawesome-free', upstream: '6.4.2', licence: 'CC-BY-4.0 AND OFL-1.1 AND MIT',
		creator: {name: 'Fonticons, Inc.', url: ['https://fontawesome.com']}},
	{name: 'colorpicker', upstream: null, file: 'src/main/resources/web/zkex/img/colorbox/colorpicker_select.gif', purl: 'pkg:generic/eyecon.ro/colorpicker', adapted: false, licence: 'MIT',
		creator: {name: 'Stefan Petre', url: ['http://www.eyecon.ro/colorpicker/']}},
	{name: 'golden-layout', upstream: '1.5.8', licence: 'MIT', creator: {name: 'deepstream.io', url: ['https://golden-layout.com']}},
	{name: 'html5-boilerplate', upstream: null, file: 'src/main/resources/web/zul/less/_reset.less', licence: 'MIT', creator: {name: 'HTML5 Boilerplate', url: ['https://html5boilerplate.com']}},
	{name: 'jquery-jcrop', upstream: '0.9.15', licence: 'MIT', creator: {name: 'Tapmodo Interactive LLC', url: ['https://github.com/tapmodo/Jcrop']}},
	{name: 'normalize.css', upstream: '8.0.1', licence: 'MIT',
		creator: {name: 'Nicolas Gallagher and Jonathan Neal', url: ['https://github.com/necolas/normalize.css']}},
	{name: 'pdf.js', upstream: '2.1.266', purl: 'pkg:github/mozilla/pdf.js', licence: 'Apache-2.0', creator: {name: 'Mozilla Foundation', url: ['https://github.com/mozilla/pdf.js']}},
	{name: 'trumbowyg', upstream: '2.31.0', licence: 'MIT', creator: {name: 'Alexandre Demode', url: ['https://alex-d.github.io/Trumbowyg/']}},
	{name: 'trumbowyg', upstream: '2.7.2', licence: 'MIT', creator: {name: 'Alexandre Demode', url: ['https://alex-d.github.io/Trumbowyg/']}},
];
const fail = message => {
	console.error(`SBOM: ${message}`);
	process.exit(1);
};
const props = (filename, executable, archive) => (filename ? [['filename', filename]] : [])
	.concat([['executable', executable ? 'executable' : 'non-executable'], ['archive', archive ? 'archive' : 'no archive'],
		['structured', archive ? 'structured' : 'unstructured']])
	.map(([k, value]) => ({name: `bsi:component:${k}`, value}));
// TR-03183-2 reads the deployable's hash from a distribution reference, not from `hashes`
const addHash = (c, hashes) => {
	c.hashes = hashes;
	c.externalReferences = (c.externalReferences || []).filter(r => r.type !== 'distribution')
		.concat([{type: 'distribution', url: c.purl, hashes: hashes.filter(h => h.alg === 'SHA-512')}]);
};

const bom = JSON.parse(fs.readFileSync(file, 'utf8'));
const theme = bom.metadata.component;
const licences = (theme.licenses || []).map(({license = {}}) => license.id || null);
if (!licences.length || licences.includes(null)) fail(`no SPDX licence for the licence in ${theme.name}'s pom`);
Object.assign(theme, {supplier: potix, manufacturer: potix, licenses: [{expression: licences.join(' OR '), acknowledgement: 'concluded'}],
	properties: props(`${theme.name}-${theme.version}.jar`, true, true)}); // the classes of src/main/java-templates are compiled into it
const bytes = fs.readFileSync(jar);
addHash(theme, ['SHA-256', 'SHA-512'].map(alg => ({alg, content: crypto.createHash(alg.replace('-', '').toLowerCase()).update(bytes).digest('hex')})));

const root = theme['bom-ref'];
const direct = ((bom.dependencies || []).find(d => d.ref === root) || {dependsOn: []}).dependsOn;
bom.components = (bom.components || []).filter(c => direct.includes(c['bom-ref']));
bom.components.forEach(c => {
	const licence = c.group === 'org.zkoss.zk' && zkLicences[c.name] && zkLicences[c.name](c.version);
	if (!licence) fail(`${theme.name} depends on ${c.group}:${c.name}, whose licence sbom-theme.js does not know`);
	if (!c.hashes) fail(`no hash for ${c.purl}`);
	Object.assign(c, {supplier: potix, manufacturer: potix, licenses: [{expression: licence, acknowledgement: 'concluded'}],
		properties: props(`${c.name}-${c.version}.jar`, true, true)});
	addHash(c, c.hashes);
});

const purl = v => v.purl || `pkg:npm/${v.name.replace('@', '%40')}` + (v.upstream ? `@${v.upstream}` : '');
const repo = path.join(__dirname, '..');
const lastCommit = file => execFileSync('git', ['-C', repo, 'log', '-1', '--format=%ad', '--date=iso-strict', '--', file], {encoding: 'utf8'}).trim()
	|| fail(`${file} has no commit to date the copy by`);
const maker = v => v.adapted === false ? v.creator : potix;
const components = vendored.map(v => ({
	type: 'library', 'bom-ref': purl(v), supplier: maker(v), manufacturer: maker(v), name: v.name, version: v.upstream || lastCommit(v.file), purl: purl(v),
	licenses: [{expression: v.licence, acknowledgement: 'concluded'}],
	...(v.adapted !== false && {pedigree: {
		ancestors: [{type: 'library', name: v.name, ...(v.upstream && {version: v.upstream}), purl: purl(v), supplier: v.creator}],
		patches: [{type: 'unofficial'}],
		notes: 'Copy compiled into the theme and adapted for it, maintained by Potix' + (v.upstream ? '; keeps the upstream version so advisories still match' : ''),
	}}),
	properties: props(null, false, false),
}));
bom.components = bom.components.concat(components);
bom.dependencies = [{ref: root, dependsOn: direct.filter(ref => bom.components.some(c => c['bom-ref'] === ref))
	.concat(components.map(c => c['bom-ref']).filter(ref => !direct.includes(ref)))}]
	// zul and zkmax get no entry of their own: an empty dependsOn would claim they depend on nothing, a missing one leaves it unknown
	.concat(components.map(c => ({ref: c['bom-ref'], dependsOn: []})));
bom.metadata.supplier = potix;
bom.metadata.manufacturer = potix;
bom.metadata.lifecycles = [{phase: 'build'}];
// the plugin names its own maker in `author`, which CycloneDX 1.6 deprecates
((bom.metadata.tools || {}).components || []).filter(t => t.author).forEach(t => {
	t.manufacturer = {name: t.author};
	delete t.author;
});
fs.writeFileSync(file, JSON.stringify({$schema: `http://cyclonedx.org/schema/bom-${bom.specVersion}.schema.json`, ...bom}, null, 2) + '\n');
