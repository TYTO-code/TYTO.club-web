import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../core/theme.dart';

/// Notificações in-app: coleção `notifications` lida direto do Firestore
/// (as `firestore.rules` do site já permitem ao dono ler e marcar `read`).
class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final uid = FirebaseAuth.instance.currentUser!.uid;
    // Sem orderBy no servidor para não exigir índice composto; ordena no app.
    final stream = FirebaseFirestore.instance
        .collection('notifications')
        .where('userId', isEqualTo: uid)
        .limit(100)
        .snapshots();
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: stream,
      builder: (context, snap) {
        if (snap.hasError) {
          return Center(child: Text('${snap.error}', style: const TextStyle(color: TytoColors.danger)));
        }
        if (!snap.hasData) return const Center(child: CircularProgressIndicator());
        final docs = snap.data!.docs.toList()
          ..sort((a, b) {
            final ta = (a.data()['createdAt'] as Timestamp?)?.millisecondsSinceEpoch ?? 0;
            final tb = (b.data()['createdAt'] as Timestamp?)?.millisecondsSinceEpoch ?? 0;
            return tb.compareTo(ta);
          });
        return NotificationsView(
          items: [for (final d in docs) NotificationItem(d.data()['title'] as String? ?? '', d.data()['message'] as String? ?? '', d.data()['type'] as String? ?? 'info', d.data()['read'] == true, d.reference)],
        );
      },
    );
  }
}

class NotificationItem {
  NotificationItem(this.title, this.message, this.type, this.read, [this.ref]);
  final String title, message, type;
  final bool read;
  final DocumentReference<Map<String, dynamic>>? ref;
}

const _typeColor = {
  'info': TytoColors.accentSoft,
  'success': TytoColors.success,
  'alert': TytoColors.warning,
  'critical': TytoColors.danger,
};

class NotificationsView extends StatelessWidget {
  const NotificationsView({super.key, required this.items});
  final List<NotificationItem> items;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return ListView(padding: const EdgeInsets.all(16), children: const [TytoCard(child: Text('Nenhuma notificação.'))]);
    }
    return ListView(padding: const EdgeInsets.all(16), children: [
      for (final n in items)
        TytoCard(
          onTap: n.read || n.ref == null ? null : () => n.ref!.update({'read': true}),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Container(
              width: 8, height: 8, margin: const EdgeInsets.only(top: 6, right: 12),
              decoration: BoxDecoration(shape: BoxShape.circle, color: n.read ? Colors.white24 : (_typeColor[n.type] ?? TytoColors.accentSoft)),
            ),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(n.title, style: tytoHeading.copyWith(fontSize: 15)),
                const SizedBox(height: 2),
                Text(n.message, style: const TextStyle(color: TytoColors.textSecondary)),
              ]),
            ),
          ]),
        ),
    ]);
  }
}
