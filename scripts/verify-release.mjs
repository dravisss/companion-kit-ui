/** Validate the actual browser distribution, independent of workspace resolution. */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const dir="site/dist";
const read=file=>fs.readFileSync(path.join(dir,file),'utf8')
const json=file=>JSON.parse(read(file))
const hash=data=>createHash('sha256').update(data).digest('hex')
const version=JSON.parse(fs.readFileSync("packages/core/package.json")).version
const registry=json("r/registry.json");
const base=new URL(registry.homepage).pathname.replace(/\/?$/, "/")
if(process.env.COMPANION_ORIGIN)assert.equal(registry.homepage,new URL(process.env.COMPANION_ORIGIN).href.replace(/\/$/, ""))
function verifyLink(file, link) {
 if (/^[a-z]+:/i.test(link)) return
 const absolute=link.startsWith("/")
 if(absolute)assert(link.startsWith(base),file+" link outside catalog "+link)
 const target=path.resolve(dir, absolute ? "." : path.dirname(file), absolute ? link.slice(base.length) : link)
 assert(target.startsWith(path.resolve(dir)+path.sep) && fs.existsSync(target), file+" broken link "+link)
}
for (const [,link] of read("index.html").matchAll(/(?:src|href)="(\/[^"]+)"/g)) verifyLink("index.html",link)
if(base!=="/"){
 assert(read("index.html").includes('content="'+registry.homepage+'/companion-kit.jpg"'))
 assert(read("index.html").includes('property="og:url" content="'+registry.homepage+'/"'))
}
const names=new Set(),docs=read("llms-full.txt")
for(const item of registry.items){
 assert(!names.has(item.name),item.name)
 names.add(item.name)
 const row=json("r/"+item.name+".json");
 assert.equal(row.meta.version,version)
 assert.equal(row.meta.license,"0BSD")
 assert.deepEqual(row.meta,item.meta)
 assert(row.meta.props.length&&row.files.length&&read(row.meta.spec).trim())
 assert(docs.includes("]("+base+"r/"+row.name+".json)"),row.name)
 for(const file of row.files){
   assert(file.target.startsWith("@components/companion-kit/")&&!file.target.includes(".."))
   assert.equal(hash(file.content),row.meta.sha256[file.path],file.path)
 }
}
const sums=read("downloads/SHA256SUMS")
for(const key of ['core','react']){
 const name='companion-kit-'+key+'-'+version+'.tgz'
 const file=path.join(dir,"downloads",name);
 assert(sums.includes(hash(fs.readFileSync(file))+'  '+name))
 const pkg=JSON.parse(execFileSync('tar',['-xOf',file,'package/package.json']))
 assert.equal(pkg.name,'@companion-kit/'+key)
 assert.equal(pkg.license,"0BSD")
 assert.equal(pkg.version,version)
 assert.equal(pkg.private,true)
 assert(!JSON.stringify(pkg).includes('workspace:'))
 assert.equal(execFileSync("tar",["-xOf",file,"package/LICENSE"],{encoding:'utf8'}),read("LICENSE.txt"))
}
for(const f of fs.readdirSync(dir,{recursive:true})){
 if(f.endsWith(".md")||/(?:^|\/)llms(?:-full)?\.txt$/.test(f)){
   for (const [,link] of read(f).matchAll(/\]\(([^)#\s]+)/g)) verifyLink(f,link)
 }
 if(!/\.(js|html|json|txt|ts|md|css|tsx)$/.test(f))continue;
 assert(!/\/Users\/|\/private\/var\/|\.pnpm\/|BEGIN (RSA |OPENSSH )?PRIVATE KEY|companion-kit-especificacao\.md|\.codex\/|\.agents\/skills\//.test(read(f)),f+" contains internal references")
}
execFileSync(process.execPath,["scripts/docs.mjs","--check"])
console.log("Verified",names.size,"entries, links, exports metadata and both archives for",version)
