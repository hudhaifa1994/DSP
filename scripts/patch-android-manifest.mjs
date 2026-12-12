import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const path='src-tauri/gen/android/app/src/main/AndroidManifest.xml';
if(!existsSync(path))throw new Error(`Android manifest not found after Tauri init: ${path}`);
let xml=await readFile(path,'utf8');
const permission='<uses-permission android:name="android.permission.CAMERA" />';
const feature='<uses-feature android:name="android.hardware.camera" android:required="false" />';
if(!xml.includes(permission)||!xml.includes(feature)){
  const additions=[!xml.includes(permission)?permission:'',!xml.includes(feature)?feature:''].filter(Boolean).join('\n    ');
  if(!xml.includes('<application'))throw new Error('Unexpected AndroidManifest.xml structure: no application element');
  xml=xml.replace('<application',`    ${additions}\n    <application`);
  await writeFile(path,xml);
}
console.log(`Android camera permission checked in ${path}`);
