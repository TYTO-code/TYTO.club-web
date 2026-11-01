import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../../core/api.dart';
import '../../core/theme.dart';

class Project {
  Project({required this.id, required this.title, required this.description, required this.status, required this.members});
  final String id, title, description, status;
  final Map<String, String> members;

  /// Item de `GET /api/projects` → `{ projects: [...] }`.
  factory Project.fromJson(Map<String, dynamic> j) => Project(
        id: (j['id'] ?? '') as String,
        title: (j['title'] ?? '') as String,
        description: (j['description'] ?? '') as String,
        status: (j['status'] ?? '') as String,
        members: ((j['members'] ?? {}) as Map).map((k, v) => MapEntry('$k', '$v')),
      );
}

const _statusLabel = {'planning': 'Planejamento', 'active': 'Ativo', 'paused': 'Pausado', 'completed': 'Concluído'};
const _roleLabel = {'leader': 'Líder', 'partner': 'Sócio', 'contributor': 'Colaborador', 'seller': 'Vendedor'};

Future<List<Project>> fetchMyProjects(String uid) async {
  final body = await apiGet('/api/projects');
  final all = ((body as Map)['projects'] as List).map((e) => Project.fromJson(e as Map<String, dynamic>));
  // A API devolve todos; o app mostra só aqueles em que o usuário é membro.
  return all.where((p) => p.members.containsKey(uid)).toList();
}

class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({super.key});
  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  final myUid = FirebaseAuth.instance.currentUser!.uid;
  late Future<List<Project>> _future = fetchMyProjects(myUid);

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: () async {
          setState(() => _future = fetchMyProjects(myUid));
          await _future;
        },
        child: FutureBuilder<List<Project>>(
          future: _future,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
            if (snap.hasError) {
              return ListView(padding: const EdgeInsets.all(16), children: [
                TytoCard(child: Text('${snap.error}', style: const TextStyle(color: TytoColors.danger))),
              ]);
            }
            return ProjectsView(items: snap.data!, uid: myUid);
          },
        ),
      );
}

class ProjectsView extends StatelessWidget {
  const ProjectsView({super.key, required this.items, required this.uid});
  final List<Project> items;
  final String uid;

  @override
  Widget build(BuildContext context) {
    final myUid = uid;
            if (items.isEmpty) {
              return ListView(padding: const EdgeInsets.all(16), children: const [
                TytoCard(child: Text('Você ainda não participa de nenhum projeto.')),
              ]);
            }
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                for (final p in items)
                  TytoCard(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      TytoLabel('${_statusLabel[p.status] ?? p.status} · ${_roleLabel[p.members[myUid]] ?? p.members[myUid]}'),
                      const SizedBox(height: 4),
                      Text(p.title, style: tytoHeading.copyWith(fontSize: 18)),
                      if (p.description.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Text(p.description, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(color: TytoColors.textSecondary)),
                        ),
                    ]),
                  ),
              ],
            );
  }
}
