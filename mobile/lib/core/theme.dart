import 'package:flutter/material.dart';

/// Tokens do tema "command" do site (`TYTO.club/src/index.css` e `tailwind.config.js`).
/// Se o tema do site mudar, mude aqui também.
class TytoColors {
  static const bg = Color(0xFF0A0A0C); // --color-background 10 10 12
  static const surface = Color(0xFF151517); // --color-surface
  static const card = Color(0x08FFFFFF); // bg-white/[0.03]
  static const border = Color(0x1AFFFFFF); // border-white/10
  static const accent = Color(0xFF8C04EC); // --color-accent
  static const accentSoft = Color(0xFFA855F7); // --color-accent-secondary
  static const accentText = Color(0xFFC084FC); // violeta 400, usado em textos/ícones de destaque
  static const text = Color(0xFFF4F4F6);
  static const textSecondary = Color(0xFFCBCDD4);
  static const textMuted = Color(0xFF787A84);
  static const success = Color(0xFF22C55E);
  static const warning = Color(0xFFF59E0B);
  static const danger = Color(0xFFF43F5E);
  static const emerald = Color(0xFF34D399); // Dracmas / sucesso
}

const _heading = 'ChakraPetch';
const _mono = 'JetBrainsMono';

ThemeData tytoTheme() {
  final base = ThemeData(brightness: Brightness.dark, useMaterial3: true, fontFamily: 'Inter');
  return base.copyWith(
    scaffoldBackgroundColor: TytoColors.bg,
    colorScheme: const ColorScheme.dark(
      primary: TytoColors.accent,
      onPrimary: Colors.white,
      secondary: TytoColors.accentSoft,
      surface: TytoColors.bg,
      error: TytoColors.danger,
    ),
    textTheme: base.textTheme.apply(bodyColor: TytoColors.text, displayColor: TytoColors.text),
    appBarTheme: const AppBarTheme(
      backgroundColor: TytoColors.bg,
      foregroundColor: TytoColors.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleTextStyle: TextStyle(
        fontFamily: _heading, fontWeight: FontWeight.w700, fontSize: 18, letterSpacing: 3, color: TytoColors.text,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: TytoColors.surface,
      indicatorColor: TytoColors.accent.withValues(alpha: 0.25),
      labelTextStyle: WidgetStateProperty.resolveWith((s) => TextStyle(
            fontFamily: _mono, fontSize: 10, letterSpacing: 1.2,
            color: s.contains(WidgetState.selected) ? TytoColors.accentText : TytoColors.textMuted,
          )),
      iconTheme: WidgetStateProperty.resolveWith((s) =>
          IconThemeData(color: s.contains(WidgetState.selected) ? TytoColors.accentText : TytoColors.textMuted)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: TytoColors.card,
      labelStyle: const TextStyle(color: TytoColors.textMuted),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: TytoColors.border)),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: TytoColors.border)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: TytoColors.accentSoft)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: TytoColors.accent,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(vertical: 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: 2, fontSize: 12),
      ),
    ),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: TytoColors.accentText)),
  );
}

/// Título de seção/cartão: Chakra Petch, como `--font-heading` do site.
const tytoHeading = TextStyle(fontFamily: _heading, fontWeight: FontWeight.w700, color: TytoColors.text);

/// Cartão padrão (`bg-white/[0.03] border border-white/10 rounded-2xl`).
class TytoCard extends StatelessWidget {
  const TytoCard({super.key, required this.child, this.onTap});
  final Widget child;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Ink(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: TytoColors.card,
              border: Border.all(color: TytoColors.border),
              borderRadius: BorderRadius.circular(16),
            ),
            child: child,
          ),
        ),
      );
}

/// Rótulo em caixa alta, espaçado, em mono (como os labels `uppercase tracking-widest` do site).
class TytoLabel extends StatelessWidget {
  const TytoLabel(this.text, {super.key});
  final String text;
  @override
  Widget build(BuildContext context) => Text(
        text.toUpperCase(),
        style: const TextStyle(fontFamily: _mono, fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w500, color: TytoColors.textMuted),
      );
}
