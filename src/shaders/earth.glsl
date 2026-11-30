// Analytic sphere intersections. The same spherical coordinates address every
// geological layer, so fissures, relief and shorelines stay attached to the rock.
uniform vec4 geology;    // radius, melt, water, ice
uniform vec4 climate;    // atmosphere, clouds, longitude, nebular dust
uniform vec4 evolution;  // oxide, submersion, palaeogeography, volcanic heat
uniform float epoch, mapping, crustReady, arrival;
uniform sampler2D crustMap, coastMap;
const float pi = 3.14159265;

vec2 globeUV(vec3 p) {
    return vec2(fract(atan(p.z,p.x)/(2.*pi)+.5),asin(clamp(p.y,-1.,1.))/pi+.5);
}
vec3 rockField(vec2 st) {
    if (crustReady>.5) return texture2D(crustMap,st).rgb;
    float h=csCloud(st*17.,detail);
    return vec3(h,exp(-abs(h-.48)*65.),csNoise(st*180.));
}
float coast(vec2 st,float frame) {
    // Atlas rows are north up, oldest first. Texel inset keeps shores out of adjacent rows.
    return texture2D(coastMap,vec2(st.x,(frame+mix(.002,.998,1.-st.y))*.25)).r;
}
float dustSheet(vec2 plane,float r,float phase) {
    vec2 flow=csRotate(phase-.87*r)*plane;
    float clumps=csCloud(flow*4.8+7.1,detail);
    float thread=csCloud(flow*vec2(46.,77.)+clumps*3.,detail);
    float striation=.5+.5*cos(84.*r+16.*clumps+4.8*thread);
    float filaments=csCloud(flow*vec2(22.,8.)+clumps*4.,detail);
    return exp(-1.65*r)*(.16+.84*thread)*(.51+.49*striation)*(.18+1.58*filaments)*(.34+1.15*clumps);
}
vec3 dustDisc(vec2 p,vec2 sun,float phase) {
    vec2 v=csRotate(.20)*(p-sun);
    vec2 plane=v*vec2(1.,4.9);
    float r=length(plane);
    float dust=dustSheet(plane,r,phase)*smoothstep(.018,.095,r);
    vec3 col=vec3(.96,.49,.21)*dust;
    col+=vec3(.60,.245,.09)*exp(-abs(v.y)*17.-abs(v.x)*1.3)*csCloud(v*8.+4.,detail);
    col+=csStars(csRotate(.24*phase-r)*plane,131.,.38,23.)*dust*3.;
    float d=length(p-sun);
    col+=vec3(1.,.53,.16)*exp(-d*15.)*.65+vec3(1.,.85,.59)*exp(-d*76.)*1.5;
    col+=vec3(.92,.40,.14)*exp(-abs(v.y)*440.-abs(v.x)*7.)*.51;
    return col;
}
// Scatter fragments along an inclined orbit. Cell seeds fix each fragment's
// dimensions and orientation as the encounter is scrubbed in either direction.
vec3 fragments(vec3 col,vec2 p,float progress,float amount,float scale) {
    vec2 plane=csRotate(.20)*p;
    vec2 grid=plane*scale + vec2(progress*.8+.035*ambient,progress*.14);
    vec2 id=floor(grid);
    float seed=csHash(id+scale);
    vec2 d=fract(grid)-(.20+.60*vec2(csHash(id),csHash(id+19.)));
    d=csRotate(seed*19.+progress*.34)*d;
    d.y*=1.35+seed;
    float size=(.014+.13*pow(seed,5.))*amount;
    float dist=length(d)*(1.+.17*cos(atan(d.y,d.x+.0001)*5.+seed*20.));
    float mask=(1.-smoothstep(size*.70,size+.001,dist))*smoothstep(.03,.18,amount);
    float shade=max(0.,dot(normalize(vec3(d/max(size,.001),.42)),vec3(-.65,.55,.20)));
    return mix(col,vec3(.036,.029,.025)+vec3(.83,.52,.30)*shade*(.39+.61*seed),mask);
}
vec3 smallWorld(vec3 col,vec2 p,vec2 centre,float radius,vec3 light,float heat) {
    vec2 d=(p-centre)/max(.0001,radius);
    float rr=dot(d,d);
    if(rr>=1. || radius<.001) return col;
    vec3 n=vec3(d,sqrt(1.-rr));
    vec3 rock=rockField(globeUV(n));
    float lightness=max(dot(n,light),0.);
    vec3 body=mix(vec3(.14,.115,.113),vec3(.63,.51,.40),rock.b)*(.095+lightness);
    body+=vec3(.98,.30,.07)*rock.g*heat+vec3(.52,.33,.19)*pow(1.-n.z,5.)*.38;
    return mix(col,body,smoothstep(0.,.075,1.-rr));
}

