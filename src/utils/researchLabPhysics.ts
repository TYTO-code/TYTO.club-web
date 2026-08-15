export interface FormulaResult {
  label: string;
  value: number;
  unit: string;
}

export interface CalcOutput {
  formula: string;
  results: FormulaResult[];
}

const G = 9.80665;
const GRAVITATIONAL_CONSTANT = 6.6743e-11;
const PLANCK = 6.62607015e-34;
const LIGHT_SPEED = 299792458;
const ELECTRON_CHARGE = 1.602176634e-19;

// --- Mecânica ---

export function kinematicsUniform(v0: number, t: number, x0 = 0): CalcOutput {
  const x = x0 + v0 * t;
  return { formula: 'x = x₀ + v·t', results: [{ label: 'Posição final', value: x, unit: 'm' }] };
}

export function kinematicsUav(v0: number, a: number, t: number, x0 = 0): CalcOutput {
  const x = x0 + v0 * t + 0.5 * a * t * t;
  const v = v0 + a * t;
  return {
    formula: 'x = x₀ + v₀t + ½at² ; v = v₀ + at',
    results: [
      { label: 'Posição final', value: x, unit: 'm' },
      { label: 'Velocidade final', value: v, unit: 'm/s' },
    ],
  };
}

export function projectileMotion(v0: number, angleDeg: number, g = G): CalcOutput {
  const angle = (angleDeg * Math.PI) / 180;
  const range = (v0 * v0 * Math.sin(2 * angle)) / g;
  const maxHeight = (v0 * v0 * Math.sin(angle) ** 2) / (2 * g);
  const flightTime = (2 * v0 * Math.sin(angle)) / g;
  return {
    formula: 'R = v₀²sin(2θ)/g ; H = v₀²sin²(θ)/2g ; T = 2v₀sin(θ)/g',
    results: [
      { label: 'Alcance', value: range, unit: 'm' },
      { label: 'Altura máxima', value: maxHeight, unit: 'm' },
      { label: 'Tempo de voo', value: flightTime, unit: 's' },
    ],
  };
}

export function newtonForce(mass: number, acceleration: number): CalcOutput {
  return { formula: 'F = m·a', results: [{ label: 'Força resultante', value: mass * acceleration, unit: 'N' }] };
}

export function frictionForce(normalForce: number, coefficient: number): CalcOutput {
  return { formula: 'Fat = μ·N', results: [{ label: 'Força de atrito', value: normalForce * coefficient, unit: 'N' }] };
}

export function workEnergyPower(mass: number, velocity: number, height: number, timeSeconds: number): CalcOutput {
  const kinetic = 0.5 * mass * velocity * velocity;
  const potential = mass * G * height;
  const work = kinetic + potential;
  const power = timeSeconds > 0 ? work / timeSeconds : 0;
  return {
    formula: 'Ec = ½mv² ; Ep = mgh ; P = W/t',
    results: [
      { label: 'Energia cinética', value: kinetic, unit: 'J' },
      { label: 'Energia potencial', value: potential, unit: 'J' },
      { label: 'Potência (se t>0)', value: power, unit: 'W' },
    ],
  };
}

export function momentumCollision(m1: number, v1: number, m2: number, v2: number, elastic: boolean): CalcOutput {
  if (elastic) {
    const v1f = ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2);
    const v2f = ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2);
    return {
      formula: 'Colisão elástica: conservação de momento e energia cinética',
      results: [
        { label: 'Velocidade final do corpo 1', value: v1f, unit: 'm/s' },
        { label: 'Velocidade final do corpo 2', value: v2f, unit: 'm/s' },
      ],
    };
  }
  const vf = (m1 * v1 + m2 * v2) / (m1 + m2);
  return { formula: 'Colisão perfeitamente inelástica: v = (m₁v₁+m₂v₂)/(m₁+m₂)', results: [{ label: 'Velocidade final comum', value: vf, unit: 'm/s' }] };
}

