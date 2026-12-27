/** Build a self-contained two-player page, without network-only controls.
 * Run from the project root with Node.js. No package install or server required.
 */
import {readFileSync,writeFileSync} from 'node:fs'
import {posix as path} from 'node:path'
const text=name=>readFileSync(name,'utf8')
const asset=(name,type)=>'data:'+type+';base64,'+readFileSync('assets/'+name).toString('base64')
const icon=asset('mark.svg','image/svg+xml')
const imports={}
function embed(name){
 const id='zkgo/'+name
 if(id in imports)return id
 imports[id]=''
 const src=text(name).replace(/from '([.][^']+)'/g,(_,rel)=>{
   const child=path.normalize(path.join(path.dirname(name),rel))
   return "from '"+embed(child)+"'"
 }).replace('${root}assets/mark.svg',icon)
 imports[id]='data:text/javascript;base64,'+Buffer.from(src).toString('base64')
 return id
}
const entry=embed('play/match.js')
const css=['style.css','school.css','studio.css','glass.css'].map(text).join('\n')
 .replace(/url\(assets\/([\w-]+\.(woff2|webp))\)/g,(_,name,ext)=>{
   if(name==='title.woff2')return 'local("Songti SC")'
   return 'url('+asset(name,ext==='webp'?'image/webp':'font/woff2')+')'
 })
const html=text('play/index.html')
 .replace('<html lang="zh-CN">','<html lang="zh-CN" data-portable>')
 .replace(/<link rel="icon"[\s\S]*?<\/head>/,'<link rel="icon" href="'+icon+'">\n<style>'+css+'</style>\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import "'+entry+'"</script>\n</head>')
writeFileSync('play/portable.html',html+'\n<!-- Brush font license\n'+text('assets/MaShanZheng-OFL.txt')+'\n-->\n')
console.log('Portable HTML',Buffer.byteLength(html),'bytes')