vec3 surface(vec3 n,vec3 light,float heat,float impact,float sceneTime) {
    vec3 geo=n;
    geo.yz=csRotate(.19)*geo.yz;
    geo.xz=csRotate(climate.z+.009*ambient)*geo.xz;
    vec2 st=globeUV(geo);
    vec3 mat=rockField(st);
    vec2 duv=vec2(.00125,.0025);
    vec2 slope=vec2(rockField(st+vec2(duv.x,0.)).r-mat.r,rockField(st+vec2(0.,duv.y)).r-mat.r);
    float relief=clamp(1.+5.4*slope.y-4.7*slope.x,.48,1.48);
    float lit=max(0.,dot(n,light));
    float edge=pow(1.-n.z,2.6);
    float grains=csNoise(st*vec2(1511.,827.));
    vec3 basalt=mix(vec3(.097,.087,.087),vec3(.56,.45,.36),clamp(mat.r*.8+mat.b*.47,0.,1.));
    basalt*=relief*(.71+.5*mat.b)*(.93+.13*grains);
    float water=geology.z, ice=geology.w;
    float elevation=mat.r+.04*(mat.b-.5);
    float land=smoothstep(.17+water*.60,.19+water*.60,elevation);
    if(evolution.z>.001) {
        float pos=mapping*3.;
        float a=floor(min(pos,2.999));
        float coastLine=mix(coast(st,a),coast(st,a+1.),fract(min(pos,2.999)));
        land=mix(land,smoothstep(.45,.55,coastLine),evolution.z);
    }
    float wet=(1.-land)*smoothstep(0.,.23,water);
    float shallows=smoothstep(.41,.62,elevation);
    vec3 sea=mix(vec3(.035,.148,.235),vec3(.069,.365,.39),shallows);
    sea=mix(sea,vec3(.37,.141,.057)+vec3(.10,.15,.07)*mat.b,evolution.x*(.28+.60*shallows));
    vec3 albedo=mix(basalt,sea,wet);
    float polar=abs(geo.y)+.28*(mat.r-.45)+.08*(mat.b-.5);
    float frost=smoothstep(1.055-ice*1.08,1.14-ice*1.08,polar);
    albedo=mix(albedo,mix(vec3(.44,.58,.65),vec3(.88,.90,.87),mat.b)*relief,frost);
    vec3 col=albedo*(vec3(.095,.105,.13)+vec3(1.16,1.03,.91)*pow(lit,.76));
    float tide=pow(max(0.,dot(reflect(-light,n),vec3(0,0,1))),24.);
    col+=wet*(1.-frost)*(vec3(.73,.71,.56)*tide*(.3+.7*grains)+vec3(.14,.34,.39)*edge*.34);
    float vein=mat.g;
    float mantle=smoothstep(.47,.75,mat.r+mat.g*.22);
    float melt=heat*(.42+mantle*.94)*(.78+.36*grains);
    float lava=smoothstep(.43-.30*heat,.86-.22*heat,vein)*melt;
    vec3 fire=vec3(1.35,.215,.027)*lava+vec3(1.12,.81,.31)*pow(lava,2.8);
    col+=(fire+vec3(.42,.055,.012)*pow(vein,.8)*melt)*(.96-.94*wet)*(1.-frost);
    float vent=pow(smoothstep(.60,.78,mat.b),7.)*smoothstep(.5,.85,vein);
    col+=vec3(.94,.48,.12)*vent*evolution.w;
    if(impact>.001) {
        float angle=length(n-normalize(vec3(-.76,.44,.52)));
        float front=exp(-pow((angle-(sceneTime-.42)*4.7)*7.,2.));
        col+=impact*vec3(1.8,.77,.25)*(front+exp(-angle*4.));
    }
    vec2 weather=st+vec2(.14*sin(geo.y*5.4)+.015*ambient,.042*sin(st.x*18.85));
    float shadow=rockField(vec2(fract(weather.x+.39),clamp(weather.y+.095,0.,1.))).r;
    weather+=vec2(.16*shadow,-.07*shadow);
    vec3 banks=rockField(vec2(fract(weather.x+.13),clamp(weather.y,0.,1.)));
    float curls=csCloud(geo.xy*31.+geo.z*7.+banks.r*5.,detail);
    float cover=smoothstep(.50-.085*climate.y,.65-.08*climate.y,
        .73*banks.r+.19*curls+.08*banks.b)*climate.y;
    col*=1.-.22*cover;
    col=mix(col,mix(vec3(.72,.52,.41),vec3(.84,.86,.83),water)*(.15+.88*lit),cover*.88);
    vec3 air=mix(vec3(.98,.38,.12),vec3(.27,.64,.83),smoothstep(.04,.61,water));
    return col+air*climate.x*edge*(.08+.74*max(.0,dot(n.xy,light.xy)));
}

