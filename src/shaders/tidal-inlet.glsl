// Generated reconstruction plates use top-left image coordinates. Depth cues
// and water movement are evaluated here, in the same clock as the orbital view.
uniform sampler2D shorePlate, matPlate, shoreWater;
uniform vec2 inletReady;
const float plateAspect = 1672. / 941.;

vec2 inletFrame(vec2 uv, float subject, float zoom) {
    vec2 cover = min(vec2(aspect/plateAspect, plateAspect/aspect), vec2(1.));
    return vec2(mix(subject, .5, cover.x), .5) +
           (vec2(uv.x, 1.-uv.y)-.5)*cover/zoom;
}

vec3 basaltInlet(vec2 uv, float descent) {
    float approach = smoothstep(.10, .85, descent);
    vec2 st = inletFrame(uv, .48, 1.035+.065*approach);
    st.y += .016*approach;
    float water = texture2D(shoreWater,st).r;
    float clock = ambient*.52 + epoch*1.8;
    float swell = sin(clock*1.15 + st.x*12. - st.y*19.);
    // Advection in staggered cycles keeps the whitewater running into the
    // channel. The painted mask pins the cliffs, horizon and foreground rocks.
    float phase = fract(clock*.31);
    float stagger = fract(phase+.5);
    vec2 current = vec2(.019+.007*sin(st.y*24.), .012+.004*cos(st.x*17.))*water;
    vec2 lift = water*vec2(.0026*cos(clock+st.x*11.), .0045*swell);
    vec3 a = texture2D(shorePlate,st+lift-(phase-.5)*current).rgb;
    vec3 b = texture2D(shorePlate,st+lift-(stagger-.5)*current).rgb;
    return mix(a,b,abs(2.*phase-1.));
}

vec3 microbialShallows(vec2 uv) {
    float approach = smoothstep(5.65,6.92,epoch);
    vec2 st = inletFrame(uv,.57,1.035+.084*approach);
    st += vec2(.011,.010)*approach;
    float clock = ambient*.35+epoch*1.15;
    float surface = 1.-smoothstep(.045,.22,st.y);
    vec2 ripple = vec2(sin(st.x*46.+clock*1.7),cos(st.x*32.-clock+st.y*28.));
    vec3 col = texture2D(matPlate,st+.0024*surface*ripple).rgb;
    // Refracted light travels across the mineral surface. The sediment itself
    // stays still. Sediment in suspension is finer and softer farther away.
    float bed = smoothstep(.25,.56,st.y+.17*(st.x-.5));
    vec2 flow = csRotate(.54)*(st*vec2(plateAspect,1.));
    float folds = csNoise(flow*12.+vec2(clock*.09,0.));
    float focus = abs(sin(flow.y*95.+folds*8.+clock*1.2));
    col *= 1.+bed*(.115*exp(-focus*6.)-.016);
    vec2 grid = (uv-.5)*vec2(aspect,1.)*21.+vec2(clock*.11,-clock*.06);
    vec2 cell = floor(grid);
    vec2 speck = fract(grid)-(.18+.64*vec2(csHash(cell),csHash(cell+21.)));
    float suspended = exp(-dot(speck,speck)*750.)*smoothstep(.79,.98,csHash(cell+39.));
    return col+vec3(.10,.11,.082)*suspended;
}

vec3 inletView(vec2 uv, float descent, float immersion) {
    // The near waterline crosses the lens from below. Both ends reduce to a
    // single plate, keeping the two settled scenes inexpensive on phones.
    if(immersion<=0.) return basaltInlet(uv,descent);
    if(immersion>=1.) return microbialShallows(uv);
    float billow = sin(uv.x*aspect*9.+ambient*.60)*.016+
                   sin(uv.x*aspect*21.-ambient*.37)*.005;
    float depth = 1.-uv.y - mix(1.14,-.14,immersion) + billow;
    float wet = smoothstep(-.047,.047,depth);
    float meniscus = exp(-abs(depth)*61.);
    vec3 dry = basaltInlet(uv+vec2(0.,.014*meniscus),descent);
    vec3 submerged = microbialShallows(uv-vec2(0.,.021*meniscus));
    return mix(dry,submerged,wet)*(1.-.13*meniscus);
}
