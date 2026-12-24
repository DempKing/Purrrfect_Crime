// Blender can't read the compressed meshes in art/models, so this writes plain copies of them for the plates.
// Usage: node unpack.mjs <from dir> <to dir>, somewhere with @gltf-transform/core, @gltf-transform/extensions
// and meshoptimizer installed (they aren't needed for anything else).
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(join(process.cwd(), 'x.js'));
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { MeshoptDecoder } = require('meshoptimizer');
const [, , from, to] = process.argv;
mkdirSync(to, { recursive: true });
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of readdirSync(from).filter((f) => f.endsWith('.glb'))) {
  const doc = await io.read(join(from, f));
  for (const e of doc.getRoot().listExtensionsUsed()) if (/meshopt/.test(e.extensionName)) e.dispose();
  await io.write(join(to, f), doc);
}
