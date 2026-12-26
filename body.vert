// Absolute joint transforms in the original 1254px portrait space.
attribute vec3 position;
attribute vec3 weights;
uniform mat4 bones[5]; // ribs, neck, head, left and right clavicles
uniform vec2 turn; // head, shoulders
uniform float breath;
uniform vec3 breeze; // time, engagement, inertial deflection
varying vec2 uv;
varying float rimLight;
varying float fabricLight;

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
  float bend=wind*(4.1+1.5*wave+.9*curl)-3.2*breeze.z;
  rimLight=tips*(wind*(.09+.08*wave+.04*curl)-.06*turn.x);
  return tips*vec2(bend,-wind*(3.2+1.8*wave-1.2*curl));
}

void main() {
  uv=position.xy/1254.;
  vec3 p=position;
  rimLight=0.;
  if(position.y<420.) p.xy+=curls(position.xy);
  // Skin the skull as a rigid unit. Only the throat and collar blend
  // multiple joints. A shoulder hinges at the collar, not at the jaw.
  vec4 point=vec4(p,1.);
  float side=(position.x-640.)/630.;
  vec3 chest=(bones[0]*point).xyz;
  vec3 neck=(bones[1]*point).xyz;
  vec3 head=(bones[2]*point).xyz;
  p=mix(mix(chest,neck,weights.y),head,weights.x);
  if(position.y>708.) {
    float arm=smoothstep(.2,.68,abs(side))*smoothstep(730.,938.,position.y);
    vec3 shoulder=side<0. ? (bones[3]*point).xyz : (bones[4]*point).xyz;
    p=mix(p,shoulder,arm);
  }

  float inhale=breath;
  p.x+=side*1.6*inhale*weights.z;
  p.y-=inhale*(.65+3.1*weights.z);
  p.z+=5.*inhale*weights.z;
  // Only the advancing shoulder catches more light. At rest keep the
  // photographed blacks and the red rim unchanged.
  float cloth=smoothstep(887.,956.,position.y+130.*smoothstep(.18,.40,abs(side)));
  fabricLight=-.07*cloth*side*turn.y;
  vec2 screen=p.xy+(p.xy-vec2(634.,456.))*(p.z-position.z)/3600.;
  float base=smoothstep(995.,1235.,position.y);
  screen=mix(screen,position.xy,base);
  gl_Position=vec4(screen/627.*vec2(1.,-1.)+vec2(-1.,1.),0.,1.);
}
