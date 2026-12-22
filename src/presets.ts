import type { PresetCategory } from "./utils/sceneStats";

export interface HoloPreset {
  id: string;
  index: string;
  shortLabel: string;
  title: string;
  category: Exclude<PresetCategory, "All">;
  description: string;
  partCount: number;
  accent: string;
  promptHint: string;
  code: string;
}

export const HOLO_PRESETS: HoloPreset[] = [
  {
    id: "jet-turbine",
    index: "01",
    shortLabel: "01 JET TURBINE",
    title: "TF-900 Jet Turbine",
    category: "Aerospace",
    description:
      "High-bypass dual-spool turbofan featuring a revolved nacelle cowl, 18-blade instanced fan, axial compressor, plasma combustor, and fuel manifolds.",
    partCount: 24,
    accent: "#06B6D4",
    promptHint: "High-bypass dual-spool turbofan propulsion core",
    code: `root = HoloScene("TF-900 JET TURBINE", "High-Bypass Dual-Spool Turbofan Core", "#06b6d4", 11.4, [driveShaft, spinnerCone, spinnerTip, fanHub, lpCompressor, hpCompressor, statorRing, combustorFlame, hpTurbine, lpTurbine, mixerCone, pylonFairing, pylonStrut], [intakeGyro, exhaustField], [intakeAir, afterburnerPlume], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSpinner, calFan, calShaft, calCompressor, calCombustor, calTurbine, calNozzle, calNacelle], [fanAssembly], [fanBlades, hpBlades, turbineFins], [nacelleLathe, coreLathe, exhaustBell], [fuelManifold, bleedDuct], [mThrust, mBpr, mRpm, mTemp], [bCoreFlow], cutSpec)
driveShaft = HoloPart("drive_shaft", "Dual-Spool Titanium Shaft", "cylinder", "#cbd5e1", 0.0, 0, 0, 0, 0, 1.5708, 0.24, 6.4, 0.24, "metallic", "spinX", 0, 0, 0)
spinnerCone = HoloPart("spinner_cone", "Aerodynamic Nose Spinner", "cone", "#e2e8f0", -3.22, 0, 0, 0, 0, 1.5708, 0.86, 1.24, 0.86, "metallic", "spinX", -3.5, 0, 0)
spinnerTip = HoloPart("spinner_tip", "Anti-Ice Spinner Collar", "ring", "#00f0ff", -2.74, 0, 0, 0, 1.5708, 0, 0.72, 0.72, 0.16, "neon", "spinX", -3.1, 0, 0)
fanHub = HoloPart("fan_hub", "Ti-6Al-4V Fan Hub", "cylinder", "#64748b", -2.42, 0, 0, 0, 0, 1.5708, 0.96, 0.68, 0.96, "metallic", "spinX", -2.2, 0, 0)
lpCompressor = HoloPart("lp_compressor", "Low-Pressure Booster Drum", "cylinder", "#64748b", -1.35, 0, 0, 0, 0, 1.5708, 1.98, 1.04, 1.98, "metallic", "spinX", -1.15, 0, 0)
hpCompressor = HoloPart("hp_compressor", "10-Stage HP Axial Compressor", "cylinder", "#475569", -0.22, 0, 0, 0, 0, 1.5708, 1.56, 1.16, 1.56, "metallic", "spinX", -0.2, 0, 0)
statorRing = HoloPart("stator_ring", "Variable Stator Vane Ring", "ring", "#38bdf8", -0.8, 0, 0, 0, 1.5708, 0, 1.85, 1.85, 0.24, "metallic", "none", -0.75, 1.6, 0)
combustorFlame = HoloPart("combustor_flame", "Plasma Ignition Ring", "torus", "#f97316", 0.78, 0, 0, 0, 1.5708, 0, 1.48, 1.48, 0.86, "neon", "pulse", 0.72, 0, 0)
hpTurbine = HoloPart("hp_turbine", "Single-Crystal HP Turbine", "gear", "#d97706", 1.62, 0, 0, 0, 1.5708, 0, 0.92, 0.92, 0.42, "metallic", "spinX", 1.55, 0, 0)
lpTurbine = HoloPart("lp_turbine", "Low-Pressure Drive Stages", "gear", "#64748b", 2.38, 0, 0, 0, 1.5708, 0, 1.12, 1.12, 0.56, "metallic", "spinX", 2.35, 0, 0)
mixerCone = HoloPart("mixer_cone", "Chevron Exhaust Plug", "cone", "#94a3b8", 3.45, 0, 0, 0, 0, -1.5708, 1.02, 1.42, 1.02, "metallic", "none", 3.4, 0, 0)
pylonFairing = HoloPart("pylon_fairing", "Aerodynamic Pylon Saddle", "box", "#64748b", -0.55, 2.02, 0, 0, 0, 0, 2.65, 0.24, 0.52, "metallic", "none", -0.4, 2.75, 0)
pylonStrut = HoloPart("pylon_strut", "Swept Titanium Wing Pylon", "box", "#94a3b8", -0.18, 2.45, 0, 0, 0, 0.14, 2.05, 0.54, 0.24, "metallic", "none", 0, 3.35, 0)
fanAssembly = HoloGroup("fan_assembly", "Front Fan Rotor Group", -2.42, 0, 0, 0, 0, 0, "spinX", -2.2, 0, 0, [fanBlades])
fanBlades = HoloArray("fan_blades", "Wide-Chord Fan Blades", "box", 18, "radial", 1.05, 0.2, "x", "#38bdf8", 0.08, 1.38, 0.34, 0.32, 0, 0, "metallic", "none", 1.45)
hpBlades = HoloArray("hp_blades", "HP Compressor Discs", "ring", 6, "linear", 0, 0.22, "x", "#94a3b8", 1.35, 1.35, 0.12, 0, 1.5708, 0, "metallic", "spinX", 0.65)
turbineFins = HoloArray("turbine_fins", "Exhaust Acoustic Chevrons", "cone", 14, "radial", 1.02, 0.18, "x", "#f59e0b", 0.16, 0.42, 0.16, 0, 0, -1.5708, "metallic", "none", 1.65)
nacelleLathe = HoloLathe("nacelle_outer", "Laminar Bypass Nacelle", [1.82, -3.25, 2.06, -2.55, 2.12, -1.45, 1.98, -0.35, 1.72, 0.45], 44, "#0ea5e9", 0, 0, 0, 0, 0, -1.5708, "glass", "none", 0, 2.45, 0)
coreLathe = HoloLathe("core_cowl", "Hot-Core Acoustic Shroud", [1.18, -0.1, 1.34, 0.6, 1.28, 1.5, 1.06, 2.35], 36, "#38bdf8", 0, 0, 0, 0, 0, -1.5708, "hologram", "none", 0.5, -2.1, 0)
exhaustBell = HoloLathe("exhaust_bell", "Vectoring Exhaust Cone", [1.12, 2.15, 0.98, 2.85, 0.84, 3.38], 36, "#475569", 0, 0, 0, 0, 0, -1.5708, "metallic", "none", 3.6, 0, 0)
fuelManifold = HoloTube("fuel_manifold", "Kerosene Injection Manifold", [-0.6, 1.18, 0.85, 0.25, 1.05, 0.95, 0.78, 0.88, 0.62, 0.78, -0.88, 0.62, 0.25, -1.02, 0.85], 0.065, "#f97316", "neon", 1.9, 0.6, 1.8, 1.2)
bleedDuct = HoloTube("bleed_duct", "High-Pressure Air Bleed Line", [-1.05, 1.05, -0.78, -0.1, 1.22, -0.92, 0.85, 1.12, -0.86, 1.65, 0.86, -0.72], 0.075, "#38bdf8", "metallic", 1.2, 0.4, 1.6, -1.4)
intakeGyro = HoloRing("intake_gyro", 2.55, 0.022, "#00f0ff", 1.5708, 0, 0.75, 0)
exhaustField = HoloRing("exhaust_field", 1.85, 0.024, "#f59e0b", 1.5708, 0.08, 1.25, 0)
intakeAir = HoloParticles("intake_air", "orbit", "#38bdf8", 320, 3.25, 0.85)
afterburnerPlume = HoloParticles("afterburner_plume", "exhaust", "#f97316", 520, 1.2, 2.4)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "RPM Thrust", "speed", 0, 3, 1.15, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calSpinner = HoloCallout("spinner_cone", "Aerodynamic Nose Spinner", "Anti-icing heated titanium cone channeling intake air smoothly into the 18-blade bypass fan.")
calFan = HoloCallout("fan_blades", "18-Blade Wide-Chord Fan", "Hollow diffusion-bonded Ti-6Al-4V blades generating 82% of net forward thrust at 9.4:1 bypass ratio.")
calShaft = HoloCallout("drive_shaft", "Concentric Dual-Spool Shaft", "Counter-rotating hollow nickel-alloy shaft mechanically linking the low-pressure turbine to the front fan.")
calCompressor = HoloCallout("hp_compressor", "10-Stage Axial Compressor", "Compresses core airflow to 48:1 pressure ratio at 14,200 RPM prior to annular fuel injection.")
calCombustor = HoloCallout("combustor_flame", "Annular Plasma Combustor", "Low-NOx twin-annular staged combustion ring sustaining 1,920 K thermal equilibrium.")
calTurbine = HoloCallout("hp_turbine", "Single-Crystal HP Turbine", "Film-cooled nickel-superalloy gear stage extracting 65 MW of shaft power.")
calNozzle = HoloCallout("mixer_cone", "Chevron Exhaust Core", "Acoustic scalloped exhaust plug mixing hot core flow with cool bypass air to cut noise by 6 dB.")
calNacelle = HoloCallout("nacelle_outer", "Laminar Bypass Cowling", "Revolved composite nacelle with integrated acoustic honeycomb liner and aerodynamic pylon.")
mThrust = HoloMetric("m_thrust", "Max Thrust", 412, "kN", "exhaust_bell", "speed", 0.9)
mBpr = HoloMetric("m_bpr", "Bypass Ratio", 9.4, ":1", "nacelle_outer", "none", 0)
mRpm = HoloMetric("m_rpm", "Core RPM", 14200, "rpm", "hp_compressor", "speed", 0.75)
mTemp = HoloMetric("m_temp", "TIT Temp", 1920, "K", "combustor_flame", "speed", 0.35)
bCoreFlow = HoloBeam("b_core_flow", "spinner_cone", "mixer_cone", "#00f0ff", "pulse")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "fusion-reactor",
    index: "02",
    shortLabel: "02 FUSION REACTOR",
    title: "ARC-7 Tokamak",
    category: "Energy",
    description:
      "ITER-class superconducting tokamak with 12 instanced REBCO D-coils, revolved cryostat plinth, cryogenic He loops, and suspended D-T plasma torus.",
    partCount: 22,
    accent: "#F59E0B",
    promptHint: "ITER-class 12-coil tokamak magnetic confinement fusion core",
    code: `root = HoloScene("ARC-7 TOKAMAK", "12-Coil Toroidal Magnetic Confinement Core", "#f59e0b", 11.6, [cryostatFloor, solenoidCore, solenoidCapTop, solenoidCapBot, plasmaTorus, vacuumVessel, divertorRing, nbiDuct, nbiBox, rfPortDuct, rfPortHousing, diagSpire, diagSensor], [pfRingUpper, pfRingLower, pfRingEquator], [plasmaVortex, magneticSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSolenoid, calPlasma, calTfCoil, calDivertor, calInjector, calVessel], [solenoidGroup], [tfCoils, cryoPillars, pfFasteners], [cryostatCrown, plinthSkirt], [coolantLoopA, coolantLoopB], [mTemp, mField, mGain, mCurrent], [bNbi, bRf], cutSpec)
cryostatFloor = HoloPart("cryostat_floor", "Reinforced Cryostat Plinth", "cylinder", "#334155", 0, -2.42, 0, 0, 0, 0, 6.2, 0.28, 6.2, "metallic", "none", 0, -3.0, 0)
solenoidCore = HoloPart("solenoid_core", "Central Solenoid Stack", "cylinder", "#0284c7", 0, -0.1, 0, 0, 0, 0, 1.18, 4.2, 1.18, "metallic", "spinY", 0, 0, 0)
solenoidCapTop = HoloPart("solenoid_cap_top", "Upper Flux Inducer Collar", "ring", "#00f0ff", 0, 2.15, 0, 1.5708, 0, 0, 1.25, 1.25, 0.16, "neon", "pulse", 0, 2.85, 0)
solenoidCapBot = HoloPart("solenoid_cap_bot", "Lower Flux Inducer Collar", "ring", "#00f0ff", 0, -2.02, 0, 1.5708, 0, 0, 1.25, 1.25, 0.16, "neon", "pulse", 0, -2.35, 0)
plasmaTorus = HoloPart("plasma_torus", "Deuterium-Tritium Plasma", "torus", "#f97316", 0, -0.1, 0, 1.5708, 0, 0, 4.05, 4.05, 2.02, "neon", "pulse", 0, 0.35, 0)
vacuumVessel = HoloPart("vacuum_vessel", "Double-Wall Vacuum Vessel", "torus", "#38bdf8", 0, -0.1, 0, 1.5708, 0, 0, 4.16, 4.16, 2.95, "glass", "none", 0, 1.75, 0)
divertorRing = HoloPart("divertor_ring", "Tungsten Heat Divertor", "torus", "#b45309", 0, -1.24, 0, 1.5708, 0, 0, 4.02, 4.02, 0.62, "metallic", "none", 0, -1.85, 0)
nbiDuct = HoloPart("nbi_duct", "Neutral Beam Injection Duct", "cylinder", "#64748b", 3.12, -0.1, 0.52, 0, 0, 1.5708, 0.54, 1.38, 0.54, "metallic", "none", 2.8, 0.2, 0.4)
nbiBox = HoloPart("nbi_box", "1 MeV Neutral Beam Accelerator", "box", "#334155", 4.08, -0.1, 0.52, 0, 0, 0, 1.08, 1.02, 0.88, "metallic", "none", 3.6, 0.2, 0.4)
rfPortDuct = HoloPart("rf_port_duct", "ICRH Waveguide Feed Duct", "cylinder", "#64748b", -3.12, -0.1, -0.52, 0, 0, 1.5708, 0.48, 1.38, 0.48, "metallic", "none", -2.8, 0.2, -0.4)
rfPortHousing = HoloPart("rf_port_housing", "RF Heating Launcher Module", "box", "#475569", -4.02, -0.1, -0.52, 0, 0, 0, 0.94, 0.92, 0.82, "metallic", "none", -3.6, 0.2, -0.4)
diagSpire = HoloPart("diag_spire", "Thomson Scattering Mast", "cylinder", "#94a3b8", 0, 2.58, 0, 0, 0, 0, 0.24, 0.72, 0.24, "metallic", "none", 0, 3.2, 0)
diagSensor = HoloPart("diag_sensor", "Laser Plasma Diagnostics Array", "octahedron", "#00f0ff", 0, 3.12, 0, 0, 0, 0, 0.44, 0.52, 0.44, "neon", "float", 0, 3.65, 0)
solenoidGroup = HoloGroup("solenoid_grp", "CS Flux Stack Assembly", 0, 0, 0, 0, 0, 0, "none", 0, 2.2, 0, [diagSpire])
tfCoils = HoloArray("tf_coils", "12x REBCO D-Coils", "torus", 12, "radial", 2.08, 0.2, "y", "#94a3b8", 1.95, 2.75, 0.34, 0, 0, 0, "metallic", "none", 1.85)
cryoPillars = HoloArray("cryo_pillars", "Cryostat Support Columns", "cylinder", 6, "radial", 2.95, 0.2, "y", "#475569", 0.22, 4.05, 0.22, 0, 0, 0, "metallic", "none", 1.55)
pfFasteners = HoloArray("pf_fasteners", "PF Coil Anchor Clamps", "box", 16, "radial", 3.45, 0.15, "y", "#f59e0b", 0.22, 0.18, 0.22, 0, 0, 0, "neon", "none", 1.4)
cryostatCrown = HoloLathe("cryostat_crown", "Upper Cryostat Bell Crown", [0.85, 2.25, 1.85, 2.08, 2.65, 1.85, 3.25, 1.45], 40, "#475569", 0, 0, 0, 0, 0, 0, "glass", "none", 0, 2.85, 0)
plinthSkirt = HoloLathe("plinth_skirt", "Bioshield Pedestal Collar", [2.35, -2.28, 2.75, -2.02, 2.55, -1.78], 40, "#475569", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -2.4, 0)
coolantLoopA = HoloTube("coolant_loop_a", "Liquid Helium Cryo Loop A", [1.5, -1.8, 2.8, 2.8, -0.9, 2.6, 3.1, 0.6, 2.1, 2.4, 1.65, 1.4], 0.08, "#00f0ff", "neon", 1.8, 1.8, 0.4, 1.8)
coolantLoopB = HoloTube("coolant_loop_b", "Liquid Helium Cryo Loop B", [-1.5, -1.8, -2.8, -2.8, -0.9, -2.6, -3.1, 0.6, -2.1, -2.4, 1.65, -1.4], 0.08, "#38bdf8", "neon", 1.8, -1.8, 0.4, -1.8)
pfRingUpper = HoloRing("pf_ring_upper", 3.55, 0.055, "#0ea5e9", 1.5708, 0, 0.45, 1.48)
pfRingLower = HoloRing("pf_ring_lower", 3.55, 0.055, "#0ea5e9", 1.5708, 0, -0.45, -1.68)
pfRingEquator = HoloRing("pf_ring_equator", 3.92, 0.045, "#f59e0b", 1.5708, 0, 0.65, -0.1)
plasmaVortex = HoloParticles("plasma_vortex", "vortex", "#f97316", 540, 2.25, 1.75)
magneticSparks = HoloParticles("magnetic_sparks", "spark", "#38bdf8", 240, 3.85, 0.95)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Plasma Flux", "speed", 0, 3, 1.2, "x")
cBloom = HoloControl("ctrl_bloom", "Core Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calSolenoid = HoloCallout("solenoid_core", "Central Solenoid Backbone", "13-Tesla pulsed superconducting transformer inducing a 15 MA toroidal plasma current.")
calPlasma = HoloCallout("plasma_torus", "Deuterium-Tritium Plasma", "Magnetically suspended ionized core sustaining 150 million Kelvin fusion ignition at Q > 10 gain.")
calTfCoil = HoloCallout("tf_coils", "12x REBCO Superconducting Coils", "Twelve symmetrical rare-earth barium copper oxide magnets cooled to 20 K generating 12.2 T confinement.")
calDivertor = HoloCallout("divertor_ring", "Tungsten Heat Divertor", "Actively water-cooled monoblock exhaust trough extracting helium ash and 20 MW/m2 thermal flux.")
calInjector = HoloCallout("nbi_box", "1 MeV Neutral Beam Injector", "Shielded negative-ion accelerator injecting high-energy deuterium atoms tangentially into the plasma.")
calVessel = HoloCallout("vacuum_vessel", "Double-Wall Vacuum Vessel", "Beryllium-lined stainless steel torus shielding superconducting magnets from 14.1 MeV fusion neutrons.")
mTemp = HoloMetric("m_temp", "Plasma Temp", 150, "MK", "plasma_torus", "speed", 0.5)
mField = HoloMetric("m_field", "On-Axis Field", 12.2, "T", "tf_coils", "none", 0)
mGain = HoloMetric("m_gain", "Fusion Gain Q", 11.4, "Q", "plasma_torus", "speed", 0.4)
mCurrent = HoloMetric("m_current", "Plasma Current", 15, "MA", "solenoid_core", "speed", 0.3)
bNbi = HoloBeam("b_nbi", "nbi_box", "plasma_torus", "#f97316", "laser")
bRf = HoloBeam("b_rf", "rf_port_housing", "plasma_torus", "#00f0ff", "arc")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "solar-system",
    index: "03",
    shortLabel: "03 SOLAR SYSTEM",
    title: "Helios Orrery",
    category: "Space",
    description:
      "Heliocentric orbital orrery spanning Mercury to Neptune with Saturn's ring complex, instanced asteroid belt, Voyager telemetry link, and solar corona.",
    partCount: 22,
    accent: "#38BDF8",
    promptHint: "Heliocentric orbital orrery with Galilean moons and telemetry",
    code: `root = HoloScene("HELIOS ORRERY", "Live Heliocentric Planetary Telemetry", "#38bdf8", 14.8, [sunCore, sunCorona, mercury, venus, earth, earthAtmo, moon, mars, jupiter, jupiterBand, europa, ioMoon, saturn, saturnRingA, saturnRingB, uranus, uranusRing, neptune, relayProbe, eclipticHub], [orbitMercury, orbitVenus, orbitEarth, orbitMars, orbitJupiter, orbitSaturn, orbitOuter], [deepStars, asteroidBelt], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSun, calEarth, calMars, calJupiter, calSaturn, calNeptune], [saturnGrp], [asteroidRocks], [], [voyagerTraj], [mAu, mSolar, mPlanets, mVel], [bEarthProbe, bSunProbe], cutSpec)
sunCore = HoloPart("sun_core", "G-Type Solar Photosphere", "sphere", "#fbbf24", 0, 0, 0, 0, 0, 0, 2.15, 2.15, 2.15, "neon", "spinY", 0, 0, 0)
sunCorona = HoloPart("sun_corona", "Solar Magnetic Corona", "icosahedron", "#f97316", 0, 0, 0, 0, 0, 0, 2.48, 2.48, 2.48, "wireframe", "pulse", 0, 1.5, 0)
mercury = HoloPart("mercury", "Mercury", "sphere", "#94a3b8", 1.95, 0.04, 0.45, 0, 0, 0, 0.34, 0.34, 0.34, "metallic", "spinY", 1.2, 0.6, 0.3)
venus = HoloPart("venus", "Venus", "sphere", "#f59e0b", -1.9, -0.05, 1.85, 0, 0, 0, 0.52, 0.52, 0.52, "hologram", "spinY", -1.3, 0.8, 1.2)
earth = HoloPart("earth", "Terra // Earth", "sphere", "#0ea5e9", 2.55, 0.04, -2.1, 0.41, 0, 0, 0.62, 0.62, 0.62, "metallic", "spinY", 1.8, 1.2, -1.4)
earthAtmo = HoloPart("earth_atmo", "Earth Magnetosphere", "sphere", "#38bdf8", 2.55, 0.04, -2.1, 0, 0, 0, 0.78, 0.78, 0.78, "glass", "pulse", 1.8, 1.9, -1.4)
moon = HoloPart("moon", "Luna Satellite", "sphere", "#cbd5e1", 3.22, 0.22, -1.75, 0, 0, 0, 0.19, 0.19, 0.19, "hologram", "float", 2.5, 1.7, -1.2)
mars = HoloPart("mars", "Mars", "sphere", "#ef4444", -3.45, -0.08, -2.05, 0.44, 0, 0, 0.46, 0.46, 0.46, "hologram", "spinY", -2.2, 0.9, -1.3)
jupiter = HoloPart("jupiter", "Jupiter Gas Giant", "sphere", "#fb923c", 4.45, 0.12, 2.75, 0.05, 0, 0, 1.38, 1.28, 1.38, "metallic", "spinY", 2.6, 0.7, 1.7)
jupiterBand = HoloPart("jupiter_band", "Jovian Equatorial Belt", "ring", "#f97316", 4.45, 0.12, 2.75, 1.5708, 0, 0, 1.48, 1.48, 0.14, "neon", "spinY", 2.6, 1.5, 1.7)
europa = HoloPart("europa", "Europa Ice Moon", "sphere", "#e0f2fe", 5.45, 0.25, 2.25, 0, 0, 0, 0.18, 0.18, 0.18, "glass", "float", 3.4, 1.4, 1.2)
ioMoon = HoloPart("io_moon", "Io Volcanic Moon", "sphere", "#fde047", 3.55, -0.1, 3.35, 0, 0, 0, 0.16, 0.16, 0.16, "neon", "float", 2.0, 0.3, 2.4)
saturn = HoloPart("saturn", "Saturn", "sphere", "#eab308", -5.15, 0.22, 2.85, 0.47, 0, 0, 1.12, 1.02, 1.12, "metallic", "spinY", -2.9, 1.1, 1.6)
saturnRingA = HoloPart("saturn_ring_a", "Saturn Main Ice Ring", "ring", "#fde047", -5.15, 0.22, 2.85, 1.18, 0.28, 0, 1.95, 1.95, 0.08, "hologram", "spinY", -2.9, 1.9, 1.6)
saturnRingB = HoloPart("saturn_ring_b", "Cassini Outer Halo", "torus", "#38bdf8", -5.15, 0.22, 2.85, 1.18, 0.28, 0, 2.68, 2.68, 0.09, "wireframe", "spinY", -2.9, -1.1, 1.6)
uranus = HoloPart("uranus", "Uranus Ice Giant", "sphere", "#22d3ee", 1.15, -0.2, -6.45, 1.7, 0, 0, 0.78, 0.78, 0.78, "glass", "spinZ", 0.7, -1.2, -2.8)
uranusRing = HoloPart("uranus_ring", "Uranian Polar Ring", "ring", "#67e8f9", 1.15, -0.2, -6.45, 0.18, 0.4, 0, 1.24, 1.24, 0.06, "wireframe", "spinZ", 0.7, -1.9, -2.8)
neptune = HoloPart("neptune", "Neptune", "sphere", "#3b82f6", -4.85, -0.28, -5.55, 0.49, 0, 0, 0.76, 0.76, 0.76, "neon", "spinY", -2.5, -1.2, -2.6)
relayProbe = HoloPart("relay_probe", "Voyager Deep Telemetry Probe", "octahedron", "#00f0ff", 5.8, 1.45, -2.4, 0, 0, 0, 0.38, 0.48, 0.38, "neon", "float", 3.2, 2.2, -1.4)
eclipticHub = HoloPart("ecliptic_hub", "Heliospheric Compass Ring", "torus", "#0284c7", 0, -2.2, 0, 1.5708, 0, 0, 8.8, 8.8, 0.14, "wireframe", "spinY", 0, -2.4, 0)
saturnGrp = HoloGroup("saturn_grp", "Saturnian System", 0, 0, 0, 0, 0, 0, "none", 0, 0.4, 0, [])
asteroidRocks = HoloArray("asteroid_rocks", "Main Belt Planetoids", "octahedron", 28, "radial", 4.55, 0.15, "y", "#64748b", 0.14, 0.11, 0.16, 0.3, 0.6, 0.1, "metallic", "spinY", 1.4)
voyagerTraj = HoloTube("voyager_traj", "Grand Tour Trajectory", [2.55, 0.08, -2.1, 4.1, 0.45, 0.5, 4.7, 0.35, 2.4, 5.5, 1.0, 0.2, 5.8, 1.45, -2.4], 0.04, "#00f0ff", "neon", 1.6, 1.4, 1.2, -0.8)
orbitMercury = HoloRing("orb_mercury", 2.0, 0.015, "#64748b", 1.5708, 0.04, 1.2, 0)
orbitVenus = HoloRing("orb_venus", 2.65, 0.015, "#f59e0b", 1.5708, -0.03, 0.85, 0)
orbitEarth = HoloRing("orb_earth", 3.3, 0.02, "#00f0ff", 1.5708, 0.02, 0.6, 0)
orbitMars = HoloRing("orb_mars", 4.02, 0.016, "#ef4444", 1.5708, -0.04, 0.45, 0)
orbitJupiter = HoloRing("orb_jupiter", 5.23, 0.022, "#fb923c", 1.5708, 0.02, 0.28, 0)
orbitSaturn = HoloRing("orb_saturn", 5.95, 0.022, "#eab308", 1.5708, -0.05, 0.2, 0)
orbitOuter = HoloRing("orb_outer", 7.35, 0.018, "#3b82f6", 1.5708, 0.06, 0.14, 0)
deepStars = HoloParticles("deep_stars", "stars", "#93c5fd", 720, 14.5, 0.25)
asteroidBelt = HoloParticles("asteroid_belt", "orbit", "#38bdf8", 520, 4.65, 0.55)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Orbital Rate", "speed", 0, 3, 1, "x")
cBloom = HoloControl("ctrl_bloom", "Corona Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calSun = HoloCallout("sun_core", "Solar Photosphere", "Main-sequence G2V star containing 99.86% of total system mass with 5,778 K surface emission.")
calEarth = HoloCallout("earth", "Terra Biosphere", "1.00 AU habitable terrestrial planet shielded by a 50-microtesla dipolar magnetosphere.")
calMars = HoloCallout("mars", "Mars Orbital Sector", "1.52 AU iron-oxide desert world hosting Olympus Mons and Valles Marineris canyon rift.")
calJupiter = HoloCallout("jupiter", "Jupiter & Galilean System", "318 Earth-mass Jovian anchor orbited by subsurface-ocean Europa and volcanically active Io.")
calSaturn = HoloCallout("saturn", "Saturn Ring Complex", "Low-density gas giant encircled by a 282,000 km crystalline water-ice ring system.")
calNeptune = HoloCallout("neptune", "Neptune Ice Giant", "Supersonic methane-cloud giant at 30 AU marking the inner boundary of the Kuiper Belt.")
mAu = HoloMetric("m_au", "Span", 30.1, "AU", "neptune", "none", 0)
mSolar = HoloMetric("m_solar", "Photosphere", 5778, "K", "sun_core", "bloom", 0.2)
mPlanets = HoloMetric("m_planets", "Tracked Bodies", 12, "obj", "ecliptic_hub", "none", 0)
mVel = HoloMetric("m_vel", "Earth Velocity", 29.8, "km/s", "earth", "speed", 1.0)
bEarthProbe = HoloBeam("b_earth_probe", "earth", "relay_probe", "#00f0ff", "pulse")
bSunProbe = HoloBeam("b_sun_probe", "sun_core", "earth", "#fbbf24", "laser")
cutSpec = HoloCutaway("y", 0, false)`,
  },
  {
    id: "cyber-heart",
    index: "04",
    shortLabel: "04 CYBER HEART",
    title: "Synth-Cardiac V5",
    category: "Bio-Med",
    description:
      "Anatomically aligned biomechanical maglev heart with spline aortic arch, pulsing coronary arteries, carbon mitral valve, and neural pacemaker.",
    partCount: 22,
    accent: "#EC4899",
    promptHint: "Anatomically aligned biomechanical heart with aortic arch & vena cava",
    code: `root = HoloScene("SYNTH-CARDIAC V5", "Anatomical Biomechanical Maglev Heart Core", "#ec4899", 9.8, [septumCore, leftVentricle, rightVentricle, apexCone, leftAtrium, rightAtrium, mitralRing, tricuspidRing, branchBrachio, branchCarotid, branchSubclav, exoCuff, pacemakerPod, pacemakerCore, powerBattery], [cardiacPulseA, cardiacPulseB], [bioSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSeptum, calVentricle, calAorta, calVenaCava, calPulm, calMitral, calPacemaker], [], [valvePins], [], [aortaTube, venaCavaTube, pulmonaryTube, coronaryTubeA, coronaryTubeB], [mBpm, mFlow, mPress, mPwr], [bPaceLead], cutSpec)
septumCore = HoloPart("septum_core", "Maglev Interventricular Core", "cylinder", "#00f0ff", -0.02, -0.28, 0.06, 0, 0, -0.12, 0.34, 1.42, 0.34, "neon", "pulse", 0, 0, 0)
leftVentricle = HoloPart("left_ventricle", "Left Systemic Ventricle", "sphere", "#be123c", 0.34, -0.45, 0.02, 0, 0, -0.24, 1.38, 1.98, 1.24, "metallic", "pulse", 1.75, -0.45, 0.35)
rightVentricle = HoloPart("right_ventricle", "Right Pulmonary Ventricle", "sphere", "#1d4ed8", -0.46, -0.32, 0.24, 0, 0, 0.24, 1.12, 1.68, 1.04, "metallic", "pulse", -1.75, -0.35, 0.85)
apexCone = HoloPart("apex_cone", "Titanium Apex Impeller", "cone", "#9f1239", 0.08, -1.32, 0.08, 3.1416, 0, -0.14, 1.18, 1.05, 1.02, "metallic", "pulse", 0.25, -2.1, 0.15)
leftAtrium = HoloPart("left_atrium", "Left Oxygenated Atrium", "sphere", "#e11d48", 0.56, 0.62, -0.14, 0, 0, 0, 1.02, 0.92, 0.96, "metallic", "none", 1.85, 1.15, -0.45)
rightAtrium = HoloPart("right_atrium", "Right Venous Atrium", "sphere", "#0284c7", -0.64, 0.58, 0.12, 0, 0, 0, 0.98, 0.92, 0.94, "metallic", "none", -1.85, 1.15, 0.35)
mitralRing = HoloPart("mitral_ring", "Carbon Mitral Valve Ring", "ring", "#f43f5e", 0.44, 0.2, -0.04, 1.5708, 0.18, 0, 0.82, 0.82, 0.14, "neon", "spinY", 1.5, 0.5, 0.2)
tricuspidRing = HoloPart("tricuspid_ring", "Tricuspid Valve Actuator", "ring", "#38bdf8", -0.52, 0.18, 0.18, 1.5708, -0.18, 0, 0.78, 0.78, 0.14, "neon", "spinY", -1.5, 0.5, 0.55)
branchBrachio = HoloPart("branch_brachio", "Brachiocephalic Trunk", "cylinder", "#fb7185", -0.06, 2.02, -0.06, 0, 0, 0.14, 0.17, 0.68, 0.17, "metallic", "none", -0.2, 3.05, -0.1)
branchCarotid = HoloPart("branch_carotid", "Left Common Carotid", "cylinder", "#fb7185", 0.2, 2.12, -0.14, 0, 0, -0.04, 0.15, 0.72, 0.15, "metallic", "none", 0.35, 3.15, -0.25)
branchSubclav = HoloPart("branch_subclav", "Left Subclavian Artery", "cylinder", "#fb7185", 0.46, 2.0, -0.24, 0, 0, -0.2, 0.15, 0.64, 0.15, "metallic", "none", 0.9, 3.0, -0.45)
exoCuff = HoloPart("exo_cuff", "Atrioventricular Titanium Gimbal", "torus", "#334155", -0.04, 0.16, 0.06, 1.5708, 0.08, 0, 1.78, 1.48, 0.36, "metallic", "none", 0, 0.2, 1.65)
pacemakerPod = HoloPart("pacemaker_pod", "SA-Node Pacing Controller", "box", "#334155", -1.04, 0.72, 0.34, 0, 0, 0.22, 0.36, 0.46, 0.28, "metallic", "none", -2.35, 1.25, 0.95)
pacemakerCore = HoloPart("pacemaker_core", "Neural Telemetry Beacon", "octahedron", "#00f0ff", -1.16, 0.74, 0.42, 0, 0, 0, 0.22, 0.26, 0.22, "neon", "pulse", -2.75, 1.35, 1.15)
powerBattery = HoloPart("power_battery", "Solid-State Inductive Micro-Cell", "cylinder", "#475569", 0.76, -0.62, 0.46, 0, 0, -0.35, 0.28, 0.72, 0.28, "metallic", "none", 2.25, -0.85, 1.35)
valvePins = HoloArray("valve_pins", "Gimbal Micro-Actuators", "cylinder", 12, "radial", 0.88, 0.2, "y", "#cbd5e1", 0.06, 0.22, 0.06, 0, 0, 0, "metallic", "none", 1.1)
aortaTube = HoloTube("aorta_arch", "Systemic Aortic Arch", [0.1, 0.42, 0.02, -0.05, 1.25, 0.02, 0.18, 1.68, -0.1, 0.56, 1.45, -0.36, 0.48, 0.35, -0.58, 0.38, -0.95, -0.52], 0.21, "#f43f5e", "metallic", 2.4, 0.45, 2.25, -0.35)
venaCavaTube = HoloTube("sup_vena_cava", "Superior & Inferior Vena Cava", [-0.74, 2.02, 0.06, -0.72, 1.12, 0.1, -0.68, 0.18, 0.08, -0.66, -1.15, -0.18], 0.18, "#0284c7", "metallic", 1.8, -1.9, 1.35, 0.2)
pulmonaryTube = HoloTube("pulm_trunk", "Pulmonary Arterial Trunk", [-0.32, 0.38, 0.35, -0.16, 1.15, 0.42, 0.32, 1.28, 0.32, 0.86, 1.16, 0.18], 0.17, "#38bdf8", "hologram", 2.0, -0.45, 1.55, 1.45)
coronaryTubeA = HoloTube("coronary_a", "LAD Coronary Artery", [0.08, 0.52, 0.52, 0.04, -0.08, 0.68, 0.18, -0.65, 0.62, 0.12, -1.18, 0.36], 0.045, "#00f0ff", "neon", 2.8, 0.15, -0.2, 2.1)
coronaryTubeB = HoloTube("coronary_b", "Right Coronary Artery", [-0.14, 0.48, 0.48, -0.54, 0.08, 0.64, -0.58, -0.52, 0.58, -0.32, -1.04, 0.38], 0.045, "#ec4899", "neon", 2.6, -0.35, -0.2, 2.0)
cardiacPulseA = HoloRing("pulse_ring_a", 2.35, 0.02, "#ec4899", 1.38, 0.22, 0.85, -0.1)
cardiacPulseB = HoloRing("pulse_ring_b", 2.85, 0.018, "#0ea5e9", -0.42, 0.55, -0.6, 0.15)
bioSparks = HoloParticles("bio_sparks", "spark", "#f43f5e", 260, 2.65, 0.95)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "BPM Rate", "speed", 0, 3, 1.1, "x")
cBloom = HoloControl("ctrl_bloom", "Pulse Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calSeptum = HoloCallout("septum_core", "Maglev Interventricular Core", "Frictionless electromagnetic septum actuator driving dual-chamber systolic contractions.")
calVentricle = HoloCallout("left_ventricle", "Left Systemic Ventricle", "Anodized crimson titanium chamber delivering 5.6 L/min systemic output at 120/80 mmHg.")
calAorta = HoloCallout("aorta_arch", "Systemic Aortic Arch", "Spline-routed aortic conduit feeding brachiocephalic, left carotid, and subclavian trunks.")
calVenaCava = HoloCallout("sup_vena_cava", "Superior & Inferior Vena Cava", "Deoxygenated cobalt venous return conduit channeling blood directly into the right atrium.")
calPulm = HoloCallout("pulm_trunk", "Pulmonary Arterial Bifurcation", "Anterior conduit routing deoxygenated blood from the right ventricle to the lungs.")
calMitral = HoloCallout("mitral_ring", "Carbon Mitral Valve Ring", "Zero-wear magnetic leaflet ring achieving silent 14-millisecond unidirectional closure.")
calPacemaker = HoloCallout("pacemaker_pod", "SA-Node Neural Pacemaker", "Titanium controller docked onto the right atrium synchronizing rhythm via laser telemetry.")
mBpm = HoloMetric("m_bpm", "Heart Rate", 72, "BPM", "septum_core", "speed", 0.95)
mFlow = HoloMetric("m_flow", "Cardiac Output", 5.6, "L/min", "left_ventricle", "speed", 0.8)
mPress = HoloMetric("m_press", "Systolic Press", 120, "mmHg", "aorta_arch", "speed", 0.35)
mPwr = HoloMetric("m_pwr", "Coil Power", 4.8, "W", "power_battery", "speed", 0.5)
bPaceLead = HoloBeam("b_pace", "pacemaker_core", "septum_core", "#00f0ff", "arc")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "mars-colony",
    index: "05",
    shortLabel: "05 MARS COLONY",
    title: "Ares-IV Mars Colony",
    category: "Space",
    description:
      "Grounded Jezero Crater pressurized Martian base with true hemisphere geodesic biosphere dome, revolved Starship lander, Kilopower reactor, and solar array.",
    partCount: 28,
    accent: "#F97316",
    promptHint: "Grounded Jezero Crater pressurized Martian base with Starship lander & rover",
    code: `root = HoloScene("ARES-IV MARS COLONY", "Jezero Crater Pressurized Martian Outpost", "#f97316", 13.8, [regolithPlateau, domePlinth, mainDomeGlass, mainDomeFrame, hydroColumn, hydroTierA, hydroTierB, habNorthBase, habNorthCupola, habEastLab, moxieTankA, moxieTankB, loxSphere, reactorCore, radiatorFinA, radiatorFinB, launchPad, landerBody, landerNose, commsBase, commsMast, commsDish, roverBody, roverCanopy], [orbitalSatRing, radarSweepRing], [martianDust, landerSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBiodome, calHydro, calHabNorth, calLander, calReactor, calMoxie, calComms, calRover], [landerGrp], [solarGrid, landerLegs], [landerBell], [tunnelNorth, tunnelEast, tunnelWest], [mO2, mPop, mPwr, mPress], [bEarthComms], cutSpec)
regolithPlateau = HoloPart("regolith_plateau", "Jezero Basalt Plateau", "cylinder", "#7c2d12", 0, -1.72, 0, 0, 0, 0, 10.6, 0.44, 10.6, "metallic", "none", 0, -2.4, 0)
domePlinth = HoloPart("dome_plinth", "Pressurized Dome Foundation", "cylinder", "#475569", 0, -1.36, 0, 0, 0, 0, 3.88, 0.32, 3.88, "metallic", "none", 0, -0.8, 0)
mainDomeGlass = HoloPart("main_dome_glass", "Geodesic Biosphere Dome", "dome", "#38bdf8", 0, -1.2, 0, 0, 0, 0, 3.7, 3.1, 3.7, "glass", "none", 0, 2.3, 0)
mainDomeFrame = HoloPart("main_dome_frame", "Titanium Geodesic Lattice", "icosahedron", "#ff6b35", 0, -0.52, 0, 0, 0, 0, 3.25, 2.35, 3.25, "wireframe", "none", 0, 3.05, 0)
hydroColumn = HoloPart("hydro_column", "Central Hydroponic Core", "cylinder", "#10b981", 0, -0.52, 0, 0, 0, 0, 0.68, 1.38, 0.68, "neon", "pulse", 0, 0.85, 0)
hydroTierA = HoloPart("hydro_tier_a", "Lower Aeroponic Canopy", "ring", "#34d399", 0, -0.88, 0, 1.5708, 0, 0, 2.15, 2.15, 0.14, "hologram", "spinY", 0, 1.25, 0)
hydroTierB = HoloPart("hydro_tier_b", "Upper Aeroponic Canopy", "ring", "#10b981", 0, -0.32, 0, 1.5708, 0, 0, 1.55, 1.55, 0.14, "hologram", "spinY", 0, 1.85, 0)
habNorthBase = HoloPart("hab_north", "Crew Habitat Module Alpha", "cylinder", "#ea580c", 0, -0.96, -3.55, 0, 0, 0, 1.95, 1.08, 1.95, "metallic", "none", 0, 0.85, -2.6)
habNorthCupola = HoloPart("hab_north_cupola", "Habitat Observation Cupola", "dome", "#38bdf8", 0, -0.42, -3.55, 0, 0, 0, 1.25, 0.95, 1.25, "glass", "none", 0, 1.9, -2.6)
habEastLab = HoloPart("hab_east", "Astrobiology Research Pod", "box", "#f97316", 3.55, -1.04, 0, 0, 0, 0, 1.55, 0.92, 1.35, "hologram", "none", 2.6, 0.8, 0)
moxieTankA = HoloPart("moxie_a", "MOXIE O2 Electrolyzer A", "cylinder", "#38bdf8", 2.75, -0.96, -1.65, 0, 0, 0, 0.58, 1.08, 0.58, "hologram", "none", 2.1, 0.95, -1.6)
moxieTankB = HoloPart("moxie_b", "MOXIE O2 Electrolyzer B", "cylinder", "#38bdf8", 3.45, -0.96, -1.65, 0, 0, 0, 0.58, 1.08, 0.58, "hologram", "none", 2.7, 0.95, -1.6)
loxSphere = HoloPart("lox_sphere", "Cryogenic LOX Storage Sphere", "sphere", "#00f0ff", 3.1, -1.02, -2.55, 0, 0, 0, 0.95, 0.95, 0.95, "neon", "pulse", 2.5, 1.2, -2.4)
reactorCore = HoloPart("reactor_core", "Kilopower Fission Vault", "cylinder", "#0ea5e9", -3.55, -0.92, 0, 0, 0, 0, 1.15, 1.16, 1.15, "metallic", "none", -2.7, 0.85, 0)
radiatorFinA = HoloPart("radiator_a", "Thermal Radiator Wing A", "box", "#f59e0b", -3.55, -0.68, -1.05, 0, 0, 0, 0.1, 1.45, 1.25, "neon", "none", -2.8, 1.3, -1.4)
radiatorFinB = HoloPart("radiator_b", "Thermal Radiator Wing B", "box", "#f59e0b", -3.55, -0.68, 1.05, 0, 0, 0, 0.1, 1.45, 1.25, "neon", "none", -2.8, 1.3, 1.4)
launchPad = HoloPart("launch_pad", "Sintered Regolith Launchpad", "cylinder", "#ff6b35", 2.95, -1.42, 2.75, 0, 0, 0, 2.45, 0.18, 2.45, "metallic", "none", 2.2, -1.1, 2.1)
landerBody = HoloPart("lander_body", "Mars Descent Starship (MDV)", "cylinder", "#e2e8f0", 0, 0, 0, 0, 0, 0, 0.86, 1.78, 0.86, "metallic", "none", 0, 0, 0)
landerNose = HoloPart("lander_nose", "MDV Crew Fairing", "cone", "#ff6b35", 0, 1.3, 0, 0, 0, 0, 0.86, 0.88, 0.86, "hologram", "none", 0, 0.9, 0)
commsBase = HoloPart("comms_base", "Comms Array Pedestal", "cylinder", "#475569", -2.55, -1.32, -2.55, 0, 0, 0, 0.82, 0.36, 0.82, "metallic", "none", -2.1, -0.5, -2.1)
commsMast = HoloPart("comms_mast", "Deep-Space Optical Mast", "cylinder", "#cbd5e1", -2.55, 0.1, -2.55, 0, 0, 0, 0.18, 2.55, 0.18, "metallic", "none", -2.1, 1.5, -2.1)
commsDish = HoloPart("comms_dish", "Earth-Link Laser Dish", "dome", "#00f0ff", -2.55, 1.58, -2.55, 2.4, 0.4, 0, 1.3, 0.85, 1.3, "hologram", "spinY", -2.1, 2.8, -2.1)
roverBody = HoloPart("rover_body", "Pressurized Recon Rover", "box", "#e2e8f0", 1.55, -1.28, 1.85, 0, -0.55, 0, 0.92, 0.36, 0.56, "metallic", "none", 1.4, 0.4, 1.7)
roverCanopy = HoloPart("rover_canopy", "Rover Panoramic Cockpit", "dome", "#00f0ff", 1.75, -1.16, 1.72, 0, -0.55, 0, 0.46, 0.42, 0.46, "glass", "none", 1.55, 0.95, 1.65)
landerGrp = HoloGroup("lander_grp", "Starship MDV Assembly", 2.95, -0.18, 2.75, 0, 0, 0, "none", 2.3, 1.9, 2.1, [landerBody, landerNose])
landerLegs = HoloArray("lander_legs", "Articulated Descent Legs", "cylinder", 4, "radial", 0.58, 0.2, "y", "#94a3b8", 0.1, 0.92, 0.1, 0.38, 0, 0, "metallic", "none", 1.2)
solarGrid = HoloArray("solar_grid", "Photovoltaic Field Array", "box", 6, "grid", 0, 0.85, "y", "#0284c7", 0.65, 0.08, 0.48, 0.32, 0, 0, "glass", "none", 0.8)
landerBell = HoloLathe("lander_bell", "Methalox Raptor Bell", [0.22, -0.88, 0.14, -1.04, 0.34, -1.32], 24, "#00f0ff", 2.95, -0.18, 2.75, 0, 0, 0, "neon", "pulse", 2.3, 0.4, 2.1)
tunnelNorth = HoloTube("tunnel_north", "North Airlock Corridor", [0, -1.16, -1.75, 0, -1.16, -2.65, 0, -1.16, -3.25], 0.24, "#cbd5e1", "glass", 0.9, 0, 0.4, -1.6)
tunnelEast = HoloTube("tunnel_east", "East Science Corridor", [1.75, -1.16, 0, 2.65, -1.16, 0, 3.2, -1.16, 0], 0.24, "#cbd5e1", "glass", 0.9, 1.6, 0.4, 0)
tunnelWest = HoloTube("tunnel_west", "West Power Conduit", [-1.75, -1.16, 0, -2.6, -1.16, 0, -3.2, -1.16, 0], 0.19, "#0ea5e9", "neon", 1.8, -1.6, 0.4, 0)
orbitalSatRing = HoloRing("orbital_sat", 5.55, 0.022, "#ff6b35", 0.32, 0.16, 0.42, 0.75)
radarSweepRing = HoloRing("radar_sweep", 3.7, 0.018, "#00f0ff", 1.5708, 0, 0.85, -1.38)
martianDust = HoloParticles("martian_dust", "orbit", "#ff6b35", 460, 6.2, 0.52)
landerSparks = HoloParticles("lander_sparks", "spark", "#38bdf8", 220, 3.6, 0.85)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Sim Rate", "speed", 0, 3, 1, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBiodome = HoloCallout("main_dome_glass", "Geodesic Biosphere Dome", "True hemisphere dome holding 0.82 atm breathable O2/N2 pressure under radiation-shielded glass.")
calHydro = HoloCallout("hydro_column", "Vertical Hydroponics Core", "Dual-tier LED aeroponic farm generating 68% of colony nutrition and 24 kg daily O2.")
calHabNorth = HoloCallout("hab_north", "Crew Habitat Alpha", "Pressurized cylindrical living quarters linked via sealed airlock corridor with observation cupola.")
calLander = HoloCallout("lander_grp", "Mars Descent Starship (MDV)", "Reusable methalox orbital shuttle resting above a sintered regolith blast pad.")
calReactor = HoloCallout("reactor_core", "Kilopower Fission Micro-Reactor", "40 kWe Stirling fission generator safely isolated on the west perimeter with thermal radiators.")
calMoxie = HoloCallout("moxie_a", "MOXIE Propellant & O2 Plant", "Solid-oxide electrolysis plant converting Martian CO2 into cryogenic LOX.")
calComms = HoloCallout("comms_dish", "Earth-Link Optical Dish", "250 Mbps deep-space laser transceiver tracking Mars Relay satellites.")
calRover = HoloCallout("rover_body", "Pressurized Recon Rover", "Autonomous surface scout parked along the east EVA corridor for core sampling.")
mO2 = HoloMetric("m_o2", "O2 Reserve", 94, "%", "hydro_column", "none", 0)
mPop = HoloMetric("m_pop", "Crew Capacity", 24, "crew", "hab_north", "none", 0)
mPwr = HoloMetric("m_pwr", "Net Power", 160, "kWe", "reactor_core", "speed", 0.25)
mPress = HoloMetric("m_press", "Dome Press", 82.4, "kPa", "main_dome_glass", "none", 0)
bEarthComms = HoloBeam("b_earth_comms", "comms_dish", "orbital_sat", "#00f0ff", "laser")
cutSpec = HoloCutaway("y", 0.5, false)`,
  },
  {
    id: "quantum-core",
    index: "06",
    shortLabel: "06 QUANTUM CORE",
    title: "Q-Cryo Quantum Core",
    category: "Computing",
    description:
      "15-millikelvin gold dilution refrigerator chandelier with tiered cryo-plates, curved niobium coax lines, torusKnot heat exchanger, and 128-qubit processor.",
    partCount: 22,
    accent: "#F59E0B",
    promptHint: "15-millikelvin gold dilution refrigerator quantum computer chandelier",
    code: `root = HoloScene("Q-CRYO QUANTUM CORE", "15 mK Superconducting Quantum Chandelier", "#fbbf24", 11.4, [flange300k, pulseTubeA, pulseTubeB, plate50k, plate4k, plateStill, plateCold, plateMixing, mixingCoil, coldFinger, qpuSubstrate, qpuCore, qpuLattice, baseEmitter, qubitRingCrown], [blochRingA, blochRingB, cryoRingBase], [coherenceVortex, qubitSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calFlange, calPlate4k, calMixing, calCoax, calQpu, calBellJar], [], [cryoStruts, qpuPins], [bellJarLathe, cryoCanLathe], [coaxWaveA, coaxWaveB, coaxWaveC], [mTemp, mQubits, mCoherence, mFidelity], [bEntangle], cutSpec)
flange300k = HoloPart("flange_300k", "300K Vacuum Top Flange", "cylinder", "#94a3b8", 0, 2.55, 0, 0, 0, 0, 3.85, 0.28, 3.85, "metallic", "none", 0, 2.6, 0)
pulseTubeA = HoloPart("pulse_tube_a", "Pulse-Tube Cryocooler A", "cylinder", "#cbd5e1", -1.05, 3.12, 0, 0, 0, 0, 0.56, 0.92, 0.56, "metallic", "none", -1.4, 3.4, 0)
pulseTubeB = HoloPart("pulse_tube_b", "Pulse-Tube Cryocooler B", "cylinder", "#cbd5e1", 1.05, 3.12, 0, 0, 0, 0, 0.56, 0.92, 0.56, "metallic", "none", 1.4, 3.4, 0)
plate50k = HoloPart("plate_50k", "50K Thermal Radiation Plate", "cylinder", "#f59e0b", 0, 1.78, 0, 0, 0, 0, 3.35, 0.16, 3.35, "metallic", "none", 0, 1.85, 0)
plate4k = HoloPart("plate_4k", "4K Liquid-Helium Stage", "cylinder", "#fbbf24", 0, 0.98, 0, 0, 0, 0, 2.88, 0.16, 2.88, "metallic", "none", 0, 1.05, 0)
plateStill = HoloPart("plate_still", "800 mK He-3 Still Stage", "cylinder", "#f59e0b", 0, 0.18, 0, 0, 0, 0, 2.42, 0.15, 2.42, "metallic", "none", 0, 0.25, 0)
plateCold = HoloPart("plate_cold", "100 mK Cold Plate Stage", "cylinder", "#fbbf24", 0, -0.58, 0, 0, 0, 0, 1.98, 0.14, 1.98, "metallic", "none", 0, -0.55, 0)
plateMixing = HoloPart("plate_mixing", "15 mK Mixing Chamber Plate", "cylinder", "#f59e0b", 0, -1.3, 0, 0, 0, 0, 1.56, 0.18, 1.56, "neon", "none", 0, -1.35, 0)
mixingCoil = HoloPart("mixing_coil", "He-3/He-4 Exchanger Coil", "torusKnot", "#fb923c", 0, -0.94, 0, 1.5708, 0, 0, 0.72, 0.72, 0.28, "metallic", "spinY", 0, -0.95, 0)
coldFinger = HoloPart("cold_finger", "OFHC Gold Cold Finger", "cylinder", "#fbbf24", 0, -1.68, 0, 0, 0, 0, 0.36, 0.62, 0.36, "metallic", "none", 0, -1.95, 0)
qpuSubstrate = HoloPart("qpu_substrate", "Cryoperm QPU Carrier Block", "box", "#334155", 0, -2.06, 0, 0, 0, 0, 0.92, 0.24, 0.92, "metallic", "none", 0, -2.45, 0)
qpuCore = HoloPart("qpu_core", "128-Qubit Transmon Processor", "octahedron", "#00f0ff", 0, -2.06, 0, 0, 0, 0, 0.68, 0.68, 0.68, "neon", "pulse", 0, -2.85, 0)
qpuLattice = HoloPart("qpu_lattice", "Surface-Code Lattice", "icosahedron", "#38bdf8", 0, -2.06, 0, 0, 0, 0, 1.18, 1.18, 1.18, "wireframe", "spinY", 0, -3.2, 0)
baseEmitter = HoloPart("base_emitter", "Vibration-Isolation Base", "ring", "#fbbf24", 0, -2.85, 0, 1.5708, 0, 0, 3.85, 3.85, 0.14, "wireframe", "spinY", 0, -3.6, 0)
qubitRingCrown = HoloPart("qubit_crown", "RF Control Multiplexer Ring", "ring", "#00f0ff", 0, 2.2, 0, 1.5708, 0, 0, 3.55, 3.55, 0.14, "neon", "spinY", 0, 2.35, 0)
cryoStruts = HoloArray("cryo_struts", "Gold Support Columns", "cylinder", 6, "radial", 0.78, 0.2, "y", "#fde68a", 0.08, 3.85, 0.08, 0, 0, 0, "metallic", "none", 1.5)
qpuPins = HoloArray("qpu_pins", "SMP Readout Pin Grid", "cylinder", 16, "grid", 0, 0.18, "y", "#00f0ff", 0.05, 0.34, 0.05, 0, 0, 0, "neon", "none", 0.7)
bellJarLathe = HoloLathe("vacuum_bell_jar", "Cryogenic Vacuum Vessel", [1.92, 2.55, 1.88, 0.85, 1.82, -1.35, 1.55, -2.35, 0.1, -2.7], 40, "#38bdf8", 0, 0, 0, 0, 0, 0, "glass", "none", 0, -3.3, 0)
cryoCanLathe = HoloLathe("cryo_can_inner", "Mu-Metal Magnetic Shield", [0.92, -1.3, 0.88, -2.2, 0.12, -2.42], 32, "#f59e0b", 0, 0, 0, 0, 0, 0, "hologram", "none", 0, -3.0, 0)
coaxWaveA = HoloTube("coax_a", "Niobium Microwave Feedline A", [0.65, 2.45, 0.45, 0.72, 1.4, 0.62, 0.48, 0.2, 0.48, 0.32, -1.1, 0.28, 0.18, -1.95, 0.15], 0.04, "#00f0ff", "neon", 2.2, 1.2, 0.4, 1.1)
coaxWaveB = HoloTube("coax_b", "Niobium Microwave Feedline B", [-0.65, 2.45, 0.45, -0.72, 1.4, 0.62, -0.48, 0.2, 0.48, -0.32, -1.1, 0.28, -0.18, -1.95, 0.15], 0.04, "#38bdf8", "neon", 2.2, -1.2, 0.4, 1.1)
coaxWaveC = HoloTube("coax_c", "Readout Cryo-Amplifier Line", [0, 2.45, -0.72, 0, 1.35, -0.82, 0, 0.15, -0.68, 0, -1.1, -0.42, 0, -1.95, -0.22], 0.042, "#22d3ee", "neon", 1.9, 0, 0.4, -1.4)
blochRingA = HoloRing("bloch_ring_a", 2.45, 0.022, "#00f0ff", 0.55, 0.35, 0.95, -2.05)
blochRingB = HoloRing("bloch_ring_b", 2.95, 0.018, "#fbbf24", -0.45, -0.5, -0.7, -0.25)
cryoRingBase = HoloRing("cryo_ring_base", 3.65, 0.016, "#38bdf8", 1.5708, 0, 0.45, -2.75)
coherenceVortex = HoloParticles("coherence_vortex", "vortex", "#00f0ff", 540, 2.15, 1.55)
qubitSparks = HoloParticles("qubit_sparks", "spark", "#fbbf24", 320, 3.4, 0.9)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Qubit Clock", "speed", 0, 3, 1.15, "x")
cBloom = HoloControl("ctrl_bloom", "Cryo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calFlange = HoloCallout("flange_300k", "300K Top Vacuum Flange", "Room-temperature hermetic top plate supporting dual pulse-tube cryocoolers.")
calPlate4k = HoloCallout("plate_4k", "4K Gold-Plated Cryo Stage", "Oxygen-free copper plate plated in 24k gold to eliminate thermal emissivity down to 4 K.")
calMixing = HoloCallout("plate_mixing", "15 mK Mixing Chamber Stage", "He-3/He-4 dilution phase-boundary cooling stage colder than interstellar space.")
calCoax = HoloCallout("coax_a", "Superconducting Coaxial Lines", "Curved niobium-titanium microwave lines delivering nanosecond X/Y/Z gate pulses.")
calQpu = HoloCallout("qpu_core", "128-Qubit Transmon Processor", "Cryoperm-shielded Josephson junction array executing fault-tolerant surface-code circuits.")
calBellJar = HoloCallout("vacuum_bell_jar", "Cryogenic Vacuum Vessel", "Ultra-high-vacuum revolved containment vessel isolating the chandelier from thermal noise.")
mTemp = HoloMetric("m_temp", "Mixing Stage", 15, "mK", "plate_mixing", "none", 0)
mQubits = HoloMetric("m_qubits", "Physical Qubits", 128, "q", "qpu_core", "none", 0)
mCoherence = HoloMetric("m_coherence", "T2 Coherence", 412, "us", "qpu_core", "speed", -0.2)
mFidelity = HoloMetric("m_fidelity", "2Q Gate Fidelity", 99.7, "%", "qpu_lattice", "none", 0)
bEntangle = HoloBeam("b_entangle", "plate_mixing", "qpu_core", "#00f0ff", "pulse")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "raptor-engine",
    index: "07",
    shortLabel: "07 RAPTOR ENGINE",
    title: "Raptor-3 Rocket Engine",
    category: "Aerospace",
    description:
      "Full-flow staged-combustion methalox rocket engine with smooth revolved bell nozzle, twin turbopumps, gimbal mount, and LOX/CH4 feed manifolds.",
    partCount: 18,
    accent: "#38BDF8",
    promptHint: "Full-flow staged combustion methalox rocket engine with bell nozzle",
    code: `root = HoloScene("RAPTOR-3 ENGINE", "Full-Flow Staged Combustion Methalox Thruster", "#38bdf8", 11.2, [chamber, throatCollar, injectorDome, gimbalFrame, gimbalActA, gimbalActB, loxPump, ch4Pump, tvActuator], [nozzleSync, plumeRing], [exhaustPlume, cryoMist], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBell, calChamber, calPumps, calGimbal, calLines], [gimbalGrp], [flangeBolts, stiffRings], [bellNozzle, preburnerLox, preburnerCh4], [loxFeed, ch4Feed, regenLoop], [mThrust, mPress, mIsp, mRatio], [bExhaustBeam], cutSpec)
chamber = HoloPart("chamber", "Main Combustion Chamber", "cylinder", "#64748b", 0, 1.32, 0, 0, 0, 0, 1.05, 1.15, 1.05, "metallic", "none", 0, 0.8, 0)
throatCollar = HoloPart("throat_collar", "Nozzle Throat Collar", "ring", "#00f0ff", 0, 0.42, 0, 1.5708, 0, 0, 0.86, 0.86, 0.18, "neon", "pulse", 0, -0.35, 0)
injectorDome = HoloPart("injector_dome", "LOX Injector Dome", "dome", "#38bdf8", 0, 1.88, 0, 0, 0, 0, 1.05, 0.72, 1.05, "metallic", "none", 0, 1.65, 0)
gimbalFrame = HoloPart("gimbal_frame", "Titanium Gimbal Crosshead", "box", "#334155", 0, 2.75, 0, 0, 0, 0, 0.85, 0.32, 0.85, "metallic", "none", 0, 2.4, 0)
gimbalActA = HoloPart("gimbal_act_a", "TVC Actuator X", "cylinder", "#94a3b8", 0.78, 2.25, 0, 0, 0, 0.42, 0.12, 1.25, 0.12, "metallic", "none", 1.6, 1.8, 0)
gimbalActB = HoloPart("gimbal_act_b", "TVC Actuator Z", "cylinder", "#94a3b8", 0, 2.25, 0.78, -0.42, 0, 0, 0.12, 1.25, 0.12, "metallic", "none", 0, 1.8, 1.6)
loxPump = HoloPart("lox_pump", "Oxygen-Rich Turbopump", "cylinder", "#0ea5e9", 0.92, 1.58, -0.48, 0, 0, 0, 0.56, 0.84, 0.56, "metallic", "spinY", 1.8, 1.1, -1.1)
ch4Pump = HoloPart("ch4_pump", "Fuel-Rich Turbopump", "cylinder", "#f97316", -0.92, 1.58, 0.48, 0, 0, 0, 0.56, 0.84, 0.56, "metallic", "spinY", -1.8, 1.1, 1.1)
tvActuator = HoloPart("tv_actuator", "Thrust Vectoring Sensor", "octahedron", "#00f0ff", 0, 3.12, 0, 0, 0, 0, 0.28, 0.28, 0.28, "neon", "pulse", 0, 2.9, 0)
gimbalGrp = HoloGroup("gimbal_grp", "Upper Gimbal Assembly", 0, 0, 0, 0, 0, 0, "none", 0, 1.8, 0, [gimbalFrame, tvActuator])
flangeBolts = HoloArray("flange_bolts", "Chamber Clamp Studs", "cylinder", 16, "radial", 0.64, 0.15, "y", "#cbd5e1", 0.07, 0.26, 0.07, 0, 0, 0, "metallic", "none", 1.25)
stiffRings = HoloArray("stiff_rings", "Bell Stiffening Hoops", "ring", 5, "linear", 0, 0.42, "y", "#475569", 1.08, 1.08, 0.08, 1.5708, 0, 0, "metallic", "none", 0.85)
bellNozzle = HoloLathe("bell_nozzle", "Regenerative Bell Nozzle", [0.54, 0.82, 0.36, 0.35, 0.62, -0.25, 1.02, -1.15, 1.32, -2.05, 1.46, -2.55], 44, "#94a3b8", 0, 0.05, 0, 0, 0, 0, "metallic", "none", 0, -1.75, 0)
preburnerLox = HoloLathe("preburner_lox", "LOX Preburner Housing", [0.22, 0.45, 0.34, 0.15, 0.28, -0.25], 28, "#38bdf8", 0.92, 2.18, -0.48, 0, 0, 0, "metallic", "none", 1.8, 1.65, -1.1)
preburnerCh4 = HoloLathe("preburner_ch4", "CH4 Preburner Housing", [0.22, 0.45, 0.34, 0.15, 0.28, -0.25], 28, "#fb923c", -0.92, 2.18, 0.48, 0, 0, 0, "metallic", "none", -1.8, 1.65, 1.1)
loxFeed = HoloTube("lox_feed", "LOX Transfer Manifold", [0.92, 1.98, -0.48, 1.18, 1.12, -0.35, 0.92, 0.48, -0.15, 0.68, -0.42, 0], 0.095, "#38bdf8", "neon", 2.6, 1.5, 0.2, -0.8)
ch4Feed = HoloTube("ch4_feed", "Methane Downcomer Line", [-0.92, 1.98, 0.48, -1.18, 1.12, 0.35, -0.92, 0.48, 0.15, -0.68, -0.42, 0], 0.095, "#f97316", "neon", 2.4, -1.5, 0.2, 0.8)
regenLoop = HoloTube("regen_loop", "Regen Coolant Return", [-0.65, -1.8, 1.05, -0.92, -0.7, 0.98, -0.78, 0.55, 0.62, -0.35, 1.25, 0.58], 0.055, "#00f0ff", "neon", 2.8, -1.2, -0.5, 1.4)
nozzleSync = HoloRing("nozzle_sync", 2.15, 0.022, "#00f0ff", 1.5708, 0, 0.65, -1.45)
plumeRing = HoloRing("plume_ring", 1.52, 0.025, "#f97316", 1.5708, 0, 1.4, -2.55)
exhaustPlume = HoloParticles("exhaust_plume", "exhaust", "#f97316", 620, 1.35, 2.8)
cryoMist = HoloParticles("cryo_mist", "spark", "#38bdf8", 220, 2.6, 0.7)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Throttle", "speed", 0, 3, 1.2, "x")
cBloom = HoloControl("ctrl_bloom", "Plume Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBell = HoloCallout("bell_nozzle", "Regenerative Bell Nozzle", "Revolved milled copper-alloy liner cooled by liquid methane expanding exhaust at 35:1 area ratio.")
calChamber = HoloCallout("chamber", "350-Bar Combustion Chamber", "Full-flow staged combustion chamber delivering 280 tf sea-level thrust without soot.")
calPumps = HoloCallout("lox_pump", "Dual Counter-Rotating Turbopumps", "Independent oxygen-rich and fuel-rich preburners prevent inter-propellant seal failures.")
calGimbal = HoloCallout("gimbal_frame", "Titanium TVC Gimbal", "Dual hydraulic/electric actuators provide ±15° pitch and yaw vectoring for vertical landing.")
calLines = HoloCallout("lox_feed", "Cryogenic Transfer Manifolds", "3D-printed integral superalloy ducts eliminate external flange welds.")
mThrust = HoloMetric("m_thrust", "Sea-Level Thrust", 280, "tf", "bell_nozzle", "speed", 0.9)
mPress = HoloMetric("m_press", "Chamber Press", 350, "bar", "chamber", "speed", 0.65)
mIsp = HoloMetric("m_isp", "Specific Impulse", 350, "s", "bell_nozzle", "speed", 0.15)
mRatio = HoloMetric("m_ratio", "O/F Ratio", 3.55, "mr", "lox_pump", "none", 0)
bExhaustBeam = HoloBeam("b_core_exhaust", "injector_dome", "throat_collar", "#f97316", "laser")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "kuka-arm",
    index: "08",
    shortLabel: "08 KUKA ROBOT",
    title: "KUKA-6X Robotic Arm",
    category: "Robotics",
    description:
      "6-DOF articulated industrial robot arm with harmonic-drive gears, nested kinematic joint groups, servo dress-pack cables, and precision laser end-effector.",
    partCount: 19,
    accent: "#F59E0B",
    promptHint: "6-DOF articulated industrial robotic arm with harmonic gears and laser tool",
    code: `root = HoloScene("KUKA-6X ROBOTIC ARM", "6-DOF Articulated Industrial Manipulator", "#f59e0b", 11.4, [basePlinth, baseTurret, j1Gear, shoulderBlock, lowerArm, elbowHousing, j3Gear, upperArm, wristHub, j5Gear, gripperBody, jawLeft, jawRight, laserEmitter], [workEnvelope, floorRing], [weldSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBase, calJ1, calArm, calElbow, calWrist, calGripper], [armGroup, wristGroup], [baseBolts, coolingFins], [turretCollar], [cableBundleA, cableBundleB], [mPayload, mReach, mRepeat, mSpeed], [bLaserTool], cutSpec)
basePlinth = HoloPart("base_plinth", "Cast-Iron Floor Anchor", "cylinder", "#334155", 0, -2.15, 0, 0, 0, 0, 2.85, 0.42, 2.85, "metallic", "none", 0, -1.8, 0)
baseTurret = HoloPart("base_turret", "Axis-1 Rotary Carousel", "cylinder", "#f59e0b", 0, -1.42, 0, 0, 0, 0, 1.85, 1.05, 1.85, "metallic", "none", 0, -0.8, 0)
j1Gear = HoloPart("j1_gear", "A1 Harmonic Drive Gear", "gear", "#94a3b8", 0, -1.92, 0, 1.5708, 0, 0, 1.25, 1.25, 0.28, "metallic", "spinY", 0, -1.2, 0)
shoulderBlock = HoloPart("shoulder_block", "A2 Shoulder Fork Housing", "box", "#ea580c", -0.2, -0.68, 0, 0, 0, 0, 1.35, 0.85, 1.15, "metallic", "none", -0.6, 0.1, 0)
lowerArm = HoloPart("lower_arm", "A2-A3 Main Boom Link", "box", "#f59e0b", -0.45, 0.65, 0, 0, 0, 0.28, 0.56, 2.65, 0.72, "metallic", "none", -1.1, 0.9, 0)
elbowHousing = HoloPart("elbow_housing", "A3 Elbow Cast Housing", "cylinder", "#334155", -0.82, 1.88, 0, 1.5708, 0, 0, 0.92, 1.08, 0.92, "metallic", "none", -1.6, 1.8, 0)
j3Gear = HoloPart("j3_gear", "A3 Servo Drive Gear", "gear", "#00f0ff", -0.82, 1.88, 0.58, 0, 0, 0, 0.58, 0.58, 0.22, "neon", "spinZ", -1.6, 1.8, 1.1)
upperArm = HoloPart("upper_arm", "A4 Forearm Hollow Tube", "cylinder", "#e2e8f0", 0.65, 1.92, 0, 0, 0, 1.5708, 0.46, 2.65, 0.46, "metallic", "none", 0.8, 2.1, 0)
wristHub = HoloPart("wrist_hub", "A5 Pitch Wrist Gimbal", "sphere", "#334155", 0, 0, 0, 0, 0, 0, 0.64, 0.64, 0.64, "metallic", "none", 0, 0, 0)
j5Gear = HoloPart("j5_gear", "A6 Flange Drive Gear", "gear", "#f59e0b", 0.42, 0, 0, 0, 1.5708, 0, 0.44, 0.44, 0.18, "metallic", "spinX", 0.6, 0, 0)
gripperBody = HoloPart("gripper_body", "Pneumatic Parallel Gripper", "box", "#475569", 0.72, 0, 0, 0, 0, 0, 0.42, 0.62, 0.52, "metallic", "none", 1.1, 0, 0)
jawLeft = HoloPart("jaw_left", "Servo Jaw Finger A", "box", "#cbd5e1", 1.06, 0.24, 0, 0, 0, 0, 0.46, 0.12, 0.2, "metallic", "none", 1.6, 0.45, 0)
jawRight = HoloPart("jaw_right", "Servo Jaw Finger B", "box", "#cbd5e1", 1.06, -0.24, 0, 0, 0, 0, 0.46, 0.12, 0.2, "metallic", "none", 1.6, -0.45, 0)
laserEmitter = HoloPart("laser_emitter", "Optical Seam Tracker", "octahedron", "#00f0ff", 1.04, 0, 0, 0, 0, 0, 0.18, 0.18, 0.18, "neon", "pulse", 1.7, 0, 0)
armGroup = HoloGroup("arm_grp", "Main Articulated Boom", 0, 0, 0, 0, 0, 0, "none", 0, 0.5, 0, [])
wristGroup = HoloGroup("wrist_grp", "6-Axis End-Effector Group", 2.08, 1.92, 0, 0, 0, 0, "none", 1.8, 1.6, 0, [wristHub, j5Gear, gripperBody, jawLeft, jawRight, laserEmitter])
baseBolts = HoloArray("base_bolts", "Floor Anchor Studs", "cylinder", 12, "radial", 1.24, 0.2, "y", "#cbd5e1", 0.09, 0.24, 0.09, 0, 0, 0, "metallic", "none", 1.2)
coolingFins = HoloArray("cooling_fins", "Forearm Heat-Sink Rings", "ring", 6, "linear", 0, 0.24, "x", "#f59e0b", 0.56, 0.56, 0.07, 0, 1.5708, 0, "neon", "none", 0.7)
turretCollar = HoloLathe("turret_collar", "Sealing Turret Shroud", [1.05, -0.95, 0.92, -0.72, 0.78, -0.48], 32, "#475569", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -0.35, 0)
cableBundleA = HoloTube("cable_a", "Energy Supply Dress-Pack", [0.42, -1.65, 0.72, 0.15, -0.3, 0.92, -0.62, 1.15, 0.85, -0.65, 2.35, 0.62, 0.95, 2.35, 0.42, 2.02, 2.15, 0.22], 0.065, "#0f172a", "metallic", 0, 0.5, 0.9, 1.8)
cableBundleB = HoloTube("cable_b", "Fiber Control Bus", [0.35, -1.6, -0.62, -0.1, -0.25, -0.78, -0.82, 1.2, -0.68, -0.58, 2.25, -0.52, 1.15, 2.22, -0.35, 1.98, 1.98, -0.18], 0.045, "#00f0ff", "neon", 2.2, -0.4, 0.9, -1.8)
workEnvelope = HoloRing("work_env", 3.6, 0.02, "#f59e0b", 1.5708, 0, 0.3, -2.35)
floorRing = HoloRing("floor_ring", 2.2, 0.024, "#00f0ff", 1.5708, 0, -0.5, -2.32)
weldSparks = HoloParticles("weld_sparks", "spark", "#00f0ff", 220, 2.8, 1.1)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Cycle Speed", "speed", 0, 3, 1.1, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBase = HoloCallout("base_turret", "Axis-1 Carousel", "High-rigidity cast turret supported by a cross-roller bearing and harmonic drive.")
calJ1 = HoloCallout("j1_gear", "Harmonic Drive Reducer", "Zero-backlash flexspline gear delivering 2,400 Nm peak holding torque.")
calArm = HoloCallout("lower_arm", "Carbon-Reinforced Boom", "Low-inertia box-section boom engineered for 210 kg payload acceleration.")
calElbow = HoloCallout("elbow_housing", "Axis-3 Elbow Casting", "Houses dual brushless AC servo motors with integrated regenerative braking.")
calWrist = HoloCallout("wrist_grp", "6-Axis Inline Wrist", "Compact hollow-shaft wrist assembly allowing internal cable routing for weld heads.")
calGripper = HoloCallout("gripper_body", "Parallel Servo Gripper", "Force-sensing pneumatic jaws paired with real-time laser seam tracking.")
mPayload = HoloMetric("m_payload", "Max Payload", 210, "kg", "wrist_grp", "none", 0)
mReach = HoloMetric("m_reach", "Work Reach", 2700, "mm", "upper_arm", "none", 0)
mRepeat = HoloMetric("m_repeat", "Repeatability", 0.04, "mm", "gripper_body", "none", 0)
mSpeed = HoloMetric("m_speed", "Axis Velocity", 165, "deg/s", "j1_gear", "speed", 0.8)
bLaserTool = HoloBeam("b_laser_tool", "laser_emitter", "floor_ring", "#00f0ff", "laser")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "v12-engine",
    index: "09",
    shortLabel: "09 V12 ENGINE",
    title: "V12 Twin-Turbo Block",
    category: "Automotive",
    description:
      "60-degree twin-turbo V12 internal combustion block featuring 12 instanced pistons, spinning crank, twin turbochargers, timing gears, and glowing exhaust headers.",
    partCount: 20,
    accent: "#EF4444",
    promptHint: "60-degree twin-turbo V12 engine block with headers and timing gears",
    code: `root = HoloScene("V12 TWIN-TURBO BLOCK", "60-Degree Dry-Sump Hypercar Powertrain", "#ef4444", 11.4, [crankcase, crankshaft, oilPan, flywheel, headLeft, headRight, intakePlenumL, intakePlenumR, turboLeft, turboRight, camGearL, camGearR, crankGear, pulleyBelt], [rpmRing], [exhaustGlow], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBlock, calPistons, calTurbos, calHeaders, calGears], [], [pistonsLeft, pistonsRight, valvetrain], [intakeBellL, intakeBellR], [headerLeft, headerRight, boostPipe], [mHp, mTorque, mRpm, mBoost], [bBoostLink], cutSpec)
crankcase = HoloPart("crankcase", "Aluminum V-Block Core", "box", "#475569", 0, -0.35, 0, 0, 0, 0, 4.4, 0.92, 1.38, "metallic", "none", 0, -0.6, 0)
crankshaft = HoloPart("crankshaft", "Forged Billet Crankshaft", "cylinder", "#cbd5e1", 0, -0.82, 0, 0, 0, 1.5708, 0.34, 4.85, 0.34, "metallic", "spinX", 0, -1.65, 0)
oilPan = HoloPart("oil_pan", "Dry-Sump Baffled Pan", "box", "#334155", 0, -1.16, 0, 0, 0, 0, 4.25, 0.36, 1.18, "metallic", "none", 0, -2.25, 0)
flywheel = HoloPart("flywheel", "Carbon Clutch Flywheel", "gear", "#94a3b8", 2.48, -0.82, 0, 0, 1.5708, 0, 0.92, 0.92, 0.24, "metallic", "spinX", 3.2, -0.8, 0)
headLeft = HoloPart("head_left", "Cylinder Head Bank A", "box", "#64748b", 0, 0.72, 1.05, 0.52, 0, 0, 4.25, 0.56, 0.92, "glass", "none", 0, 1.85, 1.65)
headRight = HoloPart("head_right", "Cylinder Head Bank B", "box", "#64748b", 0, 0.72, -1.05, -0.52, 0, 0, 4.25, 0.56, 0.92, "glass", "none", 0, 1.85, -1.65)
intakePlenumL = HoloPart("intake_l", "Carbon Plenum Bank A", "cylinder", "#38bdf8", 0, 1.48, 0.65, 0, 0, 1.5708, 0.52, 3.85, 0.52, "glass", "none", 0, 2.75, 0.85)
intakePlenumR = HoloPart("intake_r", "Carbon Plenum Bank B", "cylinder", "#38bdf8", 0, 1.48, -0.65, 0, 0, 1.5708, 0.52, 3.85, 0.52, "glass", "none", 0, 2.75, -0.85)
turboLeft = HoloPart("turbo_left", "Twin-Scroll Turbo A", "torus", "#f97316", -1.95, 0.32, 2.02, 0, 0, 0, 0.72, 0.72, 0.34, "neon", "spinZ", -2.2, 0.9, 2.65)
turboRight = HoloPart("turbo_right", "Twin-Scroll Turbo B", "torus", "#f97316", -1.95, 0.32, -2.02, 0, 0, 0, 0.72, 0.72, 0.34, "neon", "spinZ", -2.2, 0.9, -2.65)
camGearL = HoloPart("cam_gear_l", "Bank A Cam Gear", "gear", "#ef4444", -2.35, 0.72, 0.95, 0, 1.5708, 0, 0.48, 0.48, 0.16, "metallic", "spinX", -3.1, 1.2, 1.2)
camGearR = HoloPart("cam_gear_r", "Bank B Cam Gear", "gear", "#ef4444", -2.35, 0.72, -0.95, 0, 1.5708, 0, 0.48, 0.48, 0.16, "metallic", "spinX", -3.1, 1.2, -1.2)
crankGear = HoloPart("crank_gear", "Timing Drive Gear", "gear", "#cbd5e1", -2.38, -0.82, 0, 0, 1.5708, 0, 0.42, 0.42, 0.18, "metallic", "spinX", -3.2, -0.8, 0)
pulleyBelt = HoloPart("pulley_belt", "Accessory Idler Ring", "ring", "#f59e0b", -2.38, 0.05, 0, 0, 1.5708, 0, 0.98, 0.98, 0.12, "neon", "none", -3.3, 0.1, 0)
pistonsLeft = HoloArray("pistons_l", "Bank A Forged Pistons", "cylinder", 6, "linear", 0, 0.68, "x", "#f97316", 0.42, 0.54, 0.42, 0.52, 0, 0, "metallic", "pulse", 0.85)
pistonsRight = HoloArray("pistons_r", "Bank B Forged Pistons", "cylinder", 6, "linear", 0, 0.68, "x", "#fb923c", 0.42, 0.54, 0.42, -0.52, 0, 0, "metallic", "pulse", 0.85)
valvetrain = HoloArray("valvetrain", "Direct-Inject Fuel Rails", "cylinder", 6, "linear", 0, 0.68, "x", "#00f0ff", 0.08, 0.46, 0.08, 0, 0, 0, "neon", "none", 1.25)
intakeBellL = HoloLathe("intake_bell_l", "Velocity Stack A", [0.24, 0.25, 0.18, 0, 0.34, -0.32], 24, "#0ea5e9", 2.15, 1.48, 0.65, 0, 0, -1.5708, "metallic", "none", 2.8, 2.2, 0.9)
intakeBellR = HoloLathe("intake_bell_r", "Velocity Stack B", [0.24, 0.25, 0.18, 0, 0.34, -0.32], 24, "#0ea5e9", 2.15, 1.48, -0.65, 0, 0, -1.5708, "metallic", "none", 2.8, 2.2, -0.9)
headerLeft = HoloTube("header_left", "Inconel Exhaust Header A", [1.65, 0.42, 1.45, 0.7, 0.12, 1.88, -0.65, 0.05, 1.98, -1.85, 0.28, 2.02], 0.13, "#f97316", "neon", 2.5, 0.6, 0.2, 2.4)
headerRight = HoloTube("header_right", "Inconel Exhaust Header B", [1.65, 0.42, -1.45, 0.7, 0.12, -1.88, -0.65, 0.05, -1.98, -1.85, 0.28, -2.02], 0.13, "#f97316", "neon", 2.5, 0.6, 0.2, -2.4)
boostPipe = HoloTube("boost_pipe", "Charge-Air Intercooler Pipe", [-1.95, 0.75, 2.02, -1.55, 1.48, 1.55, 0, 1.68, 0.95, 1.95, 1.5, 0.65], 0.09, "#00f0ff", "hologram", 1.8, -0.4, 2.1, 1.6)
rpmRing = HoloRing("rpm_ring", 3.25, 0.02, "#ef4444", 1.5708, 0, 0.85, -1.38)
exhaustGlow = HoloParticles("exhaust_glow", "spark", "#f97316", 260, 2.8, 1.4)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Engine RPM", "speed", 0, 3, 1.25, "x")
cBloom = HoloControl("ctrl_bloom", "Heat Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBlock = HoloCallout("crankcase", "60° Billet V12 Block", "CNC-machined aluminum crankcase with dry-sump scavenging for high-G cornering.")
calPistons = HoloCallout("pistons_l", "12 Forged Pistons", "Twin 6-cylinder banks arranged in a smooth 60-degree balanced firing order.")
calTurbos = HoloCallout("turbo_left", "Twin-Scroll Turbochargers", "Variable-geometry exhaust turbines delivering 1.8 bar instantaneous boost pressure.")
calHeaders = HoloCallout("header_left", "Inconel Equal-Length Headers", "Thin-wall glowing exhaust manifolds feeding high-enthalpy pulses to the turbo volutes.")
calGears = HoloCallout("cam_gear_l", "Timing Gear Train", "Spur-cut front timing drive linking the billet crankshaft to dual overhead camshafts.")
mHp = HoloMetric("m_hp", "Peak Power", 1180, "hp", "crankcase", "speed", 0.9)
mTorque = HoloMetric("m_torque", "Peak Torque", 940, "Nm", "flywheel", "speed", 0.5)
mRpm = HoloMetric("m_rpm", "Redline RPM", 9200, "rpm", "crankshaft", "speed", 0.85)
mBoost = HoloMetric("m_boost", "Boost Pressure", 1.8, "bar", "turbo_left", "speed", 0.6)
bBoostLink = HoloBeam("b_boost_link", "turbo_left", "turbo_right", "#00f0ff", "arc")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "dna-helix",
    index: "10",
    shortLabel: "10 DNA HELIX",
    title: "Helix-9 DNA Strand",
    category: "Bio-Med",
    description:
      "Double-helix molecular scaffold featuring counter-twisting spline sugar-phosphate backbones, instanced base-pair rungs, histone core rings, and telemetry links.",
    partCount: 16,
    accent: "#10B981",
    promptHint: "Double-helix DNA strand with base-pair rungs and flowing genetic energy",
    code: `root = HoloScene("HELIX-9 DNA STRAND", "Synthetic Double-Helix Molecular Scaffold", "#10b981", 10.6, [coreAxis, capTop, capBot, nodeA, nodeB, nodeC, nodeD, outerRingNode], [scanRingA, scanRingB], [bioAura, energyMotes], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calStrandA, calStrandB, calRungs, calAxis, calScan], [helixGrp], [rungsUpper, rungsLower, phosphNodes], [], [strandA, strandB], [mBp, mTurn, mTemp, mStability], [bPair1, bPair2, bPair3], cutSpec)
coreAxis = HoloPart("core_axis", "Hydrogen Bond Axis", "cylinder", "#00f0ff", 0, 0, 0, 0, 0, 0, 0.08, 6.0, 0.08, "neon", "pulse", 0, 0, 0)
capTop = HoloPart("cap_top", "5-Prime Telomere Cap", "octahedron", "#10b981", 0, 3.05, 0, 0, 0, 0, 0.62, 0.62, 0.62, "neon", "spinY", 0, 1.5, 0)
capBot = HoloPart("cap_bot", "3-Prime Telomere Cap", "octahedron", "#0ea5e9", 0, -3.05, 0, 0, 0, 0, 0.62, 0.62, 0.62, "neon", "spinY", 0, -1.5, 0)
nodeA = HoloPart("node_a", "Adenine Marker", "sphere", "#f43f5e", 1.15, 1.25, 0.3, 0, 0, 0, 0.36, 0.36, 0.36, "metallic", "pulse", 1.8, 0.6, 0.5)
nodeB = HoloPart("node_b", "Thymine Marker", "sphere", "#38bdf8", -1.15, 1.25, -0.3, 0, 0, 0, 0.36, 0.36, 0.36, "metallic", "pulse", -1.8, 0.6, -0.5)
nodeC = HoloPart("node_c", "Guanine Marker", "sphere", "#fbbf24", 0.3, -1.25, 1.15, 0, 0, 0, 0.36, 0.36, 0.36, "metallic", "pulse", 0.5, -0.6, 1.8)
nodeD = HoloPart("node_d", "Cytosine Marker", "sphere", "#a855f7", -0.3, -1.25, -1.15, 0, 0, 0, 0.36, 0.36, 0.36, "metallic", "pulse", -0.5, -0.6, -1.8)
outerRingNode = HoloPart("histone_coil", "Chromatin Supercoil", "torusKnot", "#34d399", 0, 0, 0, 1.5708, 0, 0, 2.15, 2.15, 0.14, "wireframe", "spinY", 0, 0, 0)
helixGrp = HoloGroup("helix_grp", "Double Helix Assembly", 0, 0, 0, 0, 0, 0, "spinY", 0, 0, 0, [strandA, strandB])
rungsUpper = HoloArray("rungs_upper", "Base-Pair Rungs (A-T / G-C)", "cylinder", 16, "linear", 0, 0.36, "y", "#38bdf8", 0.09, 2.35, 0.09, 0, 0, 1.5708, "hologram", "spinY", 1.2)
rungsLower = HoloArray("rungs_lower", "Phosphodiester Bonds", "sphere", 16, "linear", 0, 0.36, "y", "#10b981", 0.18, 0.18, 0.18, 0, 0, 0, "neon", "none", 1.4)
phosphNodes = HoloArray("phosph_nodes", "Major Groove Sensors", "octahedron", 12, "radial", 1.85, 0.2, "y", "#00f0ff", 0.14, 0.14, 0.14, 0, 0, 0, "neon", "spinY", 1.5)
strandA = HoloTube("strand_a", "Sense Backbone (5'-3')", [1.2, -2.8, 0, 0, -2.1, 1.2, -1.2, -1.4, 0, 0, -0.7, -1.2, 1.2, 0, 0, 0, 0.7, 1.2, -1.2, 1.4, 0, 0, 2.1, -1.2, 1.2, 2.8, 0], 0.13, "#10b981", "neon", 2.4, 1.6, 0, 0)
strandB = HoloTube("strand_b", "Antisense Backbone (3'-5')", [-1.2, -2.8, 0, 0, -2.1, -1.2, 1.2, -1.4, 0, 0, -0.7, 1.2, -1.2, 0, 0, 0, 0.7, -1.2, 1.2, 1.4, 0, 0, 2.1, 1.2, -1.2, 2.8, 0], 0.13, "#38bdf8", "neon", 2.4, -1.6, 0, 0)
scanRingA = HoloRing("scan_ring_a", 2.3, 0.02, "#00f0ff", 1.5708, 0, 0.9, 1.4)
scanRingB = HoloRing("scan_ring_b", 2.3, 0.02, "#10b981", 1.5708, 0, -0.9, -1.4)
bioAura = HoloParticles("bio_aura", "orbit", "#34d399", 420, 2.8, 0.9)
energyMotes = HoloParticles("energy_motes", "spark", "#00f0ff", 240, 2.2, 1.2)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Spin Rate", "speed", 0, 3, 1.15, "x")
cBloom = HoloControl("ctrl_bloom", "Fluorescence", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calStrandA = HoloCallout("strand_a", "Sense Backbone (5'-3')", "Antiparallel deoxyribose sugar-phosphate spline carrying the coding sequence.")
calStrandB = HoloCallout("strand_b", "Antisense Backbone (3'-5')", "Complementary template strand stabilized by covalent phosphodiester linkages.")
calRungs = HoloCallout("rungs_upper", "Watson-Crick Base Pairs", "Hydrogen-bonded nucleotide steps spaced 0.34 nm apart at 36° twist per rung.")
calAxis = HoloCallout("core_axis", "Helical Symmetry Axis", "Central hydrogen-bond plane maintaining a uniform 2.0 nm double-helix diameter.")
calScan = HoloCallout("scan_ring_a", "Nanopore Readout Scanner", "Real-time sequencing ring tracking ionic current blockade across each nucleotide pair.")
mBp = HoloMetric("m_bp", "Base Pairs", 32, "bp", "rungs_upper", "none", 0)
mTurn = HoloMetric("m_turn", "Helical Pitch", 3.4, "nm", "strand_a", "none", 0)
mTemp = HoloMetric("m_temp", "Melt Temp Tm", 84.2, "C", "core_axis", "bloom", 0.15)
mStability = HoloMetric("m_stab", "GC Content", 58, "%", "strand_b", "none", 0)
bPair1 = HoloBeam("b_pair_1", "node_a", "node_b", "#f43f5e", "laser")
bPair2 = HoloBeam("b_pair_2", "node_c", "node_d", "#fbbf24", "pulse")
bPair3 = HoloBeam("b_pair_3", "cap_top", "cap_bot", "#10b981", "arc")
cutSpec = HoloCutaway("y", 0, false)`,
  },
  {
    id: "jwst-mirror",
    index: "11",
    shortLabel: "11 JWST MIRROR",
    title: "JWST Deep-Space Mirror",
    category: "Space",
    description:
      "James Webb-class infrared observatory featuring a 18-segment gold beryllium hexagonal mirror array, 5-layer Kapton sunshield, tripod secondary mirror, and optical beam path.",
    partCount: 19,
    accent: "#FBBF24",
    promptHint: "JWST infrared telescope with gold hex mirror array and Kapton sunshield",
    code: `root = HoloScene("JWST DEEP-SPACE MIRROR", "L2 Infrared Observatory & Sunshield Stack", "#fbbf24", 12.6, [mirrorBackplane, secondaryMirror, isimModule, busCore, solarPanel, aftFlap, strutTop, strutLeft, strutRight, centerBaffle, dishAntenna], [l2HaloRing], [deepSpaceStars, irPhotons], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calMirror, calSecondary, calSunshield, calIsim, calBus], [], [mirrorRingInner, mirrorRingOuter, sunshieldLayers], [baffleLathe], [], [mAperture, mTemp, mDist, mRes], [bOpticTop, bOpticFocus], cutSpec)
mirrorBackplane = HoloPart("mirror_back", "Carbon-Composite Backplane", "cylinder", "#1e293b", 0, 0.95, -0.35, 1.5708, 0, 0, 4.3, 0.24, 4.3, "metallic", "none", 0, 1.2, -1.2)
secondaryMirror = HoloPart("secondary_mirror", "Convex Secondary Mirror", "dome", "#fbbf24", 0, 1.05, 3.35, -1.5708, 0, 0, 0.72, 0.48, 0.72, "metallic", "none", 0, 1.2, 4.1)
isimModule = HoloPart("isim_module", "ISIM Cryo Instrument Bay", "box", "#334155", 0, 0.88, -1.18, 0, 0, 0, 1.65, 1.48, 1.25, "metallic", "none", 0, 1.1, -2.55)
busCore = HoloPart("bus_core", "Spacecraft Bus & Avionics", "box", "#64748b", 0, -2.05, 0, 0, 0, 0, 1.65, 0.88, 1.55, "metallic", "none", 0, -2.9, 0)
solarPanel = HoloPart("solar_panel", "Deployable Solar Wing", "box", "#0ea5e9", 0, -2.05, -2.05, -0.45, 0, 0, 1.05, 0.08, 2.25, "glass", "none", 0, -2.8, -3.1)
aftFlap = HoloPart("aft_flap", "Solar Momentum Flap", "box", "#94a3b8", 0, -1.05, -3.65, 0.35, 0, 0, 1.85, 0.08, 0.95, "metallic", "none", 0, -1.5, -4.4)
strutTop = HoloPart("strut_top", "Upper Tripod Boom", "cylinder", "#cbd5e1", 0, 2.15, 1.55, 1.06, 0, 0, 0.09, 3.85, 0.09, "metallic", "none", 0, 2.8, 1.8)
strutLeft = HoloPart("strut_left", "Lower Left Tripod Boom", "cylinder", "#cbd5e1", -1.42, 0.15, 1.55, 1.38, 0, -0.36, 0.09, 3.85, 0.09, "metallic", "none", -2.1, -0.2, 1.8)
strutRight = HoloPart("strut_right", "Lower Right Tripod Boom", "cylinder", "#cbd5e1", 1.42, 0.15, 1.55, 1.38, 0, 0.36, 0.09, 3.85, 0.09, "metallic", "none", 2.1, -0.2, 1.8)
centerBaffle = HoloPart("center_baffle", "Cassegrain Focal Node", "octahedron", "#00f0ff", 0, 0.95, 0.32, 0, 0, 0, 0.28, 0.28, 0.28, "neon", "pulse", 0, 1.1, 0.5)
dishAntenna = HoloPart("dish_antenna", "High-Gain Ka-Band Dish", "dome", "#e2e8f0", 1.35, -2.18, 0.85, 1.8, 0.6, 0, 0.72, 0.45, 0.72, "hologram", "none", 2.2, -2.8, 1.4)
mirrorRingInner = HoloArray("mirror_inner", "Inner Gold Hex Ring", "cylinder", 6, "radial", 0.96, 0.2, "z", "#fbbf24", 0.68, 0.14, 0.68, 1.5708, 0, 0, "metallic", "none", 1.35)
mirrorRingOuter = HoloArray("mirror_outer", "Outer Gold Hex Ring", "cylinder", 12, "radial", 1.78, 0.2, "z", "#f59e0b", 0.68, 0.14, 0.68, 1.5708, 0, 0, "metallic", "none", 1.85)
sunshieldLayers = HoloArray("sunshield_layers", "5-Layer Kapton Sunshield", "box", 5, "linear", 0, 0.18, "y", "#e2e8f0", 3.85, 0.05, 5.45, 0, 0, 0, "glass", "none", 1.15)
baffleLathe = HoloLathe("baffle_lathe", "Aft Optics Subsystem Cone", [0.46, 0.45, 0.28, 0, 0.18, -0.55], 28, "#334155", 0, 0.95, -0.05, 1.5708, 0, 0, "metallic", "none", 0, 1.1, -0.6)
l2HaloRing = HoloRing("l2_halo", 5.2, 0.02, "#fbbf24", 1.5708, 0, 0.25, -2.4)
deepSpaceStars = HoloParticles("deep_stars", "stars", "#fde68a", 620, 12.5, 0.18)
irPhotons = HoloParticles("ir_photons", "orbit", "#f59e0b", 240, 3.2, 0.6)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Orbit Rate", "speed", 0, 3, 0.9, "x")
cBloom = HoloControl("ctrl_bloom", "Gold Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calMirror = HoloCallout("mirror_outer", "18-Segment Beryllium Mirror", "Gold-coated hexagonal mirror array forming a 6.5-meter cryogenic collecting aperture.")
calSecondary = HoloCallout("secondary_mirror", "Convex Secondary Mirror", "Suspended 7.6 meters ahead on deployable carbon-composite tripod struts.")
calSunshield = HoloCallout("sunshield_layers", "5-Layer Kapton Sunshield", "Tennis-court-sized passive thermal shield attenuating 300 kW of solar load by 1,000,000x.")
calIsim = HoloCallout("isim_module", "ISIM Instrument Module", "Houses NIRCam, NIRSpec, and MIRI cooled passively to under 40 Kelvin.")
calBus = HoloCallout("bus_core", "Spacecraft Bus", "Warm 300 K side hosting power regulation, star trackers, and Ka-band Earth communications.")
mAperture = HoloMetric("m_ap", "Primary Aperture", 6.5, "m", "mirror_outer", "none", 0)
mTemp = HoloMetric("m_temp", "Cold-Side Temp", 40, "K", "isim_module", "none", 0)
mDist = HoloMetric("m_dist", "L2 Distance", 1.5, "Mkm", "bus_core", "none", 0)
mRes = HoloMetric("m_res", "IR Resolution", 0.1, "as", "secondary_mirror", "none", 0)
bOpticTop = HoloBeam("b_optic_top", "mirror_outer", "secondary_mirror", "#fbbf24", "laser")
bOpticFocus = HoloBeam("b_optic_focus", "secondary_mirror", "center_baffle", "#00f0ff", "pulse")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "finfet-stack",
    index: "12",
    shortLabel: "12 3NM FINFET",
    title: "3nm FinFET Die Stack",
    category: "Computing",
    description:
      "Multi-layer 3nm GAA/FinFET semiconductor die cutaway featuring instanced silicon fins, tungsten gate metal, 3D TSV micro-bump grid, and copper interconnect routing.",
    partCount: 16,
    accent: "#6366F1",
    promptHint: "3nm FinFET semiconductor die stack with silicon fins, TSV bumps, and metal layers",
    code: `root = HoloScene("3NM FINFET DIE STACK", "Stacked Gate-All-Around Logic & TSV Interconnect", "#6366f1", 10.8, [waferBase, oxideLayer, gateBridgeA, gateBridgeB, metalM2, metalM4, heatSpreader, probePad], [dieRing], [electronFlow], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calWafer, calFins, calGates, calBumps, calMetal], [], [siliconFins, tsvGrid, viaArray], [], [copperBusA, copperBusB, powerGrid], [mNode, mDensity, mPitch, mClk], [bClockPath], cutSpec)
waferBase = HoloPart("wafer_base", "Bulk Silicon Substrate", "box", "#1e293b", 0, -1.65, 0, 0, 0, 0, 5.2, 0.56, 4.2, "metallic", "none", 0, -2.1, 0)
oxideLayer = HoloPart("oxide_layer", "STI Dielectric Isolation", "box", "#38bdf8", 0, -1.25, 0, 0, 0, 0, 5.1, 0.24, 4.1, "glass", "none", 0, -1.35, 0)
gateBridgeA = HoloPart("gate_a", "HKMG Gate Line Alpha", "box", "#f59e0b", -1.1, -0.45, 0, 0, 0, 0, 0.52, 0.85, 3.85, "metallic", "none", -0.8, 0.2, 0)
gateBridgeB = HoloPart("gate_b", "HKMG Gate Line Beta", "box", "#f59e0b", 1.1, -0.45, 0, 0, 0, 0, 0.52, 0.85, 3.85, "metallic", "none", 0.8, 0.2, 0)
metalM2 = HoloPart("metal_m2", "Metal-2 Local Interconnect", "box", "#6366f1", 0, 0.65, 0, 0, 0, 0, 4.9, 0.16, 3.9, "glass", "none", 0, 1.35, 0)
metalM4 = HoloPart("metal_m4", "Metal-4 Global Clock Grid", "box", "#00f0ff", 0, 1.38, 0, 0, 0, 0, 4.8, 0.18, 3.8, "hologram", "none", 0, 2.35, 0)
heatSpreader = HoloPart("heat_spreader", "Graphene TIM Heat Spreader", "box", "#475569", 0, 2.12, 0, 0, 0, 0, 5.2, 0.28, 4.2, "wireframe", "none", 0, 3.25, 0)
probePad = HoloPart("probe_pad", "Clock Injection Probe", "octahedron", "#00f0ff", 0, 2.65, 0, 0, 0, 0, 0.36, 0.36, 0.36, "neon", "pulse", 0, 3.65, 0)
siliconFins = HoloArray("silicon_fins", "3nm Silicon Fin Channels", "box", 8, "linear", 0, 0.44, "z", "#0ea5e9", 4.65, 0.72, 0.14, 0, 0, 0, "metallic", "none", 0.85)
tsvGrid = HoloArray("tsv_grid", "3D TSV Micro-Bump Array", "sphere", 25, "grid", 0, 0.72, "y", "#fbbf24", 0.22, 0.22, 0.22, 0, 0, 0, "metallic", "none", 1.2)
viaArray = HoloArray("via_array", "Copper Via Pillars", "cylinder", 16, "grid", 0, 0.88, "y", "#f97316", 0.11, 0.92, 0.11, 0, 0, 0, "neon", "none", 1.1)
copperBusA = HoloTube("copper_bus_a", "Differential Signal Bus A", [-2.2, 0.65, -1.2, -0.8, 0.92, -0.6, 0.8, 0.92, 0.6, 2.2, 1.38, 1.2], 0.065, "#f97316", "neon", 2.8, -0.4, 1.6, 0.4)
copperBusB = HoloTube("copper_bus_b", "Differential Signal Bus B", [-2.2, 0.65, 1.2, -0.8, 1.12, 0.4, 0.8, 1.12, -0.4, 2.2, 1.38, -1.2], 0.065, "#00f0ff", "neon", 2.8, 0.4, 1.6, -0.4)
powerGrid = HoloTube("power_grid", "Backside Power Delivery", [-2.1, -1.42, 0, -1.1, -0.95, 0.4, 1.1, -0.95, -0.4, 2.1, -1.42, 0], 0.08, "#a855f7", "neon", 2.2, 0, -1.4, 0)
dieRing = HoloRing("die_ring", 4.1, 0.022, "#6366f1", 1.5708, 0, 0.45, -2.05)
electronFlow = HoloParticles("electron_flow", "spark", "#00f0ff", 360, 3.2, 1.6)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Clock Rate", "speed", 0, 3, 1.25, "x")
cBloom = HoloControl("ctrl_bloom", "Signal Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calWafer = HoloCallout("wafer_base", "Bulk Silicon Substrate", "Monocrystalline 300 mm wafer foundation with buried backside power delivery rail.")
calFins = HoloCallout("silicon_fins", "8x 3nm Silicon Fins", "High-aspect-ratio epitaxially grown silicon channels increasing effective drive width.")
calGates = HoloCallout("gate_a", "High-K Metal Gate (HKMG)", "Hafnium-oxide and tungsten wraparound gates eliminating short-channel leakage.")
calBumps = HoloCallout("tsv_grid", "25x TSV Micro-Bump Matrix", "Through-silicon vias vertically coupling stacked HBM and logic chiplets.")
calMetal = HoloCallout("metal_m4", "Copper Interconnect Stack", "Dual-damascene M2/M4 routing buses carrying high-frequency differential clock signals.")
mNode = HoloMetric("m_node", "Process Node", 3, "nm", "silicon_fins", "none", 0)
mDensity = HoloMetric("m_dens", "Transistor Dens", 315, "M/mm2", "gate_a", "none", 0)
mPitch = HoloMetric("m_pitch", "Gate Pitch", 45, "nm", "silicon_fins", "none", 0)
mClk = HoloMetric("m_clk", "Boost Clock", 5.8, "GHz", "metal_m4", "speed", 0.75)
bClockPath = HoloBeam("b_clock_path", "probe_pad", "wafer_base", "#6366f1", "pulse")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "wind-turbine",
    index: "13",
    shortLabel: "13 WIND TURBINE",
    title: "Aero-X Wind Turbine",
    category: "Energy",
    description:
      "Offshore direct-drive wind turbine with tapered revolved monopole tower, fiberglass nacelle, spinning 3-blade rotor hub, planetary gearbox, and subsea cable.",
    partCount: 15,
    accent: "#22D3EE",
    promptHint: "Offshore direct-drive wind turbine with nacelle cutaway and gearbox",
    code: `root = HoloScene("AERO-X WIND TURBINE", "15 MW Offshore Direct-Drive Wind Generator", "#22d3ee", 13.4, [seaBase, towerDoor, nacelleBody, mainShaft, generatorStator, planetaryGear, hubSpinner, anemometer, blade1, blade2, blade3], [windHalo, seaRing], [windStream], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calTower, calNacelle, calGear, calBlades, calCable], [rotorGroup], [anchorBolts], [towerLathe, noseLathe], [hvCable, coolPipe], [mPower, mRpm, mWind, mCap], [bGridLink], cutSpec)
seaBase = HoloPart("sea_base", "Monopile Seabed Plinth", "cylinder", "#334155", 0, -2.55, 0, 0, 0, 0, 3.6, 0.36, 3.6, "metallic", "none", 0, -2.1, 0)
towerDoor = HoloPart("tower_door", "Maintenance Airlock", "box", "#f59e0b", 0.48, -1.95, 0, 0, 0, 0, 0.25, 0.56, 0.34, "neon", "none", 1.2, -1.2, 0)
nacelleBody = HoloPart("nacelle_body", "Composite Nacelle Housing", "box", "#e2e8f0", 0, 2.25, -0.35, 0, 0, 0, 1.32, 1.05, 2.25, "glass", "none", 0, 3.25, -1.2)
mainShaft = HoloPart("main_shaft", "Forged Main Drive Shaft", "cylinder", "#cbd5e1", 0, 2.25, 0.15, 1.5708, 0, 0, 0.28, 1.75, 0.28, "metallic", "none", 0, 2.45, 0.85)
generatorStator = HoloPart("gen_stator", "PM Direct-Drive Stator", "ring", "#00f0ff", 0, 2.25, -0.15, 0, 0, 0, 0.92, 0.92, 0.28, "neon", "pulse", 0, 2.4, -0.8)
planetaryGear = HoloPart("plan_gear", "Yaw Bearing Drive Gear", "gear", "#94a3b8", 0, 1.68, 0, 1.5708, 0, 0, 0.72, 0.72, 0.2, "metallic", "spinY", 0, 1.4, 0)
anemometer = HoloPart("anemometer", "LiDAR Wind Telemetry Mast", "octahedron", "#22d3ee", 0, 3.05, -1.05, 0, 0, 0, 0.24, 0.24, 0.24, "neon", "pulse", 0, 3.8, -1.2)
hubSpinner = HoloPart("hub_spinner", "Rotor Pitch Hub", "sphere", "#e2e8f0", 0, 0, 0, 0, 0, 0, 0.78, 0.78, 0.78, "metallic", "none", 0, 0, 0)
blade1 = HoloPart("blade_1", "Airfoil Blade A (118 m)", "box", "#f8fafc", 0, 2.25, 0, 0, 0.22, 0, 0.34, 3.85, 0.11, "metallic", "none", 0, 2.4, 0)
blade2 = HoloPart("blade_2", "Airfoil Blade B (118 m)", "box", "#f8fafc", 1.95, -1.12, 0, 0, 0.22, -2.0944, 0.34, 3.85, 0.11, "metallic", "none", 2.1, -1.2, 0)
blade3 = HoloPart("blade_3", "Airfoil Blade C (118 m)", "box", "#f8fafc", -1.95, -1.12, 0, 0, 0.22, 2.0944, 0.34, 3.85, 0.11, "metallic", "none", -2.1, -1.2, 0)
rotorGroup = HoloGroup("rotor_grp", "3-Blade Aerodynamic Rotor", 0, 2.25, 1.05, 0, 0, 0, "spinZ", 0, 0, 2.15, [hubSpinner, blade1, blade2, blade3])
anchorBolts = HoloArray("anchor_bolts", "Foundation Flange Bolts", "cylinder", 16, "radial", 1.35, 0.15, "y", "#94a3b8", 0.08, 0.26, 0.08, 0, 0, 0, "metallic", "none", 1.2)
towerLathe = HoloLathe("tower_lathe", "Tapered Monopile Tower", [0.68, -2.38, 0.56, -0.8, 0.42, 0.75, 0.32, 1.68], 36, "#cbd5e1", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -0.4, 0)
noseLathe = HoloLathe("nose_lathe", "Aerodynamic Hub Nose Cone", [0.36, 0, 0.28, 0.38, 0.06, 0.72], 28, "#0ea5e9", 0, 2.25, 1.38, 1.5708, 0, 0, "hologram", "none", 0, 0, 2.85)
hvCable = HoloTube("hv_cable", "66 kV Subsea Export Cable", [0, 1.65, -0.35, 0, 0.2, -0.15, 0, -1.8, -0.15, 0.6, -2.42, 0.35, 2.4, -2.48, 0.95], 0.065, "#00f0ff", "neon", 2.4, 1.2, -0.6, 0.8)
coolPipe = HoloTube("cool_pipe", "Stator Oil Cooling Loop", [-0.42, 2.48, -0.95, 0.42, 2.48, -0.95, 0.42, 2.02, -0.2, -0.42, 2.02, -0.2], 0.045, "#f59e0b", "neon", 1.8, 0, 1.2, -1.4)
windHalo = HoloRing("wind_halo", 4.1, 0.02, "#22d3ee", 0, 0, 0.45, 2.25)
seaRing = HoloRing("sea_ring", 3.1, 0.022, "#0ea5e9", 1.5708, 0, -0.35, -2.36)
windStream = HoloParticles("wind_stream", "orbit", "#38bdf8", 380, 4.4, 1.2)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Wind Speed", "speed", 0, 3, 1.25, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calTower = HoloCallout("tower_lathe", "Tapered Monopile Tower", "Revolved tubular steel mast reaching 150 m hub height above mean sea level.")
calNacelle = HoloCallout("nacelle_body", "Direct-Drive Nacelle", "Fiberglass aerodynamic shell enclosing the permanent-magnet synchronous generator.")
calGear = HoloCallout("plan_gear", "Yaw Bearing Drive", "Heavy-duty spur gear ring rotating the entire nacelle continuously into prevailing wind.")
calBlades = HoloCallout("rotor_grp", "118 m Composite Rotor", "Three pitch-controlled carbon-glass airfoil blades sweeping over 43,000 m2.")
calCable = HoloCallout("hv_cable", "66 kV Subsea Export Cable", "Armored AC power conduit linking the offshore tower directly to the grid substation.")
mPower = HoloMetric("m_power", "Grid Output", 15, "MW", "gen_stator", "speed", 0.95)
mRpm = HoloMetric("m_rpm", "Rotor RPM", 8.2, "rpm", "rotor_grp", "speed", 0.9)
mWind = HoloMetric("m_wind", "Wind Speed", 12.4, "m/s", "rotor_grp", "speed", 0.7)
mCap = HoloMetric("m_cap", "Capacity Factor", 62, "%", "nacelle_body", "none", 0)
bGridLink = HoloBeam("b_grid_link", "anemometer", "gen_stator", "#22d3ee", "pulse")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "f1-chassis",
    index: "14",
    shortLabel: "14 F1 CHASSIS",
    title: "F1 Ground-Effect Chassis",
    category: "Automotive",
    description:
      "2026-spec Formula 1 aerodynamic monocoque with sculpted sidepods, Venturi underfloor, titanium halo, multi-element front/rear wings, and wide slick tires.",
    partCount: 21,
    accent: "#06B6D4",
    promptHint: "Formula 1 ground-effect aero chassis with halo, wings, and Venturi floor",
    code: `root = HoloScene("F1 GROUND-EFFECT CHASSIS", "Carbon Monocoque & Venturi Aero Package", "#06b6d4", 11.4, [floorPlank, monocoque, noseCone, cockpitOpening, haloArch, rollHoop, sidepodL, sidepodR, engineCover, frontWingMain, frontWingFlap, endplateFL, endplateFR, rearWingMain, rearWingDrs, diffuser, wheelFL, wheelFR, wheelRL, wheelRR], [aeroSweep], [aeroWake], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calMonocoque, calHalo, calFloor, calFrontWing, calRearWing, calSidepods], [], [wheelRims], [], [venturiL, venturiR, exhaustPipe], [mDownforce, mDrag, mPower, mWeight], [bAeroBalance], cutSpec)
floorPlank = HoloPart("floor_plank", "Venturi Underfloor Plank", "box", "#1e293b", 0, -0.52, 0, 0, 0, 0, 4.45, 0.08, 2.05, "metallic", "none", 0, -1.65, 0)
monocoque = HoloPart("monocoque", "Carbon Survival Cell", "box", "#0ea5e9", 0.15, -0.14, 0, 0, 0, 0, 2.85, 0.56, 0.96, "metallic", "none", 0, 0.55, 0)
noseCone = HoloPart("nose_cone", "Tapered Nose Cone", "cone", "#06b6d4", 2.38, -0.22, 0, 0, 0, -1.5708, 0.58, 1.85, 0.58, "metallic", "none", 1.95, 0.25, 0)
cockpitOpening = HoloPart("cockpit", "Driver Cockpit Shell", "box", "#0f172a", -0.15, 0.14, 0, 0, 0, 0, 0.95, 0.22, 0.62, "metallic", "none", 0, 1.15, 0)
haloArch = HoloPart("halo_arch", "Titanium Halo Guard", "torus", "#e2e8f0", -0.12, 0.34, 0, 1.5708, 0.06, 0, 0.85, 0.68, 0.16, "neon", "none", 0, 1.95, 0)
rollHoop = HoloPart("roll_hoop", "Airbox Roll Structure", "box", "#38bdf8", -0.78, 0.45, 0, 0, 0, 0.16, 0.58, 0.56, 0.42, "metallic", "none", -0.6, 1.85, 0)
sidepodL = HoloPart("sidepod_l", "Undercut Sidepod Left", "box", "#0284c7", -0.45, -0.12, 0.78, 0, -0.06, 0, 2.05, 0.46, 0.68, "hologram", "none", -0.3, 0.4, 1.85)
sidepodR = HoloPart("sidepod_r", "Undercut Sidepod Right", "box", "#0284c7", -0.45, -0.12, -0.78, 0, 0.06, 0, 2.05, 0.46, 0.68, "hologram", "none", -0.3, 0.4, -1.85)
engineCover = HoloPart("engine_cover", "Sharkfin Engine Cover", "box", "#06b6d4", -1.45, 0.18, 0, 0, 0, 0, 1.65, 0.68, 0.14, "metallic", "none", -1.2, 1.55, 0)
frontWingMain = HoloPart("fw_main", "Front Wing Mainplane", "box", "#e2e8f0", 3.12, -0.42, 0, 0, 0, 0, 0.56, 0.06, 2.38, "metallic", "none", 2.85, -0.25, 0)
frontWingFlap = HoloPart("fw_flap", "Upper Aero Cascade Flap", "box", "#00f0ff", 2.98, -0.3, 0, 0, 0, 0.24, 0.34, 0.05, 2.34, "neon", "none", 2.85, 0.55, 0)
endplateFL = HoloPart("ep_fl", "Front Endplate Left", "box", "#0284c7", 3.05, -0.3, 1.18, 0, 0, 0, 0.62, 0.34, 0.05, "metallic", "none", 2.85, -0.1, 1.8)
endplateFR = HoloPart("ep_fr", "Front Endplate Right", "box", "#0284c7", 3.05, -0.3, -1.18, 0, 0, 0, 0.62, 0.34, 0.05, "metallic", "none", 2.85, -0.1, -1.8)
rearWingMain = HoloPart("rw_main", "Rear Wing Lower Beam", "box", "#e2e8f0", -2.55, 0.68, 0, 0, 0, -0.18, 0.48, 0.08, 1.38, "metallic", "none", -2.4, 1.35, 0)
rearWingDrs = HoloPart("rw_drs", "DRS Active Flap", "box", "#00f0ff", -2.62, 0.92, 0, 0, 0, -0.34, 0.28, 0.06, 1.34, "neon", "none", -2.4, 2.15, 0)
diffuser = HoloPart("diffuser", "Rear Venturi Diffuser", "box", "#334155", -2.28, -0.38, 0, 0, 0, -0.24, 0.85, 0.28, 1.48, "metallic", "none", -2.5, -1.2, 0)
wheelFL = HoloPart("wheel_fl", "Front-Left Slick Tire", "cylinder", "#1e293b", 2.02, -0.18, 1.08, 1.5708, 0, 0, 0.84, 0.44, 0.84, "metallic", "spinZ", 1.2, -0.2, 2.2)
wheelFR = HoloPart("wheel_fr", "Front-Right Slick Tire", "cylinder", "#1e293b", 2.02, -0.18, -1.08, 1.5708, 0, 0, 0.84, 0.44, 0.84, "metallic", "spinZ", 1.2, -0.2, -2.2)
wheelRL = HoloPart("wheel_rl", "Rear-Left Slick Tire", "cylinder", "#1e293b", -1.98, -0.18, 1.12, 1.5708, 0, 0, 0.88, 0.56, 0.88, "metallic", "spinZ", -1.2, -0.2, 2.2)
wheelRR = HoloPart("wheel_rr", "Rear-Right Slick Tire", "cylinder", "#1e293b", -1.98, -0.18, -1.12, 1.5708, 0, 0, 0.88, 0.56, 0.88, "metallic", "spinZ", -1.2, -0.2, -2.2)
wheelRims = HoloArray("wheel_rims", "Aero Wheel Covers", "ring", 4, "grid", 0, 2.1, "y", "#06b6d4", 0.34, 0.34, 0.05, 0, 0, 0, "neon", "none", 0.9)
venturiL = HoloTube("venturi_l", "Left Underfloor Vortex Flow", [2.6, -0.46, 0.65, 0.8, -0.5, 0.72, -1.2, -0.44, 0.68, -2.8, -0.28, 0.85], 0.05, "#00f0ff", "neon", 3.2, 0, -0.6, 1.6)
venturiR = HoloTube("venturi_r", "Right Underfloor Vortex Flow", [2.6, -0.46, -0.65, 0.8, -0.5, -0.72, -1.2, -0.44, -0.68, -2.8, -0.28, -0.85], 0.05, "#00f0ff", "neon", 3.2, 0, -0.6, -1.6)
exhaustPipe = HoloTube("exhaust_pipe", "Central Tailpipe Outlet", [-1.2, -0.14, 0, -2.05, -0.08, 0, -2.52, -0.06, 0], 0.1, "#f97316", "neon", 2.8, -1.8, 0.1, 0)
aeroSweep = HoloRing("aero_sweep", 3.85, 0.02, "#06b6d4", 1.5708, 0, 0.5, -0.58)
aeroWake = HoloParticles("aero_wake", "exhaust", "#00f0ff", 420, 1.8, 2.6)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Wind Tunnel", "speed", 0, 3, 1.3, "x")
cBloom = HoloControl("ctrl_bloom", "Aero Flow", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calMonocoque = HoloCallout("monocoque", "Carbon Survival Cell", "Honeycomb CFRP tub withstanding 65G frontal and lateral crash tests.")
calHalo = HoloCallout("halo_arch", "Grade-5 Titanium Halo", "Cockpit protection hoop rated for 125 kN vertical load deflection.")
calFloor = HoloCallout("floor_plank", "Venturi Ground-Effect Floor", "Dual sculpted underfloor tunnels generate 60% of total aerodynamic downforce.")
calFrontWing = HoloCallout("fw_main", "Multi-Element Front Wing", "Shapes clean airflow toward the underfloor edges and outwashes front-tire wake.")
calRearWing = HoloCallout("rw_drs", "DRS Rear Wing Assembly", "Drag-reduction flap opens on straights to gain up to 22 km/h top speed.")
calSidepods = HoloCallout("sidepod_l", "Undercut Sidepod Inlet", "Downwash sidepod geometry energizes rear diffuser sealing vortices.")
mDownforce = HoloMetric("m_df", "Peak Downforce", 24.5, "kN", "floor_plank", "speed", 1.1)
mDrag = HoloMetric("m_drag", "Aero Efficiency", 3.85, "L/D", "rw_drs", "none", 0)
mPower = HoloMetric("m_pwr", "PU Output", 1040, "hp", "engine_cover", "speed", 0.6)
mWeight = HoloMetric("m_wt", "Min Weight", 798, "kg", "monocoque", "none", 0)
bAeroBalance = HoloBeam("b_aero_bal", "fw_flap", "rw_drs", "#00f0ff", "pulse")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "mk7-arc-reactor",
    index: "15",
    shortLabel: "15 ARC REACTOR",
    title: "MK-7 Arc Reactor",
    category: "Energy",
    description:
      "Compact palladium-free miniature fusion core with 10 instanced copper-coil torus clamps, machined housing ring, crystal emitter dome, and plasma conduits.",
    partCount: 18,
    accent: "#38BDF8",
    promptHint: "Compact futuristic arc reactor energy core with copper coils and plasma ring",
    code: `root = HoloScene("MK-7 ARC REACTOR", "Miniature Toroidal Clean Energy Core", "#38bdf8", 9.8, [basePlate, outerChassis, innerRim, coreRing, crystalDome, centerNode, heatSink, emitterCap, collarLower], [fluxRingA, fluxRingB], [arcSparks, coreOrbit], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calChassis, calCoils, calCore, calDome, calConduit], [emitterGroup], [coilClamps, coolingVanes], [shroudLathe], [feedLineA, feedLineB], [mOutput, mTemp, mField, mEff], [bCoreArc], cutSpec)
basePlate = HoloPart("base_plate", "Titanium Mounting Chassis", "cylinder", "#1e293b", 0, -0.78, 0, 0, 0, 0, 4.9, 0.28, 4.9, "metallic", "none", 0, -1.65, 0)
outerChassis = HoloPart("outer_chassis", "Machined Outer Bezel Ring", "ring", "#64748b", 0, -0.18, 0, 1.5708, 0, 0, 2.38, 2.38, 0.42, "metallic", "none", 0, -0.65, 0)
innerRim = HoloPart("inner_rim", "Plasma Containment Collar", "ring", "#00f0ff", 0, 0.08, 0, 1.5708, 0, 0, 1.65, 1.65, 0.22, "neon", "pulse", 0, 0.45, 0)
coreRing = HoloPart("core_ring", "Ionized Deuterium Ring", "torus", "#38bdf8", 0, 0.02, 0, 1.5708, 0, 0, 3.05, 3.05, 0.72, "neon", "pulse", 0, 0.15, 0)
crystalDome = HoloPart("crystal_dome", "Sapphire Containment Dome", "dome", "#38bdf8", 0, 0.12, 0, 0, 0, 0, 1.28, 0.92, 1.28, "glass", "none", 0, 1.85, 0)
centerNode = HoloPart("center_node", "New-Element Emitter Core", "octahedron", "#e0f2fe", 0, 0.22, 0, 0, 0, 0, 0.62, 0.52, 0.62, "neon", "spinY", 0, 0.95, 0)
heatSink = HoloPart("heat_sink", "Harmonic Regulator Gear", "gear", "#94a3b8", 0, -0.45, 0, 1.5708, 0, 0, 1.82, 1.82, 0.2, "metallic", "spinY", 0, -1.05, 0)
emitterCap = HoloPart("emitter_cap", "Top Aperture Iris", "ring", "#0ea5e9", 0, 0.68, 0, 1.5708, 0, 0, 0.72, 0.72, 0.12, "neon", "spinY", 0, 2.35, 0)
collarLower = HoloPart("collar_lower", "Lower Inducer Coil", "torusKnot", "#f59e0b", 0, -0.25, 0, 1.5708, 0, 0, 1.02, 1.02, 0.22, "metallic", "spinY", 0, -0.95, 0)
emitterGroup = HoloGroup("emitter_grp", "Central Emitter Stack", 0, 0, 0, 0, 0, 0, "none", 0, 0.95, 0, [centerNode, emitterCap])
coilClamps = HoloArray("coil_clamps", "10x Copper Winding Clamps", "box", 10, "radial", 1.72, 0.2, "y", "#d97706", 0.34, 0.44, 0.58, 0, 0, 0, "metallic", "none", 1.45)
coolingVanes = HoloArray("cooling_vanes", "Micro Heat-Sink Fins", "box", 20, "radial", 2.18, 0.15, "y", "#38bdf8", 0.08, 0.32, 0.34, 0, 0, 0, "hologram", "none", 1.75)
shroudLathe = HoloLathe("shroud_lathe", "Tapered Magnetic Shroud", [2.42, -0.78, 2.32, -0.35, 1.98, 0.08, 1.56, 0.36], 40, "#475569", 0, 0, 0, 0, 0, 0, "glass", "none", 0, 1.25, 0)
feedLineA = HoloTube("feed_line_a", "HV Bus Line Alpha", [1.95, -0.58, 0.55, 1.45, -0.22, 0.42, 0.85, 0.08, 0.25, 0.35, 0.18, 0.1], 0.055, "#00f0ff", "neon", 2.6, 1.4, 0.35, 0.6)
feedLineB = HoloTube("feed_line_b", "HV Bus Line Beta", [-1.95, -0.58, -0.55, -1.45, -0.22, -0.42, -0.85, 0.08, -0.25, -0.35, 0.18, -0.1], 0.055, "#38bdf8", "neon", 2.6, -1.4, 0.35, -0.6)
fluxRingA = HoloRing("flux_a", 2.75, 0.022, "#00f0ff", 1.5708, 0, 0.65, 0.35)
fluxRingB = HoloRing("flux_b", 3.15, 0.018, "#38bdf8", 1.5708, 0, -0.45, -0.85)
arcSparks = HoloParticles("arc_sparks", "spark", "#00f0ff", 320, 2.3, 1.2)
coreOrbit = HoloParticles("core_orbit", "orbit", "#38bdf8", 280, 1.95, 1.4)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Flux Rate", "speed", 0, 3, 1.25, "x")
cBloom = HoloControl("ctrl_bloom", "Arc Bloom", "bloom", 0, 1.5, 0.5, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calChassis = HoloCallout("outer_chassis", "Machined Outer Bezel", "CNC titanium ring anchoring ten radially spaced electromagnetic induction clamps.")
calCoils = HoloCallout("coil_clamps", "10x Copper Winding Clamps", "High-current OFHC copper coils confining the plasma torus inside a zero-leakage field.")
calCore = HoloCallout("core_ring", "Ionized Plasma Torus", "Closed-loop miniature fusion plasma radiating 8 GW thermal energy per second.")
calDome = HoloCallout("crystal_dome", "Sapphire Containment Dome", "Faceted optical crown shielding operators from soft X-ray bremsstrahlung.")
calConduit = HoloCallout("feed_line_a", "HV Superconducting Bus", "Dual radial feedlines delivering regulated DC power directly into the core ring.")
mOutput = HoloMetric("m_out", "Peak Output", 8.0, "GW", "core_ring", "speed", 0.85)
mTemp = HoloMetric("m_temp", "Core Temp", 4200, "K", "center_node", "speed", 0.4)
mField = HoloMetric("m_field", "Coil Flux", 14.5, "T", "coil_clamps", "none", 0)
mEff = HoloMetric("m_eff", "Efficiency", 98.4, "%", "outer_chassis", "none", 0)
bCoreArc = HoloBeam("b_core_arc", "heat_sink", "center_node", "#00f0ff", "arc")
cutSpec = HoloCutaway("y", 0, false)`,
  },
  {
    id: "helicopter-rotor",
    index: "16",
    shortLabel: "16 ROTOR HUB",
    title: "AH-64 Main Rotor Hub",
    category: "Aerospace",
    description:
      "Articulated 4-blade helicopter main rotor assembly with swashplate linkage, planetary gearbox mast, lead-lag dampers, pitch-change rods, and radar mast dome.",
    partCount: 19,
    accent: "#22D3EE",
    promptHint: "4-blade helicopter main rotor hub with swashplate, gears, and pitch links",
    code: `root = HoloScene("AH-64 MAIN ROTOR HUB", "Articulated 4-Blade Swashplate Assembly", "#22d3ee", 12.6, [gearboxHousing, mastShaft, lowerSwash, upperSwash, swashGear, rotorHubCore, radarMast, radarDome, bladeNorth, bladeSouth, bladeEast, bladeWest, hubCap], [rotorDiscRing, washRing], [downwash], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSwash, calHub, calBlades, calGearbox, calRadar], [rotorGroup], [pitchLinks, hubBolts], [mastCollar], [hydLineA, hydLineB], [mRpm, mLift, mTorque, mLoad], [bRadarBeam], cutSpec)
gearboxHousing = HoloPart("gearbox_housing", "Main Transmission Gearbox", "cylinder", "#334155", 0, -1.85, 0, 0, 0, 0, 2.55, 1.35, 2.55, "metallic", "none", 0, -2.55, 0)
mastShaft = HoloPart("mast_shaft", "Titanium Main Rotor Mast", "cylinder", "#cbd5e1", 0, -0.35, 0, 0, 0, 0, 0.56, 2.65, 0.56, "metallic", "spinY", 0, -0.3, 0)
lowerSwash = HoloPart("lower_swash", "Stationary Swashplate Ring", "ring", "#64748b", 0, -0.68, 0, 1.5708, 0, 0, 1.48, 1.48, 0.2, "metallic", "none", 0, -1.15, 0)
upperSwash = HoloPart("upper_swash", "Rotating Swashplate Ring", "ring", "#00f0ff", 0, -0.38, 0, 1.5708, 0, 0, 1.42, 1.42, 0.18, "neon", "spinY", 0, -0.55, 0)
swashGear = HoloPart("swash_gear", "Planetary Drive Bull Gear", "gear", "#f59e0b", 0, -1.25, 0, 1.5708, 0, 0, 1.36, 1.36, 0.26, "metallic", "spinY", 0, -1.85, 0)
rotorHubCore = HoloPart("rotor_hub_core", "Forged Hub Yoke", "cylinder", "#475569", 0, 0, 0, 0, 0, 0, 1.55, 0.44, 1.55, "metallic", "none", 0, 0, 0)
hubCap = HoloPart("hub_cap", "Elastomeric Bearing Cap", "ring", "#22d3ee", 0, 0.28, 0, 1.5708, 0, 0, 1.12, 1.12, 0.12, "neon", "none", 0, 0.65, 0)
bladeNorth = HoloPart("blade_n", "Composite Airfoil Blade A", "box", "#1e293b", 0, 0, -2.65, 0, 0, 0.08, 0.44, 0.08, 4.15, "metallic", "none", 0, 0, -1.8)
bladeSouth = HoloPart("blade_s", "Composite Airfoil Blade B", "box", "#1e293b", 0, 0, 2.65, 0, 0, -0.08, 0.44, 0.08, 4.15, "metallic", "none", 0, 0, 1.8)
bladeEast = HoloPart("blade_e", "Composite Airfoil Blade C", "box", "#1e293b", 2.65, 0, 0, 0.08, 0, 0, 4.15, 0.08, 0.44, "metallic", "none", 1.8, 0, 0)
bladeWest = HoloPart("blade_w", "Composite Airfoil Blade D", "box", "#1e293b", -2.65, 0, 0, -0.08, 0, 0, 4.15, 0.08, 0.44, "metallic", "none", -1.8, 0, 0)
radarMast = HoloPart("radar_mast", "Longbow Mast Support", "cylinder", "#94a3b8", 0, 1.25, 0, 0, 0, 0, 0.34, 1.25, 0.34, "metallic", "none", 0, 2.35, 0)
radarDome = HoloPart("radar_dome", "Millimeter-Wave Fire Dome", "dome", "#f59e0b", 0, 1.88, 0, 0, 0, 0, 1.48, 0.68, 1.48, "hologram", "spinY", 0, 3.15, 0)
rotorGroup = HoloGroup("rotor_grp", "4-Blade Spinning Rotor Hub", 0, 0.68, 0, 0, 0, 0, "spinY", 0, 1.25, 0, [rotorHubCore, hubCap, bladeNorth, bladeSouth, bladeEast, bladeWest])
pitchLinks = HoloArray("pitch_links", "Cyclic Pitch-Change Rods", "cylinder", 4, "radial", 1.12, 0.2, "y", "#00f0ff", 0.08, 1.18, 0.08, 0, 0, 0, "neon", "spinY", 1.3)
hubBolts = HoloArray("hub_bolts", "Lead-Lag Retention Pins", "cylinder", 12, "radial", 0.78, 0.2, "y", "#cbd5e1", 0.09, 0.28, 0.09, 0, 0, 0, "metallic", "spinY", 1.1)
mastCollar = HoloLathe("mast_collar", "Aerodynamic Mast Fairing", [1.35, -1.25, 1.1, -0.95, 0.72, -0.65], 32, "#475569", 0, 0, 0, 0, 0, 0, "glass", "none", 0, -1.1, 0)
hydLineA = HoloTube("hyd_a", "Cyclic Servo Manifold A", [1.2, -1.8, 0.75, 1.4, -1.25, 0.55, 1.25, -0.75, 0.35], 0.06, "#f97316", "neon", 2.2, 1.2, -0.4, 0.8)
hydLineB = HoloTube("hyd_b", "Cyclic Servo Manifold B", [-1.2, -1.8, -0.75, -1.4, -1.25, -0.55, -1.25, -0.75, -0.35], 0.06, "#00f0ff", "neon", 2.2, -1.2, -0.4, -0.8)
rotorDiscRing = HoloRing("rotor_disc", 4.85, 0.022, "#22d3ee", 1.5708, 0, 0.85, 0.68)
washRing = HoloRing("wash_ring", 3.4, 0.018, "#0ea5e9", 1.5708, 0, -0.45, -1.95)
downwash = HoloParticles("downwash", "vortex", "#38bdf8", 380, 4.1, 1.4)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Rotor RPM", "speed", 0, 3, 1.15, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calSwash = HoloCallout("upper_swash", "Dual Swashplate Assembly", "Translates pilot collective and cyclic stick inputs into blade pitch angles.")
calHub = HoloCallout("rotor_hub_core", "Forged Titanium Hub Yoke", "Strap-pack retention hub absorbing centrifugal blade loads above 30 tons.")
calBlades = HoloCallout("blade_n", "4x Swept Airfoil Blades", "Ballistic-tolerant composite spars with swept acoustic tips cutting rotor noise.")
calGearbox = HoloCallout("gearbox_housing", "Planetary Reduction Gearbox", "Reduces 20,900 RPM twin-turbine shaft input down to 292 RPM main rotor speed.")
calRadar = HoloCallout("radar_dome", "Mast-Mounted MMW Radar", "360-degree terrain-following millimeter-wave dome clearing the main blade disc.")
mRpm = HoloMetric("m_rpm", "Rotor RPM", 292, "rpm", "rotor_hub_core", "speed", 0.9)
mLift = HoloMetric("m_lift", "Max Lift", 104, "kN", "blade_n", "speed", 0.8)
mTorque = HoloMetric("m_torque", "Mast Torque", 58.2, "kNm", "swash_gear", "speed", 0.65)
mLoad = HoloMetric("m_load", "Disc Loading", 48.5, "kg/m2", "rotor_disc", "none", 0)
bRadarBeam = HoloBeam("b_radar", "radar_dome", "rotor_disc", "#f59e0b", "pulse")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "tesla-coil",
    index: "17",
    shortLabel: "17 TESLA COIL",
    title: "Tesla-X Resonator Coil",
    category: "Energy",
    description:
      "Solid-state dual-resonant Tesla coil tower with spun-aluminum toroid terminal, copper secondary helix, primary pancake coil, and high-voltage plasma arcs.",
    partCount: 14,
    accent: "#A855F7",
    promptHint: "Solid-state resonant Tesla coil tower with spun toroid and electric plasma arcs",
    code: `root = HoloScene("TESLA-X RESONATOR COIL", "Dual-Resonant High-Voltage Plasma Tower", "#a855f7", 11.2, [basePlinth, driverBox, primaryRing, secondaryCore, helixCoil, strikeRail, topToroid, coronaTip, capBankL, capBankR], [fieldRingA, fieldRingB], [plasmaArcs, ozoneSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calToroid, calSecondary, calPrimary, calCaps, calDriver], [], [windingRings, standoffs], [insulatorBell], [arcPathA, arcPathB], [mVolt, mFreq, mPower, mLength], [bArcLeft, bArcRight], cutSpec)
basePlinth = HoloPart("base_plinth", "Grounding Chassis Plinth", "cylinder", "#1e293b", 0, -2.55, 0, 0, 0, 0, 4.4, 0.36, 4.4, "metallic", "none", 0, -3.1, 0)
driverBox = HoloPart("driver_box", "IGBT Bridge Controller", "box", "#334155", 0, -2.05, 0, 0, 0, 0, 2.35, 0.68, 2.15, "metallic", "none", 0, -2.35, 0)
primaryRing = HoloPart("primary_ring", "Flat Copper Primary Coil", "torus", "#d97706", 0, -1.32, 0, 1.5708, 0, 0, 3.05, 3.05, 0.42, "metallic", "none", 0, -1.35, 0)
secondaryCore = HoloPart("secondary_core", "Dielectric Winding Form", "cylinder", "#334155", 0, 0.15, 0, 0, 0, 0, 1.05, 3.25, 1.05, "glass", "none", 0, 0.25, 0)
helixCoil = HoloPart("helix_coil", "High-Q Secondary Helix", "torusKnot", "#a855f7", 0, 0.18, 0, 1.5708, 0, 0, 1.25, 1.25, 0.48, "neon", "spinY", 0, 0.55, 0)
strikeRail = HoloPart("strike_rail", "Grounded Strike Ring", "ring", "#94a3b8", 0, -0.78, 0, 1.5708, 0, 0, 2.15, 2.15, 0.1, "metallic", "none", 0, -0.45, 0)
topToroid = HoloPart("top_toroid", "Spun-Aluminum Topload", "torus", "#e2e8f0", 0, 2.18, 0, 1.5708, 0, 0, 2.95, 2.95, 1.12, "metallic", "none", 0, 2.85, 0)
coronaTip = HoloPart("corona_tip", "Breakout Discharge Point", "octahedron", "#c084fc", 0, 2.82, 0, 0, 0, 0, 0.36, 0.58, 0.36, "neon", "pulse", 0, 3.65, 0)
capBankL = HoloPart("cap_l", "MMC Capacitor Bank A", "box", "#475569", 1.75, -1.98, 0, 0, 0, 0, 0.68, 0.54, 1.35, "metallic", "none", 2.6, -2.15, 0)
capBankR = HoloPart("cap_r", "MMC Capacitor Bank B", "box", "#475569", -1.75, -1.98, 0, 0, 0, 0, 0.68, 0.54, 1.35, "metallic", "none", -2.6, -2.15, 0)
windingRings = HoloArray("winding_rings", "Secondary Enamel Turns", "ring", 14, "linear", 0, 0.22, "y", "#f59e0b", 1.12, 1.12, 0.05, 1.5708, 0, 0, "metallic", "none", 1.2)
standoffs = HoloArray("standoffs", "Acrylic Coil Supports", "cylinder", 6, "radial", 1.68, 0.2, "y", "#38bdf8", 0.09, 1.15, 0.09, 0, 0, 0, "glass", "none", 1.35)
insulatorBell = HoloLathe("insulator_bell", "Ceramic Base Insulator", [1.35, -1.68, 1.12, -1.45, 0.92, -1.25, 0.62, -1.02], 32, "#64748b", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -1.4, 0)
arcPathA = HoloTube("arc_a", "Leader Streamer Arc A", [1.45, 2.25, 0, 2.25, 1.85, 0.65, 2.68, 0.95, 0.35, 2.35, -0.35, 0.25, 1.95, -0.82, 0.1], 0.05, "#e879f9", "neon", 3.6, 1.9, 0.8, 0.6)
arcPathB = HoloTube("arc_b", "Leader Streamer Arc B", [-1.45, 2.25, 0, -2.18, 1.9, -0.58, -2.65, 1.05, -0.25, -2.28, -0.28, -0.15, -1.95, -0.82, -0.1], 0.05, "#00f0ff", "neon", 3.6, -1.9, 0.8, -0.6)
fieldRingA = HoloRing("field_a", 3.25, 0.02, "#a855f7", 1.5708, 0, 0.95, 2.18)
fieldRingB = HoloRing("field_b", 2.85, 0.02, "#00f0ff", 1.5708, 0, -0.65, -1.32)
plasmaArcs = HoloParticles("plasma_arcs", "vortex", "#c084fc", 380, 2.8, 1.9)
ozoneSparks = HoloParticles("ozone_sparks", "spark", "#00f0ff", 280, 3.2, 1.6)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "BPS Pulse", "speed", 0, 3, 1.4, "x")
cBloom = HoloControl("ctrl_bloom", "Arc Bloom", "bloom", 0, 1.5, 0.55, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calToroid = HoloCallout("top_toroid", "Spun-Aluminum Topload", "High-capacitance toroidal terminal suppressing premature breakout for massive arcs.")
calSecondary = HoloCallout("winding_rings", "High-Q Secondary Coil", "Over 1,200 precision-wound enameled copper turns resonating at 72 kHz.")
calPrimary = HoloCallout("primary_ring", "Flat Copper Primary", "Low-inductance coupling ring inductively pumping energy into the tall secondary.")
calCaps = HoloCallout("cap_l", "MMC Resonant Capacitor Bank", "Series-parallel polypropylene pulse capacitors rated above 60 kV RMS.")
calDriver = HoloCallout("driver_box", "Dual-Resonant IGBT Driver", "Fiber-optic MIDI-modulated solid-state inverter tracking resonant frequency.")
mVolt = HoloMetric("m_volt", "Peak Voltage", 4.2, "MV", "top_toroid", "speed", 0.9)
mFreq = HoloMetric("m_freq", "Resonant Freq", 72.4, "kHz", "secondary_core", "none", 0)
mPower = HoloMetric("m_pwr", "Peak Power", 18.5, "kW", "driver_box", "speed", 0.7)
mLength = HoloMetric("m_len", "Arc Length", 4.8, "m", "corona_tip", "speed", 0.65)
bArcLeft = HoloBeam("b_arc_l", "corona_tip", "cap_l", "#e879f9", "arc")
bArcRight = HoloBeam("b_arc_r", "corona_tip", "cap_r", "#00f0ff", "arc")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "comms-satellite",
    index: "18",
    shortLabel: "18 RELAY SAT",
    title: "Orbital-S7 Relay Sat",
    category: "Space",
    description:
      "Geostationary laser-comms relay satellite with octagonal bus, dual articulated solar wings, Ka-band parabolic dish, star trackers, and Hall-effect ion thruster.",
    partCount: 17,
    accent: "#38BDF8",
    promptHint: "Geostationary communications relay satellite with solar wings and parabolic dish",
    code: `root = HoloScene("ORBITAL-S7 RELAY SAT", "GEO Optical & Ka-Band Relay Spacecraft", "#38bdf8", 12.2, [busCore, busTrimTop, busTrimBot, dishArm, dishParabolic, dishFeed, solarWingL, solarWingR, wingBoomL, wingBoomR, ionMount, ionBellNode, starTracker, commsLaser], [orbitRing, linkHalo], [starField, ionExhaust], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBus, calDish, calWings, calIon, calLaser], [solarGrpL, solarGrpR], [solarCellsL, solarCellsR, thrusterPorts], [ionNozzle], [harnessA, harnessB], [mOrbit, mPower, mRate, mIsp], [bLaserDown], cutSpec)
busCore = HoloPart("bus_core", "Octagonal Avionics Bus", "cylinder", "#fbbf24", 0, 0, 0, 0, 0, 0, 1.85, 2.05, 1.85, "metallic", "none", 0, 0, 0)
busTrimTop = HoloPart("bus_top", "Thermal Radiator Deck", "ring", "#cbd5e1", 0, 1.06, 0, 1.5708, 0, 0, 1.05, 1.05, 0.14, "metallic", "none", 0, 1.75, 0)
busTrimBot = HoloPart("bus_bot", "Propulsion Interface Ring", "ring", "#475569", 0, -1.06, 0, 1.5708, 0, 0, 1.05, 1.05, 0.16, "metallic", "none", 0, -1.75, 0)
dishArm = HoloPart("dish_arm", "Dish Gimbal Mast", "cylinder", "#94a3b8", 0, 0.45, 1.15, 1.5708, 0, 0, 0.12, 0.85, 0.12, "metallic", "none", 0, 0.45, 1.85)
dishParabolic = HoloPart("dish_para", "Ka-Band High-Gain Dish", "dome", "#e2e8f0", 0, 0.45, 1.88, -1.5708, 0, 0, 2.15, 0.85, 2.15, "hologram", "none", 0, 0.65, 2.85)
dishFeed = HoloPart("dish_feed", "Sub-Reflector Feedhorn", "octahedron", "#00f0ff", 0, 0.45, 2.45, 0, 0, 0, 0.24, 0.24, 0.24, "neon", "pulse", 0, 0.65, 3.65)
wingBoomL = HoloPart("boom_l", "Left Solar Drive Boom", "cylinder", "#cbd5e1", -1.45, 0, 0, 0, 0, 1.5708, 0.11, 1.15, 0.11, "metallic", "none", -1.2, 0, 0)
solarWingL = HoloPart("wing_l", "Port Triple-Junction Wing", "box", "#0284c7", -3.45, 0, 0, 0.32, 0, 0, 3.35, 0.08, 1.48, "glass", "none", -2.2, 0, 0)
wingBoomR = HoloPart("boom_r", "Right Solar Drive Boom", "cylinder", "#cbd5e1", 1.45, 0, 0, 0, 0, 1.5708, 0.11, 1.15, 0.11, "metallic", "none", 1.2, 0, 0)
solarWingR = HoloPart("wing_r", "Starboard Triple-Junction Wing", "box", "#0284c7", 3.45, 0, 0, 0.32, 0, 0, 3.35, 0.08, 1.48, "glass", "none", 2.2, 0, 0)
ionMount = HoloPart("ion_mount", "Xenon Hall Thruster Core", "cylinder", "#334155", 0, -1.38, 0, 0, 0, 0, 0.72, 0.52, 0.72, "metallic", "none", 0, -2.25, 0)
ionBellNode = HoloPart("ion_glow", "Ionized Xenon Ring", "ring", "#00f0ff", 0, -1.68, 0, 1.5708, 0, 0, 0.48, 0.48, 0.14, "neon", "pulse", 0, -2.85, 0)
starTracker = HoloPart("star_tracker", "Dual Star-Tracker Optics", "box", "#38bdf8", 0.75, 1.28, -0.35, 0, 0, 0, 0.38, 0.34, 0.38, "metallic", "none", 1.2, 2.25, -0.8)
commsLaser = HoloPart("comms_laser", "Optical Cross-Link Terminal", "cylinder", "#00f0ff", -0.68, 1.32, 0.35, 0, 0, 0, 0.28, 0.56, 0.28, "neon", "spinY", -1.2, 2.35, 0.8)
solarGrpL = HoloGroup("solar_grp_l", "Port Solar Wing", 0, 0, 0, 0, 0, 0, "none", -1.5, 0, 0, [wingBoomL, solarWingL])
solarGrpR = HoloGroup("solar_grp_r", "Starboard Solar Wing", 0, 0, 0, 0, 0, 0, "none", 1.5, 0, 0, [wingBoomR, solarWingR])
solarCellsL = HoloArray("cells_l", "Port PV Cell String", "box", 6, "linear", 0, 0.52, "x", "#38bdf8", 0.42, 0.11, 1.32, 0.32, 0, 0, "hologram", "none", 1.25)
solarCellsR = HoloArray("cells_r", "Starboard PV Cell String", "box", 6, "linear", 0, 0.52, "x", "#38bdf8", 0.42, 0.11, 1.32, 0.32, 0, 0, "hologram", "none", 1.25)
thrusterPorts = HoloArray("rcs_ports", "RCS Attitude Thrusters", "cone", 8, "radial", 0.96, 0.2, "y", "#cbd5e1", 0.14, 0.24, 0.14, 0, 0, 1.5708, "metallic", "none", 1.5)
ionNozzle = HoloLathe("ion_nozzle", "Ceramic Thruster Channel", [0.34, -1.22, 0.44, -1.55, 0.52, -1.78], 28, "#38bdf8", 0, 0, 0, 0, 0, 0, "glass", "none", 0, -2.65, 0)
harnessA = HoloTube("harness_a", "RF Waveguide Feed A", [0.35, 0.72, 0.78, 0.48, 0.65, 1.35, 0.18, 0.48, 1.85], 0.045, "#fbbf24", "neon", 2.2, 0.4, 0.4, 1.8)
harnessB = HoloTube("harness_b", "Xenon Propellant Line", [-0.25, -0.55, -0.45, -0.35, -1.1, -0.32, -0.15, -1.48, -0.18], 0.045, "#00f0ff", "neon", 1.9, -0.4, -1.4, -0.4)
orbitRing = HoloRing("orbit_ring", 4.65, 0.02, "#38bdf8", 1.5708, 0, 0.35, 0)
linkHalo = HoloRing("link_halo", 2.35, 0.018, "#fbbf24", 0.25, 0.4, -0.5, 0.45)
starField = HoloParticles("star_field", "stars", "#93c5fd", 580, 12.8, 0.16)
ionExhaust = HoloParticles("ion_exhaust", "exhaust", "#00f0ff", 340, 0.75, 2.2)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Orbit Rate", "speed", 0, 3, 1.0, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBus = HoloCallout("bus_core", "Gold MLI Avionics Bus", "Kapton multi-layer thermal blankets shielding redundant radiation-hardened computers.")
calDish = HoloCallout("dish_para", "Ka-Band Parabolic Dish", "2.4-meter deployed carbon-shell antenna sustaining multi-gigabit ground links.")
calWings = HoloCallout("wing_l", "Dual Triple-Junction Solar Wings", "GaAs photovoltaic arrays outputting 18.6 kW across 15-year GEO mission life.")
calIon = HoloCallout("ion_glow", "Hall-Effect Xenon Thruster", "High-specific-impulse electric propulsion maintaining precise station-keeping.")
calLaser = HoloCallout("comms_laser", "Optical Cross-Link Terminal", "1550 nm free-space laser terminal linking adjacent orbital relay nodes.")
mOrbit = HoloMetric("m_alt", "Altitude", 35786, "km", "bus_core", "none", 0)
mPower = HoloMetric("m_pwr", "Solar Power", 18.6, "kW", "wing_l", "none", 0)
mRate = HoloMetric("m_rate", "Link Rate", 40, "Gbps", "dish_para", "speed", 0.4)
mIsp = HoloMetric("m_isp", "Ion Isp", 3200, "s", "ion_glow", "speed", 0.15)
bLaserDown = HoloBeam("b_laser", "dish_feed", "link_halo", "#00f0ff", "laser")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "bionic-hand",
    index: "19",
    shortLabel: "19 BIONIC HAND",
    title: "Bionic-H5 Robotic Hand",
    category: "Robotics",
    description:
      "5-finger anthropomorphic prosthetic manipulator with machined forearm socket, palm core, tendon-drive micro-gears, articulated phalanges, and haptic fingertip beacons.",
    partCount: 22,
    accent: "#06B6D4",
    promptHint: "5-finger bionic prosthetic hand with wrist gears and glowing tendon cables",
    code: `root = HoloScene("BIONIC-H5 ROBOTIC HAND", "5-Finger Haptic Prosthetic Manipulator", "#06b6d4", 10.6, [forearmCup, wristRing, wristGear, palmCore, palmPlate, thumbBase, thumbDistal, indexProx, indexMid, indexTip, midProx, midMid, midTip, ringProx, ringMid, ringTip, pinkyProx, pinkyMid, pinkyTip], [sensorHalo], [neuralMotes], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calPalm, calWrist, calIndex, calThumb, calTendons], [wristGroup], [knucklePins, wristBolts], [socketLathe], [tendonIndex, tendonMid, tendonRing], [mGrip, mDof, mLatency, mWeight], [bHaptic], cutSpec)
forearmCup = HoloPart("forearm_cup", "Carbon Forearm Socket", "cylinder", "#1e293b", 0, -2.18, 0, 0, 0, 0, 1.48, 1.38, 1.24, "metallic", "none", 0, -2.85, 0)
wristRing = HoloPart("wrist_ring", "2-DOF Wrist Gimbal Ring", "ring", "#00f0ff", 0, -1.28, 0, 1.5708, 0, 0, 0.86, 0.86, 0.16, "neon", "spinY", 0, -1.75, 0)
wristGear = HoloPart("wrist_gear", "Pronation Drive Gear", "gear", "#94a3b8", 0, -1.48, 0, 1.5708, 0, 0, 0.82, 0.82, 0.18, "metallic", "spinY", 0, -2.1, 0)
palmCore = HoloPart("palm_core", "Titanium Palm Frame", "box", "#334155", 0, -0.18, 0, 0, 0, 0, 2.02, 1.82, 0.56, "metallic", "none", 0, 0, 0)
palmPlate = HoloPart("palm_plate", "Myoelectric Sensor Face", "box", "#06b6d4", 0, -0.12, 0.34, 0, 0, 0, 1.48, 1.24, 0.12, "hologram", "none", 0, 0, 1.15)
thumbBase = HoloPart("thumb_base", "Thumb Metacarpal", "cylinder", "#64748b", -1.35, -0.18, 0.18, 0, 0, 0.68, 0.36, 0.98, 0.36, "metallic", "none", -2.1, -0.2, 0.35)
thumbDistal = HoloPart("thumb_tip", "Thumb Haptic Tip", "sphere", "#00f0ff", -1.85, 0.38, 0.32, 0, 0, 0, 0.34, 0.42, 0.34, "neon", "pulse", -2.8, 0.6, 0.6)
indexProx = HoloPart("idx_prox", "Index Proximal Link", "cylinder", "#cbd5e1", -0.78, 1.18, 0.04, 0.14, 0, 0.05, 0.28, 0.86, 0.28, "metallic", "none", -1.1, 1.1, 0.2)
indexMid = HoloPart("idx_mid", "Index Middle Link", "cylinder", "#64748b", -0.82, 1.98, 0.18, 0.34, 0, 0.05, 0.24, 0.68, 0.24, "metallic", "none", -1.2, 1.85, 0.4)
indexTip = HoloPart("idx_tip", "Index Force Sensor", "sphere", "#00f0ff", -0.86, 2.52, 0.42, 0, 0, 0, 0.25, 0.32, 0.25, "neon", "pulse", -1.3, 2.55, 0.7)
midProx = HoloPart("mid_prox", "Middle Proximal Link", "cylinder", "#cbd5e1", -0.24, 1.24, 0.02, 0.12, 0, 0, 0.29, 0.96, 0.29, "metallic", "none", -0.35, 1.2, 0.2)
midMid = HoloPart("mid_mid", "Middle Intermediate Link", "cylinder", "#64748b", -0.24, 2.12, 0.16, 0.3, 0, 0, 0.25, 0.74, 0.25, "metallic", "none", -0.35, 2.05, 0.4)
midTip = HoloPart("mid_tip", "Middle Force Sensor", "sphere", "#00f0ff", -0.24, 2.68, 0.38, 0, 0, 0, 0.26, 0.34, 0.26, "neon", "pulse", -0.35, 2.75, 0.7)
ringProx = HoloPart("ring_prox", "Ring Proximal Link", "cylinder", "#cbd5e1", 0.3, 1.18, 0.02, 0.14, 0, -0.04, 0.27, 0.88, 0.27, "metallic", "none", 0.45, 1.1, 0.2)
ringMid = HoloPart("ring_mid", "Ring Middle Link", "cylinder", "#64748b", 0.34, 1.98, 0.16, 0.32, 0, -0.04, 0.23, 0.68, 0.23, "metallic", "none", 0.55, 1.85, 0.4)
ringTip = HoloPart("ring_tip", "Ring Force Sensor", "sphere", "#38bdf8", 0.38, 2.52, 0.38, 0, 0, 0, 0.24, 0.3, 0.24, "neon", "pulse", 0.65, 2.55, 0.7)
pinkyProx = HoloPart("pky_prox", "Pinky Proximal Link", "cylinder", "#cbd5e1", 0.82, 1.04, 0.04, 0.16, 0, -0.08, 0.23, 0.7, 0.23, "metallic", "none", 1.15, 0.95, 0.2)
pinkyMid = HoloPart("pky_mid", "Pinky Middle Link", "cylinder", "#64748b", 0.88, 1.68, 0.16, 0.36, 0, -0.08, 0.2, 0.54, 0.2, "metallic", "none", 1.25, 1.65, 0.4)
pinkyTip = HoloPart("pky_tip", "Pinky Force Sensor", "sphere", "#38bdf8", 0.92, 2.14, 0.36, 0, 0, 0, 0.21, 0.26, 0.21, "neon", "pulse", 1.35, 2.25, 0.7)
wristGroup = HoloGroup("wrist_grp", "Articulated Wrist Stack", 0, 0, 0, 0, 0, 0, "none", 0, -1.2, 0, [wristRing, wristGear])
knucklePins = HoloArray("knuckle_pins", "MCP Hinge Pins", "cylinder", 4, "linear", 0, 0.52, "x", "#f59e0b", 0.14, 0.56, 0.14, 1.5708, 0, 0, "metallic", "none", 0.75)
wristBolts = HoloArray("wrist_bolts", "Socket Lock Screws", "cylinder", 8, "radial", 0.76, 0.2, "y", "#cbd5e1", 0.07, 0.16, 0.07, 0, 0, 0, "metallic", "none", 1.3)
socketLathe = HoloLathe("socket_lathe", "Tapered Carbon Cuff", [0.85, -1.48, 0.98, -2.0, 1.12, -2.85], 32, "#38bdf8", 0, 0, 0, 0, 0, 0, "glass", "none", 0, -2.95, 0)
tendonIndex = HoloTube("tendon_idx", "Index Flexor Tendon", [-0.45, -1.15, -0.25, -0.62, 0.2, -0.28, -0.78, 1.2, -0.1, -0.84, 2.2, 0.22], 0.038, "#00f0ff", "neon", 2.6, -0.8, 0.6, -0.9)
tendonMid = HoloTube("tendon_mid", "Middle Flexor Tendon", [-0.15, -1.15, -0.25, -0.2, 0.25, -0.28, -0.24, 1.28, -0.1, -0.24, 2.38, 0.2], 0.038, "#38bdf8", "neon", 2.4, -0.2, 0.6, -0.9)
tendonRing = HoloTube("tendon_ring", "Ring Flexor Tendon", [0.22, -1.15, -0.25, 0.28, 0.2, -0.28, 0.3, 1.18, -0.1, 0.36, 2.22, 0.2], 0.038, "#0ea5e9", "neon", 2.2, 0.4, 0.6, -0.9)
sensorHalo = HoloRing("sensor_halo", 2.4, 0.018, "#06b6d4", 1.5708, 0, 0.65, -0.18)
neuralMotes = HoloParticles("neural_motes", "spark", "#00f0ff", 220, 2.5, 1.1)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Actuation", "speed", 0, 3, 1.0, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calPalm = HoloCallout("palm_core", "Titanium Palm Frame", "Lightweight lattice skeleton housing six brushless micro-actuators and haptic controller.")
calWrist = HoloCallout("wrist_gear", "2-DOF Pronation Wrist", "Low-profile planetary gear ring providing smooth flexion and 180-degree rotation.")
calIndex = HoloCallout("idx_tip", "Haptic Force Fingertips", "Tri-axial tactile sensors feeding grip pressure back into neural interface electrodes.")
calThumb = HoloCallout("thumb_tip", "Opposable Powered Thumb", "Dual-axis opposable digit enabling pinch, tripod, and heavy cylindrical grips.")
calTendons = HoloCallout("tendon_idx", "Dyneema Tendon Routing", "Low-friction synthetic tendons isolating finger motors safely inside the palm.")
mGrip = HoloMetric("m_grip", "Pinch Force", 68, "N", "idx_tip", "speed", 0.5)
mDof = HoloMetric("m_dof", "Active DOFs", 16, "ax", "palm_core", "none", 0)
mLatency = HoloMetric("m_lat", "EMG Latency", 11.4, "ms", "palm_plate", "none", 0)
mWeight = HoloMetric("m_wt", "Total Mass", 425, "g", "forearm_cup", "none", 0)
bHaptic = HoloBeam("b_haptic", "palm_plate", "idx_tip", "#00f0ff", "pulse")
cutSpec = HoloCutaway("z", 0, false)`,
  },
  {
    id: "bionic-eye",
    index: "20",
    shortLabel: "20 BIONIC EYE",
    title: "OptiScan-B2 Neural Eye",
    category: "Bio-Med",
    description:
      "Multi-element cybernetic optical implant with crystal cornea dome, servo-driven aperture blades, dual glass lenses, retinal sensor array, and optic nerve bundle.",
    partCount: 15,
    accent: "#EC4899",
    promptHint: "Cybernetic bionic eye implant with iris aperture blades, glass lens, and optic nerve",
    code: `root = HoloScene("OPTISCAN-B2 NEURAL EYE", "High-Resolution Cybernetic Optical Implant", "#ec4899", 10.2, [scleraShell, irisRing, pupilCore, corneaDome, lensFront, lensRear, actuatorRing, retinaPlate, opticHub, chipCore], [scanRingA, scanRingB], [photonStream], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calCornea, calIris, calRetina, calNerve, calChip], [opticsGroup], [apertureBlades, microElectrodes], [barrelLathe], [nerveA, nerveB, nerveC], [mRes, mFov, mFps, mPower], [bLightPath], cutSpec)
scleraShell = HoloPart("sclera_shell", "Titanium Sclera Housing", "sphere", "#334155", 0, 0, -0.35, 0, 0, 0, 2.25, 2.25, 2.15, "glass", "none", 0, 0, -1.2)
irisRing = HoloPart("iris_ring", "Electrochromic Iris Ring", "ring", "#ec4899", 0, 0, 1.38, 0, 0, 0, 1.05, 1.05, 0.14, "neon", "spinZ", 0, 0, 2.15)
pupilCore = HoloPart("pupil_core", "Active Focusing Pupil", "cylinder", "#00f0ff", 0, 0, 1.4, 1.5708, 0, 0, 0.44, 0.14, 0.44, "neon", "pulse", 0, 0, 2.45)
corneaDome = HoloPart("cornea_dome", "Sapphire Cornea Dome", "dome", "#38bdf8", 0, 0, 1.35, 1.5708, 0, 0, 1.58, 0.92, 1.58, "glass", "none", 0, 0, 3.15)
lensFront = HoloPart("lens_front", "Liquid-Crystal Meniscus Lens", "sphere", "#00f0ff", 0, 0, 0.98, 0, 0, 0, 1.18, 1.18, 0.36, "glass", "none", 0, 0, 1.35)
lensRear = HoloPart("lens_rear", "Aspheric Field Corrector", "sphere", "#38bdf8", 0, 0, 0.18, 0, 0, 0, 1.08, 1.08, 0.34, "hologram", "none", 0, 0, 0.35)
actuatorRing = HoloPart("act_ring", "Piezo Autofocus Gear", "gear", "#94a3b8", 0, 0, 0.58, 0, 0, 0, 1.15, 1.15, 0.18, "metallic", "spinZ", 0, 0, 0.85)
retinaPlate = HoloPart("retina_plate", "64 MP Curved CMOS Retina", "dome", "#f43f5e", 0, 0, -1.25, -1.5708, 0, 0, 1.58, 0.72, 1.58, "metallic", "none", 0, 0, -2.05)
opticHub = HoloPart("optic_hub", "Optic Nerve Connector", "cylinder", "#475569", 0, 0, -2.05, 1.5708, 0, 0, 0.68, 0.64, 0.68, "metallic", "none", 0, 0, -2.95)
chipCore = HoloPart("chip_core", "Retinal Neural Encoder", "box", "#ec4899", 0, 0, -1.62, 0, 0, 0, 0.66, 0.66, 0.22, "neon", "pulse", 0, 0, -2.45)
opticsGroup = HoloGroup("optics_grp", "Front Optical Stack", 0, 0, 0, 0, 0, 0, "none", 0, 0, 0.9, [irisRing, pupilCore, lensFront])
apertureBlades = HoloArray("aperture_blades", "12x Iris Shutter Blades", "box", 12, "radial", 0.72, 0.2, "z", "#f43f5e", 0.36, 0.14, 0.05, 0, 0, 0.45, "metallic", "spinZ", 1.55)
microElectrodes = HoloArray("micro_electrodes", "16x Neural Stim Pins", "cylinder", 16, "radial", 0.62, 0.15, "z", "#00f0ff", 0.04, 0.28, 0.04, 1.5708, 0, 0, "neon", "none", 1.2)
barrelLathe = HoloLathe("barrel_lathe", "Internal Optics Barrel", [1.02, 1.15, 0.94, 0.55, 0.96, -0.15, 1.12, -0.95], 36, "#64748b", 0, 0, 0, 1.5708, 0, 0, "wireframe", "none", 0, 0, -0.4)
nerveA = HoloTube("nerve_a", "Optic Fiber Bundle A", [0.16, 0.12, -2.25, 0.28, 0.18, -2.95, 0.55, 0.05, -3.55], 0.075, "#ec4899", "neon", 2.8, 0.6, 0.4, -1.6)
nerveB = HoloTube("nerve_b", "Optic Fiber Bundle B", [-0.16, -0.12, -2.25, -0.28, -0.2, -2.95, -0.52, -0.15, -3.55], 0.075, "#00f0ff", "neon", 2.8, -0.6, -0.4, -1.6)
nerveC = HoloTube("nerve_c", "Power Inductive Lead", [0, 0.22, -2.25, 0.05, 0.45, -2.95, 0.12, 0.65, -3.45], 0.06, "#fbbf24", "neon", 2.2, 0, 0.8, -1.5)
scanRingA = HoloRing("scan_a", 2.05, 0.02, "#ec4899", 0, 0, 0.6, 1.38)
scanRingB = HoloRing("scan_b", 2.45, 0.018, "#00f0ff", 0, 0, -0.45, -0.35)
photonStream = HoloParticles("photons", "exhaust", "#00f0ff", 280, 0.85, 2.0)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Focus Rate", "speed", 0, 3, 1.1, "x")
cBloom = HoloControl("ctrl_bloom", "Optic Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calCornea = HoloCallout("cornea_dome", "Sapphire Cornea Dome", "Bio-compatible anti-reflective outer dome shielding precision internal optics.")
calIris = HoloCallout("iris_ring", "Electrochromic Iris & Blades", "12-blade micro-shutter adapting aperture from f/1.4 to f/16 in 12 milliseconds.")
calRetina = HoloCallout("retina_plate", "64 MP Curved CMOS Retina", "Hemispherical back-illuminated sensor eliminating peripheral field curvature.")
calNerve = HoloCallout("nerve_a", "Optic Fiber Interface", "Multi-channel biocompatible conduit mapping visual spikes to cortex pathways.")
calChip = HoloCallout("chip_core", "Retinal Neural Encoder", "Ultra-low-power neuromorphic DSP compressing 120 Hz HDR frames inline.")
mRes = HoloMetric("m_res", "Resolution", 64, "MP", "retina_plate", "none", 0)
mFov = HoloMetric("m_fov", "Field of View", 168, "deg", "cornea_dome", "none", 0)
mFps = HoloMetric("m_fps", "Frame Rate", 120, "Hz", "chip_core", "speed", 0.7)
mPower = HoloMetric("m_pwr", "Draw", 18.5, "mW", "chip_core", "none", 0)
bLightPath = HoloBeam("b_light", "cornea_dome", "retina_plate", "#00f0ff", "laser")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "lidar-turret",
    index: "21",
    shortLabel: "21 LIDAR POD",
    title: "Velodyne-3D LiDAR Pod",
    category: "Computing",
    description:
      "Autonomous-vehicle 360-degree solid-state rotating LiDAR turret with optical glass drum, 16-laser diode emitter stack, brushless slip-ring gear, and cooling fins.",
    partCount: 15,
    accent: "#10B981",
    promptHint: "Autonomous vehicle 360 rotating LiDAR turret with optical glass drum and laser beams",
    code: `root = HoloScene("VELODYNE-3D LIDAR POD", "360-Degree Autonomous Perception Sensor", "#10b981", 10.4, [baseFlange, slipGear, motorBody, rotorDrum, glassDrum, topCap, mirrorPrism, receiverLens, emitterBank, statusBeacon], [sweepRingA, sweepRingB], [pointCloud], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calGlass, calPrism, calDiode, calMotor, calBase], [spinAssembly], [emitterArray, heatFins], [housingLathe], [dataCableA, dataCableB], [mPoints, mRange, mRpm, mAcc], [bScanA, bScanB], cutSpec)
