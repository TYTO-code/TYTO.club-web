import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../../core/api.dart';
import '../../core/theme.dart';
import '../../core/tiers.dart';

class UserProfile {
  UserProfile({required this.name, required this.email, required this.xp, required this.dracmas, this.tier});
  final String name, email;
  final num xp, dracmas;
  final String? tier;

  /// Resposta de `GET /api/users/me`: `{ success, data: UserDocument }`.
  factory UserProfile.fromJson(Map<String, dynamic> j) => UserProfile(
        name: (j['name'] ?? '') as String,
        email: (j['email'] ?? '') as String,
        xp: (j['xp'] ?? 0) as num,
        dracmas: (j['dracmas'] ?? 0) as num,
        tier: j['tier'] as String?,
      );
}

Future<UserProfile> fetchMe() async {
  final body = await apiGet('/api/users/me');
  return UserProfile.fromJson((body as Map)['data'] as Map<String, dynamic>);
}

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late Future<UserProfile> _future = fetchMe();

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: () async {
          setState(() => _future = fetchMe());
          await _future;
        },
        child: FutureBuilder<UserProfile>(
          future: _future,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snap.hasError) {
              return ListView(padding: const EdgeInsets.all(16), children: [
                TytoCard(child: Text('${snap.error}', style: const TextStyle(color: TytoColors.danger))),
              ]);
            }
            return ProfileView(user: snap.data!, onSignOut: () => FirebaseAuth.instance.signOut());
          },
        ),
      );
}

/// Apresentação pura do perfil (separada para poder ser pré-visualizada sem Firebase).
class ProfileView extends StatelessWidget {
  const ProfileView({super.key, required this.user, required this.onSignOut});
  final UserProfile user;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    final u = user;
    final p = tierProgress(u.xp, registeredTier: u.tier);
            return ListView(padding: const EdgeInsets.all(16), children: [
              TytoCard(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(u.name, style: tytoHeading.copyWith(fontSize: 22)),
                  Text(u.email, style: const TextStyle(color: TytoColors.textMuted)),
                  const SizedBox(height: 16),
                  const TytoLabel('Patente'),
                  Text(p.label, style: tytoHeading.copyWith(fontSize: 26, color: TytoColors.accentText)),
                  const SizedBox(height: 8),
                  LinearProgressIndicator(value: p.fraction, color: TytoColors.accent, backgroundColor: Colors.white12, minHeight: 6, borderRadius: BorderRadius.circular(3)),
                  const SizedBox(height: 6),
                  Text(
                    p.nextLabel == null ? 'Patente máxima' : '${u.xp} XP · próxima: ${p.nextLabel} (${tierMinXp(p.level + 1)} XP)',
                    style: const TextStyle(fontSize: 12, color: TytoColors.textMuted),
                  ),
                ]),
              ),
              TytoCard(
                child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  const TytoLabel('Dracmas'),
                  Text('${u.dracmas}', style: tytoHeading.copyWith(fontSize: 22, color: TytoColors.emerald)),
                ]),
              ),
              TextButton(onPressed: onSignOut, child: const Text('Sair')),
            ]);
  }
}
