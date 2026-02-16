'use client'
// @ts-nocheck

import { useState, useEffect, useRef, useCallback, useMemo, Component } from "react";

// ══════════════════════════════════════════════════════════
// SOUND SYSTEM — Web Audio API synth, no external files
// ══════════════════════════════════════════════════════════
const SFX = (() => {
  let ctx = null;
  const getCtx = () => { 
    if (!ctx) try { 
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) ctx = new AudioContextClass();
    } catch {} 
    return ctx 
  };
  const tone = (freq, dur, vol = 0.12, type = "sine", attack = 0.01) => {
    const c = getCtx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + attack);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime); o.stop(c.currentTime + dur);
  };
  const chord = (freqs, dur, vol, type, stagger = 0) => {
    freqs.forEach((f, i) => setTimeout(() => tone(f, dur, vol, type), i * stagger));
  };
  return {
    tick: () => tone(800, 0.04, 0.06, "square", 0.003),
    select: () => tone(520, 0.08, 0.08, "sine", 0.005),
    found: (progression) => { const b = 440 + Math.min(progression, 10) * 40; chord([b, b * 1.25, b * 1.5], 0.25, 0.1, "sine", 35) },
    bonus: () => chord([660, 830, 990], 0.2, 0.08, "triangle", 40),
    error: () => { tone(200, 0.15, 0.08, "sawtooth"); tone(160, 0.15, 0.06, "sawtooth") },
    complete: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 0.1, "sine", 0.01), i * 100)) },
    cascade: () => { chord([250, 400, 550], 0.15, 0.06, "sawtooth", 20); setTimeout(() => tone(180, 0.2, 0.04, "triangle"), 60) },
    hint: () => chord([440, 554, 659], 0.3, 0.06, "sine", 50),
  };
})();

// ══════════════════════════════════════════════════════════
// DAILY CHALLENGE + XP
// ══════════════════════════════════════════════════════════
const getDaySeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() };
const seededRNG = (seed) => { let s = seed; return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646 } };
const seededShuf = (a, rng) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b };
const xpForLevel = (lv) => Math.floor(80 * Math.pow(1.35, lv - 1));

// ══════════════════════════════════════════════════════════
// ERROR BOUNDARY
// ══════════════════════════════════════════════════════════
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null, info: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { 
    this.setState({ info });
    // Log diagnostic information to help debug minified errors
    console.error("Lexicon ErrorBoundary caught error:", error);
    console.error("Component stack:", info?.componentStack);
    console.error("Error stack:", error?.stack);
    // Log initialization state snapshot
    try {
      console.error("Init snapshot:", {
        USE_CSS_COLORS: typeof window !== 'undefined' ? window.USE_CSS_COLORS : 'undefined',
        hasDocument: typeof document !== 'undefined',
        hasWindow: typeof window !== 'undefined',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'undefined'
      });
    } catch (e) {
      console.error("Failed to capture init snapshot:", e);
    }
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ background: "#0d0d1a", color: "#e8ecff", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif", padding: 24 }}>
          <div style={{ maxWidth: 440, width: "100%", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: "#fb923c" }}>Lexicon encountered an error</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,.5)", marginBottom: 16 }}>The game crashed but your progress is safe.</div>
            <div style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 10, padding: 14, textAlign: "left", marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: "#fca5a5", fontFamily: "monospace", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{this.state.error.toString()}</div>
              {this.state.info && (<div style={{ fontSize: 11, color: "rgba(255,255,255,.25)", fontFamily: "monospace", marginTop: 8, maxHeight: 120, overflow: "auto", whiteSpace: "pre-wrap" }}>{this.state.info.componentStack}</div>)}
            </div>
            <button onClick={() => this.setState({ error: null, info: null })} style={{ padding: "12px 28px", borderRadius: 10, background: "linear-gradient(135deg, #c084fc, #67e8f9)", color: "#0d0d1a", fontWeight: 700, cursor: "pointer", fontSize: 14, border: "none" }}>Restart Game</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ══════════════════════════════════════════════════════════
// WORD DATABASE (unchanged — categories + definitions)
// ══════════════════════════════════════════════════════════
const W = (w, d, cat) => ({ w, d, cat: cat || "misc" });
const DB = {
  t1: [
    W("CAT","A small furry domestic pet","animals"),W("DOG","A loyal domestic canine","animals"),W("ANT","Tiny insect living in colonies","animals"),W("BAT","Flying nocturnal mammal","animals"),W("BEE","Pollinating insect making honey","animals"),W("COW","Large farm animal giving milk","animals"),W("EEL","Long snake-like fish","animals"),W("ELK","Large deer with antlers","animals"),W("EMU","Large flightless Australian bird","animals"),W("FLY","Winged buzzing insect","animals"),W("FOX","Cunning red-furred canine","animals"),W("HEN","Female chicken","animals"),W("HOG","A domesticated pig","animals"),W("OWL","Nocturnal bird of prey","animals"),W("PIG","Pink farm animal","animals"),W("RAM","Male sheep with horns","animals"),W("RAT","Long-tailed rodent","animals"),W("YAK","Hairy highland bovine","animals"),W("APE","Tailless primate","animals"),W("BUG","Small crawling insect","animals"),W("COD","Atlantic white fish","animals"),W("CUB","Young bear or lion","animals"),W("DOE","A female deer","animals"),W("FIN","Fish swimming appendage","animals"),W("FUR","Soft animal hair","animals"),W("JAY","Noisy colorful bird","animals"),W("KIT","A young fox","animals"),W("PUP","A young dog","animals"),W("PIE","Baked pastry dish","food"),W("JAM","Fruit preserve spread","food"),W("HAM","Cured pork meat","food"),W("EGG","Oval laid by birds","food"),W("NUT","Hard-shelled seed","food"),W("BUN","Soft round bread roll","food"),W("FIG","Sweet purple fruit","food"),W("OAT","Cereal grain for porridge","food"),W("PEA","Small round green vegetable","food"),W("TEA","Hot brewed leaf drink","food"),W("RYE","Hardy cereal grain","food"),W("ICE","Frozen water","nature"),W("ALE","Type of fermented beer","food"),W("RUM","Sugarcane spirit","food"),W("OIL","Liquid fat for cooking","food"),W("SUN","Our nearest star","nature"),W("SKY","Atmosphere above us","nature"),W("SEA","Large body of salt water","nature"),W("MUD","Wet soft earth","nature"),W("DEW","Morning water droplets","nature"),W("FOG","Thick low cloud","nature"),W("LOG","Cut piece of tree trunk","nature"),W("BUD","Emerging plant growth","nature"),W("OAK","Strong hardwood tree","nature"),W("ELM","Tall shade tree","nature"),W("IVY","Climbing green vine","nature"),W("SAP","Tree fluid","nature"),W("BOG","Wet spongy ground","nature"),W("BAY","Coastal water inlet","nature"),W("DEN","Animal shelter","nature"),W("GAP","An open space between","misc"),W("HAY","Dried grass for feed","nature"),W("ASH","Residue after burning","nature"),W("GEM","A precious stone","misc"),W("INK","Fluid for writing","misc"),W("JET","Powerful stream or aircraft","misc"),W("ORE","Rock containing metal","nature"),W("TAN","Brown from sunlight","misc"),W("ZEN","State of calm focus","misc"),W("ARM","Upper body limb","body"),W("EAR","Organ for hearing","body"),W("EYE","Organ for seeing","body"),W("JAW","Lower face bone","body"),W("LEG","Lower body limb","body"),W("LIP","Edge of the mouth","body"),W("RIB","Curved chest bone","body"),W("TOE","Digit of the foot","body"),W("GUM","Flesh around teeth","body"),W("HIP","Joint connecting leg to torso","body"),W("BAG","Container with handles","objects"),W("BED","Furniture for sleeping","objects"),W("BOX","Square container","objects"),W("CAN","Metal food container","objects"),W("CUP","Drinking vessel","objects"),W("FAN","Device for moving air","objects"),W("HAT","Head covering","objects"),W("JAR","Glass container","objects"),W("KEY","Device for unlocking","objects"),W("LID","Cover for a container","objects"),W("MAP","Diagram of an area","objects"),W("MUG","Large drinking cup","objects"),W("NET","Mesh for catching","objects"),W("PAN","Flat cooking vessel","objects"),W("PEN","Writing instrument","objects"),W("PIN","Thin pointed fastener","objects"),W("POT","Deep cooking vessel","objects"),W("RUG","Floor covering","objects"),W("TAG","Identifying label","objects"),W("TIN","Metal container","objects"),W("TOP","Highest point","misc"),W("VAN","Large vehicle","objects"),W("ARC","Curved line","misc"),W("AXE","Chopping tool","objects"),W("DYE","Coloring substance","misc"),W("GEL","Thick jelly substance","misc"),W("HUE","A shade of color","misc"),W("WAX","Soft moldable substance","misc"),
  ],
  t2: [
    W("BEAR","Large powerful omnivorous mammal","animals"),W("DEER","Graceful forest animal with antlers","animals"),W("WOLF","Wild canine hunting in packs","animals"),W("HAWK","Sharp-eyed bird of prey","animals"),W("DUCK","Waterbird with webbed feet","animals"),W("LION","Majestic big cat of Africa","animals"),W("CRAB","Sideways-walking crustacean","animals"),W("MOTH","Nocturnal relative of butterflies","animals"),W("WORM","Soft-bodied burrowing invertebrate","animals"),W("SEAL","Marine mammal with flippers","animals"),W("GOAT","Hardy horned farm animal","animals"),W("LAMB","Young sheep","animals"),W("MOLE","Burrowing underground mammal","animals"),W("NEWT","Small amphibian lizard","animals"),W("PUMA","Large American wild cat","animals"),W("TOAD","Warty cousin of the frog","animals"),W("WASP","Stinging yellow-striped insect","animals"),W("CROW","Intelligent all-black bird","animals"),W("DOVE","Peaceful white bird","animals"),W("HARE","Long-eared fast rabbit relative","animals"),W("BULL","Adult male cattle","animals"),W("CALF","Young cow or bull","animals"),W("CLAM","Bivalve shellfish","animals"),W("FAWN","Young deer","animals"),W("FISH","Aquatic vertebrate with gills","animals"),W("FROG","Jumping green amphibian","animals"),W("GULL","Coastal seabird","animals"),W("LARK","Small singing songbird","animals"),W("LYNX","Wild cat with tufted ears","animals"),W("MARE","Adult female horse","animals"),W("MINK","Small furry semi-aquatic mammal","animals"),W("PIKE","Freshwater predatory fish","animals"),W("PONY","Small breed of horse","animals"),W("SLUG","Shell-less land mollusk","animals"),W("STAG","Adult male deer","animals"),W("SWAN","Elegant long-necked waterbird","animals"),W("WREN","Tiny brown songbird","animals"),W("CAKE","Sweet baked dessert","food"),W("RICE","Staple grain of Asia","food"),W("SOUP","Liquid food in a bowl","food"),W("TACO","Folded Mexican tortilla dish","food"),W("PLUM","Purple stone fruit","food"),W("CORN","Yellow cereal grain on a cob","food"),W("HERB","Plant used for flavoring","food"),W("KALE","Dark leafy superfood","food"),W("LIME","Small green citrus fruit","food"),W("MINT","Cool aromatic herb","food"),W("PEAR","Sweet bell-shaped fruit","food"),W("SAGE","Earthy culinary herb","food"),W("TOFU","Soybean curd protein","food"),W("BEAN","Protein-rich seed pod","food"),W("DATE","Sweet palm fruit","food"),W("LEEK","Mild onion-family vegetable","food"),W("OKRA","Green pod vegetable","food"),W("ROLL","Small round bread","food"),W("BEET","Deep red root vegetable","food"),W("DILL","Feathery aromatic herb","food"),W("FETA","Crumbly Greek cheese","food"),W("LOAF","Shaped baked bread","food"),W("NAAN","Indian flatbread","food"),W("SALT","Common food seasoning mineral","food"),W("STEW","Slow-cooked hearty dish","food"),W("TART","Small filled pastry","food"),W("VEAL","Meat from young cattle","food"),W("WINE","Fermented grape beverage","food"),W("ZEST","Citrus peel shavings","food"),W("ATOM","Smallest unit of an element","science"),W("CELL","Basic unit of all life","science"),W("GENE","Unit of hereditary information","science"),W("LENS","Curved glass focusing light","science"),W("MASS","Amount of matter in object","science"),W("VOLT","Unit of electrical potential","science"),W("WATT","Unit of power","science"),W("BEAM","Ray of light or energy","science"),W("COIL","Wound spiral of wire","science"),W("FLUX","Rate of flow or change","science"),W("GRID","Network of crossing lines","science"),W("HEAT","Energy from temperature","science"),W("IRON","Strong metallic element","science"),W("KNOT","Tied fastening","misc"),W("LOOP","Circular closed shape","science"),W("NODE","Connection point in network","science"),W("PEAK","Highest point","nature"),W("SPIN","Rotation around axis","science"),W("WAVE","Oscillating energy transfer","science"),W("ZONE","Defined area","misc"),W("ACID","Sour chemical compound","science"),W("BOND","Chemical link between atoms","science"),W("BYTE","Eight bits of data","tech"),W("CHIP","Tiny electronic circuit","tech"),W("CORE","Central innermost part","science"),W("CUBE","Six-sided 3D shape","science"),W("DATA","Facts and information","tech"),W("ECHO","Reflected sound","science"),W("EDGE","Boundary or sharp side","misc"),W("FUSE","Safety device or to merge","science"),W("GEAR","Toothed mechanical wheel","science"),W("GLOW","Steady emitted light","science"),W("MESH","Interlocked net structure","science"),W("MODE","Way of operating","tech"),W("POLE","End of a magnet","science"),W("RING","Circular band shape","misc"),W("ROOT","Base or origin point","nature"),W("RUST","Iron oxide corrosion","science"),W("SCAN","Systematic examination","tech"),W("SEED","Plant embryo","nature"),W("STEM","Plant main support stalk","nature"),W("TANK","Large storage container","objects"),W("TEST","Trial or examination","science"),W("VENT","Opening for air passage","objects"),W("VOID","Empty space","science"),W("MOON","Earth natural satellite","space"),W("STAR","Luminous celestial body","space"),W("MARS","Fourth planet from Sun","space"),W("DUST","Fine scattered particles","nature"),W("NOVA","Suddenly brightening star","space"),W("HALO","Ring of light","space"),W("LAVA","Molten rock from volcanoes","nature"),W("MIST","Fine water droplets","nature"),W("DAWN","First light of morning","nature"),W("DUSK","Twilight before night","nature"),W("GALE","Very strong wind","nature"),W("BASS","Low-pitched musical tone","music"),W("BEAT","Rhythmic pulse in music","music"),W("DRUM","Percussion instrument","music"),W("HARP","Stringed triangular instrument","music"),W("HORN","Brass wind instrument","music"),W("JAZZ","Improvisational music genre","music"),W("NOTE","Single musical sound","music"),W("RIFF","Short repeated phrase","music"),W("SOLO","Performance by one musician","music"),W("TONE","Quality of musical sound","music"),W("TUNE","A melody or song","music"),W("BAND","Group of musicians","music"),W("BELL","Ringing metal instrument","music"),W("FOLK","Traditional community music","music"),W("HYMN","Religious song of praise","music"),W("LUTE","Ancient stringed instrument","music"),W("OBOE","Double-reed woodwind","music"),W("CAVE","Natural underground chamber","nature"),W("COVE","Small sheltered bay","nature"),W("DALE","Broad valley","nature"),W("DUNE","Sand hill shaped by wind","nature"),W("FERN","Feathery shade plant","nature"),W("GLEN","Narrow secluded valley","nature"),W("GULF","Large ocean inlet","nature"),W("HILL","Raised area of land","nature"),W("ISLE","Small island","nature"),W("LAKE","Inland body of water","nature"),W("MESA","Flat-topped hill","nature"),W("PINE","Evergreen needle-leaf tree","nature"),W("POND","Small still water body","nature"),W("REEF","Underwater coral ridge","nature"),W("TIDE","Rise and fall of ocean","nature"),W("VALE","Wide river valley","nature"),W("BARK","Outer tree covering","nature"),W("CLAY","Fine-grained earth","nature"),W("KELP","Large brown seaweed","nature"),W("LEAF","Flat green plant organ","nature"),W("LOAM","Rich fertile soil","nature"),W("MOSS","Soft green ground cover","nature"),W("PALM","Tropical tree","nature"),W("RAIN","Water from clouds","nature"),W("ROCK","Solid mineral mass","nature"),W("SAND","Fine granular earth","nature"),W("SOIL","Top layer of earth","nature"),W("SURF","Breaking ocean waves","nature"),W("WOOD","Hard fibrous tree tissue","nature"),
  ],
  t3: [
    W("TIGER","Striped Asian big cat","animals"),W("EAGLE","Powerful soaring bird of prey","animals"),W("WHALE","Massive ocean mammal","animals"),W("SNAKE","Legless slithering reptile","animals"),W("CRANE","Tall wading bird","animals"),W("BISON","Massive North American bovine","animals"),W("COBRA","Hooded venomous snake","animals"),W("GECKO","Small wall-climbing lizard","animals"),W("HYENA","Laughing African scavenger","animals"),W("KOALA","Australian tree-dwelling marsupial","animals"),W("LEMUR","Big-eyed Madagascar primate","animals"),W("MOOSE","Largest deer family member","animals"),W("OTTER","Playful aquatic mammal","animals"),W("PANDA","Black and white Chinese bear","animals"),W("RAVEN","Large intelligent black bird","animals"),W("SQUID","Ten-armed sea creature","animals"),W("VIPER","Venomous pit snake","animals"),W("ZEBRA","Black and white striped equine","animals"),W("STORK","Long-legged wading bird","animals"),W("CAMEL","Humped desert mammal","animals"),W("FINCH","Small seed-eating songbird","animals"),W("GOOSE","Large honking waterbird","animals"),W("HERON","Tall patient fishing bird","animals"),W("HIPPO","Massive semi-aquatic mammal","animals"),W("HORSE","Domesticated riding animal","animals"),W("LLAMA","South American camelid","animals"),W("MOUSE","Tiny whiskered rodent","animals"),W("QUAIL","Small plump game bird","animals"),W("ROBIN","Red-breasted garden bird","animals"),W("SHARK","Cartilaginous ocean predator","animals"),W("SHEEP","Woolly farm animal","animals"),W("SLOTH","Extremely slow tree mammal","animals"),W("SNAIL","Shell-carrying gastropod","animals"),W("TROUT","Freshwater spotted fish","animals"),W("LASER","Focused coherent light beam","science"),W("PRISM","Glass splitting light spectrum","science"),W("QUARK","Fundamental subatomic particle","science"),W("ORBIT","Curved path around body","space"),W("FORCE","Push or pull on object","science"),W("HELIX","Three-dimensional spiral","science"),W("JOULE","Unit of energy","science"),W("OPTIC","Relating to sight or light","science"),W("PHASE","Distinct process stage","science"),W("RADAR","Radio wave detection","tech"),W("ALPHA","First Greek letter","science"),W("GAMMA","High-energy radiation","science"),W("DIODE","One-way electronic component","tech"),W("FIELD","Region of force influence","science"),W("FLUID","Substance flowing freely","science"),W("GAUGE","Measuring instrument","science"),W("INERT","Chemically unreactive","science"),W("LEVER","Simple lifting machine","science"),W("LIGHT","Visible radiation","science"),W("METER","Length measurement unit","science"),W("MOTOR","Energy-to-motion machine","tech"),W("NERVE","Body signal fiber","body"),W("OXIDE","Oxygen compound","science"),W("PLANE","Flat 2D surface","science"),W("POWER","Rate of energy transfer","science"),W("PROBE","Exploration device","space"),W("PULSE","Rhythmic energy surge","science"),W("RATIO","Proportional relationship","science"),W("RELAY","Signal-activated switch","tech"),W("ROTOR","Rotating component","tech"),W("SCALE","Measurement range","science"),W("SOLAR","Relating to our Sun","space"),W("SONIC","Relating to sound","science"),W("SPARK","Brief electrical flash","science"),W("TIDAL","Caused by ocean tides","nature"),W("VAPOR","Gas from evaporation","science"),W("VALVE","Flow control device","tech"),W("RIVER","Large flowing waterway","nature"),W("OCEAN","Vast salt water body","nature"),W("FLAME","Visible part of fire","nature"),W("STORM","Violent weather event","nature"),W("CEDAR","Aromatic evergreen tree","nature"),W("BLOOM","Flower in full beauty","nature"),W("CLOUD","Visible water vapor mass","nature"),W("FROST","Thin ice crystal coating","nature"),W("GROVE","Small group of trees","nature"),W("LUNAR","Relating to the Moon","space"),W("MARSH","Waterlogged wetland","nature"),W("OASIS","Fertile desert water source","nature"),W("PETAL","Colorful flower part","nature"),W("RIDGE","Long narrow hilltop","nature"),W("SHORE","Land at water edge","nature"),W("THORN","Sharp plant spine","nature"),W("CORAL","Marine reef structure","nature"),W("DELTA","River mouth formation","nature"),W("FJORD","Narrow cliff-sided inlet","nature"),W("BASIN","Bowl-shaped depression","nature"),W("BEACH","Sandy ocean shoreline","nature"),W("BIRCH","White-barked tree","nature"),W("BLUFF","Steep broad cliff","nature"),W("BROOK","Small babbling stream","nature"),W("CLIFF","Steep vertical rock face","nature"),W("CREEK","Small narrow stream","nature"),W("CREST","Top of wave or hill","nature"),W("FLORA","Plant life of region","nature"),W("GLADE","Sunlit forest clearing","nature"),W("GORGE","Deep narrow valley","nature"),W("MAPLE","Syrup-producing tree","nature"),W("POPPY","Bright red wildflower","nature"),W("SLOPE","Inclined ground","nature"),W("SWAMP","Forested waterlogged area","nature"),W("TULIP","Cup-shaped spring flower","nature"),W("WHEAT","Major cereal grain crop","nature"),W("BRAVE","Showing courage","words"),W("CHASE","To pursue rapidly","words"),W("DREAM","Vision during sleep","words"),W("FEAST","Large celebratory meal","words"),W("GHOST","Spirit of deceased","words"),W("HAVEN","Safe sheltered place","words"),W("IVORY","Creamy white tusk material","words"),W("JEWEL","Precious cut gemstone","words"),W("QUEST","Long adventurous search","words"),W("REALM","Kingdom or domain","words"),W("SWIFT","Moving with great speed","words"),W("TORCH","Portable light source","words"),W("VALOR","Great courage in danger","words"),W("WRATH","Intense fierce anger","words"),W("CHARM","Attractive quality","words"),W("CRAFT","Skilled creative activity","words"),W("FABLE","Moral teaching story","words"),W("FLARE","Sudden bright light burst","words"),W("GLEAM","Soft steady shine","words"),W("GUARD","One who protects","words"),W("HONOR","High moral respect","words"),W("LUCID","Clear to understand","words"),W("MIGHT","Great power or strength","words"),W("NOBLE","High moral character","words"),W("PEARL","Lustrous oyster gem","words"),W("PRIDE","Deep self-satisfaction","words"),W("REIGN","Period of ruling power","words"),W("SCOUT","One exploring ahead","words"),W("SIEGE","Military encirclement","words"),W("SKILL","Learned ability","words"),W("SPEAR","Pointed throwing weapon","words"),W("STONE","Hard mineral matter","nature"),W("SURGE","Sudden forward rush","words"),W("TOWER","Tall narrow structure","words"),W("VIGOR","Physical energy","words"),W("YIELD","To produce or give way","words"),W("CACHE","Hidden storage","tech"),W("PARSE","Analyze structure","tech"),W("STACK","Ordered data structure","tech"),W("QUERY","Database search request","tech"),W("ARRAY","Indexed element collection","tech"),W("CLASS","Object blueprint","tech"),W("DEBUG","Find and fix errors","tech"),W("ERROR","Mistake in logic","tech"),W("FRAME","Single animation display","tech"),W("INPUT","Data fed into system","tech"),W("LAYER","One structural level","tech"),W("PATCH","Software update","tech"),W("ROUTE","Network path","tech"),W("SCOPE","Variable access range","tech"),W("TOKEN","Parsed text unit","tech"),W("BATCH","Group processed together","tech"),W("BLOCK","Stored data unit","tech"),W("BUILD","Compile source code","tech"),W("CHAIN","Linked sequence","tech"),W("CLONE","Exact repository copy","tech"),W("CYCLE","Complete repeated sequence","tech"),W("DRIVE","Storage hardware","tech"),W("EVENT","Triggered action","tech"),W("FETCH","Retrieve remote data","tech"),W("FLASH","Rapid nonvolatile memory","tech"),W("FLOAT","Decimal number type","tech"),W("INDEX","Fast lookup reference","tech"),W("MERGE","Combine branches","tech"),W("MODEL","Data representation","tech"),W("PIXEL","Smallest display unit","tech"),W("PRINT","Output to console","tech"),W("PROXY","Intermediary server","tech"),W("QUEUE","First-in first-out structure","tech"),W("RESET","Restore initial state","tech"),W("SHELL","Command-line interface","tech"),W("SLICE","Array portion","tech"),W("STORE","Save data persistently","tech"),W("TABLE","Rows and columns of data","tech"),W("TRACE","Follow execution path","tech"),W("VALID","Meeting conditions","tech"),
  ],
  t4: [
    W("BADGER","Burrowing black and white mammal","animals"),W("BOBCAT","North American wild cat","animals"),W("CONDOR","Massive Andean vulture","animals"),W("COUGAR","Large American wild cat","animals"),W("COYOTE","Prairie wolf of Americas","animals"),W("DONKEY","Domesticated beast of burden","animals"),W("FALCON","Swift diving raptor","animals"),W("FERRET","Long-bodied domestic mammal","animals"),W("GIBBON","Small agile brachiating ape","animals"),W("IGUANA","Large tropical lizard","animals"),W("JACKAL","African scavenging canine","animals"),W("JAGUAR","Spotted American big cat","animals"),W("LIZARD","Four-legged scaly reptile","animals"),W("MAGPIE","Black and white corvid","animals"),W("MONKEY","Agile tree-dwelling primate","animals"),W("OSPREY","Fish-hunting raptor","animals"),W("PARROT","Colorful talking bird","animals"),W("PIGEON","Common urban bird","animals"),W("RABBIT","Soft-furred burrowing mammal","animals"),W("SALMON","Migratory pink fish","animals"),W("TURTLE","Shell-protected reptile","animals"),W("WALRUS","Tusked Arctic mammal","animals"),W("TOUCAN","Enormous-beaked tropical bird","animals"),W("CARBON","Element essential to life","science"),W("COBALT","Hard blue metallic element","science"),W("COPPER","Reddish conductive metal","science"),W("ENERGY","Capacity to do work","science"),W("FUSION","Combining atomic nuclei","science"),W("GENOME","Complete genetic material","science"),W("HELIUM","Light noble balloon gas","science"),W("HYBRID","Two different combined","science"),W("IODINE","Essential halogen element","science"),W("KELVIN","Absolute zero temperature scale","science"),W("NEURON","Signal-transmitting nerve cell","science"),W("PHOTON","Light energy particle","science"),W("PLASMA","Superheated ionized gas","science"),W("PROTON","Positive atomic particle","science"),W("QUASAR","Luminous distant galaxy core","space"),W("SODIUM","Reactive salt element","science"),W("SULFUR","Yellow match-smell element","science"),W("VACUUM","Space devoid of matter","science"),W("KERNEL","Operating system core","tech"),W("MATTER","Anything with mass","science"),W("MODULE","Self-contained unit","tech"),W("OPTICS","Light behavior science","science"),W("PASCAL","Pressure measurement unit","science"),W("PISTON","Engine cylinder part","tech"),W("PULSAR","Rotating neutron star","space"),W("RADIUM","Radioactive luminous element","science"),W("SENSOR","Change-detecting device","tech"),W("SIGNAL","Information carrier","tech"),W("SWITCH","Circuit state changer","tech"),W("TORQUE","Rotational force","science"),W("VECTOR","Direction-magnitude quantity","science"),W("AURORA","Polar sky lights","space"),W("CANYON","Deep river-carved gorge","nature"),W("CAVERN","Large underground cave","nature"),W("CRATER","Volcanic bowl depression","nature"),W("DESERT","Arid barren landscape","nature"),W("FLOWER","Plant reproductive structure","nature"),W("FOREST","Dense tree area","nature"),W("GARDEN","Cultivated growing space","nature"),W("GEYSER","Erupting hot spring","nature"),W("ISLAND","Water-surrounded land","nature"),W("JUNGLE","Dense tropical rainforest","nature"),W("LAGOON","Shallow enclosed water","nature"),W("MEADOW","Grassy wildflower field","nature"),W("METEOR","Atmosphere-burning space rock","space"),W("PEBBLE","Small smooth stone","nature"),W("RAVINE","Deep narrow valley","nature"),W("STREAM","Small flowing water","nature"),W("SUMMIT","Mountain highest point","nature"),W("TUNDRA","Flat treeless Arctic region","nature"),W("VALLEY","Low area between hills","nature"),W("BREEZE","Gentle pleasant wind","nature"),W("CANOPY","Uppermost forest layer","nature"),W("FOSSIL","Preserved ancient remains","nature"),W("GRAVEL","Small loose stones","nature"),W("LICHEN","Fungus-algae organism","nature"),W("RAPIDS","Fast turbulent river","nature"),W("RIPPLE","Small surface wave","nature"),W("STEPPE","Vast treeless plain","nature"),W("TIMBER","Building wood","nature"),W("TRENCH","Deep ocean depression","nature"),W("BEACON","Guiding signal light","words"),W("CIPHER","Secret coded message","words"),W("DAGGER","Pointed stabbing blade","words"),W("EMPIRE","Vast ruled territory","words"),W("FATHOM","To understand deeply","words"),W("HERALD","Important news announcer","words"),W("INVOKE","Call upon for aid","words"),W("JARGON","Technical vocabulary","words"),W("KINDLE","To ignite or inspire","words"),W("MATRIX","Grid of elements","tech"),W("NEBULA","Interstellar gas cloud","space"),W("ORDEAL","Severe painful experience","words"),W("PARDON","Forgiveness for offense","words"),W("QUENCH","Satisfy or extinguish","words"),W("SCARAB","Sacred Egyptian beetle","words"),W("THRIVE","Grow and prosper","words"),W("UPHOLD","Maintain or defend","words"),W("VOYAGE","Long sea journey","words"),W("WRAITH","Ghostly apparition","words"),W("ZENITH","Highest point overhead","words"),W("NIMBLE","Quick and light","words"),W("PLUNGE","Dive suddenly","words"),W("SPROUT","Begin growing","nature"),W("BUFFER","Temporary data holder","tech"),W("CLIENT","Service-requesting program","tech"),W("CURSOR","Screen position indicator","tech"),W("DEPLOY","Release to production","tech"),W("DOMAIN","Web address namespace","tech"),W("DRIVER","Hardware-controlling software","tech"),W("EXPORT","Send data outward","tech"),W("FILTER","Selectively pass data","tech"),W("FOLDER","File-organizing directory","tech"),W("GLOBAL","Accessible from anywhere","tech"),W("HANDLE","System resource reference","tech"),W("IMPORT","Bring data or modules in","tech"),W("LAUNCH","Start an application","tech"),W("OBJECT","Class instance","tech"),W("OFFSET","Distance from reference","tech"),W("ORIGIN","Starting coordinates","tech"),W("OUTPUT","Data from process","tech"),W("PLUGIN","Functionality extension","tech"),W("RENDER","Generate visual display","tech"),W("SCRIPT","Executable code file","tech"),W("SEARCH","Look through data","tech"),W("SELECT","Choose specific data","tech"),W("SERVER","Service-providing computer","tech"),W("SOCKET","Network communication point","tech"),W("SOURCE","Code before compilation","tech"),W("STRING","Text character sequence","tech"),W("SUBMIT","Send for processing","tech"),W("SYNTAX","Code structure rules","tech"),W("TARGET","Intended destination","tech"),W("THREAD","Lightweight process","tech"),W("TOGGLE","Switch between states","tech"),W("UPDATE","Modify with newer data","tech"),W("UPLOAD","Send data to server","tech"),W("WIDGET","Small UI component","tech"),
  ],
  t5: [
    W("PHOENIX","Mythical bird reborn from ashes","words"),W("ENIGMA","Puzzling mysterious thing","words"),W("SPHINX","Mythical lion with human head","words"),W("ALCHEMY","Medieval chemistry forerunner","science"),W("MYSTIC","Spiritual truth seeker","words"),W("ORACLE","Wise prophecy source","words"),W("CRYSTAL","Clear symmetrical mineral","nature"),W("DRAGON","Legendary fire-breather","words"),W("ELIXIR","Magical cure-all potion","words"),W("PRIMAL","Relating to earliest origins","words"),W("GLACIER","Massive slow-moving ice river","nature"),W("VOLCANO","Molten rock erupting mountain","nature"),W("THUNDER","Sound following lightning","nature"),W("CYCLONE","Rotating tropical storm","nature"),W("ECLIPSE","Celestial body blocking another","space"),W("MONSOON","Seasonal heavy rain system","nature"),W("RAINBOW","Arc of spectral colors","nature"),W("TYPHOON","Western Pacific hurricane","nature"),W("HORIZON","Where earth meets sky","nature"),W("CHIMERA","Hybrid mythological creature","words"),W("COMPASS","Direction navigation instrument","tech"),W("ENTROPY","Measure of system disorder","science"),W("FICTION","Imagined narrative literature","words"),W("GRAVITY","Mass-attracting force","science"),W("HARMONY","Pleasing element combination","music"),W("IMPULSE","Sudden urge or force","science"),W("JASMINE","Fragrant white flower","nature"),W("LANTERN","Portable enclosed light","objects"),W("MAESTRO","Master musician conductor","music"),W("MINERAL","Inorganic natural solid","science"),W("NEUTRON","Uncharged atomic particle","science"),W("ORIGAMI","Japanese paper folding art","words"),W("PANTHER","Large powerful wild cat","animals"),W("PARADOX","Self-contradictory statement","words"),W("QUANTUM","Smallest discrete energy unit","science"),W("SILENCE","Complete absence of sound","words"),W("SILICON","Semiconductor chip element","tech"),W("SPARTAN","Rigorously self-disciplined","words"),W("TEMPEST","Violent windstorm","nature"),W("BALANCE","Equal weight distribution","science"),W("CASCADE","Waterfall or succession","nature"),W("CERAMIC","Clay-fired hard material","science"),W("CHAPTER","Book section","words"),W("CHIMNEY","Smoke-venting structure","objects"),W("CIRCUIT","Complete electrical loop","tech"),W("CLUSTER","Closely gathered group","science"),W("COMPLEX","Many interconnected parts","science"),W("CONTOUR","Shape outline","science"),W("CURRENT","Water or electric flow","science"),W("CYPRESS","Tall conical evergreen","nature"),W("DECIMAL","Base-ten system","science"),W("DIAMOND","Hardest natural gemstone","nature"),W("DIGITAL","Discrete numerical values","tech"),W("DUNGEON","Dark underground prison","words"),W("ELEMENT","Fundamental substance","science"),W("EMERALD","Brilliant green gem","nature"),W("FANTASY","Imaginative fiction","words"),W("FORMULA","Mathematical expression","science"),W("FURNACE","Intense heat structure","objects"),W("GATEWAY","Entrance or access means","words"),W("INSIGHT","Deep understanding","words"),W("JAVELIN","Light throwing spear","words"),W("KINETIC","Relating to motion energy","science"),W("KINGDOM","Monarch-ruled territory","words"),W("LATTICE","Crisscross framework","science"),W("LIBERTY","State of freedom","words"),W("MAMMOTH","Enormous extinct elephant","animals"),W("MASTERY","Complete subject command","words"),W("NATURAL","Existing in nature","nature"),W("NUCLEUS","Atom or cell core","science"),W("OCTAGON","Eight-sided polygon","science"),W("ORBITAL","Electron path around nucleus","science"),W("PILGRIM","Religious journey traveler","words"),W("PIONEER","First to explore","words"),W("POLYGON","Multi-sided shape","science"),W("PROVERB","Short wise saying","words"),W("PYRAMID","Ancient triangular monument","words"),W("REACTOR","Nuclear reaction device","science"),W("SCHOLAR","Learned academic","words"),W("SERPENT","Large snake","animals"),W("SHELTER","Protective structure","objects"),W("SHUTTLE","Back-and-forth vehicle","space"),W("SOLVENT","Dissolving liquid","science"),W("STAMINA","Sustained endurance","words"),W("SURPLUS","Excess beyond need","words"),W("TACTICS","Planned strategic actions","words"),W("TERRAIN","Physical land features","nature"),W("TEXTURE","Surface quality","words"),W("TRIUMPH","Great victory","words"),W("TURBINE","Fluid-driven engine","tech"),W("UNICORN","Mythical horned horse","words"),W("VENTURE","Risky undertaking","words"),W("WARRIOR","Experienced fighter","words"),W("WEATHER","Atmospheric conditions","nature"),
  ],
};