baseFlange = HoloPart("base_flange", "IP68 Roof Mount Flange", "cylinder", "#1e293b", 0, -1.65, 0, 0, 0, 0, 3.85, 0.36, 3.85, "metallic", "none", 0, -2.25, 0)
slipGear = HoloPart("slip_gear", "Brushless Slip-Ring Gear", "gear", "#94a3b8", 0, -1.18, 0, 1.5708, 0, 0, 1.55, 1.55, 0.24, "metallic", "spinY", 0, -1.45, 0)
motorBody = HoloPart("motor_body", "Direct-Drive Pancake Motor", "cylinder", "#334155", 0, -0.78, 0, 0, 0, 0, 2.45, 0.56, 2.45, "metallic", "none", 0, -0.95, 0)
rotorDrum = HoloPart("rotor_drum", "CNC Optical Chassis", "cylinder", "#475569", 0, 0.28, 0, 0, 0, 0, 1.95, 1.28, 1.95, "metallic", "none", 0, 0.2, 0)
glassDrum = HoloPart("glass_drum", "905nm Bandpass Window", "cylinder", "#10b981", 0, 0.32, 0, 0, 0, 0, 2.75, 1.38, 2.75, "glass", "none", 0, 1.1, 0)
topCap = HoloPart("top_cap", "Anodized Upper Cap", "cylinder", "#1e293b", 0, 1.22, 0, 0, 0, 0, 2.88, 0.34, 2.88, "metallic", "none", 0, 2.15, 0)
mirrorPrism = HoloPart("mirror_prism", "Spinning Fold Mirror", "octahedron", "#e2e8f0", 0, 0.32, 0, 0, 0, 0, 0.78, 1.05, 0.78, "metallic", "none", 0, 0.45, 0)
receiverLens = HoloPart("recv_lens", "APD Receiver Aperture", "dome", "#00f0ff", 0, 0.32, 0.95, 1.5708, 0, 0, 0.82, 0.36, 0.82, "hologram", "none", 0, 0.45, 1.85)
emitterBank = HoloPart("emitter_bank", "Laser Diode Stack", "box", "#10b981", 0, 0.32, -0.95, 0, 0, 0, 0.68, 0.98, 0.24, "neon", "pulse", 0, 0.45, -1.85)
statusBeacon = HoloPart("status_beacon", "Sync Pulse Ring", "ring", "#00f0ff", 0, 1.44, 0, 1.5708, 0, 0, 1.12, 1.12, 0.1, "neon", "pulse", 0, 2.65, 0)
spinAssembly = HoloGroup("spin_grp", "Rotating Optical Core", 0, 0, 0, 0, 0, 0, "spinY", 0, 0.6, 0, [rotorDrum, mirrorPrism, receiverLens, emitterBank])
emitterArray = HoloArray("emitter_arr", "16x 905nm Laser Channels", "cylinder", 8, "linear", 0, 0.12, "y", "#00f0ff", 0.12, 0.32, 0.12, 1.5708, 0, 0, "neon", "spinY", 1.4)
heatFins = HoloArray("heat_fins", "Radial Cooling Fins", "box", 18, "radial", 1.58, 0.2, "y", "#64748b", 0.12, 0.48, 0.38, 0, 0, 0, "metallic", "none", 1.5)
housingLathe = HoloLathe("housing_lathe", "Tapered Weather Shroud", [1.96, -1.65, 1.72, -1.15, 1.48, -0.45], 36, "#475569", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -1.25, 0)
dataCableA = HoloTube("data_a", "10 GbE Ethernet Trunk", [0.85, -1.45, 0.85, 1.65, -1.55, 1.1, 2.45, -1.65, 0.85], 0.08, "#10b981", "neon", 2.6, 1.2, -0.6, 0.8)
dataCableB = HoloTube("data_b", "PPS GPS Sync Line", [-0.85, -1.45, -0.85, -1.65, -1.55, -1.1, -2.45, -1.65, -0.85], 0.07, "#00f0ff", "neon", 2.2, -1.2, -0.6, -0.8)
sweepRingA = HoloRing("sweep_a", 3.6, 0.022, "#10b981", 1.5708, 0, 1.4, 0.32)
sweepRingB = HoloRing("sweep_b", 4.4, 0.016, "#00f0ff", 1.42, 0.14, -0.9, 0.32)
pointCloud = HoloParticles("point_cloud", "orbit", "#10b981", 580, 4.1, 1.25)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Scan RPM", "speed", 0, 3, 1.25, "x")
cBloom = HoloControl("ctrl_bloom", "Laser Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calGlass = HoloCallout("glass_drum", "905nm Bandpass Window", "Hydrophobic polycarbonate drum filtering ambient sunlight while passing IR laser pulses.")
calPrism = HoloCallout("mirror_prism", "Optical Fold Mirror", "Dynamic balanced prism steering 128 elevation channels across 360 degrees.")
calDiode = HoloCallout("emitter_bank", "Laser Diode Stack", "Class-1 eye-safe nanosecond pulsed emitters paired with avalanche photodiodes.")
calMotor = HoloCallout("motor_body", "Brushless Slip-Ring Motor", "Inductive contactless power and data transfer eliminating wear brushes.")
calBase = HoloCallout("base_flange", "IP68 Thermal Roof Flange", "Die-cast aluminum baseplate dissipating 22 W continuous compute load.")
mPoints = HoloMetric("m_pts", "Point Rate", 2.4, "M/s", "point_cloud", "speed", 0.9)
mRange = HoloMetric("m_rng", "Max Range", 240, "m", "sweep_b", "none", 0)
mRpm = HoloMetric("m_rpm", "Turret RPM", 1200, "rpm", "rotor_drum", "speed", 0.85)
mAcc = HoloMetric("m_acc", "Depth Accuracy", 2.0, "cm", "recv_lens", "none", 0)
bScanA = HoloBeam("b_scan_a", "recv_lens", "sweep_a", "#10b981", "laser")
bScanB = HoloBeam("b_scan_b", "emitter_bank", "sweep_b", "#00f0ff", "pulse")
cutSpec = HoloCutaway("x", 0, false)`,
  },
  {
    id: "ev-skateboard",
    index: "22",
    shortLabel: "22 EV CHASSIS",
    title: "EV-X1 Dual-Motor Chassis",
    category: "Automotive",
    description:
      "800V modular electric vehicle skateboard chassis with structural battery pack, front & rear axial-flux motors, cooling manifolds, torque gears, and four wheels.",
    partCount: 18,
    accent: "#06B6D4",
    promptHint: "Electric vehicle skateboard chassis with structural battery pack and dual motors",
    code: `root = HoloScene("EV-X1 DUAL-MOTOR CHASSIS", "800V Structural Battery & AWD Architecture", "#06b6d4", 12.2, [deckFrame, batteryPack, railLeft, railRight, frontSubframe, rearSubframe, frontMotor, rearMotor, frontGear, rearGear, inverterFront, inverterRear, wheelFL, wheelFR, wheelRL, wheelRR, chargePort], [chassisHalo], [regenSparks], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calBattery, calMotors, calInverter, calRails, calCharge], [], [cellModules, brakeDiscs], [], [hvBusLeft, hvBusRight, coolLoop], [mKwh, mPower, mRange, mVolt], [bPowerLink], cutSpec)