export function circularMotion(radius: number, period: number): CalcOutput {
  const angularVelocity = (2 * Math.PI) / period;
  const linearVelocity = angularVelocity * radius;
  const centripetalAccel = (linearVelocity * linearVelocity) / radius;
  return {
    formula: 'ω = 2π/T ; v = ωr ; ac = v²/r',
    results: [
      { label: 'Velocidade angular', value: angularVelocity, unit: 'rad/s' },
      { label: 'Velocidade linear', value: linearVelocity, unit: 'm/s' },
      { label: 'Aceleração centrípeta', value: centripetalAccel, unit: 'm/s²' },
    ],
  };
}

export function gravitation(m1: number, m2: number, distance: number): CalcOutput {
  const force = (GRAVITATIONAL_CONSTANT * m1 * m2) / (distance * distance);
  const orbitalVelocity = Math.sqrt((GRAVITATIONAL_CONSTANT * m1) / distance);
  return {
    formula: 'F = Gm₁m₂/r² ; v = √(GM/r)',
    results: [
      { label: 'Força gravitacional', value: force, unit: 'N' },
      { label: 'Velocidade orbital (em torno de m₁)', value: orbitalVelocity, unit: 'm/s' },
    ],
  };
}

// --- Termodinâmica ---

export function convertTemperature(value: number, from: 'C' | 'K' | 'F'): { C: number; K: number; F: number } {
  let celsius: number;
  if (from === 'C') celsius = value;
  else if (from === 'K') celsius = value - 273.15;
  else celsius = ((value - 32) * 5) / 9;
  return { C: celsius, K: celsius + 273.15, F: (celsius * 9) / 5 + 32 };
}

export function heatEnergy(mass: number, specificHeat: number, deltaT: number): CalcOutput {
  return { formula: 'Q = m·c·ΔT', results: [{ label: 'Calor sensível', value: mass * specificHeat * deltaT, unit: 'J' }] };
}

export function idealGasLaw(pressurePa: number, volumeM3: number, moles: number): CalcOutput {
  const R = 8.314;
  const temperature = (pressurePa * volumeM3) / (moles * R);
  return { formula: 'PV = nRT', results: [{ label: 'Temperatura', value: temperature, unit: 'K' }] };
}

// --- Eletricidade ---

export function ohmsLaw(voltage?: number, resistance?: number, current?: number): CalcOutput {
  let v = voltage, r = resistance, i = current;
  if (v === undefined && r !== undefined && i !== undefined) v = r * i;
  else if (r === undefined && v !== undefined && i !== undefined) r = v / i;
  else if (i === undefined && v !== undefined && r !== undefined) i = v / r;
  const power = (v ?? 0) * (i ?? 0);
  return {
    formula: 'V = R·I ; P = V·I',
    results: [
      { label: 'Tensão', value: v ?? 0, unit: 'V' },
      { label: 'Resistência', value: r ?? 0, unit: 'Ω' },
      { label: 'Corrente', value: i ?? 0, unit: 'A' },
      { label: 'Potência', value: power, unit: 'W' },
    ],
  };
}

export function resistorsSeries(values: number[]): CalcOutput {
  const total = values.reduce((sum, r) => sum + r, 0);
  return { formula: 'Req = R₁ + R₂ + ... + Rn', results: [{ label: 'Resistência equivalente (série)', value: total, unit: 'Ω' }] };
}

export function resistorsParallel(values: number[]): CalcOutput {
  const total = 1 / values.reduce((sum, r) => sum + 1 / r, 0);
  return { formula: '1/Req = 1/R₁ + 1/R₂ + ... + 1/Rn', results: [{ label: 'Resistência equivalente (paralelo)', value: total, unit: 'Ω' }] };
}

// --- Ondas ---

