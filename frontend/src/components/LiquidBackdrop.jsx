import React, {useEffect, useRef} from 'react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import './liquid-backdrop.css'

const vertex = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = (uv - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0) * 1.65;
  p += u_pointer * 0.13;
  float t = u_time * 0.12;
  vec2 q = vec2(noise(p + vec2(t * 0.23, -t * 0.17)), noise(p + vec2(5.2, 1.3) - t * 0.18));
  vec2 r = vec2(noise(p + 2.2 * q + vec2(1.7, 9.2) + t * 0.19),
    noise(p + 2.4 * q + vec2(8.3, 2.8) - t * 0.16));
  float field = noise(p + 2.0 * r);
  float folds = sin(field * 12.0 + p.x * 0.45 + p.y * 0.25 + t * 0.35);
  float edge = exp(-abs(folds + 0.16) * 10.0);
  float silk = exp(-abs(folds - 0.11) * 3.5);
  float shine = edge * 0.62 + silk * 0.2;
  float pools = smoothstep(0.38, 0.78, r.x) * 0.055;
  vec3 graphite = vec3(0.037, 0.038, 0.036);
  vec3 silver = vec3(0.78, 0.80, 0.78);
  vec3 color = graphite + silver * (shine + pools);
  float vignette = 1.0 - smoothstep(0.15, 0.88, length(uv - 0.5));
  color *= 0.62 + vignette * 0.38;
  gl_FragColor = vec4(color, 1.0);
}
`

export function LiquidBackdrop() {
  const canvas = useRef(null)
  const {paused, reduced} = useAnimationPreference()
  const frozen = useRef(paused || reduced)
  const resume = useRef(null)
  useEffect(() => {
    frozen.current = paused || reduced
    resume.current?.()
  }, [paused, reduced])

  useEffect(() => {
    const node = canvas.current
    const container = node.parentElement
    let gl
    try { gl = node.getContext('webgl', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power'}) }
    catch { return }
    if (!gl) return
    let frame = null
    let disposed = false
    let lost = false
    let elapsed = 0
    let previous = null
    let lastDraw = -Infinity
    let pointer = [0, 0]
    let target = [0, 0]
    const shaders = []
    let program
    let buffer
    function cleanResources() {
      if (buffer) gl.deleteBuffer(buffer)
      if (program) gl.deleteProgram(program)
      shaders.forEach(shader => gl.deleteShader(shader))
    }
    function compile(type, source) {
      const shader = gl.createShader(type)
      shaders.push(shader)
      gl.shaderSource(shader, source); gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('shader')
      return shader
    }
    try {
      program = gl.createProgram()
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex))
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('program')
    } catch { cleanResources(); return }
    gl.useProgram(program)
    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    const resolution = gl.getUniformLocation(program, 'u_resolution')
    const time = gl.getUniformLocation(program, 'u_time')
    const mouse = gl.getUniformLocation(program, 'u_pointer')

    function draw() {
      if (disposed || lost) return
      gl.uniform2f(resolution, node.width, node.height)
      gl.uniform1f(time, elapsed / 1000)
      gl.uniform2f(mouse, pointer[0], pointer[1])
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }
    function tick(now) {
      frame = null
      if (disposed || lost || frozen.current || document.hidden) { previous = null; return }
      if (previous != null) elapsed += Math.min(now - previous, 80)
      previous = now
      if (now - lastDraw >= 1000 / 30) {
        pointer = pointer.map((value, i) => value + (target[i] - value) * 0.035)
        draw(); lastDraw = now
      }
      frame = requestAnimationFrame(tick)
    }
    function wake() {
      if (frame != null) cancelAnimationFrame(frame)
      frame = null; previous = null
      if (!disposed && !lost && !frozen.current && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      const bounds = container.getBoundingClientRect()
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * (bounds.width < 600 ? .6 : .75)
      const limit = Math.min(1, Math.sqrt(1200000 / Math.max(1, bounds.width * bounds.height * scale * scale)))
      node.width = Math.max(1, Math.round(bounds.width * scale * limit))
      node.height = Math.max(1, Math.round(bounds.height * scale * limit))
      gl.viewport(0, 0, node.width, node.height); draw()
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || frozen.current) return
      target = [event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2]
    }
    function leave() { target = [0, 0] }
    function contextLost(event) {
      event.preventDefault(); lost = true
      node.style.opacity = '0'; wake()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('pointermove', move, {passive: true})
    window.addEventListener('blur', leave)
    document.documentElement.addEventListener('pointerleave', leave)
    node.addEventListener('webglcontextlost', contextLost)
    resume.current = wake
    resize(); wake()
    return () => {
      disposed = true; resume.current = null
      if (frame != null) cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('blur', leave)
      document.documentElement.removeEventListener('pointerleave', leave)
      node.removeEventListener('webglcontextlost', contextLost)
      cleanResources()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])

  return <div className="liquid-backdrop" aria-hidden="true"><canvas ref={canvas}/></div>
}
