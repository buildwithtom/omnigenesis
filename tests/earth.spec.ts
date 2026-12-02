import { expect,test,type Page } from '@playwright/test'
import { earthChapters } from '../src/content/earth'
import { makeTimeline } from '../src/engine/timeline'
const timeline=makeTimeline(earthChapters)

async function selectScene(page:Page,index:number) {
  await page.getByRole('button',{name:'Index',exact:true}).click()
  await page.getByRole('button',{name:'Chapters',exact:true}).click()
  await page.locator('.chapter-link').nth(index).click()
  await expect(page.locator('#stage')).toHaveAttribute('data-scene',earthChapters[index].id)
}

async function seek(page:Page,index:number,local:number) {
  const position=timeline.at(index,local)
  await page.evaluate(p=>scrollTo(0,Math.ceil(p*(document.documentElement.scrollHeight-innerHeight))),position)
  await expect(page.locator('#stage')).toHaveAttribute('data-scene',earthChapters[index].id)
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
test('all geological milestones, evidence, deep links and return from the Life handoff',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const errors:string[]=[]
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/#solar-system')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#caption-link')).toHaveText(earthChapters[0].narrative)
  await page.keyboard.press('End')
  await expect(page.locator('#caption-link')).toHaveText(earthChapters[6].narrative)
  await page.locator('#caption-link').click()
  await page.getByRole('link',{name:'Explore the later Earth'}).click()
  await expect(page).toHaveURL(/earth\/#oxygen-revolution$/)
  await expect(page.locator('#stage')).toHaveAttribute('data-scene','oxygen-revolution')
  for(let i=9;i>=0;i--) {
    await selectScene(page,i)
    await expect(page.locator('#caption-link')).toHaveText(earthChapters[i].narrative)
    await page.locator('#caption-link').click()
    await expect(page.getByRole('dialog')).toContainText(earthChapters[i].uncertainty)
    await expect(page.getByRole('dialog').locator('li a')).toHaveCount(earthChapters[i].sources.length)
    await page.keyboard.press('Escape')
  }
  expect(errors).toEqual([])
})
test('impact scrubs reproducibly, including after a rapid seek and a context loss',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/earth/#great-collision')
  const canvas=page.locator('#cosmos')
  await expect(canvas).toHaveAttribute('data-renderer','webgl')
  await page.waitForFunction(()=>{
    const gl=document.querySelector('canvas')!.getContext('webgl')!
    const prog=gl.getParameter(gl.CURRENT_PROGRAM)
    return prog && gl.getUniform(prog,gl.getUniformLocation(prog,'crustReady'))===1
  })
  const crop={x:740,y:220,width:460,height:300}
  await seek(page,2,.46)
  const hot=await page.screenshot({clip:crop})
  await selectScene(page,8)
  await selectScene(page,2)
  await seek(page,2,.16)
  expect(hot.equals(await page.screenshot({clip:crop}))).toBe(false)
  await seek(page,2,.46)
  expect(hot.equals(await page.screenshot({clip:crop}))).toBe(true)
  await page.evaluate(()=>{
    const ext=document.querySelector('canvas')!.getContext('webgl')!.getExtension('WEBGL_lose_context')!
    ext.loseContext()
    setTimeout(()=>ext.restoreContext(),400)
  })
  await expect(canvas).toHaveAttribute('data-renderer','fallback')
  await expect(page.locator('#earth-fallback')).toBeVisible()
  await expect(canvas).toHaveAttribute('data-renderer','webgl')
  await expect(page.locator('#stage')).toHaveAttribute('data-scene','great-collision')
})
test('the standalone Earth entrance uses the shared light and scroll cue',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/earth/')
  await expect(page.locator('#stage')).toHaveClass(/opening/)
  await expect(page.locator('#origin')).toBeVisible()
  await expect(page.locator('#begin')).toBeVisible()
  expect((await page.locator('#stage').innerText()).trim()).toBe('')
  await page.getByRole('button',{name:'Begin the journey'}).click()
  await expect(page.locator('#caption-link')).toHaveText(earthChapters[0].narrative)
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#begin')).toBeVisible()
})
test('Earth uses the Cosmos caption, corner controls and lettering animation',async({page})=>{
  async function appearance() {
    return page.locator('.caption').evaluate(el=>{
      const css=getComputedStyle(el)
      const controls=Array.from(document.querySelectorAll('#stage button')).filter(b=>b.getClientRects().length).map(b=>b.id)
      return {font:css.font, left:css.left, bottom:css.bottom, width:css.width, controls}
    })
  }
  await page.goto('/cosmos/#cosmic-dawn')
  const cosmos=await appearance()
  await page.goto('/earth/#world-is-born')
  await expect(page.locator('.caption')).toHaveCSS('opacity','1')
  expect(await appearance()).toEqual(cosmos)
  await expect(page.locator('#stage').getByRole('heading')).toHaveCount(1)
  await expect(page.locator('#stage').getByRole('navigation')).toHaveCount(0)
  expect((await page.locator('#stage').innerText()).trim()).toBe(earthChapters[1].narrative)
  await page.mouse.wheel(0,150)
  await expect(page.locator('#letter-dust')).toBeVisible()
  await expect(page.locator('.caption')).toHaveCSS('opacity','0')
})
test('mobile fallback, orientation and keyboard navigation use the shared controls',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:360,height:640})
  await page.route('**/src/engine/renderer.ts*',route=>route.abort())
  await page.goto('/earth/#birth-of-oceans')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','fallback')
  for(const size of [{width:360,height:640},{width:740,height:360}]) {
    await page.setViewportSize(size)
    const box=await page.locator('.caption').boundingBox()
    expect(box!.y).toBeGreaterThan(0)
    expect(box!.y+box!.height).toBeLessThan(size.height)
    await expect(page.locator('#settings-trigger')).toBeVisible()
    expect(await page.locator('#earth-fallback').evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('birth-of-oceans')
  }
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#caption-link')).toHaveText(earthChapters[5].narrative)
  await page.locator('#settings-trigger').click()
  await expect(page.getByRole('switch',{name:'Earth timeline'})).toHaveCount(0)
})
test('Earth frame delivery and rendering at rest',async({page},info)=>{
  await page.setViewportSize({width:1280,height:800})
  await page.goto('/earth/?diagnostics=1#world-is-born')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','webgl')
  const intervals=await page.evaluate(async()=>{
    const samples:number[]=[]
    let last=await new Promise<number>(requestAnimationFrame)
    for(let i=0;i<120;i++){
      const now=await new Promise<number>(requestAnimationFrame)
      samples.push(now-last)
      last=now
    }
    return samples.sort((a,b)=>a-b)
  })
  console.log('Earth frame intervals at 1280×800', {median:intervals[60],p95:intervals[114]})
  await page.locator('#diagnostics').evaluate(el=>el.hidden=true)
  await page.screenshot({path:info.outputPath('molten-earth.png')})
  await page.keyboard.press('Home')
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('button',{name:'Begin the journey'}).click()
  await expect(page.locator('#caption-link')).toHaveText(earthChapters[0].narrative)
  await expect(page.locator('.caption')).toHaveCSS('opacity','1')
  await page.screenshot({path:info.outputPath('earth-mobile.png')})
})

