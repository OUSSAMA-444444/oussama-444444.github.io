// Photo space, in pixels. The origin of each joint is on the spine, behind
// the surface. Rotate the joints from the top down so the chest carries both.
attribute vec3 position;
attribute vec3 weights;
uniform vec4 turn;
uniform vec2 life;
uniform vec3 breeze; // time, engagement, inertial deflection
varying vec2 uv;
varying float rimLight;

vec3 around(vec3 point, vec3 origin, vec3 angles) {
  vec3 p=point-origin;
  vec3 c=cos(angles),s=sin(angles);
  p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
  p.yz=mat2(c.y,-s.y,s.y,c.y)*p.yz;
  p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
  return p+origin;
}

// The curl tips respond first on the illuminated side. The wave travels
// across the crown, with shorter waves separating neighbouring locks.
vec2 curls(vec2 v) {
  vec2 q=(v-vec2(627.,339.))/vec2(208.,197.);
  float tips=smoothstep(.97,1.40,length(q))*(1.-smoothstep(342.,420.,v.y));
  float t=breeze.x;
  float travel=t-(v.x-345.)*.0023;
  float gust=.54+.27*sin(2.7*travel)+.19*sin(4.3*travel+.9);
  float wave=sin(6.7*travel+.042*v.y+.8*sin(.057*v.x));
  float curl=sin(9.1*travel+.074*v.x-.051*v.y);
  float wind=gust*breeze.y;
  float bend=wind*(9.4+3.1*wave+1.7*curl)-4.8*breeze.z;
  rimLight=tips*(wind*(.12+.12*wave+.05*curl)-.10*turn.x);
  return tips*vec2(bend,-wind*(4.5+2.4*wave-1.9*curl));
}

void main() {
  uv=position.xy/1254.;
  vec2 head=turn.xy, body=turn.zw;
  // The source looks up and to screen right. Unwind that resting pose
  // before turning left. Level the eye line instead of tipping it further.
  float left=.5*(sqrt(head.x*head.x+.0036)-.06-head.x);
  float yaw=.115*head.x-.253*left;
  float roll=.020*head.x+.084*left;
  vec3 chest=vec3(.097*body.x,.026*body.y,.022*body.x);
  vec3 neck=vec3(.044*head.x,.017*head.y,.009*head.x);
  vec3 skull=vec3(yaw-neck.x-chest.x,.077*head.y-.011*body.y+.024*left,
                  roll-neck.z-chest.z);
  vec3 p=position;
  p.xy+=curls(position.xy);
  // A blink gently gathers the skin just beneath the eyes and lowers
  // the brow. The two effects fall away before the bridge and temples.
  vec2 orbit=(position.x<658.?vec2(574.,347.):vec2(740.,337.));
  vec2 socket=(position.xy-orbit)/vec2(68.,63.);
  float squeeze=life.y*(1.-smoothstep(.42,1.1,abs(socket.x)));
  p.y+=squeeze*(1.15*exp(-10.*pow(abs(socket.y+.62),2.))
                -1.6*exp(-18.*pow(abs(socket.y-.35),2.)));
  p=mix(p,around(p,vec3(628.,425.,25.),skull),weights.x);
  p=mix(p,around(p,vec3(639.,758.,8.),neck),weights.y);
  p=around(p,vec3(640.,1220.,20.),chest);

  // The leading shoulder settles while the far shoulder comes forward.
  // Anchor the base of the shirt and keep the collar attached to the neck.
  float inhale=life.x;
  float side=(position.x-640.)/630.;
  float upper=1.-smoothstep(870.,1254.,position.y);
  p.x+=upper*body.x*9.+side*3.*inhale*weights.z;
  p.y+=upper*body.y*4.-inhale*(1.5+5.*weights.z)+side*body.x*8.*weights.z;
  p.z+=10.*inhale*weights.z;
  vec2 screen=p.xy+(p.xy-vec2(634.,456.))*(p.z-position.z)/3600.;
  gl_Position=vec4(screen/627.*vec2(1.,-1.)+vec2(-1.,1.),0.,1.);
}
