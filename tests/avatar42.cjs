
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{let server=http.createServer((req,res)=>{let file=path.join(process.cwd(),req.url==='/'?'index.html':req.url.split('?')[0]);if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':'text/html;charset=utf-8');res.end(fs.readFileSync(file));});await new Promise(r=>server.listen(8765,'127.0.0.1',r));
let b=await chromium.launch({headless:true,channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
try{
await p.goto('http://127.0.0.1:8765');await p.waitForFunction(()=>window.__avatar);
await p.locator('#btn-preview').click();await p.locator('[data-tab=design]').click();
const controls=[['Фон поля ввода ответа','#f1dcbe','inputBg'],['Цвет текста в поле ввода','#0f3050','inputInk'],['Рамка поля ввода','#6d340b','inputBorder'],['Фон нижней панели ввода','#b5ddc2','inputPanel']];
for (let [name,val,key] of controls){await p.getByLabel(name,{exact:true}).fill(val);assert.equal(await p.evaluate(k=>window.__avatar.getProject().design[k],key),val);}
await p.locator('label').filter({hasText:'Непрозрачность нижней панели ввода'}).locator('input[type=range]').fill('100');
let get=async f=>f.locator('.chat-input').evaluate(x=>{let s=getComputedStyle(x);return [s.backgroundColor,s.color,s.borderColor]});
const exp=['rgb(241, 220, 190)','rgb(15, 48, 80)','rgb(109, 52, 11)'];
assert.deepEqual(await get(p),exp);assert.equal(await p.locator('.widget-wrapper').evaluate(x=>getComputedStyle(x).getPropertyValue('--answer-panel-bg').trim()),'#b5ddc2');
await p.locator('#btn-save').click();await p.waitForFunction(()=>document.querySelector('#save-status').innerText.includes('сохранён'));
await p.reload();await p.waitForFunction(()=>window.__avatar?.getProject().design.inputBg==='#f1dcbe');await p.locator('#btn-preview').click();assert.deepEqual(await get(p),exp);
for(let compact of [false,true]){let code=await p.evaluate(c=>window.__avatar.genCode(c),compact);let frame=await b.newPage();frame.on('pageerror',e=>errors.push(String(e)));await frame.setContent('<div style="width:640px;height:480px">'+code+'</div>');let f=frame.frameLocator('iframe');await f.locator('.avatar-ring').click();await f.locator('.chat-input').waitFor();assert.deepEqual(await get(f),exp);await f.locator('.chat-input').fill('4');await f.locator('.chat-input').press('Enter');await f.getByRole('button',{name:'Париж',exact:true}).click();await f.getByText('Верно: 2',{exact:false}).waitFor();await frame.close();}
let old=await p.evaluate(()=>window.__avatar.getProject());delete old.design.inputBg;delete old.design.inputInk;delete old.design.inputBorder;delete old.design.inputPanel;delete old.design.inputPanelOpacity;
await p.locator('#project-file').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});await p.waitForFunction(()=>window.__avatar.getProject().design.inputBg===window.__avatar.getProject().design.chat);
assert.deepEqual(errors,[]);console.log('color fields, preview, saved project, old import, full and compressed iframe verified');
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});