test('revisiting geological epochs reuses GPU resources and pauses rendering in the index',async({page})=>{
  await page.addInitScript(()=>{
    const counters={textures:0,buffers:0,draws:0}
    Object.assign(window,{planetCounters:counters})
    const gl=WebGLRenderingContext.prototype
    const texture=gl.createTexture,buffer=gl.createBuffer,draw=gl.drawArrays
    gl.createTexture=function(){counters.textures++;return texture.call(this)}
    gl.createBuffer=function(){counters.buffers++;return buffer.call(this)}
    gl.drawArrays=function(...args){counters.draws++;draw.apply(this,args)}
  })
  await page.goto('/earth/')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','webgl')
  const counts=()=>page.evaluate(()=>(window as Window & {planetCounters:{textures:number,buffers:number,draws:number}}).planetCounters)
  const start=await counts()
  for(const i of [2,6,9,1,8,0]) await selectScene(page,i)
  const end=await counts()
  expect(end.textures).toBe(start.textures)
  expect(end.buffers).toBe(start.buffers)
  expect(end.draws).toBeGreaterThan(start.draws)
  await page.getByRole('button',{name:'Index',exact:true}).click()
  const frames=()=>page.evaluate(async()=>{for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)})
  await frames()
  const parked=await counts()
  await frames()
  expect((await counts()).draws).toBe(parked.draws)
})

test('the shore landing and submerged mat have distinct, reversible water-level views',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  await page.goto('/earth/#world-without-life')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','webgl')
  await page.waitForFunction(()=>{
    const gl=document.querySelector('canvas')!.getContext('webgl')!
    const program=gl.getParameter(gl.CURRENT_PROGRAM)
    return program && Array.from(gl.getUniform(program,gl.getUniformLocation(program,'inletReady'))).every(v=>v===1)
  })
  await seek(page,5,.38)
  const crop={x:730,y:270,width:450,height:360}
  const shore=await page.screenshot({clip:crop})
  await page.screenshot({path:info.outputPath('basalt-shore.png')})
  await seek(page,5,.665)
  const crossing=await page.screenshot({clip:crop})
  expect(crossing.equals(shore)).toBe(false)
  await seek(page,5,.38)
  expect(shore.equals(await page.screenshot({clip:crop}))).toBe(true)
  await selectScene(page,6)
  const submerged=await page.screenshot({clip:crop})
  expect(submerged.equals(shore)).toBe(false)
  await page.screenshot({path:info.outputPath('microbial-mat.png')})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:info.outputPath('microbial-mat-mobile.png')})
  await selectScene(page,5)
  await page.screenshot({path:info.outputPath('basalt-shore-mobile.png')})
  expect(errors).toEqual([])
})
