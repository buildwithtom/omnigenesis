import cosmos from '../shaders/cosmos.glsl?raw'
import inletShader from '../shaders/tidal-inlet.glsl?raw'
import shoreURL from '../visuals/stills/world-without-life.webp'
import matURL from '../visuals/stills/first-spark.webp'
import waterMaskURL from '../visuals/inlet-water-mask.svg'
import earthShader from '../shaders/earth.glsl?raw'
import crustURL from '../visuals/crust.webp'
import coastURL from '../visuals/palaeogeography.png'
import { isPlanet, newPlanetState, samplePlanet } from './planet'
import { ease } from './timeline'
import { presets, type Level } from './quality'
import type { Frame } from './timeline'

// Stable content IDs select authored shader fields independently of chapter order.
const fieldIds = ['unknown', 'inflation', 'energy', 'nucleosynthesis', 'recombination',
  'dark-ages', 'cosmic-dawn', 'galaxies', 'cosmic-web', 'solar-system', 'earth', 'milky-way']
const vertexSource = 'attribute vec2 position; varying vec2 uv; void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}'
const fragmentSource = `precision highp float;
varying vec2 uv;
uniform int field;
uniform vec2 focus;
uniform float aspect, local, detail, alpha, zoom, ambient, epoch;
${cosmos}
${inletShader}
${earthShader}
void main(){
 vec2 pos = focus+(uv-focus)/zoom;
 vec3 colour=field == -1 ? earthView(pos) : cosmos(field,pos,focus,aspect,local,detail);
 gl_FragColor=vec4(colour,alpha);
}`
function compile(gl: WebGLRenderingContext, kind: number, source: string) {
  const shader = gl.createShader(kind)!
  gl.shaderSource(shader, source); gl.compileShader(shader)
  return shader
}

