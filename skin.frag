precision highp float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec2 gaze;
uniform vec2 life;

vec3 sampleAt(vec2 pixel) {
  return texture2D(photo,pixel/1254.).rgb;
}

// The arcs follow the two photographed lash lines. Their endpoints stay
// pinned at the tear duct and outer corner as the two lids meet.
vec2 aperture(float x, bool left) {
  float u=clamp(left?(x-544.)/60.:(x-710.)/58.,0.,1.);
  float chord=left?mix(355.6,349.,u):mix(341.,343.8,u);
  vec2 curve=left ?
    vec2((15.27*u-20.41)*u-6.79,(2.32*u-3.97)*u+3.49):
    vec2((.59-18.17*u)*u-8.05,(6.57-2.45*u)*u-1.98);
  return chord+4.*u*(1.-u)*curve;
}

vec3 eye(vec2 p, bool left, vec3 base) {
  vec2 rim=aperture(p.x,left);
  float h=rim.y-rim.x;
  if(h<.05 || p.y<rim.x-27. || p.y>rim.y+12.)return base;
  float blink=life.y;
  // The upper lid also follows a downward glance, revealing less sclera.
  float down=clamp(gaze.y*.027,0.,.18);
  float u=clamp(left?(p.x-544.)/60.:(p.x-710.)/58.,0.,1.);
  float closed=(left?mix(355.6,349.,u):mix(341.,343.8,u))+5.3*4.*u*(1.-u);
  float top=mix(rim.x+h*down,closed,blink);
  float bottom=mix(rim.y,closed,blink);
  // The lash line moves as a unit. Unfold only the narrow band of skin
  // between the lash roots and the stationary crease above the eye.
  float above=max(0.,top-p.y-1.7);
  float upper=1.-clamp(above/(8.+top-rim.x),0.,1.);
  float lower=1.-smoothstep(1.,11.,p.y-bottom);
  float fromTop=p.y-(top-rim.x);
  float fromBottom=p.y+(rim.y-bottom)*lower;
  vec2 skin=p;
  skin.y=p.y<(top+bottom)*.5?mix(p.y,fromTop,upper):fromBottom;
  // Carry the dark lash line down the cornea, keeping the skin crease fixed.
  float openEye=smoothstep(-.8,1.4,p.y-top)*smoothstep(-.7,1.25,bottom-p.y);
  openEye*=1.-smoothstep(.90,1.,blink);
  vec3 lid=sampleAt(skin);
  // Sample the fold across the eye as the upper lid unfolds. Keep the fine
  // texture across its width without stretching individual lashes vertically.
  if(blink>.01 && p.y<=top+1.){
    float inset=4.*u*(1.-u);
    float d=top-p.y;
    float center=left?574.:739.;
    float sx=mix(p.x,center,.3);
    float sy=aperture(sx,left).x-5.8-.13*d;
    vec3 fold=sampleAt(vec2(sx,sy));
    fold=(fold*2.+sampleAt(vec2(sx-1.6,sy))+sampleAt(vec2(sx+1.6,sy)))*.25;
    float shadow=smoothstep(-.7,4.5,d);
    fold*=mix(.26,1.03,shadow)*(.8+.2*inset);
    float cover=smoothstep(.03,.38,inset)*smoothstep(.03,.64,blink);
    lid=mix(lid,fold,cover*(1.-smoothstep(2.,9.,rim.x-p.y)));
  }
  if(openEye<.001)return lid;
  vec2 rest=left?vec2(580.3,345.):vec2(751.9,335.9);
  float radius=left?14.4:12.85;
  vec2 delta=p-rest-gaze;
  delta.x/=cos(gaze.x/42.);
  float r=length(delta)/radius;
  // The centre of each iris and its catchlight come from the original photo.
  // Continue the dark outer ring across areas hidden by lashes in that photo.
  vec2 source=rest+delta;
  vec2 srcRim=aperture(source.x,left);
  float confidence=smoothstep(-.3,1.5,min(source.y-srcRim.x,srcRim.y-source.y));
  vec3 brown=mix(vec3(.215,.106,.065),vec3(.067,.03,.025),smoothstep(.69,1.,r));
  vec3 iris=mix(brown,sampleAt(source),confidence);
  vec3 sclera=left?vec3(.64,.59,.62):vec3(.78,.73,.74);
  float side=smoothstep(.1,.58,abs((p.x-rest.x+38.)/60.-.52));
  sclera=mix(sclera,left?vec3(.31,.18,.17):vec3(.47,.28,.26),side);
  sclera*=.55+.45*smoothstep(0.,7.,p.y-top);
  sclera*=.85+.15*smoothstep(0.,4.,bottom-p.y);
  vec3 surface=mix(iris,sclera,smoothstep(.91,1.04,r));
  float weight=smoothstep(0.,2.,length(gaze)+blink*9.);
  return mix(lid,mix(base,surface,weight),openEye);
}
void main() {
  vec4 color=texture2D(photo,uv);
  vec2 p=uv*1254.;
  if(p.y>300. && p.y<370. && p.x>544. && p.x<768.){
    color.rgb=eye(p,p.x<636.,color.rgb);
  }
  gl_FragColor=color;
}
