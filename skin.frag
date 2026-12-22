precision highp float;
varying vec2 uv;
varying float rimLight;
varying float fabricLight;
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
  if(p.x>613. && p.x<701.)return base;
  vec2 rim=aperture(p.x,left);
  float h=rim.y-rim.x;
  if(p.y<rim.x-35. || p.y>rim.y+15.)return base;
  // The tear ducts stay attached. Most of the closure comes from the
  // upper lid. Its outer corner leads the inner corner by a few ms.
  float u=clamp(left?(p.x-544.)/60.:(p.x-710.)/58.,0.,1.);
  float outer=left?1.-u:u;
  float inset=4.*u*(1.-u);
  float blink=life.y+life.y*(1.-life.y)*(.26*(outer-.5)+(left?.055:-.055));
  float down=clamp(gaze.y*.024,0.,.16);
  float chord=left?mix(355.6,349.,u):mix(341.,343.8,u);
  float seam=chord+inset*3.8;
  float top=mix(rim.x+h*down,seam,blink);
  float bottom=mix(rim.y,seam,blink);
  float drop=top-rim.x;
  float d=top-p.y;
  float lift=(rim.y-bottom)*(1.-smoothstep(0.,10.,p.y-bottom));
  float openEye=smoothstep(-.5,1.5,-d)*smoothstep(-.65,1.,bottom-p.y);
  openEye*=smoothstep(.0,1.,h)*(1.-smoothstep(.85,.98,blink));

  // Fold the upper lid down over the globe. Preserve the lash roots at
  // full resolution, and soften the old crease as the lid opens out.
  float travel=drop*(1.-smoothstep(1.,drop+14.,d));
  vec3 lid=sampleAt(p+vec2(0.,p.y>(top+bottom)*.5?lift:-travel));
  float cover=smoothstep(.0,.82,blink);
  if(cover>0. && d>-9.){
    // The corners of the lash line extend beyond the exposed eye. Let the
    // outer lashes sweep out onto the temple as the crease disappears.
    float v=left?(604.-p.x)/60.:(p.x-710.)/58.;
    float side=v-.5;
    float span=smoothstep(-.14,.13,v)*(1.-smoothstep(.99,1.38,v));
    float arch=4.*v*(1.-v);
    float lineY=left?349.+6.6*v:341.+2.8*v;
    float dist=mix(d,lineY+3.8*arch-p.y,blink);
    float height=clamp(dist/29.,0.,1.);
    // Preserve fine skin grain while the lid unfolds across the eyeball.
    vec2 detail=p+vec2(0.,-101.);
    vec3 grain=sampleAt(detail)-sampleAt(detail+vec2(2.,2.));
    vec3 skin=left?vec3(.582,.335,.262):vec3(.743,.451,.346);
    skin*=.77+.257*sin(3.14159*height)-.51*side*side+(left?-.25:.18)*side;
    skin+=.53*grain;
    skin*=.68+.32*smoothstep(0.,8.,dist);
    float fade=1.-smoothstep(14.+14.*arch,25.+12.*arch,dist);
    lid=mix(lid,skin,cover*span*fade*smoothstep(-1.,1.,dist));
    float strand=.37*sin(2.8*p.x+.7*dist)+.19*sin(5.2*p.x-.3*dist);
    float line=abs(dist+.55+strand);
    float lash=1.-smoothstep(.65,2.35+1.75*outer,line);
    float shadow=1.-smoothstep(0.,7.,abs(dist+1.35));
    lid=mix(lid,vec3(.07,.023,.021),cover*span*max(.46*shadow,.97*lash));
  }
  if(openEye<.001)return lid;
  vec2 rest=left?vec2(580.3,345.):vec2(751.9,335.9);
  float radius=left?14.4:12.85;
  vec2 delta=p-rest-gaze;
  // Correct for the foreshortened opening on the far side of the face.
  delta.x+=smoothstep(0.,12.,-gaze.x)*(left?.4:1.35);
  delta.x/=cos(gaze.x/42.);
  float r=length(delta)/radius;
  // The centre of each iris and its catchlight come from the original photo.
  // Continue the dark outer ring across areas hidden by lashes in that photo.
  vec2 source=rest+delta;
  vec2 srcRim=aperture(source.x,left);
  float confidence=smoothstep(-.3,1.5,min(source.y-srcRim.x,srcRim.y-source.y));
  vec3 brown=mix(vec3(.215,.106,.065),vec3(.067,.03,.025),smoothstep(.69,1.,r));
  vec3 iris=mix(brown,sampleAt(source),confidence);
  vec3 sclera=left?vec3(.57,.52,.54):vec3(.68,.61,.59);
  float side=smoothstep(.1,.58,abs((p.x-rest.x+38.)/60.-.52));
  sclera=mix(sclera,left?vec3(.31,.18,.17):vec3(.47,.28,.26),side);
  sclera*=.55+.45*smoothstep(0.,7.,p.y-top);
  sclera*=.85+.15*smoothstep(0.,4.,bottom-p.y);
  // Preserve the actual sclera, lid shadow and tear ducts wherever the
  // original iris did not move away. Fill only the newly exposed crescent.
  float original=length(p-rest)/radius;
  sclera=mix(sclera,base,smoothstep(.96,1.17,original));
  vec3 surface=mix(iris,sclera,smoothstep(.89,1.06,r));
  float weight=smoothstep(0.,2.,length(gaze)+blink*9.);
  return mix(lid,mix(base,surface,weight),openEye);
}
void main() {
  vec4 color=texture2D(photo,uv);
  vec2 p=uv*1254.;
  if(p.y>300. && p.y<370. && p.x>518. && p.x<792.){
    color.rgb=eye(p,p.x<636.,color.rgb);
  }
  // Modulate existing red highlights only, leaving the dark curls dark.
  float red=smoothstep(.03,.46,color.r-color.g);
  color.rgb+=vec3(.78,.085,.034)*rimLight*red;
  color.rgb*=1.+fabricLight;
  gl_FragColor=color;
}