export class CosmosRenderer {
  private gl: WebGLRenderingContext | null = null
  private program: WebGLProgram | null = null
  private triangle: WebGLBuffer | null = null
  private uniforms: Record<string, WebGLUniformLocation | null> = {}
  private ids: number[]
  private state = newPlanetState()
  private textures: WebGLTexture[] = []
  private mapsRequested = false
  private inletRequested = false
  private loadedSlots = new Set<number>()
  private generation = 0
  private level: Level = 'Balanced'
  private portrait = false
  private aspect = 1
  draws = 0
  constructor(private canvas: HTMLCanvasElement, private names: string[], private invalidate: () => void) {
    this.ids = names.map(id => isPlanet(id) ? -1 : Math.max(0,fieldIds.indexOf(id)))
    canvas.addEventListener('webglcontextlost', this.lost)
    canvas.addEventListener('webglcontextrestored', this.restore)
    this.init()
  }
  private init() {
    try {
      const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference:'low-power' })
      if (!gl) { this.fallback(); return }
      this.gl = gl
      const vert = compile(gl, gl.VERTEX_SHADER, vertexSource)
      const frag = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
      const program = gl.createProgram()!
      gl.attachShader(program, vert); gl.attachShader(program, frag); gl.linkProgram(program)
      const linked = gl.getProgramParameter(program, gl.LINK_STATUS)
      const failure = linked ? '' : gl.getShaderInfoLog(frag) || gl.getProgramInfoLog(program)
      gl.deleteShader(vert); gl.deleteShader(frag)
      if (!linked) { gl.deleteProgram(program); throw Error(failure || 'Shader linking failed') }
      this.program = program; gl.useProgram(program)
      this.triangle = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, this.triangle)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
      const pos = gl.getAttribLocation(program,'position')
      gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
      for (const key of ['field','focus','aspect','local','detail','alpha','zoom','ambient','geology','climate','evolution','epoch','mapping','arrival','crustReady','crustMap','coastMap','shorePlate','matPlate','shoreWater','inletReady']) this.uniforms[key] = gl.getUniformLocation(program,key)
      gl.uniform1f(this.uniforms.crustReady,0)
      this.prepareMap('crustMap',0)
      this.prepareMap('coastMap',1)
      this.prepareMap('shorePlate',2)
      this.prepareMap('matPlate',3)
      this.prepareMap('shoreWater',4)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      this.canvas.dataset.renderer = 'webgl'
      this.canvas.hidden = false
      this.resize(this.level)
    } catch (err) {
      console.warn('Cosmic graphics unavailable.',err)
      this.fallback()
    }
  }
  private prepareMap(uniform:string, slot:number) {
    const gl=this.gl!, texture=gl.createTexture()
    if (!texture) return
    this.textures[slot]=texture
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([105,64,120,255]))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.uniform1i(this.uniforms[uniform],slot)
  }
  private loadMap(url:string,slot:number) {
    const gl=this.gl!, generation=this.generation, texture=this.textures[slot]
    if(!texture) return
    const image=new Image()
    image.onload=()=>{
      if(this.generation!==generation || !this.program || gl.isContextLost()) return
      gl.activeTexture(gl.TEXTURE0+slot)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      this.loadedSlots.add(slot)
      gl.uniform2f(this.uniforms.inletReady,Number(this.loadedSlots.has(2) && this.loadedSlots.has(4)),Number(this.loadedSlots.has(3)))
      if(slot===0) gl.uniform1f(this.uniforms.crustReady,1)
      this.invalidate()
    }
    image.src=url
  }
  private fallback() { this.canvas.hidden = true; this.canvas.dataset.renderer = 'fallback'; this.draws = 0 }
  private lost = (event: Event) => { event.preventDefault(); this.generation++; this.textures=[]; this.mapsRequested=false; this.inletRequested=false; this.loadedSlots.clear(); this.program=null; this.fallback(); this.invalidate() }
  private restore = () => { this.init(); this.invalidate() }
  resize(level: Level) {
    this.level = level
    const gl = this.gl
    if (!gl || !this.program) return
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    if (w < 1 || h < 1) return
    const preset = presets[level]
    const ratio = Math.min(devicePixelRatio,preset.dpr, Math.sqrt(preset.pixels / (w*h)))
    this.canvas.width = Math.max(1,Math.round(w*ratio)); this.canvas.height = Math.max(1,Math.round(h*ratio))
    this.aspect = w/h; this.portrait = w<=750 && h>w
    gl.viewport(0,0,this.canvas.width,this.canvas.height)
    gl.uniform1f(this.uniforms.aspect,this.aspect); gl.uniform1f(this.uniforms.detail,preset.detail)
  }
  private pass(index:number, local:number, alpha:number, zoom:number) {
    const gl = this.gl!, u = this.uniforms
    gl.uniform1i(u.field,this.ids[index])
    gl.uniform2f(u.focus,this.portrait ? .53 : .59,this.portrait ? .58 : .54)
    gl.uniform1f(u.local,local); gl.uniform1f(u.alpha,alpha); gl.uniform1f(u.zoom,zoom)
    const name=this.names[index]
    if(!this.mapsRequested && (name==='solar-system' || this.ids[index]===-1)) {
      this.mapsRequested=true
      this.loadMap(crustURL,0)
      this.loadMap(coastURL,1)
    }
    if(!this.inletRequested && (name==='birth-of-oceans' || name==='world-without-life' || name==='first-spark')) {
      this.inletRequested=true
      this.loadMap(shoreURL,2)
      this.loadMap(matURL,3)
      this.loadMap(waterMaskURL,4)
    }
    if(this.ids[index]===-1) {
      const s=samplePlanet(name,this.names[index+1],local,this.state)
      gl.uniform4f(u.geology,s.radius,s.magma,s.oceans,s.ice)
      gl.uniform4f(u.climate,s.haze,s.clouds,s.rotation,s.disc)
      gl.uniform4f(u.evolution,s.oxidation,s.submersion,s.plates,s.volcanism)
      gl.uniform1f(u.arrival,name==='before-earth'?alpha:1)
      gl.uniform1f(u.epoch,s.cue)
      gl.uniform1f(u.mapping,name==='restless-planet' ? ease(local) : 0)
    }
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  render(frame:Frame, reduced:boolean, seconds:number) {
    const gl=this.gl
    this.draws=0
    if (!gl || !this.program || gl.isContextLost()) return
    const {index, local, mix} = frame
    gl.uniform1f(this.uniforms.ambient, reduced ? 0 : seconds)
    gl.disable(gl.BLEND)
    if(this.ids[index]===-1) {
      // Historical motion is entirely scroll-driven, including the impact.
      // Reduced motion freezes ambient movement while retaining all poses.
      this.pass(index,local,1,1)
      this.draws=1
      return
    }
    this.pass(index, reduced ? .55 : local,1,reduced ? 1 : 1+.14*mix)
    this.draws=1
    if (mix>0 && index+1<this.ids.length) {
      gl.enable(gl.BLEND)
      this.pass(index+1,reduced && this.ids[index+1]!==-1 ? .55 : 0,mix,reduced || this.ids[index+1]===-1 ? 1 : .84+.16*mix)
      this.draws++
    }
  }
  dispose() {
    this.canvas.removeEventListener('webglcontextlost',this.lost)
    this.canvas.removeEventListener('webglcontextrestored',this.restore)
    this.generation++
    for(const texture of this.textures) this.gl?.deleteTexture(texture)
    if(this.gl){this.gl.deleteProgram(this.program);this.gl.deleteBuffer(this.triangle)}
  }
}