export function waveProperties(frequency?: number, wavelength?: number, speed = LIGHT_SPEED): CalcOutput {
  let f = frequency, lambda = wavelength;
  if (f === undefined && lambda !== undefined) f = speed / lambda;
  if (lambda === undefined && f !== undefined) lambda = speed / f;
  const period = f ? 1 / f : 0;
  return {
    formula: 'v = f·λ ; T = 1/f',
    results: [
      { label: 'Frequência', value: f ?? 0, unit: 'Hz' },
      { label: 'Comprimento de onda', value: lambda ?? 0, unit: 'm' },
      { label: 'Período', value: period, unit: 's' },
    ],
  };
}

// --- Óptica ---

export function snellsLaw(n1: number, angle1Deg: number, n2: number): CalcOutput {
  const angle1 = (angle1Deg * Math.PI) / 180;
  const sinAngle2 = (n1 * Math.sin(angle1)) / n2;
  if (Math.abs(sinAngle2) > 1) {
    return { formula: 'n₁sen(θ₁) = n₂sen(θ₂)', results: [{ label: 'Reflexão total interna', value: 0, unit: '(sem refração)' }] };
  }
  const angle2 = (Math.asin(sinAngle2) * 180) / Math.PI;
  return { formula: 'n₁sen(θ₁) = n₂sen(θ₂)', results: [{ label: 'Ângulo de refração', value: angle2, unit: '°' }] };
}

export function thinLensEquation(focalLength: number, objectDistance: number): CalcOutput {
  const imageDistance = 1 / (1 / focalLength - 1 / objectDistance);
  const magnification = -imageDistance / objectDistance;
  return {
    formula: '1/f = 1/p + 1/p\' ; A = -p\'/p',
    results: [
      { label: 'Distância da imagem', value: imageDistance, unit: 'unid.' },
      { label: 'Ampliação', value: magnification, unit: 'x' },
    ],
  };
}

// --- Física moderna ---

export function relativisticEffects(velocity: number, properTime: number, properLength: number): CalcOutput {
  const beta = velocity / LIGHT_SPEED;
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return {
    formula: 'γ = 1/√(1-v²/c²) ; Δt = γΔt₀ ; L = L₀/γ',
    results: [
      { label: 'Fator de Lorentz (γ)', value: gamma, unit: '' },
      { label: 'Tempo dilatado', value: gamma * properTime, unit: 's' },
      { label: 'Comprimento contraído', value: properLength / gamma, unit: 'm' },
    ],
  };
}

export function photoelectricEffect(frequency: number, workFunctionEv: number): CalcOutput {
  const photonEnergyJ = PLANCK * frequency;
  const photonEnergyEv = photonEnergyJ / ELECTRON_CHARGE;
  const kineticEnergyEv = Math.max(0, photonEnergyEv - workFunctionEv);
  return {
    formula: 'E = h·f ; Ec = E - φ',
    results: [
      { label: 'Energia do fóton', value: photonEnergyEv, unit: 'eV' },
      { label: 'Energia cinética máxima do elétron', value: kineticEnergyEv, unit: 'eV' },
    ],
  };
}

export function deBroglieWavelength(mass: number, velocity: number): CalcOutput {
  const wavelength = PLANCK / (mass * velocity);
  return { formula: 'λ = h/(m·v)', results: [{ label: 'Comprimento de onda de De Broglie', value: wavelength, unit: 'm' }] };
}

export function radioactiveDecay(initialQuantity: number, halfLife: number, elapsedTime: number): CalcOutput {
  const remaining = initialQuantity * Math.pow(0.5, elapsedTime / halfLife);
  const decayConstant = Math.LN2 / halfLife;
  return {
    formula: 'N = N₀·(1/2)^(t/T½) ; λ = ln(2)/T½',
    results: [
      { label: 'Quantidade remanescente', value: remaining, unit: 'unid.' },
      { label: 'Constante de decaimento', value: decayConstant, unit: '1/s' },
    ],
  };
}
