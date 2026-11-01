import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'core/theme.dart';
import 'features/auth/login_screen.dart';
import 'features/notifications/notifications_screen.dart';
import 'features/profile/profile_screen.dart';
import 'features/projects/projects_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Usa google-services.json / GoogleService-Info.plist (gerados por `flutterfire configure`).
  await Firebase.initializeApp();
  runApp(const TytoApp());
}

class TytoApp extends StatelessWidget {
  const TytoApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'TYTO.club',
        debugShowCheckedModeBanner: false,
        theme: tytoTheme(),
        home: StreamBuilder<User?>(
          stream: FirebaseAuth.instance.authStateChanges(),
          builder: (context, snap) {
            if (snap.connectionState == ConnectionState.waiting) {
              return const Scaffold(body: Center(child: CircularProgressIndicator()));
            }
            return snap.data == null ? const LoginScreen() : const HomeShell();
          },
        ),
      );
}

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;
  static const _titles = ['PERFIL', 'PROJETOS', 'NOTIFICAÇÕES'];
  static const _pages = [ProfileScreen(), ProjectsScreen(), NotificationsScreen()];

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(_titles[_index])),
        body: _pages[_index],
        bottomNavigationBar: NavigationBar(
          selectedIndex: _index,
          onDestinationSelected: (i) => setState(() => _index = i),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.shield_outlined), label: 'Perfil'),
            NavigationDestination(icon: Icon(Icons.folder_outlined), label: 'Projetos'),
            NavigationDestination(icon: Icon(Icons.notifications_outlined), label: 'Avisos'),
          ],
        ),
      );
}