vec3 shoreline(vec2 p,float clock) {
    float ridge=csCloud(vec2(p.x*4.2,4.2),detail)*.15+csNoise(vec2(p.x*18.,7.))*.034;
    float horizon=.095;
    float y=p.y-horizon;
    vec3 sky=mix(vec3(.52,.47,.36),vec3(.077,.16,.21),smoothstep(0.,.46,y));
    sky+=vec3(.22,.16,.083)*exp(-abs(y)*12.);
    if(y<ridge-.06) sky=mix(vec3(.17,.16,.14),vec3(.32,.29,.23),smoothstep(.0,.12,y));
    if(y>=0.) return sky;
    float z=.065/max(.008,-y);
    float ripples=csCloud(vec2(p.x*z*28.,z*16.-clock*.16),detail);
    float crests=smoothstep(.43,.69,ripples);
    return mix(vec3(.025,.105,.13),vec3(.36,.45,.39),crests*exp(y*1.5))+
           vec3(.58,.41,.19)*crests*pow(max(0.,1.-abs(p.x+.22)),8.)*exp(y*3.);
}
vec3 underwater(vec2 p,float clock) {
    float ray=csCloud(vec2((p.x+.29*p.y)*8.+clock*.019,p.y*.60+2.),detail);
    vec3 col=mix(vec3(.011,.042,.054),vec3(.069,.25,.26),(.55+.44*p.y)*ray*1.75);
    col+=vec3(.11,.22,.19)*pow(ray,4.)*clamp(1.+p.y*1.5,0.,2.);
    for(int i=0;i<3;i++) {
        float k=float(i);
        vec2 g=p*(5.+k*8.)+vec2(clock*.017,-clock*.025)+k*9.;
        vec2 id=floor(g), v=fract(g)-(.23+.54*vec2(csHash(id),csHash(id+8.)));
        float seed=csHash(id+39.);
        v=csRotate(seed*6.28)*v;
        float d=length(vec2(max(abs(v.x)-.082,0.),v.y)*vec2(1.,1.18));
        float membrane=exp(-abs(d-.037)*155.);
        if(seed>.82) col+=vec3(.30,.43,.31)*(.75*membrane+.14*exp(-d*23.))/(1.+k);
        col+=vec3(.43,.49,.40)*exp(-dot(v,v)*1800.)*(.38+.22*k);
    }
    return col;
}

