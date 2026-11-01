/// Cópia da escala de patentes de `TYTO.club/src/constants/tiers.ts`
/// (Escudeiro = 400 XP, cada patamar 4× o anterior). Mude junto com as demais cópias.
const tierBaseXp = 400;
const tierMultiplier = 4;

const tierLabels = [
  'Neófito', 'Escudeiro', 'Armeiro', 'Veterano', 'Mestre de Armas',
  'Desafiante Legionário', 'Oficial', 'Centurião', 'Comandante', 'Dom',
  'Lorde', 'Senhor da Guerra', 'Suserano', 'Monarca', 'Kyrios',
  'Invictus', 'Dominus', 'Renovek', 'Omni',
];

/// XP mínimo do patamar [level] (1..19).
int tierMinXp(int level) {
  if (level <= 1) return 0;
  var xp = tierBaseXp;
  for (var i = 2; i < level; i++) {
    xp *= tierMultiplier;
  }
  return xp;
}

/// Patamar (1..19) alcançado por [xp].
int tierLevelForXp(num xp) {
  var level = 1;
  for (var n = 2; n <= tierLabels.length; n++) {
    if (xp >= tierMinXp(n)) level = n;
  }
  return level;
}

class TierProgress {
  const TierProgress(this.level, this.label, this.nextLabel, this.fraction);
  final int level;
  final String label;
  final String? nextLabel;

  /// 0..1 até a próxima patente (1 no topo).
  final double fraction;
}

/// [registeredTier] é a patente gravada no perfil: a patente é irrevogável,
/// vale a maior entre a do XP e a registrada.
TierProgress tierProgress(num xp, {String? registeredTier}) {
  var level = tierLevelForXp(xp);
  final reg = registeredTier == null ? -1 : tierLabels.indexOf(registeredTier);
  if (reg + 1 > level) level = reg + 1;
  final label = tierLabels[level - 1];
  if (level >= tierLabels.length) return TierProgress(level, label, null, 1);
  final lo = tierMinXp(level);
  final hi = tierMinXp(level + 1);
  final f = ((xp - lo) / (hi - lo)).clamp(0.0, 1.0).toDouble();
  return TierProgress(level, label, tierLabels[level], f);
}