deckFrame = HoloPart("deck_frame", "Mega-Cast Aluminum Frame", "box", "#334155", 0, -0.32, 0, 0, 0, 0, 5.2, 0.22, 2.38, "metallic", "none", 0, -1.35, 0)
batteryPack = HoloPart("battery_pack", "118 kWh Structural Pack", "box", "#0284c7", 0, -0.1, 0, 0, 0, 0, 3.15, 0.34, 1.98, "glass", "none", 0, 0.75, 0)
railLeft = HoloPart("rail_l", "Side-Impact Crash Rail L", "box", "#94a3b8", 0, -0.12, 1.24, 0, 0, 0, 4.95, 0.32, 0.18, "metallic", "none", 0, -0.15, 2.05)
railRight = HoloPart("rail_r", "Side-Impact Crash Rail R", "box", "#94a3b8", 0, -0.12, -1.24, 0, 0, 0, 4.95, 0.32, 0.18, "metallic", "none", 0, -0.15, -2.05)
frontSubframe = HoloPart("front_sub", "Front Crash Subframe", "box", "#475569", 2.15, -0.16, 0, 0, 0, 0, 1.15, 0.28, 1.95, "metallic", "none", 2.8, -0.45, 0)
rearSubframe = HoloPart("rear_sub", "Rear Drive Subframe", "box", "#475569", -2.15, -0.16, 0, 0, 0, 0, 1.15, 0.28, 1.95, "metallic", "none", -2.8, -0.45, 0)
frontMotor = HoloPart("front_motor", "Front Axial-Flux Motor", "cylinder", "#00f0ff", 2.05, 0.08, 0, 1.5708, 0, 0, 0.68, 1.12, 0.68, "neon", "spinZ", 2.35, 0.95, 0)
rearMotor = HoloPart("rear_motor", "Rear Dual-Inverter Motor", "cylinder", "#00f0ff", -2.05, 0.08, 0, 1.5708, 0, 0, 0.78, 1.28, 0.78, "neon", "spinZ", -2.35, 0.95, 0)
frontGear = HoloPart("front_gear", "Front Reduction Diff", "gear", "#f59e0b", 2.05, 0.08, 0.68, 0, 0, 0, 0.42, 0.42, 0.16, "metallic", "spinZ", 2.35, 0.95, 1.15)
rearGear = HoloPart("rear_gear", "Rear Torque-Vector Diff", "gear", "#f59e0b", -2.05, 0.08, -0.68, 0, 0, 0, 0.48, 0.48, 0.18, "metallic", "spinZ", -2.35, 0.95, -1.15)
inverterFront = HoloPart("inv_front", "SiC Front Inverter", "box", "#64748b", 1.95, 0.56, 0, 0, 0, 0, 0.72, 0.22, 0.85, "metallic", "none", 2.35, 1.85, 0)
inverterRear = HoloPart("inv_rear", "SiC Rear Inverter", "box", "#64748b", -1.95, 0.56, 0, 0, 0, 0, 0.82, 0.24, 0.96, "metallic", "none", -2.35, 1.85, 0)
wheelFL = HoloPart("wheel_fl", "Front-Left EV Wheel", "cylinder", "#1e293b", 2.05, 0.08, 1.48, 1.5708, 0, 0, 1.05, 0.44, 1.05, "metallic", "spinZ", 2.05, 0.08, 2.55)
wheelFR = HoloPart("wheel_fr", "Front-Right EV Wheel", "cylinder", "#1e293b", 2.05, 0.08, -1.48, 1.5708, 0, 0, 1.05, 0.44, 1.05, "metallic", "spinZ", 2.05, 0.08, -2.55)
wheelRL = HoloPart("wheel_rl", "Rear-Left EV Wheel", "cylinder", "#1e293b", -2.05, 0.08, 1.48, 1.5708, 0, 0, 1.05, 0.48, 1.05, "metallic", "spinZ", -2.05, 0.08, 2.55)
wheelRR = HoloPart("wheel_rr", "Rear-Right EV Wheel", "cylinder", "#1e293b", -2.05, 0.08, -1.48, 1.5708, 0, 0, 1.05, 0.48, 1.05, "metallic", "spinZ", -2.05, 0.08, -2.55)
chargePort = HoloPart("charge_port", "NACS 350kW Charge Inlet", "octahedron", "#10b981", -2.35, 0.35, 1.12, 0, 0, 0, 0.28, 0.28, 0.28, "neon", "pulse", -2.95, 1.25, 1.85)
cellModules = HoloArray("cell_modules", "12x Cell-to-Pack Modules", "box", 12, "grid", 0, 0.62, "y", "#06b6d4", 0.56, 0.26, 0.42, 0, 0, 0, "hologram", "none", 1.15)
brakeDiscs = HoloArray("brake_discs", "Carbon-Ceramic Rotors", "ring", 4, "grid", 0, 2.6, "y", "#f97316", 0.36, 0.36, 0.06, 0, 0, 0, "metallic", "none", 1.0)
hvBusLeft = HoloTube("hv_left", "800V HV Bus Left", [-1.95, 0.36, 0.55, -0.5, 0.24, 0.55, 0.5, 0.24, 0.55, 1.95, 0.36, 0.55], 0.06, "#f97316", "neon", 2.8, 0, 1.15, 0.8)
hvBusRight = HoloTube("hv_right", "800V HV Bus Right", [-1.95, 0.36, -0.55, -0.5, 0.24, -0.55, 0.5, 0.24, -0.55, 1.95, 0.36, -0.55], 0.06, "#f97316", "neon", 2.8, 0, 1.15, -0.8)
coolLoop = HoloTube("cool_loop", "Glycol Thermal Loop", [-1.75, -0.26, 0, 0, -0.28, 0.72, 1.75, -0.26, 0, 0, -0.28, -0.72], 0.055, "#38bdf8", "neon", 2.0, 0, -0.95, 0)
chassisHalo = HoloRing("chassis_halo", 4.15, 0.02, "#06b6d4", 1.5708, 0, 0.35, -0.52)
regenSparks = HoloParticles("regen_sparks", "spark", "#00f0ff", 240, 3.0, 1.2)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Drive Speed", "speed", 0, 3, 1.15, "x")
cBloom = HoloControl("ctrl_bloom", "HV Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
cOrbit = HoloControl("ctrl_orbit", "Auto-Orbit", "autoRotate", 0, 1, 1, "")
calBattery = HoloCallout("battery_pack", "118 kWh Cell-to-Pack Battery", "Liquid-cooled structural NMC battery bonded directly into the mega-cast floor.")
calMotors = HoloCallout("rear_motor", "Dual Axial-Flux Motors", "High-torque-density electric drives delivering instantaneous AWD vectoring.")
calInverter = HoloCallout("inv_rear", "800V SiC Inverters", "Silicon-carbide traction inverters cutting switching losses by 45%.")
calRails = HoloCallout("rail_l", "Extruded Side Crash Rails", "Multi-chamber aluminum energy absorbers isolating battery cells during side impacts.")
calCharge = HoloCallout("charge_port", "350 kW Fast-Charge Inlet", "Bidirectional NACS connector enabling 10-80% charge in 16 minutes.")
mKwh = HoloMetric("m_kwh", "Pack Energy", 118, "kWh", "battery_pack", "none", 0)
mPower = HoloMetric("m_pwr", "AWD Output", 920, "hp", "rear_motor", "speed", 0.85)
mRange = HoloMetric("m_rng", "WLTP Range", 640, "km", "battery_pack", "none", 0)
mVolt = HoloMetric("m_volt", "Architecture", 800, "V", "inv_rear", "none", 0)
bPowerLink = HoloBeam("b_pwr", "charge_port", "battery_pack", "#10b981", "pulse")
cutSpec = HoloCutaway("y", 0, false)`,
  },
];