vec3 earthView(vec2 uv) {
    bool portrait=aspect<.91;
    float fit=portrait?min(1.,aspect*1.48):1.;
    float radius=geology.x*fit*mix(.16,1.,arrival);
    vec2 centre=portrait?vec2(.57,.646):vec2(.685,.548);
    vec2 p=(uv-centre)*vec2(aspect,1.);
    vec2 sun=vec2(-.56,.84)*(.246*fit);
    vec2 scenePos=(uv-.5)*vec2(aspect,1.);
    float vignette=clamp(1.-.22*length(scenePos),.55,1.);
    float mist=csCloud(scenePos*vec2(1.55,3.2)+7.,detail);
    vec3 col=vec3(.025,.027,.031)+vec3(.058,.043,.040)*mist*mist;
    col+=csStars(scenePos,74.,.80,7.)*.69+csStars(scenePos,133.,.86,31.)*.46;
    col+=vec3(.19,.112,.067)*climate.w*pow(mist,3.);
    if(epoch<1.) {
        vec2 disk=csRotate(-.23)*p*vec2(1.,2.9);
        float r=length(disk);
        vec2 stream=csRotate(.58/(.3+r)+epoch*.85)*disk*(1.+epoch*.48+.08*ambient/(10.+ambient));
        float gathering=exp(-abs(r-radius*1.6)*6.)*climate.w;
        col+=csStars(stream,87.,.54,19.)*gathering*vec3(1.06,.75,.45);
    }
    if(climate.w>.002){
        col+=climate.w*dustDisc(p,sun,.22*epoch+.017*ambient);
        col=fragments(col,p,epoch,climate.w,23.);
    }
    float phase=epoch-2.;
    float impact=smoothstep(.39,.46,phase)*(1.-smoothstep(.48,.91,phase));
    vec3 light=normalize(mix(vec3(-.75,.72,.18),vec3(-.61,.58,.55),geology.z));
    float moon=smoothstep(.65,1.,phase);
    vec2 moonPos=vec2(.27+.069*sin(epoch*.7),.24+.071*cos(epoch*.6))*fit;
    if(moon>0.) col=smallWorld(col,p,moonPos,.047*moon*fit,light,.12*(1.-geology.z));
    vec2 orbit=csRotate(.29)*(p/radius);
    float torus=length(orbit*vec2(1.,3.9));
    float ejecta=smoothstep(.42,.57,phase)*(1.-smoothstep(.78,1.61,phase));
    float ring=ejecta*exp(-abs(torus-(1.16+.36*clamp(phase,0.,1.)))*7.);
    float debris=csCloud(orbit*28.+phase*1.4,detail)*(.3+.7*csNoise(orbit*130.));
    if(orbit.y>0.) col+=vec3(.97,.51,.23)*ring*debris;
    vec2 d=p/radius;
    float r=length(d);
    vec3 air=mix(vec3(1.12,.46,.16),vec3(.26,.63,.88),smoothstep(.04,.61,geology.z));
    float rimLight=.045+.955*pow(max(0.,dot(d/max(r,.001),normalize(light.xy))),1.5);
    if(r>=1.) {
        float h=r-1.;
        col+=air*(.38+climate.x)*rimLight*(exp(-h*132.)*.94+exp(-h*28.)*.29+exp(-h*6.)*.075);
    } else {
        vec3 n=vec3(d,sqrt(max(0.,1.-r*r)));
        col=surface(n,light,geology.y,impact,phase);
        col+=air*rimLight*(.2+.6*climate.x)*exp(-(1.-r)*235.);
    }
    if(orbit.y<=0.) col+=vec3(1.05,.55,.25)*ring*debris;
    if(phase>=0. && phase<.49) {
        float t=smoothstep(0.,.47,phase);
        vec2 pos=mix(vec2(-.68,.38)*fit,vec2(-.79,.42)*radius,t);
        col=smallWorld(col,p,pos,.144*fit*mix(.64,1.,t)*(1.-smoothstep(.40,.49,phase)),light,.45);
    }
    if(ejecta>.001){
        vec2 plume=csRotate(-.56)*(p-vec2(-.81,.47)*radius);
        float age=max(0.,phase-.42);
        float path=plume.y-.42*plume.x+.78*plume.x*plume.x;
        float spray=exp(-abs(path)*40./(.55+age))*exp(-abs(plume.x-age*.83)*6.);
        col+=vec3(.94,.47,.18)*spray*ejecta*(.13+.78*csStars(plume-vec2(age*.35,age*.07),102.,.56,18.).r);
    }
    col+=vec3(1.,.57,.24)*impact*exp(-length(p-vec2(-.78,.48)*radius)*15.)*1.16;
    if(climate.w>.01) col=fragments(col,p+vec2(.28,.10),epoch+.4,climate.w,7.5);
    float descent=evolution.y;
    if(descent>.002) {
        vec2 view=scenePos+vec2(0.,.16-.34*descent);
        col=mix(col,shoreline(view,ambient),smoothstep(.01,.40,descent));
        float immersion=smoothstep(.43,.83,descent+.14*(.5-uv.y));
        col=mix(col,underwater(scenePos,ambient),immersion);
    }
    // Rain catches the sidelight during condensation.
    float rain=smoothstep(3.63,4.06,epoch)*(1.-smoothstep(4.24,4.66,epoch));
    if(rain>.001){
        vec2 drops=vec2((scenePos.x+.12*scenePos.y)*320.,scenePos.y*21.+ambient*.45);
        col+=vec3(.22,.32,.38)*rain*pow(csNoise(drops),14.)*.26*(1.-smoothstep(.78,1.,r));
    }
    return col*vignette;
}