// ══════════════════════════════════════════════════════════
// SETUP
// ══════════════════════════════════════════════════════════
const ALL_COUNT = Object.values(DB).reduce((s, a) => s + a.length, 0);

// Initialize dictionaries in IIFE to avoid TDZ issues during bundling
const { DEFS, CATS, ALL_WORDS } = (() => {
  const defs = {};
  const cats = {};
  Object.values(DB).flat().forEach(e => { defs[e.w] = e.d; cats[e.w] = e.cat; });
  const allWords = new Set(Object.keys(defs));
  return { DEFS: defs, CATS: cats, ALL_WORDS: allWords };
})();

// Extended validation dictionary — common English words for bonus detection (no definitions needed)
const _BW = "ACE|ACT|ADD|AGE|AGO|AID|AIM|AIR|ALL|AND|ANY|ARE|ARK|ART|ASK|ATE|AWE|BAD|BAN|BAR|BIG|BIT|BOW|BOY|BUS|BUT|BUY|CAB|CAM|CAP|CAR|COP|COT|CRY|CUB|CUT|DAB|DAD|DAM|DAY|DID|DIG|DIM|DIP|DOC|DOT|DRY|DUB|DUD|DUE|DUG|DUO|EAT|END|ERA|EVE|FAD|FAR|FAT|FAX|FED|FEE|FEW|FIT|FIX|FOR|FRY|FUN|GAB|GAG|GAL|GAS|GET|GIG|GIN|GOB|GOD|GOT|GUN|GUT|GUY|GYM|HAD|HAS|HER|HEW|HID|HIM|HIS|HIT|HOB|HOD|HOP|HOT|HOW|HUB|HUG|HUM|HUT|IRE|IRK|ITS|JAB|JAG|JIG|JOB|JOG|JOT|JOY|JUG|JUT|KEG|KEN|KID|KIN|LAB|LAD|LAG|LAP|LAW|LAX|LAY|LED|LET|LIT|LOB|LOT|LOW|LUG|MAD|MAN|MAR|MAT|MAW|MAY|MEN|MET|MIX|MOB|MOM|MOP|MOW|NAB|NAG|NAP|NEW|NIL|NIT|NOD|NOR|NOT|NOW|OAR|ODD|ODE|OFF|OFT|OLD|ONE|OPT|OUR|OUT|OWE|OWN|PAD|PAL|PAR|PAT|PAW|PAY|PEG|PEP|PER|PET|PEW|PLY|POD|POP|PRY|PUB|PUG|PUN|PUT|RAG|RAN|RAP|RAW|RAY|RED|REF|RIG|RIM|RIP|ROB|ROD|ROT|ROW|RUB|RUN|RUT|SAD|SAG|SAT|SAW|SAY|SET|SEW|SHE|SHY|SIN|SIP|SIS|SIT|SIX|SKI|SLY|SOB|SOD|SON|SOT|SOW|SOY|SPA|SPY|STY|SUB|SUM|SUP|TAB|TAD|TAP|TAR|TAT|TAX|THE|TIE|TIP|TON|TOO|TOW|TOY|TRY|TUB|TUG|TWO|URN|USE|VAT|VET|VEX|VIA|VIE|VOW|WAD|WAR|WAS|WAY|WEB|WED|WET|WHO|WHY|WIG|WIN|WIT|WOE|WOK|WON|WOO|WOW|YAM|YAP|YAW|YEA|YES|YET|YEW|YOU|ZAP|ZIP|ZIT|ZOO|ABLE|ACHE|ACID|ACRE|AGED|AIDE|ALLY|ALSO|ARCH|AREA|ARMY|ATOM|AUTO|AVID|AWAY|AXLE|BACK|BAIT|BAKE|BALD|BALE|BALL|BAND|BANE|BANG|BANK|BARE|BARK|BARN|BASE|BATH|BEAD|BEAK|BEAM|BEAN|BEAR|BEAT|BEEF|BEEN|BEER|BELL|BELT|BEND|BENT|BEST|BIAS|BILE|BILL|BIND|BIRD|BITE|BLEW|BLOW|BLUE|BLUR|BOAT|BODY|BOLD|BOLT|BOMB|BOND|BONE|BOOK|BOOM|BOOT|BORE|BORN|BOSS|BOTH|BOUT|BOWL|BRED|BREW|BULK|BULL|BUMP|BURN|BURY|BUSH|BUST|BUSY|BUZZ|CAFE|CAGE|CAKE|CALF|CALL|CALM|CAME|CAMP|CAPE|CARD|CARE|CART|CASE|CASH|CAST|CAVE|CELL|CHAT|CHEF|CHIN|CHIP|CHOP|CITY|CLAD|CLAM|CLAN|CLAP|CLAW|CLAY|CLIP|CLOG|CLUB|CLUE|COAL|COAT|CODE|COIL|COIN|COLD|COLT|COMB|COME|CONE|COOK|COOL|COPE|COPY|CORD|CORE|CORK|CORN|COST|COZY|CRAB|CREW|CROP|CROW|CUBE|CULT|CURB|CURE|CURL|CUTE|DALE|DAME|DAMP|DARE|DARK|DARN|DART|DASH|DATA|DATE|DAWN|DEAD|DEAF|DEAL|DEAR|DEBT|DECK|DEED|DEEM|DEEP|DEER|DENT|DENY|DESK|DIAL|DICE|DIET|DIME|DINE|DIRE|DIRT|DISC|DISH|DOCK|DOES|DOME|DONE|DOOM|DOOR|DOSE|DOVE|DOWN|DOZE|DRAB|DRAG|DRAW|DREW|DRIP|DROP|DRUM|DUAL|DUCK|DUEL|DUET|DUKE|DULL|DUMB|DUMP|DUNE|DUNK|DUSK|DUST|DUTY|EACH|EASE|EAST|EASY|EDGE|EDIT|ELSE|EMIT|ENVY|EPIC|EVEN|EVER|EVIL|EXAM|FACE|FACT|FADE|FAIL|FAIR|FAKE|FALL|FAME|FANG|FARE|FARM|FAST|FATE|FAWN|FEAR|FEAT|FEED|FEEL|FELL|FELT|FERN|FILE|FILL|FILM|FIND|FINE|FIRE|FIRM|FISH|FIST|FLAG|FLAP|FLAT|FLAW|FLEA|FLED|FLEW|FLEX|FLIP|FLIT|FLOG|FLOW|FOAL|FOAM|FOIL|FOLD|FOLK|FOND|FONT|FOOD|FOOL|FOOT|FORD|FORE|FORK|FORM|FORT|FOUL|FOUR|FOWL|FREE|FROM|FROG|FUEL|FULL|FUME|FUND|FURY|FUSE|FUSS|GAIT|GALE|GALL|GAME|GANG|GAPE|GARB|GATE|GAVE|GAZE|GEAR|GENE|GIFT|GILD|GILT|GIRL|GIST|GIVE|GLAD|GLEN|GLIB|GLOB|GLOW|GLUE|GLUM|GLUT|GNAT|GNAW|GOAD|GOAL|GOAT|GOES|GOLD|GOLF|GONE|GOOD|GORE|GORY|GOWN|GRAB|GRAM|GRAY|GREW|GREY|GRID|GRIM|GRIN|GRIP|GRIT|GROW|GULF|GULL|GUST|HACK|HAIL|HAIR|HALE|HALF|HALL|HALT|HAND|HANG|HARE|HARM|HARP|HAZE|HAZY|HEAD|HEAL|HEAP|HEAR|HEAT|HEED|HEEL|HEIR|HELD|HELP|HERB|HERD|HERE|HERO|HIDE|HIGH|HIKE|HILL|HILT|HIND|HINT|HIRE|HISS|HIVE|HOAX|HOLD|HOLE|HOME|HONE|HOOD|HOOK|HOOP|HOPE|HORN|HOSE|HOST|HOUR|HOWL|HUGE|HULL|HUMP|HUNG|HUNT|HURL|HURT|HUSH|HYMN|ICON|IDEA|IDLE|INCH|INTO|IRON|ISLE|ITCH|ITEM|JACK|JADE|JAIL|JAZZ|JEAN|JEER|JERK|JEST|JILT|JIVE|JOIN|JOKE|JOLT|JUDO|JUMP|JURY|JUST|KEEN|KEEP|KELP|KEPT|KICK|KILL|KILT|KIND|KING|KINK|KISS|KITE|KNEE|KNEW|KNIT|KNOB|KNOT|KNOW|LACE|LACK|LACY|LAID|LAIR|LAKE|LAMB|LAME|LAMP|LAND|LANE|LARD|LARK|LASH|LASS|LAST|LATE|LAWN|LEAD|LEAF|LEAK|LEAN|LEAP|LEFT|LEND|LENS|LESS|LIAR|LICE|LICK|LIED|LIEU|LIFE|LIFT|LIKE|LILY|LIMB|LIME|LIMP|LINE|LINK|LINT|LION|LIST|LIVE|LOAD|LOAF|LOAM|LOAN|LOBE|LOCK|LOFT|LONE|LONG|LOOK|LOOM|LOOP|LOOT|LORD|LORE|LOSE|LOSS|LOST|LOUD|LOVE|LUCK|LULL|LUMP|LUNG|LURE|LURK|LUSH|LUST|MACE|MADE|MAID|MAIL|MAIN|MAKE|MALE|MALL|MALT|MANE|MANY|MARE|MARK|MASH|MASK|MASS|MAST|MATE|MAZE|MEAL|MEAN|MEAT|MEET|MELD|MELT|MEMO|MEND|MENU|MERE|MESH|MESS|MICE|MILD|MILE|MILK|MILL|MIME|MIND|MINE|MINT|MIRE|MISS|MIST|MITE|MITT|MOAN|MOAT|MOCK|MODE|MOLD|MOLE|MOLT|MONK|MOOD|MOON|MOOR|MORE|MOSS|MOST|MOTH|MOVE|MUCH|MUCK|MULE|MULL|MUSE|MUSH|MUST|MUTE|MYTH|NAIL|NAME|NAPE|NAVE|NAVY|NEAR|NEAT|NECK|NEED|NEST|NEWS|NEXT|NICE|NICK|NINE|NODE|NONE|NOON|NORM|NOSE|NOTE|NOUN|NUDE|NULL|NUMB|OATH|OBEY|ODDS|ODOR|ONCE|ONLY|ONTO|OOZE|OPAL|OPEN|ORAL|ORCA|OVEN|OVER|PACE|PACK|PACT|PAGE|PAID|PAIL|PAIN|PAIR|PALE|PALM|PANE|PANG|PANT|PARE|PARK|PART|PASS|PAST|PATH|PAVE|PEAK|PEAL|PEAR|PEAT|PECK|PEEL|PEER|PELT|PERK|PEST|PICK|PIER|PIKE|PILE|PINE|PINK|PINT|PIPE|PLAN|PLAY|PLEA|PLOD|PLOT|PLOW|PLOY|PLUG|PLUM|PLUS|POEM|POET|POKE|POLE|POLL|POLO|POMP|POND|PONY|POOL|POOR|POPE|PORE|PORK|PORT|POSE|POST|POUR|POUT|PRAY|PREY|PROD|PROP|PROW|PUFF|PULL|PULP|PUMP|PUNK|PURE|PUSH|QUIT|QUIZ|RACE|RACK|RAFT|RAGE|RAID|RAIL|RAIN|RAKE|RAMP|RANG|RANK|RANT|RASH|RATE|RAVE|READ|REAL|REAP|REAR|REED|REEF|REEL|REIN|RELY|RENT|REST|RICE|RICH|RIDE|RIFT|RIND|RING|RINK|RIOT|RISE|RISK|RITE|ROAD|ROAM|ROAR|ROBE|ROCK|RODE|ROLE|ROLL|ROOF|ROOM|ROOT|ROPE|ROSE|ROSY|ROVE|RUDE|RUIN|RULE|RUMP|RUNG|RUSE|RUSH|RUST|SAFE|SAGA|SAGE|SAID|SAIL|SAKE|SALE|SALT|SAME|SAND|SANE|SANG|SANK|SAVE|SCAB|SCAM|SCAN|SCAR|SEAL|SEAM|SEAR|SEAT|SECT|SEED|SEEK|SEEM|SEEN|SEEP|SELF|SELL|SEND|SENT|SHAM|SHED|SHIN|SHIP|SHOE|SHOP|SHOT|SHOW|SHUT|SICK|SIDE|SIFT|SIGH|SIGN|SILK|SILL|SILO|SILT|SING|SINK|SIRE|SIZE|SKID|SKIM|SKIN|SKIP|SKIT|SLAB|SLAG|SLAM|SLAP|SLAT|SLAW|SLAY|SLED|SLEW|SLID|SLIM|SLIT|SLOB|SLOP|SLOT|SLOW|SLUG|SLUM|SNAP|SNAG|SNIP|SNOB|SNOW|SNUB|SNUG|SOAK|SOAP|SOAR|SOCK|SODA|SOFA|SOFT|SOIL|SOLD|SOLE|SOLO|SOME|SONG|SOON|SOOT|SORE|SORT|SOUL|SOUP|SOUR|SPAN|SPAR|SPEC|SPED|SPIN|SPIT|SPOT|SPUD|SPUR|STAB|STAG|STAR|STAY|STEM|STEP|STEW|STIR|STOP|STOW|STUB|STUD|STUN|SUCH|SUIT|SULK|SUNG|SUNK|SURE|SURF|SWAN|SWAP|SWIM|TACK|TACT|TAIL|TAKE|TALE|TALK|TALL|TAME|TANK|TAPE|TARN|TART|TASK|TAXI|TEAK|TEAL|TEAM|TEAR|TEEN|TELL|TEND|TENT|TERM|TERN|TEST|TEXT|THAN|THAT|THAW|THEM|THEN|THEY|THIN|THIS|THUS|TICK|TIDE|TIDY|TIED|TIER|TILE|TILL|TILT|TIME|TINT|TINY|TIRE|TOAD|TOIL|TOLD|TOLL|TOMB|TONE|TOOK|TOOL|TOPS|TORE|TORN|TOSS|TOUR|TOWN|TRAP|TRAY|TREE|TREK|TRIM|TRIO|TRIP|TROD|TROT|TRUE|TUCK|TUFT|TUNA|TUNE|TURF|TURN|TUSK|TYPE|UGLY|UNDO|UNIT|UPON|URGE|USED|USER|VAIN|VALE|VANE|VARY|VASE|VAST|VEAL|VEER|VEIL|VEIN|VENT|VERB|VERY|VEST|VETO|VICE|VIEW|VILE|VINE|VOID|VOLT|VOTE|WADE|WAGE|WAIL|WAIT|WAKE|WALK|WALL|WAND|WANT|WARD|WARM|WARN|WARP|WART|WARY|WASH|WASP|WAVE|WAVY|WEAK|WEAL|WEAR|WEED|WEEK|WELL|WELT|WENT|WERE|WEST|WHAT|WHEN|WHET|WHIM|WHIP|WHOM|WICK|WIDE|WIFE|WILD|WILL|WILT|WILY|WIND|WINE|WING|WINK|WIPE|WIRE|WISE|WISH|WISP|WITH|WOKE|WOLF|WOMB|WOOD|WOOL|WORD|WORE|WORK|WORM|WORN|WOVE|WRAP|WREN|YARD|YARN|YEAR|YELL|YOGA|YOKE|YOUR|ZEAL|ZERO|ZEST|ZINC|ZONE|ZOOM|ABORT|ABOUT|ABOVE|ABUSE|ACUTE|ADAPT|ADMIT|ADOPT|ADULT|AFTER|AGAIN|AGENT|AGILE|AGREE|AISLE|ALARM|ALBUM|ALERT|ALIEN|ALIGN|ALIKE|ALIVE|ALLOW|ALLOY|ALONE|ALONG|ALTER|AMAZE|AMPLE|ANGEL|ANGER|ANGLE|ANGRY|ANKLE|ANVIL|APART|APPLE|APPLY|ARENA|ARGUE|ARISE|ARMOR|AROMA|AROSE|ARRAY|ASSET|ATLAS|ATTIC|AUDIO|AUDIT|AVERT|AVOID|AWAIT|AWAKE|AWARD|AWARE|AWFUL|BADGE|BADLY|BAKER|BARON|BASIC|BASIN|BASIS|BATCH|BEACH|BEARD|BEAST|BEGAN|BEGIN|BEING|BENCH|BERRY|BIBLE|BLADE|BLAME|BLAND|BLANK|BLAST|BLAZE|BLEAK|BLEED|BLEND|BLESS|BLIND|BLINK|BLISS|BLOCK|BLOOD|BLOOM|BLOWN|BLUFF|BLUNT|BLURT|BLUSH|BOARD|BOAST|BONUS|BOOTH|BOUND|BRACE|BRAID|BRAIN|BRAKE|BRAND|BRASS|BRAVE|BREAD|BREAK|BREED|BRICK|BRIDE|BRIEF|BRING|BRINK|BRISK|BROAD|BROKE|BROOK|BROOD|BROOM|BROTH|BROWN|BRUSH|BRUTE|BUILD|BUILT|BULGE|BUNCH|BURST|BUYER|CABIN|CABLE|CAMEL|CANDY|CARGO|CARRY|CARVE|CATCH|CAUSE|CEASE|CHAIN|CHAIR|CHALK|CHAMP|CHAOS|CHARM|CHART|CHASE|CHEAP|CHEAT|CHECK|CHEEK|CHEER|CHESS|CHEST|CHIEF|CHILD|CHILL|CHINA|CHORD|CHORE|CHUNK|CIVIC|CIVIL|CLAIM|CLAMP|CLASH|CLASP|CLASS|CLEAN|CLEAR|CLERK|CLIFF|CLIMB|CLING|CLOAK|CLOCK|CLONE|CLOSE|CLOTH|CLOUD|CLOWN|COACH|COAST|COMET|CORAL|COUNT|COURT|COVER|CRACK|CRAFT|CRANE|CRASH|CRATE|CRAWL|CRAZY|CREAM|CREEK|CREST|CRIME|CRISP|CROSS|CROWD|CROWN|CRUDE|CRUEL|CRUSH|CRUST|CURVE|CYCLE|DAILY|DAIRY|DANCE|DEATH|DEBUT|DECAY|DECOR|DECOY|DELAY|DELTA|DEMON|DENSE|DEPTH|DERBY|DEVIL|DIARY|DIGIT|DIRTY|DODGE|DONOR|DOUBT|DOUGH|DRAFT|DRAIN|DRAKE|DRAMA|DRANK|DRAPE|DRAWN|DREAD|DREAM|DRESS|DRIED|DRIFT|DRILL|DRINK|DRIVE|DRONE|DROOL|DROVE|DROWN|DRUNK|DRYER|DRYLY|DWARF|DWELL|DYING|EAGER|EAGLE|EARLY|EARTH|EASEL|EATEN|EIGHT|ELBOW|ELDER|ELECT|ELITE|ELUDE|EMBER|EMPTY|ENEMY|ENJOY|ENTER|ENTRY|EQUAL|EQUIP|ERODE|ERROR|ESSAY|EVADE|EVENT|EVERY|EXACT|EXILE|EXIST|EXTRA|FABLE|FACET|FAINT|FAIRY|FAITH|FAULT|FEAST|FENCE|FERRY|FETCH|FEVER|FIBER|FIELD|FIEND|FIERY|FIFTH|FIFTY|FIGHT|FINAL|FIRST|FLAME|FLANK|FLARE|FLASH|FLASK|FLEET|FLESH|FLOAT|FLOCK|FLOOD|FLOOR|FLORA|FLOUR|FLOWN|FLUID|FLUKE|FLUNG|FLUSH|FLUTE|FOCAL|FOCUS|FOGGY|FOLLY|FORCE|FORGE|FORTH|FORTY|FORUM|FOUND|FRAME|FRANK|FRAUD|FRESH|FRONT|FROST|FROZE|FRUIT|FUNGI|FUZZY|GAUGE|GAUNT|GHOST|GIANT|GIVEN|GLAND|GLARE|GLASS|GLEAM|GLIDE|GLOBE|GLOOM|GLORY|GLOSS|GLOVE|GOOSE|GORGE|GRACE|GRADE|GRAIN|GRAND|GRANT|GRAPE|GRASP|GRASS|GRAVE|GRAVY|GRAZE|GREAT|GREED|GREEN|GREET|GRIEF|GRILL|GRIND|GROAN|GROOM|GROSS|GROUP|GROVE|GROWL|GROWN|GUARD|GUESS|GUEST|GUIDE|GUILD|GUILT|GUISE|HABIT|HARSH|HASTE|HASTY|HATCH|HAUNT|HAVEN|HEART|HEAVY|HEDGE|HEIST|HELLO|HINGE|HOIST|HONEY|HONOR|HORSE|HOTEL|HOUND|HOUSE|HOVER|HUMAN|HUMID|HUMOR|HURRY|HYENA|IMAGE|IMPLY|INDEX|INERT|INFER|INNER|INPUT|IRONY|IVORY|JEWEL|JOINT|JOKER|JOLLY|JUICE|JUICY|KNACK|KNEAD|KNEEL|KNIFE|KNOCK|LABEL|LABOR|LANCE|LARGE|LASER|LATCH|LATER|LAUGH|LAYER|LEARN|LEASE|LEAST|LEAVE|LEDGE|LEGAL|LEMON|LEVEL|LEVER|LIGHT|LILAC|LIMIT|LINEN|LINER|LLAMA|LOBBY|LOCAL|LODGE|LOGIC|LOOSE|LOVER|LOWER|LOYAL|LUCID|LUNAR|LUNCH|LUNGE|LYING|LYRIC|MAGIC|MAJOR|MANOR|MAPLE|MARCH|MARSH|MATCH|MAYOR|MEDAL|MEDIA|MERCY|MERGE|MERIT|MERRY|METAL|METER|MIGHT|MIMIC|MINER|MINOR|MINUS|MIRTH|MOIST|MONEY|MONTH|MOOSE|MORAL|MOTEL|MOTOR|MOTTO|MOUND|MOUNT|MOURN|MOUSE|MOUTH|MUDDY|MURAL|MUSIC|NAVAL|NERVE|NEVER|NEWLY|NIGHT|NOBLE|NOISE|NOTCH|NOVEL|NUDGE|NURSE|NYLON|OCEAN|OFFER|OFTEN|OLIVE|ONSET|OPERA|ORDER|OTHER|OUTER|OWNER|OXIDE|OZONE|PAINT|PANEL|PANIC|PAPER|PASTE|PATCH|PAUSE|PEACE|PEACH|PEARL|PEDAL|PENNY|PERCH|PERIL|PHASE|PHONE|PHOTO|PIANO|PIECE|PILOT|PINCH|PITCH|PIXEL|PIZZA|PLACE|PLAID|PLAIN|PLANE|PLANK|PLANT|PLATE|PLAZA|PLEAD|PLEAT|PLUCK|PLUMB|PLUMP|PLUSH|POACH|POINT|POLAR|POPPY|PORCH|POUCH|POUND|POWER|PRANK|PRESS|PRICE|PRIDE|PRIME|PRINT|PRIOR|PRISM|PRIZE|PROBE|PRONE|PROOF|PROSE|PROUD|PROVE|PROWL|PRUNE|PULSE|PUNCH|PUPIL|PURSE|QUAIL|QUAKE|QUEEN|QUERY|QUEST|QUEUE|QUICK|QUIET|QUILT|QUIRK|QUOTA|QUOTE|RADAR|RADIO|RALLY|RANCH|RANGE|RAPID|RAVEN|REACH|REALM|REBEL|REIGN|RELAX|RELAY|RIDER|RIDGE|RIFLE|RIGHT|RIGID|RINSE|RIVAL|RIVER|ROAST|ROBIN|ROBOT|ROCKY|ROGUE|ROOST|ROUGH|ROUND|ROUTE|ROYAL|RUGBY|RULER|RUMOR|RURAL|SADLY|SAINT|SALAD|SALON|SANDY|SAUNA|SCALE|SCARE|SCARY|SCENE|SCENT|SCOPE|SCOUT|SCRAP|SCREW|SEIZE|SENSE|SERVE|SEVEN|SHADE|SHADY|SHAFT|SHAKE|SHALL|SHAME|SHAPE|SHARE|SHARK|SHARP|SHAVE|SHAWL|SHEAR|SHEEN|SHEER|SHEET|SHELF|SHELL|SHIFT|SHINE|SHINY|SHIRT|SHOCK|SHORE|SHORT|SHOUT|SHOVE|SHRUB|SHRUG|SIEGE|SIGHT|SINCE|SIXTH|SIXTY|SKATE|SKULL|SLASH|SLATE|SLAVE|SLEEP|SLEET|SLICE|SLIDE|SLOPE|SMART|SMELL|SMILE|SMITH|SMOKE|SNACK|SNAIL|SNAKE|SNARE|SNEAK|SNORE|SOLAR|SOLID|SOLVE|SONIC|SORRY|SOUTH|SPACE|SPARE|SPARK|SPAWN|SPEAK|SPEAR|SPECK|SPEED|SPELL|SPEND|SPENT|SPICE|SPICY|SPILL|SPINE|SPOKE|SPOON|SPORT|SPRAY|SPREE|SQUAD|SQUAT|SQUID|STACK|STAFF|STAGE|STAIN|STAIR|STAKE|STALE|STALL|STAMP|STAND|STARE|START|STATE|STEAK|STEAL|STEAM|STEEL|STEEP|STEER|STERN|STICK|STIFF|STILL|STING|STINK|STOCK|STOMP|STONE|STOOD|STOOL|STORE|STORM|STORY|STOUT|STOVE|STRAP|STRAW|STRAY|STRIP|STUCK|STUDY|STUFF|STUMP|STUNG|STUNK|STUNT|STYLE|SUGAR|SUITE|SUNNY|SUPER|SURGE|SWAMP|SWARM|SWEAR|SWEAT|SWEEP|SWEET|SWELL|SWEPT|SWIFT|SWING|SWIRL|SWORD|SWORE|SWORN|SWUNG|SYRUP|TABLE|TAKEN|TASTE|TAUNT|TEACH|TEMPO|THANK|THEFT|THEME|THICK|THIEF|THIGH|THING|THINK|THIRD|THORN|THOSE|THREE|THREW|THROW|THUMB|TIGER|TIGHT|TIMER|TITLE|TOAST|TODAY|TOKEN|TOPIC|TORCH|TOTAL|TOUCH|TOUGH|TOWEL|TOWER|TOXIC|TRACE|TRACK|TRADE|TRAIL|TRAIN|TRAIT|TRASH|TREAT|TREND|TRIAL|TRIBE|TRICK|TRIED|TROOP|TROUT|TRUCK|TRULY|TRUNK|TRUST|TRUTH|TUMOR|TWICE|TWIST|ULTRA|UNDER|UNIFY|UNION|UNITE|UNITY|UNTIL|UPPER|UPSET|URBAN|USUAL|UTTER|VAGUE|VALID|VALOR|VALUE|VAPOR|VAULT|VERSE|VIDEO|VIGOR|VIRAL|VIRUS|VISIT|VISTA|VITAL|VIVID|VOCAL|VODKA|VOICE|VOTER|VOUCH|WAGER|WAGON|WASTE|WATCH|WATER|WEARY|WEAVE|WEDGE|WEIGH|WEIRD|WHALE|WHEAT|WHEEL|WHERE|WHICH|WHILE|WHITE|WHOLE|WHOSE|WIDOW|WIDTH|WITCH|WOMEN|WORLD|WORRY|WORSE|WORST|WORTH|WOULD|WOUND|WRECK|WRIST|WRITE|WRONG|WROTE|YACHT|YEARN|YIELD|YOUNG|YOUTH|ZEBRA|ABSORB|ACCESS|ACROSS|ACTION|ACTUAL|AFFORD|AGENDA|ALMOST|AMOUNT|ANCHOR|ANNUAL|ANSWER|ANYONE|APPEAL|APPEAR|ARREST|ARRIVE|ARTIST|ATTACH|ATTACK|ATTEND|AUTUMN|BANANA|BARELY|BARREL|BATTLE|BECOME|BEFORE|BEHIND|BELONG|BESIDE|BETRAY|BEYOND|BITTER|BLANCH|BORDER|BORROW|BOUNCE|BRANCH|BREATH|BRIDGE|BRIGHT|BROKEN|BRONZE|BRUTAL|BUBBLE|BUCKET|BUNDLE|BURDEN|BUTTER|BUTTON|CANDLE|CASTLE|CATTLE|CELLAR|CENTER|CHANCE|CHANGE|CHARGE|CHOICE|CHOOSE|CIRCLE|CLEVER|CLOSET|CLUTCH|COFFEE|COLONY|COMBAT|COMEDY|COMMIT|COMMON|COOKIE|CORNER|COURSE|CREATE|CREDIT|CRISIS|CUSTOM|DAMAGE|DANGER|DECADE|DECIDE|DEEPLY|DEFEAT|DEFEND|DEFINE|DEGREE|DELETE|DEMAND|DENIAL|DEPART|DEPEND|DESIGN|DESIRE|DETAIL|DETECT|DEVISE|DEVOTE|DIFFER|DINNER|DIRECT|DIVIDE|DOCTOR|DOLLAR|DOUBLE|DRIVEN|EASILY|EATING|EFFECT|EFFORT|EIGHTH|ELEVEN|EMERGE|EMPLOY|ENABLE|ENDURE|ENGINE|ENOUGH|ENSURE|ENTIRE|ESCAPE|ESTATE|EVOLVE|EXCEED|EXCEPT|EXCUSE|EXPAND|EXPECT|EXPERT|EXPOSE|EXTEND|EXTENT|FABRIC|FACTOR|FAIRLY|FAMILY|FAMOUS|FELLOW|FEMALE|FIGURE|FINGER|FINISH|FLIGHT|FOLLOW|FORMAL|FORMAT|FORMER|FOURTH|FREEZE|FRENZY|FRIEND|FRIGHT|FROZEN|FUTURE|GAMBLE|GARAGE|GATHER|GENDER|GENTLE|GIGGLE|GINGER|GLANCE|GOLDEN|GOVERN|GREASE|GROWTH|GUILTY|GUITAR|GUTTER|HAMMER|HAPPEN|HARBOR|HARDLY|HEAVEN|HEIGHT|HELMET|HIDDEN|HINDER|HOLLOW|HONEST|HORROR|HUNGER|HUNTER|HURDLE|HUSTLE|IGNORE|IMPACT|IMPOSE|INCOME|INDOOR|INFANT|INFORM|INJECT|INJURY|INSECT|INSIDE|INSIST|INTACT|INTEND|INTENT|INVENT|INVEST|INVITE|INDEED|JUMBLE|JUNIOR|JUSTLY|KIDNAP|KITTEN|KNIGHT|LADDER|LATELY|LATTER|LAWYER|LAYOUT|LEADER|LEGACY|LENGTH|LESSON|LETTER|LIKELY|LINGER|LIQUID|LISTEN|LITTER|LITTLE|LIVELY|LIVING|LOCATE|LONELY|LOOSEN|LOVELY|LUMBER|LUXURY|MAINLY|MANAGE|MANNER|MARBLE|MARGIN|MARINE|MARKET|MARVEL|MASTER|MEDIUM|MEMBER|MENTAL|MERELY|METHOD|MIDDLE|MIGHTY|MINUTE|MIRROR|MISERY|MODEST|MOMENT|MORTAL|MOSTLY|MOTION|MOTIVE|MURDER|MUSCLE|MUSEUM|MUTUAL|MUZZLE|MYSELF|NARROW|NATURE|NEARBY|NEARLY|NEEDLE|NICKEL|NOBODY|NORMAL|NOTICE|NOZZLE|NUMBER|OBTAIN|OCCUPY|OFFEND|OFFICE|ONLINE|OPTION|ORANGE|OUTFIT|OUTRUN|OXYGEN|OYSTER|PADDLE|PALACE|PARADE|PARENT|PARCEL|PARTLY|PATENT|PATROL|PATRON|PENCIL|PEOPLE|PEPPER|PERIOD|PERMIT|PERSON|PHRASE|PILLAR|PILLOW|PIRATE|PISTOL|PLANET|PLAYER|PLEASE|PLEDGE|PLENTY|POCKET|POETRY|POISON|POLICE|POLICY|POLISH|POLITE|PONDER|PORTAL|POSTER|POTATO|POTION|PRAISE|PRAYER|PREFER|PRETTY|PRISON|PROFIT|PROMPT|PROPER|PROVEN|PUBLIC|PUNISH|PUPPET|PURSUE|PUZZLE|RABBIT|RANDOM|RANSOM|RARELY|RATHER|REASON|RECALL|RECENT|RECORD|REDUCE|REFORM|REFUSE|REGARD|REGIME|REGION|REGRET|REJECT|RELATE|RELIEF|REMAIN|REMEDY|REMIND|REMOTE|REMOVE|RENTAL|REPAIR|REPEAT|REPORT|RESCUE|RESIST|RESORT|RESULT|RETAIN|RETIRE|RETURN|REVEAL|REVIEW|REVOLT|REWARD|RHYTHM|RIBBON|RIDDLE|RITUAL|ROCKET|ROLLER|ROTATE|ROTTEN|RUBBER|RUMBLE|RUNNER|RUNWAY|RUSTIC|SACRED|SAFETY|SALUTE|SAMPLE|SAVAGE|SCHOOL|SCREEN|SEASON|SECRET|SECURE|SELDOM|SENIOR|SERIES|SETTLE|SEVERE|SHADOW|SHELVE|SHIELD|SHOWER|SHRINK|SILVER|SIMPLE|SIMPLY|SINGLE|SKETCH|SLEEVE|SLIGHT|SMOOTH|SNATCH|SOCCER|SOCIAL|SOFTEN|SOLELY|SOLEMN|SORROW|SOUGHT|SPHERE|SPIDER|SPIRIT|SPLASH|SPONGE|SPREAD|SPRING|SQUARE|STABLE|STATUS|STEADY|STOLEN|STRAIN|STRAND|STREAK|STREET|STRESS|STRIDE|STRIKE|STRIPE|STRIVE|STROKE|STRONG|STRUCK|STUDIO|SUBTLE|SUDDEN|SUFFER|SUMMER|SUNDAY|SUPPLY|SURELY|SURVEY|SYMBOL|SYSTEM|TABLET|TACKLE|TALENT|TEMPLE|TENDER|TERROR|THROAT|THRONE|THROWN|TICKET|TISSUE|TONGUE|TOWARD|TRAVEL|TREATY|TRIBAL|TRIPLE|TROPHY|TUNNEL|TWELVE|UNFAIR|UNFOLD|UNIQUE|UNLESS|UNLIKE|UNLOCK|UNVEIL|URGENT|USEFUL|VANISH|VENDOR|VERBAL|VERIFY|VESSEL|VICTIM|VIEWER|VIOLET|VIRTUE|VISION|VISUAL|VOLUME|WAITER|WANDER|WARMTH|WEALTH|WEAPON|WEEKLY|WEIGHT|WINDOW|WINNER|WINTER|WISDOM|WITHIN|WONDER|WOODEN|WORKER|WORTHY|WREATH|WRITER|YELLOW|ZIGZAG|ABANDON|ABILITY|ABSENCE|ACHIEVE|ACQUIRE|ADDRESS|ADVANCE|ANCIENT|ANOTHER|ANXIETY|APPLIED|AWKWARD|BARGAIN|BATTERY|BENEATH|BENEFIT|BETWEEN|BILLION|BLANKET|BLOSSOM|BUILDER|CABINET|CAPABLE|CAPTAIN|CAPTURE|CAREFUL|CAUTION|CENTURY|CERTAIN|CHAMBER|CHANNEL|CHARTER|CITIZEN|CLASSIC|CLIMATE|COASTAL|COMFORT|COMMAND|COMMENT|COMPANY|COMPARE|COMPETE|CONCERN|CONDUCT|CONFIRM|CONFUSE|CONNECT|CONSIST|CONTACT|CONTAIN|CONTEST|CONTEXT|CONTROL|CONVERT|COOKING|CORRECT|COSTUME|COUNCIL|COUNTER|COUNTRY|COURAGE|CREATOR|CRUCIAL|CRYSTAL|CULTURE|CURRENT|CUSHION|DECLINE|DEFAULT|DEFENSE|DELIVER|DENSITY|DEPOSIT|DESPITE|DESTINY|DESTROY|DEVELOP|DEVOTED|DISCUSS|DISEASE|DISPLAY|DISTANT|DISTURB|DIVERSE|DOLPHIN|DOORWAY|DRAWING|DRIVING|DROUGHT|EASTERN|ECONOMY|EDITION|EDUCATE|ELDERLY|ENDLESS|ENFORCE|ENHANCE|EXTRACT|FACTORY|FAILURE|FASHION|FEATURE|FICTION|FINANCE|FITNESS|FOREIGN|FORMULA|FORTUNE|FORWARD|FOUNDER|FREEDOM|FURIOUS|GATEWAY|GENERAL|GENUINE|GESTURE|GLIMPSE|GODDESS|GRADUAL|GRAMMAR|GRANITE|GRAPHIC|GROCERY|HALFWAY|HAPPILY|HARVEST|HEADING|HEALTHY|HEAVILY|HELPFUL|HIGHWAY|HISTORY|HOLIDAY|HOSTILE|HOUSING|HOWEVER|HUNDRED|HUSBAND|IMAGINE|IMMENSE|IMPROVE|INCLUDE|INITIAL|INQUIRY|INSPECT|INSTALL|INSTEAD|INTERIM|INVOLVE|JOURNAL|JOURNEY|JUSTICE|JUSTIFY|KITCHEN|LACKING|LANDING|LEADING|LEATHER|LEISURE|LIBERAL|LICENSE|LIMITED|LITERAL|LOCATED|LOGICAL|LOYALTY|LUGGAGE|MACHINE|MANKIND|MASSAGE|MASSIVE|MEDICAL|MEETING|MENTION|MERCURY|MIGRATE|MILLION|MINIMUM|MIRACLE|MISSION|MIXTURE|MONITOR|MONSTER|MONTHLY|MORNING|MOUNTED|MUSICAL|MYSTERY|NATURAL|NEGLECT|NEITHER|NEUTRAL|NOTABLE|NOTHING|NOURISH|NUCLEAR|NURSERY|OBVIOUS|OFFICER|OPINION|ORGANIC|OUTLOOK|OVERALL|OVERSEE|PACKAGE|PAINTER|PARKING|PARTIAL|PARTNER|PASSAGE|PASSION|PASSIVE|PATIENT|PATTERN|PAYMENT|PENALTY|PERFECT|PERHAPS|PERSIST|PHYSICS|PLASTIC|PLATEAU|PLEASED|POINTER|POLITIC|POPULAR|PORTION|POTTERY|POVERTY|PREDICT|PREPARE|PRESENT|PREVIEW|PRIMARY|PRINTER|PRIVACY|PRIVATE|PROBLEM|PROCEED|PROCESS|PRODUCE|PRODUCT|PROFILE|PROGRAM|PROJECT|PROMISE|PROMOTE|PROTECT|PROTEIN|PROTEST|PROVIDE|PURPOSE|QUALIFY|QUARTER|QUICKLY|QUIETLY|RADICAL|RAPIDLY|REALITY|REALIZE|RECEIPT|RECEIVE|RECOVER|REDUCED|REFLECT|REFUGEE|REGULAR|RELATED|RELEASE|REMAINS|REMOVAL|RENEWED|REPLACE|REQUEST|REQUIRE|RESERVE|RESOLVE|RESPECT|RESPOND|RESTORE|RETREAT|REVENUE|REVERSE|REVIVAL|ROUTINE|ROYALTY|SATISFY|SCHOLAR|SCIENCE|SECTION|SEGMENT|SERIOUS|SERVICE|SESSION|SHELTER|SHUFFLE|SIMILAR|SINCERE|SLAVERY|SLENDER|SOCIETY|SOLDIER|SOMEHOW|SPECIES|SPONSOR|STRANGE|STRETCH|STUDENT|SUBJECT|SUCCESS|SUGGEST|SUPREME|SURFACE|SURGEON|SURPLUS|SURVIVE|SUSPECT|SUSTAIN|SYMPTOM|TACTICS|TEACHER|TENSION|THERAPY|THOUGHT|THROUGH|TONIGHT|TOURISM|TOWARDS|TRAFFIC|TRAINER|TRANSIT|TROUBLE|TYPICAL|UNAWARE|UNIFORM|UTILITY|VARIETY|VARIOUS|VENTURE|VERSION|VETERAN|VICTORY|VILLAGE|VINTAGE|VIOLATE|VIOLENT|VIRTUAL|VISIBLE|WARNING|WARRANT|WEBSITE|WEDDING|WEEKEND|WELCOME|WELFARE|WESTERN|WHETHER|WHISPER|WHOEVER|WILLING|WITHOUT|WITNESS|WORKING|WORSHIP|WRITING|WRITTEN";
const BONUS_DICT = new Set(_BW.split("|"));
// Merge: any word in DB or BONUS_DICT is valid for bonus
const VALID = new Set([...ALL_WORDS, ...BONUS_DICT]);

