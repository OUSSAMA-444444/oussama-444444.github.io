// Orthographic projection of the photographed surface in 1254 px model space.
// The skull inherits the rotation of the cervical spine and upper torso.
attribute vec3 position;
attribute vec3 weights;
uniform vec4 turn; // head x/y and chest x/y
uniform vec2 life; // breath and blink
varying vec2 uv;

vec3 around(vec3 point, vec3 origin, vec3 angles) {
  vec3 p=point-origin;
  vec3 c=cos(angles),s=sin(angles);
  p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
  p.yz=mat2(c.y,-s.y,s.y,c.y)*p.yz;
  p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
  return p+origin;
}

void main() {
  uv=position.xy/1254.;
  vec2 head=turn.xy, body=turn.zw;
  // A small counter-rotation at the top of the spine stabilises the gaze
  // while the heavier chest catches up. The jaw is rigid with the skull.
  vec3 skull=vec3(.079*head.x-.014*body.x,
                  .046*head.y-.006*body.y+.0025*life.y,
                  .009*head.x-.008*body.x);
  vec3 neck=vec3(.019*head.x,.011*head.y,.009*head.x);
  vec3 chest=vec3(.041*body.x,.021*body.y,.014*body.x);
  vec3 p=mix(position,around(position,vec3(616.,448.,4.),skull),weights.x);
  p=mix(p,around(p,vec3(635.,769.,-6.),neck),weights.y);
  p=around(p,vec3(636.,1250.,-52.),chest);
  // The clavicles rise and widen with the ribcage. The head rides a much
  // smaller fraction of this motion and the lower shirt stays anchored.
  float inhale=life.x;
  p.x+=body.x*5.0 + (position.x-640.)*.0038*inhale*weights.z;
  p.y+=body.y*3.5 - inhale*(1.65+4.15*weights.z);
  p.z+=8.*inhale*weights.z;
  // Apply only the change in perspective from the rest pose. The supplied
  // portrait already contains the original lens projection.
  vec2 screen=p.xy+(p.xy-vec2(634.,456.))*(p.z-position.z)/3500.;
  gl_Position=vec4(screen/627.*vec2(1.,-1.)+vec2(-1.,1.),0.,1.);
}
