# tyto_mobile

App Flutter da TYTO.club. Plano em `PLANO.md`; prints em `docs-prints/`. Mora provisoriamente em `mobile/` do repositório do site; pode ir para um repositório próprio depois..

## Primeira vez
```bash
flutter create --org club.tyto --project-name tyto_mobile --platforms android,ios .   # gera android/ e ios/
dart pub global activate flutterfire_cli && flutterfire configure                    # mesmo projeto Firebase do site
flutter pub get && flutter analyze && flutter test
flutter run --dart-define=API_URL=https://<url da TYTO.club-API>
```
No emulador Android, `localhost` da máquina é `10.0.2.2` (padrão de `API_URL`).
