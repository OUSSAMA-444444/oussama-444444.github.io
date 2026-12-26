precision highp float;
varying vec2 uv;
varying float rimLight;
varying float fabricLight;
uniform sampler2D photo;
uniform vec2 gaze;
uniform vec4 leftIris, rightIris; // original centre, radius, perspective
uniform vec4 leftCorners, rightCorners;
uniform float blink, lowerShare;

vec3 sampleAt(vec2 pixel) {
  return texture2D(photo,pixel/1254.).rgb;
}

// Asymmetric lash lines fitted to the photograph. The two curves share both
// endpoints, so the tear ducts never move, including at full closure.
vec2 aperture(float u, bool left, vec4 corners) {
  vec2 curve=left ?
    vec2((15.27*u-20.41)*u-6.79,(2.32*u-3.97)*u+3.49):
    vec2((.59-18.17*u)*u-8.05,(6.57-2.45*u)*u-1.98);
  return mix(corners.y,corners.w,u)+4.*u*(1.-u)*curve;
}

vec3 eye(vec2 p, bool left, vec3 base) {
  vec4 corners=left?leftCorners:rightCorners;
  float u=(p.x-corners.x)/(corners.z-corners.x);
  float v=clamp(u,0.,1.);
  vec2 rim=aperture(v,left,corners);
  if(p.y<rim.x-30. || p.y>rim.y+12.) return base;
  float outer=left?1.-u:u;
  if(outer < -.09 || outer > 1.27) return base;
  float h=rim.y-rim.x;
  float closure=blink+blink*(1.-blink)*(.14*(outer-.5)+(left?.025:-.025));
  // Let the centre drape slightly below the sides of the closed lid.
  float seam=rim.y-h*lowerShare*(.48+1.24*abs(2.*v-1.));
  float top=mix(rim.x+h*max(0.,gaze.y)*.017,seam,closure);
  float bottom=mix(rim.y,seam,closure);
  float drop=top-rim.x;
  float lift=rim.y-bottom;
  float d=top-p.y;

  // Unfold the strip above the upper lashes, keeping the roots sharp and
  // leaving the brow in place. The lower lid rises only at the wet line.
  float upper=drop*(1.-smoothstep(1.,drop+17.,d));
  float lower=lift*(1.-smoothstep(0.,11.,p.y-bottom));
  vec3 lid=sampleAt(p+vec2(0.,p.y>(top+bottom)*.5?lower:-upper));
  if(closure>0. && d>-6.) {
    // There is no closed-lid plate. Carry the local lid colour into the
    // fold, borrowing high frequency grain from nearby skin on the same side.
    float span=smoothstep(-.075,.14,outer)*(1.-smoothstep(.96,1.26,outer));
    float fold=smoothstep(0.,.86,closure)*span;
    vec2 detail=p-vec2(0.,100.);
    vec3 grain=sampleAt(detail)-sampleAt(detail+vec2(2.,2.));
    // A single lit patch per lid avoids stretching dark lash pixels into
    // vertical stripes. Feather the outer lashes past the aperture.
    vec3 skin=sampleAt(left?vec2(577.,330.):vec2(747.,320.));
    float side=outer-.5;
    float dist=d+closure*(u-v)*(corners.w-corners.y);
    float arch=4.*v*(1.-v);
    skin*=.76+.22*sin(3.14159*clamp(dist/29.,0.,1.))-.54*side*side+(left?-.23:.14)*side;
    skin=skin*vec3(1.,.92,.88)+.42*grain;
    skin*=.7+.3*smoothstep(0.,8.,dist);
    lid=mix(lid,skin,fold*smoothstep(-1.,1.,dist)*(1.-smoothstep(11.+14.*arch,21.+14.*arch,dist)));
    vec3 roots=sampleAt(vec2(p.x,rim.x-1.7));
    float lash=1.-smoothstep(.6,2.1+1.6*outer,abs(dist+.2));
    float shadow=1.-smoothstep(0.,5.,abs(dist+.7));
    lid=mix(lid,min(roots,vec3(.13,.055,.04)),fold*max(.37*shadow,lash));
  }
  if(h<=0.) return lid;
  float visible=smoothstep(-.25,1.35,-d)*smoothstep(-.4,1.,bottom-p.y)
               *smoothstep(.15,1.75,bottom-top);
  if(visible<.001) return lid;

  // Translate the photographed iris and catchlight together, in bind
  // coordinates. Only the surrounding aperture clips the circular iris.
  vec4 iris=left?leftIris:rightIris;
  vec2 offset=gaze*iris.w;
  vec2 src=p-offset;
  float r=length(src-iris.xy)/iris.z;
  float srcU=clamp((src.x-corners.x)/(corners.z-corners.x),0.,1.);
  vec2 sourceRim=aperture(srcU,left,corners);
  float valid=smoothstep(.15,1.8,min(src.y-sourceRim.x,sourceRim.y-src.y));
  vec3 ring=mix(vec3(.20,.098,.064),vec3(.063,.028,.022),smoothstep(.68,1.,r));
  vec3 globe=mix(ring,sampleAt(src),valid);

  // Expose only the crescent vacated by the iris. Sample the real sclera
  // on the same eye and retain its warm falloff towards the corners.
  float donor=left?.295:.31;
  vec2 whiteRim=aperture(donor,left,corners);
  float height=clamp((p.y-rim.x)/h,.23,.79);
  vec3 white=sampleAt(vec2(mix(corners.x,corners.z,donor),mix(whiteRim.x,whiteRim.y,height)));
  float edge=smoothstep(.53,1.,u);
  white*=mix(vec3(.96),vec3(.63,.51,.49),edge);
  white*=.63+.37*smoothstep(0.,5.,p.y-rim.x);
  white*=.78+.22*smoothstep(0.,4.,rim.y-p.y);
  white=mix(white,base,smoothstep(.95,1.14,length(p-iris.xy)/iris.z));
  vec3 eyeColor=mix(globe,white,smoothstep(.92,1.055,r));
  eyeColor=mix(base,eyeColor,smoothstep(0.,1.35,length(offset)));
  eyeColor*=1.-.33*smoothstep(0.,4.,drop)*(1.-smoothstep(0.,5.,-d));
  return mix(lid,eyeColor,visible);
}

void main() {
  vec4 color=texture2D(photo,uv);
  vec2 p=uv*1254.;
  if(p.y>300. && p.y<370. && p.x>520. && p.x<790.){
    color.rgb=eye(p,p.x<636.,color.rgb);
  }
  float red=smoothstep(.03,.46,color.r-color.g);
  color.rgb+=vec3(.78,.085,.034)*rimLight*red;
  color.rgb*=1.+fabricLight;
  gl_FragColor=color;
}
