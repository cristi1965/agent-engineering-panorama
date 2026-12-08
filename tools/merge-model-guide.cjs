/* Reapply integration shell after rebuilding the imported module. */
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'../interactive/model-guide');
const links='<nav class="atlas-bridge" aria-label="教材入口"><a href="../index.html">← Agent 工程全景</a><a href="index.html">模型原理主线 · 12 节</a><a href="library.html">原理与 Python · 48 节</a><a href="../index.html#chapter-25">回到 Agent 模型章节</a></nav>';
const style='<style id="atlas-bridge-style">.atlas-bridge{display:flex;gap:10px 20px;flex-wrap:wrap;padding:12px 20px;border-bottom:1px solid #dce2d9;background:#f7f6f0;font:14px/1.6 system-ui;position:relative;z-index:10}.atlas-bridge a{color:#235d4c;text-decoration:none}.atlas-bridge a:focus-visible{outline:2px solid #235d4c;outline-offset:3px}</style>';
for(const file of ['index.html','library.html','course.html','library-offline.html']){
 const p=path.join(root,file);let text=fs.readFileSync(p,'utf8');text=text.replace(/<nav class="atlas-bridge"[\s\S]*?<\/nav>/g,'').replace(/<style id="atlas-bridge-style">[\s\S]*?<\/style>/g,'');
 text=/<body(?:\s|>)/.test(text) ? text.replace(/<body([^>]*)>/,'<body$1>'+links+style) : text.replace('<header','<body>'+links+style+'<header');fs.writeFileSync(p,text);
}
// Keep the upstream test logic portable when it is run from the merged repository.
for(const name of fs.readdirSync(path.join(root,'scripts')).filter(n=>n.endsWith('.cjs'))){const p=path.join(root,'scripts',name);let s=fs.readFileSync(p,'utf8');s=s.replace(/require\('\/Users\/[^']+\/playwright'\)/g,"require('playwright')");s=s.replace(/chromium\.launch\(\)/g,"chromium.launch(process.env.PLAYWRIGHT_CHROME ? {channel:'chrome',headless:true} : {})");fs.writeFileSync(p,s);}
console.log('Merged model module navigation: 4 pages; portable browser tests.');
