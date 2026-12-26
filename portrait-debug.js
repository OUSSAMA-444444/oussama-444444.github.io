import { portrait } from './portrait-config.js'
import { pitchDegrees, yawDegrees } from './rig.js'

// Insert diagnostics into the same draw so markers follow the deformed
// surface at any zoom. Called only from Vite development branches.
export function diagnosticShaders(vertex, fragment) {
  const { head, neck, shoulders } = portrait
  const point = ([x, y]) => `vec2(${x.toFixed(2)},${y.toFixed(2)})`
  const tint = `
    vec4 iris=p.x<636.?leftIris:rightIris;
    vec4 ends=p.x<636.?leftCorners:rightCorners;
    float u=(p.x-ends.x)/(ends.z-ends.x);
    vec2 bounds=aperture(clamp(u,0.,1.),p.x<636.,ends);
    if(u>=0. && u<=1. && min(abs(p.y-bounds.x),abs(p.y-bounds.y))<1.3)
      color.rgb=vec3(0.,1.,.8);
    if(abs(length(p-iris.xy)-4.)<1.5) color.rgb=vec3(0.,.75,1.);
    if(length(p-iris.xy-gaze*iris.w)<2.7) color.rgb=vec3(1.,.9,0.);
    if(p.y>510.) color.rgb=mix(color.rgb,regions,.28);
    float pivot=min(length(p-${point(head.pivot)}),length(p-${point(neck.pivot)}));
    float anchor=min(length(p-${point(shoulders.left)}),length(p-${point(shoulders.right)}));
    if(abs(min(pivot,anchor)-8.)<2.) color.rgb=vec3(1.,.9,0.);
    gl_FragColor=color;`
  return [
    'varying vec3 regions;\n' + vertex.replace('uv=position.xy', 'regions=weights; uv=position.xy'),
    fragment.replace('varying vec2 uv;', 'varying vec2 uv; varying vec3 regions;')
      .replace('gl_FragColor=color;', tint),
  ]
}

export function diagnostics() {
  const info = document.createElement('pre')
  const target = document.createElement('div')
  info.style.cssText = 'position:fixed;left:8px;top:8px;padding:8px;background:#111e;color:white;font:12px monospace;z-index:10000;pointer-events:none'
  target.style.cssText = 'position:fixed;left:-9px;top:-9px;width:18px;height:18px;border:2px solid gold;border-radius:50%;pointer-events:none;z-index:10000'
  for (const element of [info, target]) {
    element.setAttribute('aria-hidden', 'true')
    document.body.append(element)
  }
  const { neck, torso, shoulders } = portrait
  const pair = (x, y) => x.toFixed(2) + ', ' + y.toFixed(2)
  const joint = (part, x, y, influence = 1) =>
    pair(x * part.yaw * influence, y * part.pitch * influence)
  return {
    show(p, input, x, y) {
      info.hidden = !p
      target.hidden = !input
      if (!p) return
      target.style.transform = `translate(${x}px,${y}px)`
      info.textContent = [
        'Target ' + (input ? pair(input.x, input.y) : 'released'),
        'Gaze px ' + pair(p.gx, p.gy) + '  Blink ' + p.blink.toFixed(2),
        'Head ° ' + pair(yawDegrees(p.hx), pitchDegrees(p.hy)),
        'Neck ° ' + joint(neck, p.nx, p.ny, neck.influence),
        'Chest ° ' + joint(torso, p.tx, p.ty),
        'Shoulders ° ' + joint(shoulders, p.shoulders, p.shoulderPitch, shoulders.influence),
      ].join('\n')
    },
    remove() {
      info.remove()
      target.remove()
    },
  }
}
