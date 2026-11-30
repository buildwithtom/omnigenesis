import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'

// Serve the exact production output at a project subpath, like GitHub Pages.
test('static production build runs under a subdirectory',async({page})=>{
  const mime:Record<string,string>={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.webp':'image/webp','.png':'image/png'}
  const missing:string[]=[]
  const base='http://127.0.0.1:5173/exhibits/omnigenesis/'
  await page.route(base+'**',async route=>{
    const url=new URL(route.request().url())
    const relative=url.pathname.slice(new URL(base).pathname.length)
    const name=relative.endsWith('/') || !relative ? relative+'index.html' : relative
    try{
      const body=await readFile(resolve('dist',name))
      await route.fulfill({body,contentType:mime[extname(name)]||'application/octet-stream'})
    }catch{missing.push(name);await route.fulfill({status:404})}
  })
  await page.goto(base+'?diagnostics=1')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','webgl')
  await page.getByRole('button',{name:'Index',exact:true}).click()
  await page.getByRole('button',{name:'Chapters'}).click()
  await page.locator('.chapter-link').last().click()
  await expect(page.locator('#stage')).toHaveAttribute('data-scene','first-spark')
  await expect(page.locator('#diagnostics')).toHaveCount(0)
  await page.goto(base+'earth/#restless-planet')
  await expect(page.locator('#caption-link')).toHaveText('Mountain chains met. An ocean opened between them.')
  await expect(page.locator('#cosmos')).toHaveAttribute('data-renderer','webgl')
  await page.evaluate(()=>document.querySelector('canvas')!.getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext())
  const still=page.locator('#earth-fallback')
  await expect(still).toBeVisible()
  const decoded=await still.evaluate(async el=>{
    const url=getComputedStyle(el).backgroundImage.slice(5,-2)
    const image=new Image()
    image.src=url
    await image.decode()
    return image.naturalWidth
  })
  expect(decoded).toBeGreaterThan(500)
  await page.goto(base+'cosmos/#solar-system')
  await expect(page.locator('#stage')).toHaveAttribute('data-scene','solar-system')
  expect(missing).toEqual([])
})
