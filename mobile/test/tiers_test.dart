import 'package:flutter_test/flutter_test.dart';
import 'package:tyto_mobile/core/tiers.dart';

void main() {
  test('escala 400 × 4^(n−2)', () {
    expect(tierMinXp(1), 0);
    expect(tierMinXp(2), 400);
    expect(tierMinXp(3), 1600);
    expect(tierMinXp(4), 6400);
  });

  test('patente pelo XP e irrevogável pela registrada', () {
    expect(tierProgress(0).label, 'Neófito');
    expect(tierProgress(400).label, 'Escudeiro');
    expect(tierProgress(10, registeredTier: 'Armeiro').label, 'Armeiro');
  });

  test('topo não tem próxima', () {
    final p = tierProgress(double.maxFinite);
    expect(p.label, 'Omni');
    expect(p.nextLabel, isNull);
  });
}