const CAT_META = {
  animals: { icon: "🐾", label: "Animals" }, nature: { icon: "🌱", label: "Nature" },
  food: { icon: "🍔", label: "Food" }, science: { icon: "🔬", label: "Science" },
  tech: { icon: "💻", label: "Technology" }, space: { icon: "🚀", label: "Space" },
  music: { icon: "🎵", label: "Music" }, body: { icon: "🧬", label: "Body" },
  objects: { icon: "📦", label: "Objects" }, words: { icon: "📖", label: "Words" },
  misc: { icon: "✨", label: "Mixed" },
};
const catIcon = (c) => (CAT_META[c] || CAT_META.misc).icon;
const catLabel = (c) => (CAT_META[c] || CAT_META.misc).label;

const DIFFS = [
  { k: "easy", l: "Easy", gs: 7, wc: 5, dirs: ["E", "S"], tiers: ["t1"], em: "✨", desc: "7×7" },
  { k: "medium", l: "Medium", gs: 9, wc: 7, dirs: ["E", "S", "SE"], tiers: ["t1", "t2"], em: "🌿", desc: "9×9" },
  { k: "hard", l: "Hard", gs: 11, wc: 8, dirs: ["E", "S", "SE", "SW", "N", "W"], tiers: ["t2", "t3"], em: "🔥", desc: "11×11" },
  { k: "expert", l: "Expert", gs: 12, wc: 10, dirs: ["E", "S", "SE", "SW", "N", "W", "NE", "NW"], tiers: ["t3", "t4"], em: "⚡", desc: "12×12" },
  { k: "master", l: "Master", gs: 14, wc: 11, dirs: ["E", "S", "SE", "SW", "N", "W", "NE", "NW"], tiers: ["t4", "t5"], em: "💎", desc: "14×14" },
];
const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] };
const TH = [
  { n: "Cosmic", bg: "#080b20", bg2: "#0e1235", cl: "#161d4a", bd: "rgba(99,115,255,.12)", a1: "#c084fc", a2: "#67e8f9", a3: "#ff6b9d", a4: "#fbbf24", a5: "#34d399", gl: "rgba(192,132,252,.45)", o: ["#c084fc", "#ff6b9d", "#67e8f9"] },
  { n: "Emerald", bg: "#051509", bg2: "#092218", cl: "#0e2818", bd: "rgba(52,211,153,.12)", a1: "#34d399", a2: "#a3e635", a3: "#22d3ee", a4: "#fbbf24", a5: "#6ee7b7", gl: "rgba(52,211,153,.45)", o: ["#34d399", "#a3e635", "#22d3ee"] },
  { n: "Abyss", bg: "#040c1a", bg2: "#09142c", cl: "#0d1a3c", bd: "rgba(56,189,248,.12)", a1: "#38bdf8", a2: "#818cf8", a3: "#22d3ee", a4: "#67e8f9", a5: "#a78bfa", gl: "rgba(56,189,248,.45)", o: ["#38bdf8", "#818cf8", "#22d3ee"] },
  { n: "Ember", bg: "#140706", bg2: "#1e0e0c", cl: "#28130e", bd: "rgba(251,146,60,.12)", a1: "#fb923c", a2: "#f472b6", a3: "#fbbf24", a4: "#f97316", a5: "#e879f9", gl: "rgba(244,114,182,.45)", o: ["#fb923c", "#f472b6", "#fbbf24"] },
  { n: "Violet", bg: "#0a0416", bg2: "#100524", cl: "#16082e", bd: "rgba(232,121,249,.12)", a1: "#e879f9", a2: "#f472b6", a3: "#facc15", a4: "#a78bfa", a5: "#fb923c", gl: "rgba(232,121,249,.45)", o: ["#e879f9", "#facc15", "#f472b6"] },
];

