/* Production release build – no dependencies. Run: npm run build
   Copies only what is needed to deploy into dist/ and writes dist/build-info.json. */
const fs=require('fs'),path=require('path');
const ROOT=__dirname,OUT=path.join(ROOT,'dist'),pkg=require('./package.json');
const SKIP=new Set(['node_modules','dist','tests','.git','data.json','data.json.tmp','build.js','.gitignore','.DS_Store']);
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT);
const files=[];
(function copy(src,dst){for(const n of fs.readdirSync(src)){if(SKIP.has(n))continue;const s=path.join(src,n),t=path.join(dst,n);
  if(fs.statSync(s).isDirectory()){fs.mkdirSync(t,{recursive:true});copy(s,t)}else{fs.copyFileSync(s,t);files.push(path.relative(OUT,t).split(path.sep).join('/'))}}})(ROOT,OUT);
fs.writeFileSync(path.join(OUT,'build-info.json'),JSON.stringify({name:pkg.name,version:pkg.version,builtAt:new Date().toISOString(),fileCount:files.length,files},null,2));
console.log(`Release build created in dist/ (${files.length} files, version ${pkg.version}). Deploy dist/ and run: node server.js`);
