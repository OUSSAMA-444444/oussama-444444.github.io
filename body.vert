// Photo space, in pixels. The origin of each joint is on the spine, behind
// the surface. Rotate the joints from the top down so the chest carries both.
attribute vec3 position;
attribute vec3 weights;
uniform vec4 turn;
uniform float shoulders;
uniform vec2 life;
uniform vec3 breeze; // time, engagement, inertial deflection
varying vec2 uv;
varying float rimLight;
varying float fabricLight;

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
  float bend=wind*(6.8+2.2*wave+1.3*curl)-4.8*breeze.z;
  rimLight=tips*(wind*(.12+.12*wave+.05*curl)-.10*turn.x);
  return tips*vec2(bend,-wind*(3.2+1.8*wave-1.2*curl));
}

void main() {
  uv=position.xy/1254.;
  vec2 head=turn.xy, body=turn.zw;
  // Share the turn between the sternum, base of the neck and skull.
  // Each joint adds a small angle. No joint twists against its parent
  // to force the face to match a cursor position.
  float left=.5*(sqrt(head.x*head.x+.01)-.1-head.x);
  vec3 chest=vec3(.053*body.x,.011*body.y,.004*body.x);
  vec3 neck=vec3(.029*head.x,.012*head.y,.002*head.x);
  vec3 skull=vec3(.022*head.x-.107*left,.039*head.y+.009*left,
                  .006*head.x+.035*left);
  vec3 p=position;
  p.xy+=curls(position.xy);
  // A blink gently gathers the skin just beneath the eyes and lowers
  // the brow. The two effects fall away before the bridge and temples.
  vec2 orbit=(position.x<658.?vec2(574.,347.):vec2(740.,337.));
  vec2 socket=(position.xy-orbit)/vec2(68.,63.);
  float squeeze=life.y*(1.-smoothstep(.42,1.1,abs(socket.x)));
  p.y+=squeeze*(1.15*exp(-10.*pow(abs(socket.y+.62),2.))
                -1.6*exp(-18.*pow(abs(socket.y-.35),2.)));
  p=mix(p,around(p,vec3(631.,432.,48.),skull),weights.x);
  p=mix(p,around(p,vec3(641.,769.,50.),neck),weights.y);
  p=around(p,vec3(640.,1220.,20.),chest);

  // Rotate the rib cage around the spine. Carry the base of the neck
  // with the sternum without adding the full chest yaw to the head.
  float yaw=.087*body.x+.079*min(body.x,0.);
  float torso=smoothstep(540.,810.,position.y);
  float upper=1.-smoothstep(925.,1280.,position.y);
  vec3 pivot=vec3(640.,960.,0.);
  vec3 rotated=around(p,pivot,vec3(yaw,0.,0.));
  vec3 carried=p+vec3(97.*sin(yaw),0.,97.*(cos(yaw)-1.));
  p=mix(carried,rotated,torso);
  // Weight transfer is strongest at the shoulders. The head stays balanced
  // above the collar and the lower edge of the shirt stays inside the frame.
  float reach=body.x+.75*min(body.x,0.);
  float shift=(19.+10.*smoothstep(615.,925.,position.y))*reach;
  p.x+=upper*shift;

  // Each clavicle hinges beside the collar. The shoulder on the turn
  // side recedes and settles, the opposite shoulder lifts and advances.
  float side=(position.x-640.)/630.;
  float arm=smoothstep(.18,.68,abs(side))*smoothstep(708.,920.,position.y);
  float lift=.041*shoulders+.040*min(shoulders,0.);
  vec3 hinge=vec3(640.+sign(side)*122.,796.,114.);
  vec3 shoulder=around(p,hinge,vec3(.038*shoulders,0.,lift));
  p=mix(p,shoulder,arm*upper);

  float inhale=life.x;
  p.x+=side*1.7*inhale*weights.z;
  p.y+=upper*body.y*2.-inhale*(.8+3.4*weights.z);
  p.z+=6.*inhale*weights.z;
  // The near shoulder picks up the soft key light as it advances.
  float cloth=smoothstep(887.,956.,position.y+130.*smoothstep(.18,.40,abs(side)));
  fabricLight=cloth*(.045+.24*smoothstep(.20,.86,abs(side))-.29*side*shoulders);
  vec2 screen=p.xy+(p.xy-vec2(634.,456.))*(p.z-position.z)/3600.;
  float base=smoothstep(995.,1235.,position.y);
  screen=mix(screen,position.xy,base);
  gl_Position=vec4(screen/627.*vec2(1.,-1.)+vec2(-1.,1.),0.,1.);
}