const FILLER = "BCDFGHJKLMNPRSTVWXZBCDFGHJKMNPRSTVXZJQKZXVBCDFRST";
const rF = () => FILLER[Math.floor(Math.random() * FILLER.length)];
// Frequency-weighted letters for cascade fill (natural English distribution with vowels)
const FREQ_L = "EEEEEEEEEEEEETTTTTTTTTTAAAAAAAAOOOOOOOOOIIIIIIIINNNNNNNSSSSSSSHHHHHHRRRRRRDDDDDLLLLCCCUUUMMMPPPFFBBWWYYGVVKXJQZ";
const rFL = () => FREQ_L[Math.floor(Math.random() * FREQ_L.length)];
const shuf = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b };
const ck = (r, c) => r + "," + c;
const safeHex = (n) => { try { if (typeof n !== "number") return "00"; return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0") } catch { return "00" } };
const hexToRgba = (hex, alpha = 1) => {
  try {
    if (!hex || typeof hex !== "string") return `rgba(0,0,0,${alpha})`;
    const raw = hex.trim();
    if (raw.startsWith("var(")) return raw;
    let h = raw;
    if (h[0] === "#") h = h.slice(1);
    if (h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    if (h.length !== 6) return `rgba(0,0,0,${alpha})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  } catch {
    return `rgba(0,0,0,${alpha})`;
  }
};

const pick = (d, level = 1) => {
  // Progressive word length based on level and difficulty
  // Starts easier, gradually increases complexity
  const difficultyIndex = DIFFS.findIndex(diff => diff.k === d.k);
  
  // Base max length starts lower for easier difficulties
  const baseMaxLength = 3 + difficultyIndex; // Easy: 3, Medium: 4, Hard: 5, Expert: 6, Master: 7
  
  // Progressive increase based on level (slower for easier difficulties)
  const levelBonus = Math.floor((level - 1) / (3 - difficultyIndex * 0.3)); // Slower progression for easy
  
  // Max word length = base + level bonus, capped at grid size
  const maxWordLength = Math.min(baseMaxLength + levelBonus, d.gs);
  
  let p = [];
  d.tiers.forEach(t => p.push(...DB[t].map(e => e.w)));
  return shuf([...new Set(p)].filter(w => w.length <= maxWordLength)).slice(0, d.wc);
};
const dailyPick = () => {
  const d = DIFFS[2], rng = seededRNG(getDaySeed());
  let pool = []; d.tiers.forEach(t => pool.push(...DB[t].map(e => e.w)));
  return seededShuf([...new Set(pool)].filter(w => w.length <= d.gs), rng).slice(0, d.wc);
};

const gen = (d, ws) => {
  const s = d.gs, g = Array.from({ length: s }, () => Array(s).fill("")), pl = {};
  for (const w of ws) {
    let ok = false; const ds = shuf([...d.dirs]);
    for (let a = 0; a < 300 && !ok; a++) {
      const dir = ds[a % ds.length], v = DV[dir], sr = Math.floor(Math.random() * s), sc = Math.floor(Math.random() * s);
      const er = sr + v[1] * (w.length - 1), ec = sc + v[0] * (w.length - 1);
      if (er < 0 || er >= s || ec < 0 || ec >= s) continue;
      let can = true; const ps = [];
      for (let i = 0; i < w.length; i++) { const rr = sr + v[1] * i, cc = sc + v[0] * i; if (g[rr][cc] !== "" && g[rr][cc] !== w[i]) { can = false; break } ps.push({ r: rr, c: cc }) }
      if (can) { ps.forEach((p, i) => { g[p.r][p.c] = w[i] }); pl[w] = ps; ok = true }
    }
  }
  for (let r = 0; r < s; r++) for (let c = 0; c < s; c++) if (g[r][c] === "") g[r][c] = rF();
  return { g, pl, ws: Object.keys(pl) };
};

const getDominantCat = (ws) => {
  const cnt = {}; ws.forEach(w => { const c = CATS[w] || "misc"; cnt[c] = (cnt[c] || 0) + 1 });
  let max = 0, best = "misc"; Object.entries(cnt).forEach(([k, v]) => { if (v > max) { max = v; best = k } });
  return max >= 3 ? best : "misc";
};

const ACHV = [
  { id: "first", l: "🌟 First Find", d: "Find your first word", c: s => s.totalFound >= 1 },
  { id: "streak3", l: "🔥 Hot Streak", d: "3x combo", c: s => s.maxCombo >= 3 },
  { id: "streak5", l: "💥 On Fire", d: "5x combo", c: s => s.maxCombo >= 5 },
  { id: "ten", l: "🎯 Wordsmith", d: "Find 10 words total", c: s => s.totalFound >= 10 },
  { id: "fifty", l: "🏆 Lexicon Pro", d: "Find 50 words total", c: s => s.totalFound >= 50 },
  { id: "bonus5", l: "💎 Eagle Eye", d: "Find 5 bonus words", c: s => s.totalBonus >= 5 },
  { id: "lvl5", l: "🚀 Rising Star", d: "Reach level 5", c: s => s.level >= 5 },
  { id: "lvl10", l: "👑 Champion", d: "Reach level 10", c: s => s.level >= 10 },
  { id: "perfect", l: "⭐ Perfect Round", d: "Complete without hints", c: s => s.perfectRounds >= 1 },
];

// ══════════════════════════════════════════════════════════
// RESPONSIVE DESIGN TOKENS
// Four-tier breakpoint system for proper tablet/desktop/large scaling
// ══════════════════════════════════════════════════════════
const getBP = (w) => {
  if (w >= 1440) return "large";
  if (w >= 1024) return "desktop";
  if (w >= 768) return "tablet";
  return "phone";
};

const SZ = (bp) => {
  const p = bp === "phone";
  const t = bp === "tablet";
  const d = bp === "desktop";
  // l = bp === "large" (for future use)
  
  return {
    // Touch targets — 44px on phone, scale for mouse on desktop
    btnH: p ? 44 : t ? 42 : 38,
    btnPad: p ? "10px 16px" : t ? "9px 15px" : "8px 14px",
    btnFont: p ? 14 : 13,
    btnRadius: 10,
    // Badges — scale appropriately
    badgePad: p ? "5px 10px" : t ? "5px 9px" : "4px 9px",
    badgeH: p ? 30 : t ? 29 : 28,
    badgeFont: p ? 12 : 11,
    // Chips — must be readable
    chipPad: p ? "6px 10px" : t ? "6px 9px" : "5px 9px",
    chipFont: p ? 13 : 12,
    // Typography — fluid scaling
    labelFont: 11,
    metaFont: 11,
    bodyFont: p ? 14 : 14,
    defTitleFont: p ? 15 : t ? 16 : 17,
    defBodyFont: p ? 13 : 13,
    headingFont: p ? 32 : t ? 42 : d ? 52 : 56,
    // Spacing — progressive scale
    gap: p ? 3 : t ? 4 : 5,
    gridPad: p ? 4 : t ? 8 : 12,
    gridRadius: p ? 8 : t ? 12 : 14,
    cellRadius: p ? 5 : t ? 6 : 7,
    pageGutter: p ? 8 : t ? 14 : d ? 18 : 24,
    sectionGap: p ? 3 : t ? 5 : 6,
    // Theme circles
    themeSize: p ? 36 : t ? 38 : 40,
    // Sidebar — scale with viewport
    sideW: t ? 190 : d ? 220 : 260,
    // Modal — appropriate sizing per breakpoint
    modalW: p ? "92%" : t ? 400 : 440,
    modalPad: p ? 18 : t ? 22 : 26,
  };
};

// Minimum contrast colors (all ≥ .4 opacity for text)
const CLR = {
  text: "rgba(255,255,255,.82)",       // primary text on cells
  textSoft: "rgba(255,255,255,.55)",    // secondary text
  textMuted: "rgba(255,255,255,.4)",    // tertiary / labels
  textFaint: "rgba(255,255,255,.25)",   // decorative only (borders, dividers)
  textDim: "rgba(255,255,255,.15)",     // ultra-subtle decorative
};

// Many in-app browsers (WhatsApp, Facebook, Instagram, Twitter WebViews) and some mobile
// browsers (Samsung Internet) render background-clip:text gradients significantly darker.
// Filters can be ignored/tonemapped in WebView/WKWebView paths, so we boost the *actual*
// gradient stops aggressively for browsers with known color rendering issues.
const boostHex = (hex, satMul = 3.0, lightMul = 1.6) => {
  try {
    if (!hex || typeof hex !== "string") return hex;
    let h = hex.trim();
    if (h.startsWith("var(")) return hex;
    if (h[0] === "#") h = h.slice(1);
    if (h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    if (h.length !== 6) return hex;
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hh = 0, ss = 0;
    const ll = (max + min) / 2;
    const d = max - min;
    if (d !== 0) {
      ss = d / (1 - Math.abs(2 * ll - 1));
      switch (max) {
        case r: hh = ((g - b) / d) % 6; break;
        case g: hh = (b - r) / d + 2; break;
        case b: hh = (r - g) / d + 4; break;
      }
      hh *= 60;
      if (hh < 0) hh += 360;
    }
    ss = Math.max(0, Math.min(1, ss * satMul));
    const l2 = Math.max(0, Math.min(1, ll * lightMul));

    const c = (1 - Math.abs(2 * l2 - 1)) * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = l2 - c / 2;
    let rr = 0, gg = 0, bb = 0;
    if (hh < 60) { rr = c; gg = x; bb = 0; }
    else if (hh < 120) { rr = x; gg = c; bb = 0; }
    else if (hh < 180) { rr = 0; gg = c; bb = x; }
    else if (hh < 240) { rr = 0; gg = x; bb = c; }
    else if (hh < 300) { rr = x; gg = 0; bb = c; }
    else { rr = c; gg = 0; bb = x; }

    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return "#" + toHex(rr) + toHex(gg) + toHex(bb);
  } catch {
    return hex;
  }
};

// ══════════════════════════════════════════════════════════
// CSS CAPABILITY DETECTION
// ══════════════════════════════════════════════════════════
const detectCSSCapabilities = () => {
  if (typeof window === "undefined") return { gradientText: true, backdropFilter: true, complexGradients: true };
  
  try {
    const div = document.createElement("div");
    div.style.cssText = "position:absolute;left:-9999px;top:-9999px;";
    document.body.appendChild(div);
    
    // Test background-clip: text support
    div.style.backgroundClip = "text";
    div.style.webkitBackgroundClip = "text";
    const gradientText = div.style.backgroundClip === "text" || div.style.webkitBackgroundClip === "text";
    
    // Test backdrop-filter support
    div.style.backdropFilter = "blur(10px)";
    div.style.webkitBackdropFilter = "blur(10px)";
    const backdropFilter = div.style.backdropFilter === "blur(10px)" || div.style.webkitBackdropFilter === "blur(10px)";
    
    // Test complex gradient support (3+ color stops)
    div.style.background = "linear-gradient(135deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)";
    const complexGradients = div.style.background.includes("linear-gradient");
    
    document.body.removeChild(div);
    
    return { gradientText, backdropFilter, complexGradients };
  } catch {
    // Safe fallback - assume modern browser
    return { gradientText: true, backdropFilter: true, complexGradients: true };
  }
};

// ══════════════════════════════════════════════════════════
// GAME COMPONENT
// ══════════════════════════════════════════════════════════
function GameInner() {
  // ══════════════════════════════════════════════════════════
  // FEATURE FLAG: CSS Color System Migration (Phase 0)
  // ══════════════════════════════════════════════════════════
  const USE_CSS_COLORS = process.env.NEXT_PUBLIC_USE_CSS_COLORS === 'true';
  
  // ══════════════════════════════════════════════════════════
  // CSS VARIABLE HELPERS (Phase 3)
  // ══════════════════════════════════════════════════════════
  /**
   * Helper to use CSS variable in inline styles
   * @param {string} varName - CSS variable name (e.g., 'color-primary')
   * @returns {string} - 'var(--color-primary)'
   */
  const cssVar = (varName) => `var(--${varName})`;
  
  /**
   * Helper for gradients with CSS variables
   * @param {string} varName - Gradient variable name (e.g., 'gradient-primary')
   * @param {string} fallback - Solid color fallback variable
   * @returns {string} - CSS gradient or fallback
   */
  const cssGradient = (varName, fallback) => {
    if (fallback) {
      return `var(--${fallback})`; // Use fallback for background, gradient for backgroundImage
    }
    return cssVar(varName);
  };
  
  /**
   * Helper for color with alpha channel
   * Handles both CSS variables (when USE_CSS_COLORS=true) and legacy hex (when false)
   * @param {string} color - Color value (CSS var string or hex)
   * @param {number} alpha - Alpha value 0-1
   * @returns {string} - color-mix() for CSS vars, rgba() for hex
   */
  const withAlpha = (color, alpha) => {
    if (USE_CSS_COLORS) {
      // Use color-mix for better browser support than rgba(from...)
      return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
    }
    // Legacy: assume hex color, convert to rgba
    return hexToRgba(color, alpha);
  };
  
  // Color mapping moved below T and isColorLimitedBrowser initialization
  // to prevent Temporal Dead Zone (TDZ) errors during minification
  
  // Detect browsers with known color rendering issues:
  // - All WebViews (WhatsApp, Facebook, Instagram, Twitter, LinkedIn, etc.)
  // - Samsung Internet
  // - Other in-app browsers
  // Read simplified rendering flag from ThemeScript (set via CSS.supports, NO UA sniffing)
  const isColorLimitedBrowser = useMemo(() => {
    try {
      if (typeof document === "undefined") return false;
      return document.documentElement.getAttribute('data-simplified-rendering') === 'true';
    } catch {
      return false;
    }
  }, []);
  
  // Detect CSS capabilities for progressive fallbacks
  const cssCapabilities = useMemo(() => detectCSSCapabilities(), []);
  
  // Use simplified rendering if browser has limited capabilities OR is a known problematic browser
  const useSimplifiedRendering = isColorLimitedBrowser || !cssCapabilities.gradientText;
  
  // Boost colors for limited browsers, use 2-color gradients if complex gradients not supported
  const wa = useCallback((hex) => {
    if (typeof hex === "string" && hex.trim().startsWith("var(")) return hex;
    return isColorLimitedBrowser ? boostHex(hex) : hex;
  }, [isColorLimitedBrowser]);
  const gradient = useCallback((colors) => {
    if (useSimplifiedRendering) return colors[0]; // Solid color fallback
    if (!cssCapabilities.complexGradients && colors.length > 2) {
      return `linear-gradient(135deg, ${colors[0]}, ${colors[colors.length - 1]})`; // 2-color fallback
    }
    return `linear-gradient(135deg, ${colors.join(", ")})`; // Full gradient
  }, [useSimplifiedRendering, cssCapabilities.complexGradients]);

  const [menu, setMenu] = useState(true);
  const [di, setDi] = useState(0);
  const [md, setMd] = useState("classic");
  const [ti, setTi] = useState(0);
  const [grid, setGrid] = useState([]);
  const [gs, setGs] = useState(7);
  const [words, setWords] = useState([]);
  const [placed, setPlaced] = useState({});
  const [found, setFound] = useState(new Set());
  const [sel, setSel] = useState([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [level, setLevel] = useState(1);
  const [hints, setHints] = useState(0);
  const [hintCells, setHintCells] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [fPts, setFPts] = useState(null);
  const [modal, setModal] = useState(false);
  const [cellFX, setCellFX] = useState({});
  const [defn, setDefn] = useState(null);
  const [defWord, setDefWord] = useState(null);
  const [dim, setDim] = useState({ w: 400, h: 700 });
  const [fallData, setFallData] = useState({});
  const [fallPhase, setFallPhase] = useState(null);
  const [bonusWords, setBonusWords] = useState(new Set());
  const [bonusCellMap, setBonusCellMap] = useState(new Set());
  const [ptcls, setPtcls] = useState([]);
  const [ptclPhase, setPtclPhase] = useState(null);
  const [screenFlash, setScreenFlash] = useState(null);
  const [comboGlow, setComboGlow] = useState(0);
  const [roundCat, setRoundCat] = useState("misc");
  const [catAnim, setCatAnim] = useState(false);
  const [confetti, setConfetti] = useState([]);
  const [confettiOn, setConfettiOn] = useState(false);
  const [stats, setStats] = useState({ totalFound: 0, totalBonus: 0, maxCombo: 0, level: 1, perfectRounds: 0 });
  const [achvToast, setAchvToast] = useState(null);
  const [unlockedAchv, setUnlockedAchv] = useState(new Set());
  const [timed, setTimed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [xp, setXp] = useState(0);
  const [xpLevel, setXpLevel] = useState(1);
  const [xpAnim, setXpAnim] = useState(false);
  const [daily, setDaily] = useState(false);
  const [dailyDone, setDailyDone] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [bestScore, setBestScore] = useState(0);
  const [gamesPlayed, setGamesPlayed] = useState(0);

  const sRef = useRef([]);
  const iRef = useRef(false);
  const lfRef = useRef(0);
  const mcRef = useRef(0);
  const gridRef = useRef([]);
  const toastTO = useRef(null);

  const T = TH[ti];
  const diff = DIFFS[di];
  const bp = getBP(dim.w);
  const S = useMemo(() => SZ(bp), [bp]);
  const isPhone = bp === "phone";
  const isTablet = bp === "tablet";
  const isDesktop = bp === "desktop" || bp === "large"; // Desktop includes large screens
  const isTouch = isPhone || isTablet; // Tablets are touch devices
  
  // ══════════════════════════════════════════════════════════
  // COLOR MAPPING OBJECT (Phase 3) - For incremental migration
  // ══════════════════════════════════════════════════════════
  // Returns CSS vars when USE_CSS_COLORS=true, otherwise legacy colors
  // This allows gradual refactoring without breaking existing code
  // IMPORTANT: Defined AFTER T and isColorLimitedBrowser to prevent TDZ
  const C = useMemo(() => {
    if (USE_CSS_COLORS) {
      return {
        bg: cssVar('palette-bg-1'),
        bg2: cssVar('palette-bg-2'),
        cl: cssVar('palette-bg-3'),
        bd: cssVar('border-default'),
        a1: cssVar('palette-accent-1'),
        a2: cssVar('palette-accent-2'),
        a3: cssVar('palette-accent-3'),
        a4: cssVar('palette-accent-4'),
        a5: cssVar('palette-accent-5'),
        gl: cssVar('palette-glow'),
        text: cssVar('text-primary'),
        textSoft: cssVar('text-secondary'),
        textMuted: cssVar('text-tertiary'),
        textFaint: cssVar('text-disabled'),
        textDim: cssVar('text-decorative'),
      };
    } else {
      // Legacy: use boost if needed
      return {
        bg: T.bg,
        bg2: T.bg2,
        cl: T.cl,
        bd: T.bd,
        a1: isColorLimitedBrowser ? boostHex(T.a1) : T.a1,
        a2: isColorLimitedBrowser ? boostHex(T.a2) : T.a2,
        a3: isColorLimitedBrowser ? boostHex(T.a3) : T.a3,
        a4: isColorLimitedBrowser ? boostHex(T.a4) : T.a4,
        a5: isColorLimitedBrowser ? boostHex(T.a5) : T.a5,
        gl: T.gl,
        text: CLR.text,
        textSoft: CLR.textSoft,
        textMuted: CLR.textMuted,
        textFaint: CLR.textFaint,
        textDim: CLR.textDim,
      };
    }
  }, [USE_CSS_COLORS, T, isColorLimitedBrowser]);
  
  // ══════════════════════════════════════════════════════════
  // THEME SWITCHING FUNCTION (Phase 3)
  // ══════════════════════════════════════════════════════════
  const switchTheme = useCallback((newThemeIndex) => {
    setTi(newThemeIndex);
    
    if (USE_CSS_COLORS && typeof document !== 'undefined') {
      // Map theme index to theme ID
      const themeIds = ['cosmic', 'emerald', 'abyss', 'ember', 'violet'];
      const themeId = themeIds[newThemeIndex] || 'cosmic';
      
      // Set data-theme attribute for CSS
      document.documentElement.setAttribute('data-theme', themeId);
      
      // Persist to localStorage
      try {
        localStorage.setItem('lexicon-theme', themeId);
      } catch (e) {
        // Ignore storage errors
      }
    }
  }, [USE_CSS_COLORS]);

  useEffect(() => { const u = () => setDim({ w: window.innerWidth, h: window.innerHeight }); u(); window.addEventListener("resize", u); return () => window.removeEventListener("resize", u) }, []);
  useEffect(() => { gridRef.current = grid }, [grid]);
  useEffect(() => { if (!timerActive || timeLeft <= 0) return; const id = setInterval(() => setTimeLeft(t => { if (t <= 1) { setTimerActive(false); setModal(true); return 0 } return t - 1 }), 1000); return () => clearInterval(id) }, [timerActive, timeLeft]);
  useEffect(() => { if (fallPhase === "set") { const id = setTimeout(() => setFallPhase("go"), 32); return () => clearTimeout(id) } if (fallPhase === "go") { const id = setTimeout(() => { setFallPhase(null); setFallData({}) }, 700); return () => clearTimeout(id) } }, [fallPhase]);
  useEffect(() => { if (ptclPhase === "set") { const id = setTimeout(() => setPtclPhase("go"), 25); return () => clearTimeout(id) } if (ptclPhase === "go") { const id = setTimeout(() => { setPtclPhase(null); setPtcls([]) }, 1100); return () => clearTimeout(id) } }, [ptclPhase]);
  useEffect(() => { if (comboGlow > 0) { const id = setTimeout(() => setComboGlow(g => Math.max(0, g - 1)), 3000); return () => clearTimeout(id) } }, [comboGlow]);
  useEffect(() => { if (confettiOn) { const id = setTimeout(() => { setConfettiOn(false); setConfetti([]) }, 3500); return () => clearTimeout(id) } }, [confettiOn]);

  const checkAchievements = useCallback((ns) => { for (const a of ACHV) { if (!unlockedAchv.has(a.id) && a.c(ns)) { setUnlockedAchv(p => new Set(p).add(a.id)); setAchvToast(a); setTimeout(() => setAchvToast(null), 3000); break } } }, [unlockedAchv]);

  const GAP = S.gap;
  const gridPad = S.gridPad;
  const cellSz = useMemo(() => {
    const gutter = S.pageGutter * 2;
    const avW = isDesktop ? Math.min(dim.w * 0.42, 540) : dim.w - gutter;
    const avH = isDesktop ? dim.h - 80 : dim.h - 230;
    const maxFromW = Math.floor((avW - (gs - 1) * GAP - gridPad * 2) / gs);
    const maxFromH = Math.floor((avH - (gs - 1) * GAP - gridPad * 2) / gs);
    const maxCap = isDesktop ? 52 : 72;
    return Math.max(20, Math.min(maxCap, maxFromW, maxFromH));
  }, [dim, gs, GAP, gridPad, isDesktop, S.pageGutter]);
  const STEP = cellSz + GAP;
  const gridPx = gs * cellSz + (gs - 1) * GAP + gridPad * 2;
  const cellFont = cellSz >= 50 ? 22 : cellSz >= 40 ? 18 : cellSz >= 34 ? 16 : cellSz >= 28 ? 13 : 11;

  // ── GAME ACTIONS ──
  const gainXp = (pts) => {
    setXp(prev => {
      const next = prev + Math.ceil(pts / 5), needed = xpForLevel(xpLevel);
      if (next >= needed) { setXpLevel(l => l + 1); setXpAnim(true); setTimeout(() => setXpAnim(false), 1500); return next - needed }
      return next;
    });
  };

  const start = useCallback((dI, m, tI, isDaily) => {
    const d = DIFFS[isDaily ? 2 : (dI !== undefined ? dI : di)];
    const ws = isDaily ? dailyPick() : pick(d, level);
    const res = gen(d, ws);
    setGrid(res.g); setGs(d.gs); setWords(res.ws); setPlaced(res.pl);
    setFound(new Set()); setSel([]); setCombo(0); setHints(0); setHintCells(new Set());
    setToast(null); setFPts(null); setModal(false); setCellFX({}); setDefn(null); setDefWord(null);
    setFallData({}); setFallPhase(null); setMenu(false); setBonusWords(new Set()); setBonusCellMap(new Set());
    setPtcls([]); setPtclPhase(null); setScreenFlash(null); setComboGlow(0);
    setConfetti([]); setConfettiOn(false); setDaily(!!isDaily);
    const cat = getDominantCat(res.ws); setRoundCat(cat); setCatAnim(true); setTimeout(() => setCatAnim(false), 2500);
    if (m === "timed" || timed) { setTimeLeft(d.wc * 30); setTimerActive(true) } else { setTimerActive(false); setTimeLeft(0) }
    lfRef.current = 0; mcRef.current = 0; iRef.current = false; sRef.current = [];
    if (!isDaily && dI !== undefined) setDi(dI); if (m && m !== "timed") setMd(m); if (tI !== undefined) setTi(tI);
  }, [di, timed, level]);

  // ── TOUCH/MOUSE ──
  const getCell = (x, y) => { const el = document.elementFromPoint(x, y); if (el?.dataset?.r !== undefined) return { r: +el.dataset.r, c: +el.dataset.c }; return null };
  const vExt = (s, r, c) => { if (!s.length) return true; if (s.length === 1) return Math.max(Math.abs(r - s[0].r), Math.abs(c - s[0].c)) === 1; const dr = s[1].r - s[0].r, dc = s[1].c - s[0].c, la = s[s.length - 1]; return r === la.r + dr && c === la.c + dc };
  const hS = (x, y) => { if (fallPhase) return; const c = getCell(x, y); if (!c) return; iRef.current = true; sRef.current = [c]; setSel([c]); if (soundOn) SFX.select() };
  const hM = (x, y) => { if (!iRef.current || fallPhase) return; const c = getCell(x, y); if (!c) return; const s = sRef.current; if (s.some(p => p.r === c.r && p.c === c.c)) { if (s.length > 1 && s[s.length - 2].r === c.r && s[s.length - 2].c === c.c) { const n = s.slice(0, -1); sRef.current = n; setSel([...n]); if (soundOn) SFX.tick() } return } if (vExt(s, c.r, c.c)) { const n = [...s, c]; sRef.current = n; setSel([...n]); if (soundOn) SFX.tick() } };
  const hE = () => { if (!iRef.current || fallPhase) return; iRef.current = false; const s = sRef.current; const w = s.map(p => (grid[p.r] || [])[p.c] || "").join(""); const rv = [...w].reverse().join(""); let fw = null; if (placed[w] && !found.has(w)) fw = w; else if (placed[rv] && !found.has(rv)) fw = rv; if (fw) onFound(fw, fw === rv ? [...s].reverse() : s); else if (s.length >= 2) { const canBonus = (wd) => VALID.has(wd) && !bonusWords.has(wd) && (!placed[wd] || found.has(wd)); const bw = canBonus(w) ? w : (canBonus(rv) ? rv : null); if (bw) onBonus(bw, s); else if (s.length > 1) doError(s) } else if (s.length > 1) doError(s); sRef.current = []; setSel([]) };

  const showToast = (txt) => { if (toastTO.current) clearTimeout(toastTO.current); setToast(txt); toastTO.current = setTimeout(() => { setToast(null); toastTO.current = null }, 1800) };
  const doError = (s) => { const a = {}; s.forEach(p => { a[ck(p.r, p.c)] = "bad" }); setCellFX(a); setTimeout(() => setCellFX({}), 550); if (soundOn) SFX.error() };

  const spawnParticles = (pos) => {
    const p = []; pos.forEach((cell, ci) => { for (let j = 0; j < 8; j++) { const a = (Math.PI * 2 / 8) * j + (Math.random() - 0.5) * 0.7, dist = 22 + Math.random() * 45; p.push({ r: cell.r, c: cell.c, dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, size: 2 + Math.random() * 5, color: T.o[j % T.o.length], dur: 0.45 + Math.random() * 0.4, delay: ci * 0.035, rot: Math.random() * 360, circle: Math.random() > 0.35 }) } });
    setPtcls(p); setPtclPhase("set");
  };
  const spawnConfetti = () => {
    const c = []; for (let i = 0; i < 80; i++) c.push({ x: Math.random() * 100, delay: Math.random() * 1.5, dur: 2 + Math.random() * 2, size: 4 + Math.random() * 8, color: T.o[i % T.o.length], rot: Math.random() * 360, drift: (Math.random() - 0.5) * 60 });
    setConfetti(c); setConfettiOn(true);
  };

  // ── BONUS WORDS — full treatment like target words ──
  const onBonus = (word, cells) => {
    if (soundOn) SFX.bonus();
    // Maintain combo chain
    const now = Date.now(), nc = (now - lfRef.current < 5000) ? combo + 1 : 1;
    lfRef.current = now; if (nc > mcRef.current) mcRef.current = nc; setCombo(nc); setComboGlow(Math.min(nc, 8));
    const bpts = word.length * 8 * nc * (di + 1);
    setScore(s => s + bpts); setFPts(bpts); setTimeout(() => setFPts(null), 1200);
    gainXp(bpts);
    if (nc >= 3) { setScreenFlash(T.a4); setTimeout(() => setScreenFlash(null), 400) }
    const txArr = nc >= 3 ? ["💥 BONUS " + nc + "x!", "✨ BONUS COMBO!"] : ["✨ Bonus: " + word + "!", "Extra: " + word + "!", "💎 " + word + "!"];
    showToast(txArr[Math.floor(Math.random() * txArr.length)]);
    setDefWord(word); setDefn(DEFS[word] || "A valid word!");
    setBonusWords(prev => new Set(prev).add(word));
    // Mark cells as bonus-found
    setBonusCellMap(prev => { const n = new Set(prev); cells.forEach(p => n.add(ck(p.r, p.c))); return n });
    // Wave animation + particles (same as target words)
    const waveAnims = {}; cells.forEach((p, i) => { waveAnims[ck(p.r, p.c)] = "wave-" + i }); setCellFX(waveAnims);
    const waveEnd = cells.length * 70 + 350;
    setTimeout(() => spawnParticles(cells), 150);
    // Cascade mode: pop and drop for bonus words too
    if (md === "cascade") {
      setTimeout(() => doCascadeCells(cells, word), waveEnd);
    } else {
      setTimeout(() => { const ca = {}; cells.forEach(p => { ca[ck(p.r, p.c)] = "correct" }); setCellFX(ca); setTimeout(() => setCellFX({}), 900) }, waveEnd);
    }
    const ns = { ...stats, totalBonus: stats.totalBonus + 1, maxCombo: Math.max(stats.maxCombo, nc) }; setStats(ns); checkAchievements(ns);
  };

  const onFound = (word, selCells) => {
    const now = Date.now(), nc = (now - lfRef.current < 5000) ? combo + 1 : 1;
    lfRef.current = now; if (nc > mcRef.current) mcRef.current = nc; setCombo(nc); setComboGlow(Math.min(nc, 8));
    if (soundOn) SFX.found(found.size + 1);
    const pts = word.length * 10 * nc * (di + 1); setScore(s => s + pts); setFPts(pts); setTimeout(() => setFPts(null), 1200);
    gainXp(pts);
    const txArr = nc >= 5 ? ["💥 LEGENDARY " + nc + "x!", "🌊 UNSTOPPABLE!", "⚡ GODLIKE " + nc + "x!"] : nc >= 3 ? ["🔥 " + nc + "x COMBO!", "BLAZING " + nc + "x!", "💫 ON FIRE!"] : ["Nice!", "Great!", "Awesome!", "Stellar!", "Brilliant!", "Sharp!", "Superb!"];
    showToast(txArr[Math.floor(Math.random() * txArr.length)]);
    if (nc >= 3) { setScreenFlash(T.a1); setTimeout(() => setScreenFlash(null), 400) }
    setDefWord(word); setDefn(DEFS[word] || "A great word!");
    // Use actual swiped cells for animation, fall back to placed position
    const pos = selCells || placed[word] || [];
    const waveAnims = {}; pos.forEach((p, i) => { waveAnims[ck(p.r, p.c)] = "wave-" + i }); setCellFX(waveAnims);
    const waveEnd = pos.length * 70 + 350;
    setTimeout(() => spawnParticles(pos), 150);
    const nf = new Set(found); nf.add(word); setFound(nf);
    const ns = { ...stats, totalFound: stats.totalFound + 1, maxCombo: Math.max(stats.maxCombo, nc), level };
    setStats(ns); checkAchievements(ns);
    if (md === "cascade") setTimeout(() => doCascadeCells(pos, word), waveEnd);
    else setTimeout(() => { const ca = {}; pos.forEach(p => { ca[ck(p.r, p.c)] = "correct" }); setCellFX(ca); setTimeout(() => setCellFX({}), 900) }, waveEnd);
    if (nf.size === words.length) {
      const fs = { ...ns, perfectRounds: hints === 0 ? ns.perfectRounds + 1 : ns.perfectRounds }; setStats(fs); checkAchievements(fs);
      setBestScore(prev => Math.max(prev, score + pts)); setGamesPlayed(g => g + 1);
      if (daily) setDailyDone(true);
      setTimeout(() => { spawnConfetti(); setModal(true); setTimerActive(false); if (soundOn) SFX.complete() }, waveEnd + 600);
    }
  };

  // Unified cascade for both target and bonus words — 4-layer system
  const doCascadeCells = (pos, justFoundWord = null) => {
    if (!pos || !pos.length) return;
    if (soundOn) SFX.cascade();
    // Clear bonus highlights for cells about to be removed
    setBonusCellMap(prev => { const n = new Set(prev); pos.forEach(p => n.delete(ck(p.r, p.c))); return n });
    const pa = {}; pos.forEach((p, i) => { pa[ck(p.r, p.c)] = "pop-" + i }); setCellFX(pa);
    setTimeout(() => {
      setCellFX({});
      const ng = gridRef.current.map(r => [...r]);
      const cols = [...new Set(pos.map(p => p.c))];
      const rbc = {}; cols.forEach(col => { rbc[col] = new Set(pos.filter(p => p.c === col).map(p => p.r)) });
      const fd = {};
      const newCells = new Set(); // positions needing new letters

      // Phase 1: Shift survivors down, mark new cells as empty
      cols.forEach(col => {
        const removed = rbc[col], nn = removed.size, survivors = [];
        for (let r = gs - 1; r >= 0; r--) if (!removed.has(r)) survivors.push({ letter: ng[r][col], origRow: r });
        survivors.reverse();
        for (let r = 0; r < gs; r++) {
          if (r < nn) {
            // New cell slot — leave empty for smart fill
            ng[r][col] = "";
            newCells.add(ck(r, col));
            fd[ck(r, col)] = { offset: -(nn - r + 1) * STEP - 20, isNew: true, delay: r * 30 };
          } else {
            const si = r - nn;
            ng[r][col] = survivors[si].letter;
            const o = survivors[si].origRow;
            if (o !== r) fd[ck(r, col)] = { offset: -(r - o) * STEP, isNew: false, delay: 0 };
          }
        }
      });

      // Phase 2 (Layer 1): Smart seeding — try to preserve unfound words
      const d = DIFFS[di];
      const unfound = words.filter(w => !found.has(w));
      const seeded = new Map(); // ck -> letter we committed

      for (const w of unfound) {
        // Try all placements; prefer ones needing fewest new cells
        let bestPath = null, bestNew = Infinity;
        outer: for (let r = 0; r < gs; r++) for (let c = 0; c < gs; c++) for (const dir of d.dirs) {
          const v = DV[dir], er = r + v[1] * (w.length - 1), ec = c + v[0] * (w.length - 1);
          if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
          let valid = true, neededNew = 0;
          const ps = [];
          for (let i = 0; i < w.length; i++) {
            const pr = r + v[1] * i, pc = c + v[0] * i, k = ck(pr, pc);
            ps.push({ r: pr, c: pc });
            const existing = ng[pr][pc];
            if (existing === "") {
              if (seeded.has(k) && seeded.get(k) !== w[i]) { valid = false; break; }
              neededNew++;
            } else if (existing !== w[i]) { valid = false; break; }
          }
          if (valid && neededNew < bestNew) { bestNew = neededNew; bestPath = ps; }
          if (bestNew === 0) break outer; // Word fully intact, skip remaining searches
        }
        if (bestPath && bestNew > 0) {
          // Seed required letters into new cells
          for (let i = 0; i < w.length; i++) {
            const k = ck(bestPath[i].r, bestPath[i].c);
            if (ng[bestPath[i].r][bestPath[i].c] === "") {
              ng[bestPath[i].r][bestPath[i].c] = w[i];
              seeded.set(k, w[i]);
            }
          }
        }
      }

      // Phase 3: Fill ONLY new cells (not existing board cells) with frequency-weighted random letters
      newCells.forEach(cellKey => {
        const [r, c] = cellKey.split(',').map(Number);
        if (ng[r][c] === "") ng[r][c] = rFL();
      });

      // Phase 3.5: Prevent found words AND bonus words from reappearing after random fill
      let preventionAttempts = 0;
      const maxPreventionAttempts = 50; // Prevent infinite loop
      const allFoundWords = new Set([...found, ...bonusWords]); // Check both target and bonus words
      if (justFoundWord) allFoundWords.add(justFoundWord); // Include word being removed (before state update)
      
      while (preventionAttempts < maxPreventionAttempts) {
        preventionAttempts++;
        let foundWordReappeared = false;
        
        for (const foundWord of allFoundWords) {
          for (let r = 0; r < gs; r++) {
            for (let c = 0; c < gs; c++) {
              for (const dir of d.dirs) {
                const v = DV[dir];
                const er = r + v[1] * (foundWord.length - 1);
                const ec = c + v[0] * (foundWord.length - 1);
                if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
                
                let matches = true;
                const positions = [];
                for (let i = 0; i < foundWord.length; i++) {
                  const pr = r + v[1] * i;
                  const pc = c + v[0] * i;
                  if (ng[pr][pc] !== foundWord[i]) {
                    matches = false;
                    break;
                  }
                  positions.push({ r: pr, c: pc });
                }
                
                if (matches) {
                  // Found word reappeared - randomize one letter to break it
                  const randomPos = positions[Math.floor(Math.random() * positions.length)];
                  ng[randomPos.r][randomPos.c] = rFL();
                  foundWordReappeared = true;
                }
              }
            }
          }
        }
        
        if (!foundWordReappeared) break;
      }

      setGrid(ng); setFallData(fd); setFallPhase("set");

      // Phase 4 (Layer 2): Natural scan — find all unfound words
      const np = { ...placed };
      const intact = new Set();
      const protectedCells = new Set();

      for (const w of unfound) {
        let wf = false;
        for (let r = 0; r < gs && !wf; r++) for (let c = 0; c < gs && !wf; c++) for (const dir of d.dirs) {
          const v = DV[dir], er = r + v[1] * (w.length - 1), ec = c + v[0] * (w.length - 1);
          if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
          let m = true; const ps = [];
          for (let i = 0; i < w.length; i++) { const pr = r + v[1] * i, pc = c + v[0] * i; if (ng[pr][pc] !== w[i]) { m = false; break; } ps.push({ r: pr, c: pc }); }
          if (m) { np[w] = ps; intact.add(w); wf = true; }
        }
        // Mark cells of surviving words as protected
        if (wf && np[w]) np[w].forEach(p => protectedCells.add(ck(p.r, p.c)));
      }

      // Phase 5 (Layer 3): Protected re-placement for broken words
      const broken = unfound.filter(w => !intact.has(w));
      const swapped = [];

      for (const w of broken) {
        let ok = false;
        for (let a = 0; a < 200 && !ok; a++) {
          const dir = d.dirs[Math.floor(Math.random() * d.dirs.length)], v = DV[dir];
          const sr = Math.floor(Math.random() * gs), sc = Math.floor(Math.random() * gs);
          const er = sr + v[1] * (w.length - 1), ec = sc + v[0] * (w.length - 1);
          if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
          const ps = []; let conflicts = false;
          for (let i = 0; i < w.length; i++) {
            const pr = sr + v[1] * i, pc = sc + v[0] * i; ps.push({ r: pr, c: pc });
            if (ng[pr][pc] !== w[i] && protectedCells.has(ck(pr, pc))) { conflicts = true; break; }
          }
          if (!conflicts) {
            ps.forEach((p, i) => { ng[p.r][p.c] = w[i]; });
            np[w] = ps; ps.forEach(p => protectedCells.add(ck(p.r, p.c)));
            ok = true;
          }
        }
        if (!ok) swapped.push(w);
      }

      // Phase 6 (Layer 4): Dynamic word swap for any remaining failures
      if (swapped.length > 0) {
        // Scan grid for valid DB words that naturally exist
        const usedWords = new Set([...words, ...bonusWords, ...found]);
        const natural = [];
        for (let r = 0; r < gs; r++) for (let c = 0; c < gs; c++) for (const dir of d.dirs) {
          const v = DV[dir];
          for (let len = 3; len <= Math.min(7, gs); len++) {
            const er = r + v[1] * (len - 1), ec = c + v[0] * (len - 1);
            if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
            let wd = ""; const ps = [];
            for (let i = 0; i < len; i++) { const pr = r + v[1] * i, pc = c + v[0] * i; wd += ng[pr][pc]; ps.push({ r: pr, c: pc }); }
            if (ALL_WORDS.has(wd) && !usedWords.has(wd)) natural.push({ w: wd, ps });
          }
        }
        // Shuffle for variety
        for (let i = natural.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[natural[i], natural[j]] = [natural[j], natural[i]]; }

        const newWords = [...words];
        for (const sw of swapped) {
          const pick = natural.pop();
          if (pick) {
            const idx = newWords.indexOf(sw);
            if (idx !== -1) { newWords[idx] = pick.w; np[pick.w] = pick.ps; delete np[sw]; }
            usedWords.add(pick.w);
          } else {
            // Last resort: force-place in random spot (should be extremely rare)
            for (let a = 0; a < 300; a++) {
              const dir = d.dirs[Math.floor(Math.random() * d.dirs.length)], v = DV[dir];
              const sr = Math.floor(Math.random() * gs), sc = Math.floor(Math.random() * gs);
              const er = sr + v[1] * (sw.length - 1), ec = sc + v[0] * (sw.length - 1);
              if (er < 0 || er >= gs || ec < 0 || ec >= gs) continue;
              const ps = []; for (let i = 0; i < sw.length; i++) ps.push({ r: sr + v[1] * i, c: sc + v[0] * i });
              ps.forEach((p, i) => { ng[p.r][p.c] = sw[i]; }); np[sw] = ps; break;
            }
          }
        }
        if (newWords.join() !== words.join()) {
          setWords(newWords);
          showToast("🔄 Board shifted!");
        }
      }

      setPlaced(np);
    }, pos.length * 55 + 500);
  };

  const doHint = () => {
    const uf = words.filter(w => !found.has(w)); if (!uf.length) return;
    if (soundOn) SFX.hint();
    const w = uf[Math.floor(Math.random() * uf.length)];
    const ps = placed[w]; if (!ps || !ps.length) return;
    const h = hints; setHints(h + 1);
    if (h === 0) { setHintCells(new Set([ck(ps[0].r, ps[0].c)])); setTimeout(() => setHintCells(new Set()), 3500); setDefWord(w); setDefn("Hint: starts with \"" + w[0] + "\" — " + DEFS[w]) }
    else if (h === 1) { const hc = new Set([ck(ps[0].r, ps[0].c)]); if (ps.length > 1) hc.add(ck(ps[1].r, ps[1].c)); setHintCells(hc); setTimeout(() => setHintCells(new Set()), 4000); setDefWord(w); setDefn("Hint: \"" + w.slice(0, 2) + "...\" — " + DEFS[w]) }
    else { setHintCells(new Set(ps.map(p => ck(p.r, p.c)))); setTimeout(() => setHintCells(new Set()), 4000); setDefWord(w); setDefn("Revealed: " + DEFS[w]) }
  };

  const nextLvl = () => { setLevel(l => l + 1); start(di, md, (ti + 1) % TH.length) };

  const selSet = useMemo(() => new Set(sel.map(s => ck(s.r, s.c))), [sel]);
  const foundCells = useMemo(() => { const s = new Set(); if (md === "classic") for (const w of found) (placed[w] || []).forEach(p => s.add(ck(p.r, p.c))); return s }, [found, placed, md]);
  const prog = words.length ? (found.size / words.length) * 100 : 0;
  const rem = words.length - found.size;
  const selWord = sel.map(p => (grid[p.r] || [])[p.c] || "").join("");
  const xpNeeded = xpForLevel(xpLevel);
  const xpProg = xpNeeded > 0 ? (xp / xpNeeded) * 100 : 0;

  // ══════════════════════════════════════════════════════════
  // RENDER CELL — with bonus-found state
  // ══════════════════════════════════════════════════════════
  const renderCell = (r, c) => {
    const k = ck(r, c), lt = (grid[r] && grid[r][c]) ? grid[r][c] : "";
    const iS = selSet.has(k), iF = foundCells.has(k), iB = bonusCellMap.has(k), iH = hintCells.has(k), fx = cellFX[k] || "", fall = fallData[k];
    
    // CSS Variables mode
    if (USE_CSS_COLORS) {
      let bg = cssVar('cell-bg'), sh = "none", sc = "scale(1)", co = cssVar('cell-text'), anim = "none", op = 1, brd = "1px solid transparent";
      const tr = "transform .12s,background .12s,box-shadow .12s,opacity .25s";
      const baseS = { width: cellSz, height: cellSz, display: "flex", alignItems: "center", justifyContent: "center", fontSize: cellFont, fontWeight: 700, borderRadius: S.cellRadius, willChange: "transform,opacity" };

      if (fall && fallPhase === "set") return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, color: co, background: bg, transform: "translateY(" + fall.offset + "px)", opacity: fall.isNew ? 0 : 1, transition: "none" }}>{lt}</div>);
      if (fall && fallPhase === "go") return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, color: co, background: bg, transform: "translateY(0)", opacity: 1, transition: "transform 0.55s cubic-bezier(0.34,1.56,0.64,1) " + (fall.delay || 0) + "ms, opacity 0.2s ease " + (fall.delay || 0) + "ms" }}>{lt}</div>);

      if (fx.startsWith("wave-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "waveCell .5s cubic-bezier(.34,1.56,.64,1) " + (idx * 70) + "ms both"; bg = cssVar('gradient-primary'); sh = "0 0 28px " + cssVar('color-success'); co = "#fff"; brd = "1px solid " + cssVar('color-success') }
      else if (fx === "correct") { bg = cssVar('cell-bg-found'); sh = "0 0 18px " + cssVar('color-success') + ", inset 0 0 8px " + cssVar('color-success'); co = "#fff"; brd = "1px solid " + cssVar('color-success') }
      else if (fx.startsWith("bonus-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "bonusPop .4s cubic-bezier(.34,1.56,.64,1) " + (idx * 50) + "ms both"; bg = cssVar('color-warning'); sh = "0 0 20px " + cssVar('color-warning'); co = "#fff"; brd = "1px solid " + cssVar('color-warning') }
      else if (fx.startsWith("pop-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "popOut .45s ease-in " + (idx * 55) + "ms forwards"; bg = cssVar('gradient-primary'); sh = "0 0 24px " + cssVar('color-primary'); co = "#fff" }
      else if (fx === "bad") { anim = "badShake .45s ease"; bg = "rgba(248,113,113,.18)"; sh = "0 0 16px rgba(248,113,113,.5)"; co = "#fca5a5"; brd = "1px solid rgba(248,113,113,.3)" }
      else if (iS) { bg = cssVar('cell-bg-selected'); sh = "0 0 22px " + cssVar('glow-color'); sc = "scale(1.12)"; co = cssVar('cell-text-selected'); anim = "selPulse 1s ease-in-out infinite"; brd = "1px solid " + cssVar('color-primary') }
      else if (iF) { bg = cssVar('cell-bg-found'); co = cssVar('color-success'); op = 0.75; brd = "1px solid " + cssVar('color-success') }
      else if (iB) { bg = cssVar('color-warning'); co = cssVar('color-warning'); op = 0.75; brd = "1px solid " + cssVar('color-warning') }
      else if (iH) { bg = cssVar('color-warning'); sh = "0 0 28px " + cssVar('color-warning'); co = "#fff"; anim = "hintPulse 1s ease-in-out infinite"; brd = "1px solid " + cssVar('color-warning') }

      const useTr = (fx || anim !== "none") ? "none" : tr;
      return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, letterSpacing: 0.5, color: co, background: bg, cursor: "pointer", transform: sc, boxShadow: sh, zIndex: iS ? 3 : iH ? 2 : 1, opacity: op, border: brd, transition: useTr, animation: anim }}>{lt}</div>);
    }
    
    // Legacy mode (original code)
    let bg = T.cl, sh = "none", sc = "scale(1)", co = CLR.text, anim = "none", op = 1, brd = "1px solid transparent";
    const tr = "transform .12s,background .12s,box-shadow .12s,opacity .25s";
    const baseS = { width: cellSz, height: cellSz, display: "flex", alignItems: "center", justifyContent: "center", fontSize: cellFont, fontWeight: 700, borderRadius: S.cellRadius, willChange: "transform,opacity" };

    if (fall && fallPhase === "set") return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, color: co, background: bg, transform: "translateY(" + fall.offset + "px)", opacity: fall.isNew ? 0 : 1, transition: "none" }}>{lt}</div>);
    if (fall && fallPhase === "go") return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, color: co, background: bg, transform: "translateY(0)", opacity: 1, transition: "transform 0.55s cubic-bezier(0.34,1.56,0.64,1) " + (fall.delay || 0) + "ms, opacity 0.2s ease " + (fall.delay || 0) + "ms" }}>{lt}</div>);

    if (fx.startsWith("wave-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "waveCell .5s cubic-bezier(.34,1.56,.64,1) " + (idx * 70) + "ms both"; bg = "linear-gradient(135deg," + wa(T.a1) + "50," + wa(T.a5) + "40)"; sh = "0 0 28px " + wa(T.a5) + "90"; co = "#fff"; brd = "1px solid " + wa(T.a5) + "60" }
    else if (fx === "correct") { bg = T.a5 + "50"; sh = "0 0 18px " + T.a5 + "70, inset 0 0 8px " + T.a5 + "30"; co = "#fff"; brd = "1px solid " + T.a5 + "60" }
    else if (fx.startsWith("bonus-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "bonusPop .4s cubic-bezier(.34,1.56,.64,1) " + (idx * 50) + "ms both"; bg = wa(T.a4) + "40"; sh = "0 0 20px " + wa(T.a4) + "70"; co = "#fff"; brd = "1px solid " + wa(T.a4) + "60" }
    else if (fx.startsWith("pop-")) { const idx = parseInt(fx.split("-")[1], 10); anim = "popOut .45s ease-in " + (idx * 55) + "ms forwards"; bg = "linear-gradient(135deg," + wa(T.a1) + "80," + wa(T.a5) + "80)"; sh = "0 0 24px " + wa(T.a1) + "90"; co = "#fff" }
    else if (fx === "bad") { anim = "badShake .45s ease"; bg = "rgba(248,113,113,.18)"; sh = "0 0 16px rgba(248,113,113,.5)"; co = "#fca5a5"; brd = "1px solid rgba(248,113,113,.3)" }
    else if (iS) { bg = "linear-gradient(135deg," + wa(T.a1) + "55," + wa(T.a3) + "45)"; sh = "0 0 22px " + T.gl; sc = "scale(1.12)"; co = "#fff"; anim = "selPulse 1s ease-in-out infinite"; brd = "1px solid " + wa(T.a1) + "60" }
    else if (iF) { bg = T.a5 + "22"; co = T.a5; op = 0.75; brd = "1px solid " + T.a5 + "30" }
    else if (iB) { bg = T.a4 + "22"; co = T.a4; op = 0.75; brd = "1px solid " + T.a4 + "30" }
    else if (iH) { bg = T.a4 + "40"; sh = "0 0 28px " + T.a4; co = "#fff"; anim = "hintPulse 1s ease-in-out infinite"; brd = "1px solid " + T.a4 + "50" }

    const useTr = (fx || anim !== "none") ? "none" : tr;
    return (<div key={k} data-r={r} data-c={c} role="gridcell" aria-label={lt} style={{ ...baseS, letterSpacing: 0.5, color: co, background: bg, cursor: "pointer", transform: sc, boxShadow: sh, zIndex: iS ? 3 : iH ? 2 : 1, opacity: op, border: brd, transition: useTr, animation: anim }}>{lt}</div>);
  };

  // ── SVG TRAIL ──
  const trailEl = useMemo(() => {
    if (!sel.length) return null;
    const pts = sel.map(s => [gridPad + s.c * STEP + cellSz / 2, gridPad + s.r * STEP + cellSz / 2]);
    return (
      <svg style={{ position: "absolute", left: 0, top: 0, width: gridPx, height: gridPx, pointerEvents: "none", zIndex: 5, overflow: "visible" }} aria-hidden="true">
        <defs>
          <filter id="tg"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor={T.a1} /><stop offset="50%" stopColor={T.a3} /><stop offset="100%" stopColor={T.a2} /></linearGradient>
        </defs>
        {pts.length > 1 && (<><polyline points={pts.map(p => p.join(",")).join(" ")} fill="none" stroke={T.a1 + "30"} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" filter="url(#tg)" /><polyline points={pts.map(p => p.join(",")).join(" ")} fill="none" stroke="url(#lg)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" /></>)}
        {pts.map((p, i) => (<g key={i}><circle cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 8 : 4} fill={T.a1} opacity="0.12" /><circle cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 4.5 : 2.5} fill={i === pts.length - 1 ? T.a3 : T.a1} opacity="0.9">{i === pts.length - 1 && <animate attributeName="r" values="3;6;3" dur="0.7s" repeatCount="indefinite" />}</circle></g>))}
      </svg>
    );
  }, [sel, cellSz, STEP, gridPad, gridPx, T]);

  const particleEl = ptcls.length > 0 ? (<div style={{ position: "absolute", left: 0, top: 0, width: gridPx, height: gridPx, pointerEvents: "none", zIndex: 10, overflow: "visible" }} aria-hidden="true">{ptcls.map((p, i) => { const cx = gridPad + p.c * STEP + cellSz / 2, cy = gridPad + p.r * STEP + cellSz / 2; return (<div key={i} style={{ position: "absolute", left: cx - p.size / 2, top: cy - p.size / 2, width: p.size, height: p.size, borderRadius: p.circle ? "50%" : "2px", background: p.color, opacity: ptclPhase === "go" ? 0 : 1, transform: ptclPhase === "go" ? "translate(" + p.dx + "px," + p.dy + "px) scale(0) rotate(" + p.rot + "deg)" : "translate(0,0) scale(1) rotate(0deg)", transition: ptclPhase === "go" ? "all " + p.dur + "s cubic-bezier(.15,.82,.16,1) " + p.delay + "s" : "none" }} />) })}</div>) : null;
  const confettiEl = confettiOn ? (<div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 250, overflow: "hidden" }} aria-hidden="true">{confetti.map((c, i) => (<div key={i} style={{ position: "absolute", left: c.x + "%", top: "-2%", width: c.size, height: c.size * 1.4, background: c.color, borderRadius: 2, opacity: 0.9, transform: "rotate(" + c.rot + "deg)", animation: "confFall " + c.dur + "s ease-in " + c.delay + "s forwards" }} />))}</div>) : null;

  // ══════════════════════════════════════════════════════════
  // SHARED UI — all properly sized for touch
  // ══════════════════════════════════════════════════════════
  const base = {
    background: T.bg,
    minHeight: "100dvh",
    position: "relative",
    overflow: "hidden",
    fontFamily: "'Segoe UI',system-ui,-apple-system,sans-serif",
    color: CLR.text,
    userSelect: "none",
    WebkitUserSelect: "none",
    boxSizing: "border-box",
    ...(isColorLimitedBrowser ? { filter: "saturate(1.25) brightness(1.08) contrast(1.05)", WebkitFilter: "saturate(1.25) brightness(1.08) contrast(1.05)" } : {}),
  };
  const comboOp = Math.min(comboGlow * 0.03, 0.2);
  const glowOverlay = comboGlow > 0 ? (<div style={{ position: "fixed", inset: 0, background: "radial-gradient(ellipse at center," + T.a1 + safeHex(comboOp * 255) + "," + hexToRgba(T.a1, 0) + " 70%)", zIndex: 0, pointerEvents: "none", transition: "opacity 1s" }} aria-hidden="true" />) : null;
  const flashOverlay = screenFlash ? (<div style={{ position: "fixed", inset: 0, background: screenFlash, opacity: 0.07, zIndex: 100, pointerEvents: "none", animation: "fadeIn .15s ease" }} aria-hidden="true" />) : null;
  const catBanner = catAnim ? (<div style={{ position: "fixed", top: "8%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 200, pointerEvents: "none", animation: "toastIn .6s cubic-bezier(.34,1.56,.64,1)" }} aria-hidden="true"><div style={{ fontSize: isPhone ? 14 : 16, fontWeight: 700, color: T.a2, textAlign: "center", background: T.bg2 + "ee", border: "1px solid " + T.bd, borderRadius: 10, padding: "8px 20px", boxShadow: "0 4px 20px rgba(0,0,0,.4)" }}>{catIcon(roundCat)} {catLabel(roundCat)} Round</div></div>) : null;
  const achvEl = achvToast ? (<div style={{ position: "fixed", bottom: "12%", left: "50%", transform: "translateX(-50%)", zIndex: 250, pointerEvents: "none", animation: "fadeSlide .5s ease" }} role="alert"><div style={{ fontSize: 13, fontWeight: 700, color: T.a4, background: T.bg2 + "f0", border: "1px solid " + T.a4 + "40", borderRadius: 10, padding: "10px 20px", boxShadow: "0 4px 20px " + T.a4 + "30", textAlign: "center" }}><div>{achvToast.l}</div><div style={{ fontSize: 11, color: CLR.textMuted, marginTop: 2 }}>{achvToast.d}</div></div></div>) : null;
  const gridBorderGlow = comboGlow > 0 ? ("0 0 " + (comboGlow * 6) + "px " + T.a1 + safeHex(comboGlow * 15) + ", 0 4px 30px rgba(0,0,0,.5)") : "0 4px 30px rgba(0,0,0,.5)";

  const gridEl = (
    <div style={{ position: "relative", width: gridPx, height: gridPx }}>
      <div role="grid" aria-label="Word search grid"
        style={{ display: "inline-grid", gridTemplateColumns: "repeat(" + gs + "," + cellSz + "px)", gap: GAP, background: T.bg2 + "dd", border: "1px solid " + (comboGlow > 2 ? T.a1 + "40" : T.bd), borderRadius: S.gridRadius, padding: gridPad, boxShadow: gridBorderGlow, touchAction: "none", position: "relative", zIndex: 1, transition: "border .5s, box-shadow .5s" }}
        onTouchStart={e => { e.preventDefault(); hS(e.touches[0].clientX, e.touches[0].clientY) }}
        onTouchMove={e => { e.preventDefault(); hM(e.touches[0].clientX, e.touches[0].clientY) }}
        onTouchEnd={e => { e.preventDefault(); hE() }}
        onMouseDown={e => hS(e.clientX, e.clientY)}
        onMouseMove={e => hM(e.clientX, e.clientY)}
      >
        {grid.map((row, r) => row.map((_, c) => renderCell(r, c)))}
      </div>
      {trailEl}{particleEl}
    </div>
  );

  const selPreview = sel.length > 0 ? (<div aria-live="polite" style={{ textAlign: "center", fontSize: isPhone ? 14 : 15, fontWeight: 700, letterSpacing: 3, color: T.a1, minHeight: 22, animation: "fadeSlide .2s ease", textShadow: "0 0 12px " + T.a1 + "40" }}>{selWord}</div>) : (<div style={{ minHeight: 22 }} />);

  const chips = (
    <div style={{ display: "flex", gap: isDesktop ? 5 : 4, justifyContent: isDesktop ? "center" : "flex-start", flexWrap: isDesktop ? "wrap" : "nowrap", overflowX: isDesktop ? "visible" : "auto", overflowY: "hidden", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", padding: "1px 2px" }} role="list" aria-label="Target words">
      {words.map(w => { const f = found.has(w); return (<div key={w} role="listitem" onClick={() => { if (f) { setDefWord(w); setDefn(DEFS[w]) } }} style={{ flexShrink: 0, fontFamily: "monospace", fontSize: S.chipFont, fontWeight: 700, letterSpacing: 0.8, padding: S.chipPad, borderRadius: 6, background: f ? withAlpha(C.a5, 0.09) : withAlpha(C.bg2, 0.8), border: "1px solid " + (f ? withAlpha(C.a5, 0.38) : C.bd), color: f ? C.a5 : C.textSoft, textDecoration: f ? "line-through" : "none", opacity: f ? 0.55 : 1, transition: "all .35s", cursor: f ? "pointer" : "default" }}>{w}{f ? " ✓" : ""}</div>) })}
    </div>
  );

  const defPanel = (
    <div style={{ background: withAlpha(C.bg2, 0.87), border: "1px solid " + C.bd, borderRadius: isPhone ? 10 : 12, padding: isPhone ? "8px 12px" : "10px 14px", minHeight: isDesktop ? 65 : 48, transition: "all .3s", overflow: "hidden" }}>
      {defWord ? (
        <div key={defWord} style={{ animation: "fadeSlide .35s ease" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 2 }}>
            <span style={{ fontSize: S.defTitleFont, fontWeight: 700, color: bonusWords.has(defWord) ? C.a4 : C.a1 }}>{defWord}</span>
            <span style={{ fontSize: 11, color: C.textMuted, fontFamily: "monospace" }}>{defWord.length}L {catIcon(CATS[defWord])}</span>
            {bonusWords.has(defWord) && <span style={{ fontSize: 11, color: C.a4, fontWeight: 700 }}>BONUS</span>}
          </div>
          <div style={{ fontSize: S.defBodyFont, color: C.textSoft, lineHeight: 1.4 }}>{defn}</div>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: isDesktop ? 48 : 30, color: C.textMuted, fontSize: S.bodyFont }}>
          {found.size === 0 ? "Swipe letters to find words" : "Tap found words for definitions"}
        </div>
      )}
    </div>
  );

  const badge = (em, val, col, label) => (<div role="status" aria-label={label || val} style={{ display: "flex", alignItems: "center", gap: 3, background: withAlpha(C.bg2, 0.8), border: "1px solid " + C.bd, borderRadius: 10, padding: S.badgePad, minHeight: S.badgeH, fontSize: S.badgeFont }}><span aria-hidden="true">{em}</span><span style={{ fontWeight: 700, color: col, fontFamily: "monospace" }}>{val}</span></div>);

  const timerBadge = timed ? (<div role="timer" aria-label={"Time remaining: " + Math.floor(timeLeft / 60) + " minutes " + (timeLeft % 60) + " seconds"} style={{ display: "flex", alignItems: "center", gap: 3, background: timeLeft <= 30 ? "rgba(248,113,113,.15)" : withAlpha(C.bg2, 0.8), border: "1px solid " + (timeLeft <= 30 ? "rgba(248,113,113,.3)" : C.bd), borderRadius: 10, padding: S.badgePad, minHeight: S.badgeH, fontSize: S.badgeFont, animation: timeLeft <= 10 ? "hintPulse 1s ease-in-out infinite" : "none" }}><span aria-hidden="true">{"⏱"}</span><span style={{ fontWeight: 700, color: timeLeft <= 30 ? "#fca5a5" : C.a2, fontFamily: "monospace" }}>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}</span></div>) : null;

  const progBar = (<div role="progressbar" aria-valuenow={Math.round(prog)} aria-valuemin={0} aria-valuemax={100} aria-label={"Progress: " + found.size + " of " + words.length + " words found"} style={{ flex: 1, height: 4, background: "rgba(255,255,255,.05)", borderRadius: 3, overflow: "hidden", minWidth: 30 }}><div style={{ height: "100%", width: prog + "%", background: USE_CSS_COLORS ? `linear-gradient(90deg, ${C.a1}, ${C.a2})` : `linear-gradient(90deg,${wa(C.a1)},${wa(C.a2)})`, borderRadius: 3, transition: "width .5s ease", boxShadow: USE_CSS_COLORS ? `0 0 6px ${withAlpha(C.a1, 0.35)}` : `0 0 6px ${wa(C.a1)}35` }} /></div>);

  const xpBar = (
    <div style={{ width: "100%", maxWidth: 200 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
        <span style={{ fontSize: 11, color: CLR.textMuted, letterSpacing: 1 }}>XP Lv{xpLevel}</span>
        <span style={{ fontSize: 11, color: CLR.textMuted, fontFamily: "monospace" }}>{xp}/{xpNeeded}</span>
      </div>
      <div role="progressbar" aria-valuenow={xp} aria-valuemax={xpNeeded} style={{ height: 4, background: "rgba(255,255,255,.05)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: xpProg + "%", background: USE_CSS_COLORS ? `linear-gradient(90deg, ${C.a4}, ${C.a3})` : `linear-gradient(90deg,${wa(C.a4)},${wa(C.a3)})`, borderRadius: 3, transition: "width .5s ease", boxShadow: xpAnim ? (USE_CSS_COLORS ? `0 0 12px ${C.a4}` : `0 0 12px ${C.a4}`) : "none" }} />
      </div>
    </div>
  );

  const Btn = ({ icon, label, onClick, primary }) => (
    <button onClick={onClick} aria-label={label} title={label} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, minHeight: S.btnH, padding: S.btnPad, borderRadius: S.btnRadius, border: "1px solid " + (primary ? withAlpha(C.a1, 0.25) : C.bd), cursor: "pointer", color: C.textSoft, background: primary ? withAlpha(C.a1, 0.13) : withAlpha(C.bg2, 0.8), fontSize: S.btnFont, fontWeight: 600, fontFamily: "inherit", transition: "all .15s", outline: "none" }}>
      <span aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </button>
  );

  const btns = (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
      <Btn icon={"🔀"} label="Shuffle" onClick={() => start(di, md, ti)} />
      <Btn icon={"✨"} label="New" onClick={() => { setScore(0); setLevel(1); start(di, md, ti) }} primary />
      <Btn icon={"💡"} label="Hint" onClick={doHint} />
    </div>
  );

  const menuBtn = (icon, label, onClick) => (<button onClick={onClick} aria-label={label} style={{ display: "flex", alignItems: "center", justifyContent: "center", minWidth: S.btnH, minHeight: S.btnH, background: withAlpha(C.bg2, 0.8), border: "1px solid " + C.bd, borderRadius: S.btnRadius, color: C.textSoft, fontSize: 16, cursor: "pointer", fontFamily: "inherit", outline: "none" }}><span aria-hidden="true">{icon}</span></button>);

  // ── STATS PANEL ──
  const statsPanel = showStats ? (
    <div style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(0,0,0,.75)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn .3s" }} onClick={e => { if (e.target === e.currentTarget) setShowStats(false) }}>
      <div role="dialog" aria-label="Statistics" style={{ background: T.bg2, border: "1px solid " + T.bd, borderRadius: 16, padding: S.modalPad, textAlign: "center", maxWidth: S.modalW, width: "92%", boxShadow: "0 16px 40px rgba(0,0,0,.5)", animation: "modalPop .4s cubic-bezier(.34,1.56,.64,1)" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: T.a1, marginBottom: 12 }}>Your Stats</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
          {[{ n: stats.totalFound, l: "Words Found", i: "📖" }, { n: stats.totalBonus, l: "Bonus Words", i: "✨" }, { n: stats.maxCombo + "x", l: "Best Combo", i: "🔥" }, { n: gamesPlayed, l: "Games Played", i: "🎮" }, { n: bestScore, l: "Best Score", i: "🏆" }, { n: stats.perfectRounds, l: "Perfect Rounds", i: "⭐" }].map((s, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,.03)", borderRadius: 8, padding: "10px 8px" }}>
              <div aria-hidden="true" style={{ fontSize: 12 }}>{s.i}</div>
              <div style={{ fontFamily: "monospace", fontSize: 18, fontWeight: 700, color: T.a2 }}>{s.n}</div>
              <div style={{ fontSize: 11, color: CLR.textMuted }}>{s.l}</div>
            </div>
          ))}
        </div>
        {xpBar}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2, marginBottom: 6 }}>Achievements ({unlockedAchv.size}/{ACHV.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 160, overflowY: "auto" }}>
            {ACHV.map(a => (
              <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: 8, background: unlockedAchv.has(a.id) ? T.a4 + "10" : "rgba(255,255,255,.02)", border: "1px solid " + (unlockedAchv.has(a.id) ? T.a4 + "30" : CLR.textDim), opacity: unlockedAchv.has(a.id) ? 1 : 0.4 }}>
                <span style={{ fontSize: 14 }}>{a.l.split(" ")[0]}</span>
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: unlockedAchv.has(a.id) ? T.a4 : CLR.textSoft }}>{a.l.split(" ").slice(1).join(" ")}</div>
                  <div style={{ fontSize: 11, color: CLR.textMuted }}>{a.d}</div>
                </div>
                {unlockedAchv.has(a.id) && <span style={{ fontSize: 12, color: T.a5 }}>{"✓"}</span>}
              </div>
            ))}
          </div>
        </div>
        <button onClick={() => setShowStats(false)} style={{ display: "inline-block", fontSize: 13, fontWeight: 600, padding: "10px 24px", borderRadius: 10, border: "1px solid " + T.bd, color: CLR.textSoft, cursor: "pointer", marginTop: 14, background: "transparent", fontFamily: "inherit", minHeight: 44 }}>Close</button>
      </div>
    </div>
  ) : null;

  // ═══════════════════ MENU ═══════════════════
  if (menu) {
    return (
      <div style={base}>
        <Orbs t={T} />{statsPanel}
        <div style={{ position: "relative", zIndex: 1, maxWidth: 420, margin: "0 auto", padding: isPhone ? "12px 14px" : "16px 20px", paddingTop: `calc(${isPhone ? 12 : 16}px + env(safe-area-inset-top))`, paddingBottom: `calc(${isPhone ? 12 : 16}px + env(safe-area-inset-bottom))`, display: "flex", flexDirection: "column", alignItems: "center", height: "100dvh", overflow: "hidden" }}>
          {/* Top spacer */}
          <div style={{ flex: 1, minHeight: 8 }} />
          {/* Branding block */}
          <div className={useSimplifiedRendering ? "" : "grdtxt"} style={{ fontSize: S.headingFont, fontWeight: 900, background: useSimplifiedRendering ? wa(T.a1) : "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a3) + "," + wa(T.a2) + ")", color: useSimplifiedRendering ? wa(T.a1) : undefined, letterSpacing: 5, lineHeight: 1 }}>LEXICON</div>
          <div style={{ fontSize: 11, color: CLR.textMuted, letterSpacing: 6, marginTop: 3 }}>WORD SEARCH</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6, width: isPhone ? "65%" : "50%" }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                <span style={{ fontSize: 11, color: CLR.textMuted }}>Lv{xpLevel}</span>
                <span style={{ fontSize: 11, color: CLR.textMuted, fontFamily: "monospace" }}>{xp}/{xpNeeded} XP</span>
              </div>
              <div role="progressbar" aria-valuenow={xp} aria-valuemax={xpNeeded} style={{ height: 3, background: "rgba(255,255,255,.05)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: xpProg + "%", background: "linear-gradient(90deg," + wa(T.a4) + "," + wa(T.a3) + ")", borderRadius: 3, transition: "width .5s ease" }} />
              </div>
            </div>
          </div>
          {/* Spacer between branding and options */}
          <div style={{ flex: 0.6, minHeight: 6 }} />
          {/* Daily Challenge */}
          <button onClick={() => { if (!dailyDone) start(2, md, ti, true) }} aria-label="Daily Challenge" style={{ width: "100%", padding: "8px 14px", borderRadius: 10, background: dailyDone ? "rgba(255,255,255,.03)" : "linear-gradient(135deg," + wa(T.a4) + "18," + wa(T.a3) + "12)", border: "1px solid " + (dailyDone ? CLR.textDim : wa(T.a4) + "40"), cursor: dailyDone ? "default" : "pointer", display: "flex", alignItems: "center", gap: 10, minHeight: 44, fontFamily: "inherit", outline: "none", color: "inherit", marginBottom: 6 }}>
            <span style={{ fontSize: 20 }} aria-hidden="true">{dailyDone ? "✅" : "📅"}</span>
            <div style={{ flex: 1, textAlign: "left" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: dailyDone ? CLR.textMuted : T.a4 }}>Daily Challenge</div>
              <div style={{ fontSize: 11, color: CLR.textMuted }}>{dailyDone ? "Completed!" : "Same puzzle for all · Hard"}</div>
            </div>
          </button>
          {/* Mode */}
          <div style={{ fontSize: 11, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2, textAlign: "center", marginBottom: 4 }}>Mode</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", marginBottom: 8 }}>
            {["classic", "cascade"].map(m => (
              <button key={m} onClick={() => { setMd(m); setTimed(false) }} aria-pressed={md === m && !timed} style={{ padding: "7px 16px", minHeight: 36, borderRadius: 9, border: "1px solid " + (md === m && !timed ? T.a1 : T.bd), background: md === m && !timed ? T.a1 + "25" : T.bg2 + "cc", color: md === m && !timed ? "#fff" : CLR.textSoft, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", outline: "none" }}>{m === "cascade" ? "⚡ Cascade" : "📋 Classic"}</button>
            ))}
            <button onClick={() => setTimed(!timed)} aria-pressed={timed} style={{ padding: "7px 16px", minHeight: 36, borderRadius: 9, border: "1px solid " + (timed ? T.a1 : T.bd), background: timed ? T.a1 + "25" : T.bg2 + "cc", color: timed ? "#fff" : CLR.textSoft, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", outline: "none" }}>{"⏱ Timer" + (timed ? " ✓" : "")}</button>
          </div>
          {/* Difficulty */}
          <div style={{ fontSize: 11, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2, textAlign: "center", marginBottom: 4 }}>Difficulty</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, width: "100%", marginBottom: 8 }} role="radiogroup" aria-label="Difficulty">
            {DIFFS.map((d, i) => (
              <button key={d.k} onClick={() => setDi(i)} role="radio" aria-checked={di === i} style={{ padding: "7px 12px", minHeight: 36, borderRadius: 9, border: "1px solid " + (di === i ? T.a1 : T.bd), background: di === i ? T.a1 + "1c" : T.bg2 + "aa", color: di === i ? "#fff" : CLR.textSoft, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "inherit", fontSize: 13, outline: "none", width: "100%" }}>
                <span style={{ fontWeight: 600 }}>{d.em} {d.l}</span>
                <span style={{ fontSize: 11, color: CLR.textMuted }}>{d.desc} · {d.wc} words</span>
              </button>
            ))}
          </div>
          {/* Theme + controls row */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", justifyContent: "center", flexWrap: "wrap", marginBottom: 4 }}>
            {TH.map((t, i) => (
              <button key={t.n} onClick={() => switchTheme(i)} role="radio" aria-checked={ti === i} aria-label={t.n} style={{ width: 34, height: 34, borderRadius: 8, border: "2px solid " + (ti === i ? "#fff" : "transparent"), background: "linear-gradient(135deg," + wa(t.a1) + "," + wa(t.a2) + ")", cursor: "pointer", outline: "none", padding: 0, flexShrink: 0 }} />
            ))}
            <div style={{ width: 1, height: 18, background: CLR.textDim, flexShrink: 0 }} />
            <button onClick={() => setShowStats(true)} aria-label="Stats" style={{ minWidth: 34, minHeight: 34, borderRadius: 8, border: "1px solid " + T.bd, background: T.bg2 + "cc", color: CLR.textSoft, fontSize: 13, cursor: "pointer", fontFamily: "inherit", outline: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>📊</button>
            <button onClick={() => setSoundOn(!soundOn)} aria-label={soundOn ? "Mute" : "Unmute"} style={{ minWidth: 34, minHeight: 34, borderRadius: 8, border: "1px solid " + T.bd, background: T.bg2 + "cc", color: soundOn ? T.a2 : CLR.textMuted, fontSize: 13, cursor: "pointer", fontFamily: "inherit", outline: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>{soundOn ? "🔊" : "🔇"}</button>
          </div>
          {/* Spacer before play */}
          <div style={{ flex: 0.8, minHeight: 8 }} />
          {/* PLAY */}
          <button onClick={() => start(di, md, ti)} style={{ padding: "14px 52px", minHeight: 48, borderRadius: 12, background: "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a2) + ")", color: T.bg, fontSize: 16, fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 20px " + wa(T.a1) + "50", letterSpacing: 1, textAlign: "center", border: "none", fontFamily: "inherit", outline: "none", flexShrink: 0 }}>PLAY</button>
          {/* Bottom spacer */}
          <div style={{ flex: 0.5, minHeight: 8 }} />
        </div>
        <Styles t={T} useSimplifiedRendering={useSimplifiedRendering} cssCapabilities={cssCapabilities} />
      </div>
    );
  }

  // ═══════════════════ GAME OVERLAYS ═══════════════════
  const overlays = (<>{glowOverlay}{flashOverlay}{confettiEl}{catBanner}{achvEl}{statsPanel}</>);
  const toastEls = (<>{toast && <Toast t={T} text={toast} isPhone={isPhone} useSimplifiedRendering={useSimplifiedRendering} isColorLimitedBrowser={isColorLimitedBrowser} />}{fPts != null && <FP pts={fPts} t={T} />}</>);
  const modalEl = modal ? <Mdl t={T} S={S} score={score} mc={mcRef.current} wc={words.length} hints={hints} diff={diff} md={md} next={nextLvl} close={() => setModal(false)} bonus={bonusWords.size} timed={timed} timeLeft={timeLeft} daily={daily} isTouch={isTouch} useSimplifiedRendering={useSimplifiedRendering} isColorLimitedBrowser={isColorLimitedBrowser} /> : null;

  // ═══════════════════ DESKTOP 3-COLUMN ═══════════════════
  if (isDesktop) {
    return (
      <div style={base} onMouseUp={hE}>
        <Orbs t={T} />{overlays}{toastEls}
        <div style={{ position: "relative", zIndex: 1, display: "flex", maxWidth: 1100, margin: "0 auto", padding: S.pageGutter + "px", minHeight: "100dvh", gap: 14 }}>
          {/* Left sidebar */}
          <div style={{ width: S.sideW, display: "flex", flexDirection: "column", gap: S.sectionGap, paddingTop: 6, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {menuBtn("☰", "Menu", () => setMenu(true))}
              <div className={useSimplifiedRendering ? "" : "grdtxt"} style={{ fontSize: 18, fontWeight: 900, background: useSimplifiedRendering ? T.a1 : "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a3) + "," + wa(T.a2) + ")", color: useSimplifiedRendering ? T.a1 : undefined, letterSpacing: 2 }}>LEXICON</div>
              {daily && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 6, background: T.a4 + "20", color: T.a4, fontWeight: 700 }}>DAILY</span>}
            </div>
            {xpBar}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>{badge("💎", score, T.a4, "Score")}{badge("📊", "Lv" + level, T.a2, "Level " + level)}{badge("🔥", combo + "x", T.a3, "Combo")}{badge(diff.em, diff.l, T.a1, diff.l + " difficulty")}{timerBadge}</div>
            {progBar}
            <div style={{ fontSize: 12, color: CLR.textMuted, textAlign: "center" }}>{rem > 0 ? rem + " word" + (rem !== 1 ? "s" : "") + " remaining" : "✨ All found!"}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2, marginTop: 4 }}>Words {roundCat !== "misc" && <span style={{ color: T.a2 }}>{catIcon(roundCat)}</span>}</div>
            {chips}
            {bonusWords.size > 0 && <div style={{ fontSize: 11, color: T.a4 }}>+{bonusWords.size} bonus word{bonusWords.size !== 1 ? "s" : ""}</div>}
            <div style={{ flex: 1 }} />
            {btns}
            <button onClick={() => setSoundOn(!soundOn)} aria-label={soundOn ? "Mute" : "Unmute"} style={{ background: "none", border: "none", fontSize: 12, textAlign: "center", color: CLR.textMuted, cursor: "pointer", padding: "4px 0", fontFamily: "inherit" }}>{soundOn ? "🔊" : "🔇"}</button>
          </div>
          {/* Center: grid */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
            {selPreview}
            {gridEl}
          </div>
          {/* Right sidebar */}
          <div style={{ width: S.sideW, display: "flex", flexDirection: "column", gap: S.sectionGap, paddingTop: 6, flexShrink: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2 }}>Definition</div>
            {defPanel}
            <div style={{ fontSize: 11, fontWeight: 600, color: CLR.textMuted, textTransform: "uppercase", letterSpacing: 2, marginTop: 6 }}>Found ({found.size}/{words.length}){bonusWords.size > 0 ? " + " + bonusWords.size + " bonus" : ""}</div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
              {[...found].reverse().map(w => (
                <div key={w} onClick={() => { setDefWord(w); setDefn(DEFS[w]) }} style={{ padding: "6px 10px", borderRadius: 8, background: T.bg2 + "99", border: "1px solid " + T.bd, cursor: "pointer" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: T.a5 }}>{w}</div>
                  <div style={{ fontSize: 11, color: CLR.textMuted, marginTop: 1 }}>{DEFS[w]}</div>
                </div>
              ))}
              {[...bonusWords].reverse().map(w => (
                <div key={"b-" + w} onClick={() => { setDefWord(w); setDefn(DEFS[w]) }} style={{ padding: "6px 10px", borderRadius: 8, background: T.a4 + "08", border: "1px solid " + T.a4 + "25", cursor: "pointer" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: T.a4 }}>{w} <span style={{ fontSize: 11, fontWeight: 400 }}>bonus</span></div>
                  <div style={{ fontSize: 11, color: CLR.textMuted, marginTop: 1 }}>{DEFS[w]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {modalEl}
        <Styles t={T} useSimplifiedRendering={useSimplifiedRendering} cssCapabilities={cssCapabilities} />
      </div>
    );
  }

  // ═══════════════════ PHONE / SINGLE COLUMN ═══════════════════
  return (
    <div style={base} onMouseUp={hE}>
      <Orbs t={T} />{overlays}{toastEls}
      <div style={{ position: "relative", zIndex: 1, width: "100%", margin: "0 auto", padding: S.pageGutter + "px", paddingTop: `calc(${S.pageGutter}px + env(safe-area-inset-top))`, paddingBottom: `calc(${S.pageGutter}px + env(safe-area-inset-bottom))`, display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden", boxSizing: "border-box" }}>
        {/* Row 1: Header — logo centered, sound left, menu right */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", flexShrink: 0 }}>
          <button onClick={() => setSoundOn(!soundOn)} aria-label={soundOn ? "Mute" : "Unmute"} style={{ minWidth: 36, minHeight: 36, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: CLR.textMuted, fontSize: 16, cursor: "pointer", padding: 0 }}>{soundOn ? "🔊" : "🔇"}</button>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div className={useSimplifiedRendering ? "" : "grdtxt"} style={{ fontSize: 16, fontWeight: 900, background: useSimplifiedRendering ? T.a1 : "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a3) + "," + wa(T.a2) + ")", color: useSimplifiedRendering ? T.a1 : undefined, letterSpacing: 3 }}>LEXICON</div>
            {daily && <span style={{ fontSize: 11, padding: "2px 6px", borderRadius: 5, background: T.a4 + "20", color: T.a4, fontWeight: 700 }}>DAILY</span>}
          </div>
          {menuBtn("☰", "Menu", () => setMenu(true))}
        </div>
        {/* Row 2: Status — badges + progress */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 0", flexShrink: 0 }}>
          {badge("💎", score, T.a4, "Score")}
          {badge("🔥", combo + "x", T.a3, "Combo")}
          {timerBadge}
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: CLR.textSoft, fontFamily: "monospace" }}>{found.size}/{words.length}</span>
        </div>
        {/* Row 3: Target words */}
        <div style={{ flexShrink: 0, padding: "3px 0" }}>{chips}</div>
        {/* Row 4: Selection preview — ALWAYS reserved height */}
        <div aria-live="polite" style={{ textAlign: "center", fontSize: 15, fontWeight: 700, letterSpacing: 3, color: T.a1, height: 24, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, textShadow: sel.length > 0 ? "0 0 12px " + T.a1 + "40" : "none" }}>{sel.length > 0 ? selWord : ""}</div>
        {/* Row 5: Grid — fills remaining space */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 0, touchAction: "none" }}>{gridEl}</div>
        {/* Row 6: Bottom panel — definition + actions combined */}
        <div style={{ flexShrink: 0, background: T.bg2 + "dd", border: "1px solid " + T.bd, borderRadius: 10, padding: "6px 10px", marginTop: 2 }}>
          {defWord ? (
            <div key={defWord} style={{ animation: "fadeSlide .35s ease", marginBottom: 3 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: bonusWords.has(defWord) ? T.a4 : T.a1 }}>{defWord}</span>
                <span style={{ fontSize: 11, color: CLR.textMuted, fontFamily: "monospace" }}>{defWord.length}L {catIcon(CATS[defWord])}</span>
                {bonusWords.has(defWord) && <span style={{ fontSize: 11, color: T.a4, fontWeight: 700 }}>BONUS</span>}
              </div>
              <div style={{ fontSize: 12, color: CLR.textSoft, lineHeight: 1.3 }}>{defn}</div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: CLR.textMuted, padding: "1px 0", marginBottom: 3 }}>
              {found.size === 0 ? "Swipe letters to find words" : "Tap found words for definitions"}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 11, color: CLR.textMuted, fontFamily: "monospace" }}>Lv{xpLevel}</span>
              {roundCat !== "misc" && <span style={{ fontSize: 12 }}>{catIcon(roundCat)}</span>}
              {bonusWords.size > 0 && <span style={{ fontSize: 11, color: T.a4 }}>+{bonusWords.size}</span>}
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={() => start(di, md, ti)} aria-label="Shuffle" title="Shuffle" style={{ display: "flex", alignItems: "center", gap: 3, minHeight: 32, padding: "5px 10px", borderRadius: 8, border: "1px solid " + T.bd, background: T.bg2 + "cc", color: CLR.textSoft, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", outline: "none" }}>🔀 Shuffle</button>
              <button onClick={() => { setScore(0); setLevel(1); start(di, md, ti) }} aria-label="New Game" title="New Game" style={{ display: "flex", alignItems: "center", gap: 3, minHeight: 32, padding: "5px 10px", borderRadius: 8, border: "1px solid " + T.a1 + "40", background: T.a1 + "22", color: CLR.textSoft, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", outline: "none" }}>✨ New</button>
              <button onClick={doHint} aria-label="Hint" title="Hint" style={{ display: "flex", alignItems: "center", gap: 3, minHeight: 32, padding: "5px 10px", borderRadius: 8, border: "1px solid " + T.bd, background: T.bg2 + "cc", color: CLR.textSoft, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", outline: "none" }}>💡 Hint</button>
            </div>
          </div>
        </div>
      </div>
      {modalEl}
      <Styles t={T} useSimplifiedRendering={useSimplifiedRendering} cssCapabilities={cssCapabilities} />
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ══════════════════════════════════════════════════════════
function Orbs({ t }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", overflow: "hidden" }} aria-hidden="true">
      {t.o.map((c, i) => (<div key={i} style={{ position: "absolute", borderRadius: "50%", filter: "blur(55px)", opacity: 0.07, width: 200 + i * 25, height: 200 + i * 25, background: c, top: i === 0 ? "-40px" : i === 1 ? "38%" : undefined, bottom: i === 2 ? "-25px" : undefined, left: i === 0 ? "-40px" : i === 2 ? "18%" : undefined, right: i === 1 ? "-25px" : undefined, animation: "orbF " + (13 + i * 3) + "s ease-in-out infinite" }} />))}
    </div>
  );
}

function Toast({ t, text, isPhone, useSimplifiedRendering, isColorLimitedBrowser }) {
  const isBig = text.includes("COMBO") || text.includes("LEGENDARY") || text.includes("UNSTOPPABLE") || text.includes("GODLIKE") || text.includes("FIRE") || text.includes("BONUS");
  const a1 = isColorLimitedBrowser ? boostHex(t.a1) : t.a1;
  const a4 = isColorLimitedBrowser ? boostHex(t.a4) : t.a4;
  return (<div role="alert" aria-live="polite" className={useSimplifiedRendering ? "" : "grdtxt"} style={{ position: "fixed", top: "13%", left: "50%", transform: "translate(-50%,-50%)", fontSize: isBig ? (isPhone ? 24 : 30) : (isPhone ? 20 : 26), fontWeight: 800, zIndex: 200, pointerEvents: "none", background: useSimplifiedRendering ? a1 : "linear-gradient(135deg," + a4 + "," + a1 + ")", color: useSimplifiedRendering ? a1 : undefined, filter: "drop-shadow(0 0 " + (isBig ? 24 : 16) + "px " + a1 + "90)", animation: "toastIn .5s cubic-bezier(.34,1.56,.64,1)", letterSpacing: isBig ? 3 : 1, whiteSpace: "nowrap" }}>{text}</div>);
}
function FP({ pts, t }) { return (<div aria-hidden="true" style={{ position: "fixed", top: "30%", left: "50%", fontSize: 22, fontWeight: 800, color: t.a4, pointerEvents: "none", zIndex: 150, textShadow: "0 0 10px " + t.a4 + "90", animation: "scoreUp 1.1s ease-out forwards" }}>+{pts}</div>) }

function Mdl({ t, S, score, mc, wc, hints, diff, md, next, close, bonus, timed, timeLeft, daily, isTouch, useSimplifiedRendering, isColorLimitedBrowser }) {
  const stars = hints === 0 ? 3 : hints <= 2 ? 2 : 1;
  const timeUp = timed && timeLeft <= 0;
  const title = timeUp ? "Time's Up!" : daily ? "Daily Complete!" : "Level Complete!";
  function boost(hex) { return isColorLimitedBrowser ? boostHex(hex) : hex; }
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(0,0,0,.75)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn .3s" }} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div role="dialog" aria-label={title} style={{ background: t.bg2, border: "1px solid " + t.bd, borderRadius: 18, padding: S.modalPad, textAlign: "center", maxWidth: S.modalW, width: "92%", boxShadow: "0 16px 40px rgba(0,0,0,.5)", animation: "modalPop .4s cubic-bezier(.34,1.56,.64,1)" }}>
        <div className={useSimplifiedRendering ? "" : "grdtxt"} style={{ fontSize: 24, fontWeight: 900, background: useSimplifiedRendering ? boost(timeUp ? t.a3 : t.a4) : "linear-gradient(135deg," + boost(timeUp ? t.a3 : t.a4) + "," + boost(timeUp ? t.a1 : t.a3) + ")", color: useSimplifiedRendering ? boost(timeUp ? t.a3 : t.a4) : undefined }}>{title}</div>
        {!timeUp && <div style={{ fontSize: 30, margin: "8px 0" }} aria-label={stars + " out of 3 stars"}>{[1, 2, 3].map(i => (<span key={i} style={{ margin: "0 3px", animation: "starPop .5s cubic-bezier(.34,1.56,.64,1) " + (i * 0.2) + "s forwards", opacity: 0, display: "inline-block" }}>{i <= stars ? "⭐" : "☆"}</span>))}</div>}
        <div style={{ display: "flex", justifyContent: "center", gap: 16, margin: "10px 0", flexWrap: "wrap" }}>
          {[{ n: score, l: "Score" }, { n: mc + "x", l: "Best Combo" }, { n: wc, l: "Words" }, { n: bonus || 0, l: "Bonus" }].map((s, i) => (<div key={i}><div style={{ fontFamily: "monospace", fontSize: 18, fontWeight: 700, color: t.a2 }}>{s.n}</div><div style={{ fontSize: 11, color: CLR.textMuted, letterSpacing: 1 }}>{s.l}</div></div>))}
        </div>
        <div style={{ fontSize: 12, color: CLR.textMuted, margin: "4px 0" }}>{diff.l} · {md === "cascade" ? "Cascade" : "Classic"}{timed ? " · Timed" : ""}</div>
        <button onClick={next} style={{ display: "inline-block", fontSize: 15, fontWeight: 700, padding: "12px 28px", minHeight: isTouch ? 48 : 44, borderRadius: 12, background: "linear-gradient(135deg," + boost(t.a1) + "," + boost(t.a2) + ")", color: t.bg, cursor: "pointer", marginTop: 10, boxShadow: "0 4px 14px " + boost(t.a1) + "40", border: "none", fontFamily: "inherit" }}>{timeUp ? "Try Again ↻" : "Next Level ➞"}</button>
      </div>
    </div>
  );
}

function Styles({ t, useSimplifiedRendering, cssCapabilities }) {
  const gradTextFilter = useSimplifiedRendering ? "none" : "saturate(1.3) brightness(1.05)";
  return (
    <style>{`
*,*::before,*::after{box-sizing:border-box}
*::-webkit-scrollbar{display:none}
*:focus-visible{outline:2px solid ${t.a1};outline-offset:2px}

/* Gradient text - with fallback for browsers that don't support background-clip */
.grdtxt{
  -webkit-background-clip:text!important;
  background-clip:text!important;
  -webkit-text-fill-color:transparent!important;
  color:transparent!important;
  filter:${gradTextFilter}!important;
  -webkit-filter:${gradTextFilter}!important;
  transform:translateZ(0)!important;
  will-change:background!important;
}

/* Fallback: If background-clip not supported, use solid color */
@supports not ((background-clip: text) or (-webkit-background-clip: text)) {
  .grdtxt {
    color: ${t.a1}!important;
    -webkit-text-fill-color: ${t.a1}!important;
    filter: none!important;
    -webkit-filter: none!important;
  }
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important}}
@keyframes selPulse{0%,100%{box-shadow:0 0 18px ${t.gl},0 0 5px ${t.a1}80}50%{box-shadow:0 0 30px ${t.gl},0 0 12px ${t.a1}a0}}
@keyframes waveCell{0%{transform:scale(1)}30%{transform:scale(1.45);box-shadow:0 0 28px ${t.a5}90}55%{transform:scale(0.92)}100%{transform:scale(1)}}
@keyframes bonusPop{0%{transform:scale(1)}50%{transform:scale(1.3);box-shadow:0 0 22px ${t.a4}80}100%{transform:scale(1)}}
@keyframes hintPulse{0%,100%{box-shadow:0 0 22px ${t.a4},0 0 40px ${t.a4}60}50%{box-shadow:0 0 36px ${t.a4},0 0 65px ${t.a4}80}}
@keyframes badShake{0%,100%{transform:translateX(0)}12%{transform:translateX(-6px)}25%{transform:translateX(6px)}37%{transform:translateX(-4px)}50%{transform:translateX(4px)}62%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
@keyframes popOut{0%{transform:scale(1);opacity:1;filter:brightness(1) blur(0px)}15%{transform:scale(1.35);opacity:1;filter:brightness(2.5) blur(0px)}35%{transform:scale(1.65) rotate(8deg);opacity:0.85;filter:brightness(1.8) blur(0.5px)}60%{transform:scale(0.4) rotate(-15deg);opacity:0.3;filter:brightness(1) blur(2px)}100%{transform:scale(0) rotate(-30deg);opacity:0;filter:brightness(0.5) blur(4px)}}
@keyframes toastIn{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}50%{transform:translate(-50%,-50%) scale(1.1)}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
@keyframes scoreUp{0%{opacity:1;transform:translateX(-50%) scale(.5)}35%{opacity:1;transform:translateX(-50%) translateY(-24px) scale(1.2)}100%{opacity:0;transform:translateX(-50%) translateY(-50px) scale(.6)}}
@keyframes fadeIn{0%{opacity:0}100%{opacity:1}}
@keyframes modalPop{0%{transform:scale(.65);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes starPop{0%{transform:scale(0) rotate(-30deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
@keyframes orbF{0%,100%{transform:translate(0,0)}33%{transform:translate(10px,-14px)}66%{transform:translate(-7px,8px)}}
@keyframes fadeSlide{0%{opacity:0;transform:translateY(5px)}100%{opacity:1;transform:translateY(0)}}
@keyframes confFall{0%{transform:translateY(0) rotate(0);opacity:1}80%{opacity:0.8}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}
`}</style>
  );
}

// ══════════════════════════════════════════════════════════
// DEFAULT EXPORT
// ══════════════════════════════════════════════════════════
export default function Game() {
  return (
    <ErrorBoundary>
      <GameInner />
    </ErrorBoundary>
  );
}
