// Pré-visualização das telas com dados fictícios, sem Firebase nem API:
// `flutter run -d chrome -t lib/preview_main.dart`
import 'package:flutter/material.dart';

import 'core/theme.dart';
import 'features/auth/login_screen.dart';
import 'features/notifications/notifications_screen.dart';
import 'features/profile/profile_screen.dart';
import 'features/projects/projects_screen.dart';

void main() => runApp(const bool.fromEnvironment('LOGIN') ? const _LoginPreview() : const _Preview());

class _Preview extends StatefulWidget {
  const _Preview();
  @override
  State<_Preview> createState() => _PreviewState();
}

class _PreviewState extends State<_Preview> {
  int _i = const int.fromEnvironment('TAB');
  @override
  Widget build(BuildContext context) {
    final pages = [
      ProfileView(user: UserProfile(name: 'Dayvid', email: 'membro@example.com', xp: 2300, dracmas: 1840, tier: 'Armeiro'), onSignOut: () {}),
      ProjectsView(uid: 'u1', items: [
        Project(id: 'a', title: 'TYTO.club', description: 'Plataforma de gamificação da comunidade.', status: 'active', members: {'u1': 'leader'}),
        Project(id: 'b', title: 'Mercúrio', description: 'Geração de leads para a área comercial.', status: 'planning', members: {'u1': 'contributor'}),
      ]),
      NotificationsView(items: [
        NotificationItem('Missão concluída', 'Você recebeu 120 Dracmas.', 'success', false),
        NotificationItem('Duelo desafiado', 'Um membro desafiou você.', 'alert', false),
        NotificationItem('Bem-vindo', 'Sua conta foi criada.', 'info', true),
      ]),
    ];
    const titles = ['PERFIL', 'PROJETOS', 'NOTIFICAÇÕES'];
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: tytoTheme(),
      home: Scaffold(
        appBar: AppBar(title: Text(titles[_i])),
        body: pages[_i],
        bottomNavigationBar: NavigationBar(
          selectedIndex: _i,
          onDestinationSelected: (i) => setState(() => _i = i),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.shield_outlined), label: 'Perfil'),
            NavigationDestination(icon: Icon(Icons.folder_outlined), label: 'Projetos'),
            NavigationDestination(icon: Icon(Icons.notifications_outlined), label: 'Avisos'),
          ],
        ),
      ),
    );
  }
}

class _LoginPreview extends StatelessWidget {
  const _LoginPreview();
  @override
  Widget build(BuildContext context) =>
      MaterialApp(debugShowCheckedModeBanner: false, theme: tytoTheme(), home: const LoginScreen());
}
