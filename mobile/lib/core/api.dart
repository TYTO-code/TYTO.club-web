import 'dart:convert';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

/// URL da TYTO.club-API (a mesma `VITE_API_URL` do site).
/// Passe com `--dart-define=API_URL=https://...`.
const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3001');

class ApiException implements Exception {
  ApiException(this.message, [this.status]);
  final String message;
  final int? status;
  @override
  String toString() => message;
}

/// GET autenticado com o ID token do Firebase (Bearer), como o site faz.
Future<dynamic> apiGet(String path) async {
  final user = FirebaseAuth.instance.currentUser;
  if (user == null) throw ApiException('Não autenticado.', 401);
  final token = await user.getIdToken();
  final res = await http.get(
    Uri.parse('$apiUrl$path'),
    headers: {'Authorization': 'Bearer $token'},
  ).timeout(const Duration(seconds: 20));
  dynamic body;
  try {
    body = jsonDecode(utf8.decode(res.bodyBytes));
  } catch (_) {}
  if (res.statusCode >= 400) {
    final msg = body is Map && body['message'] is String ? body['message'] as String : 'Erro ${res.statusCode}.';
    throw ApiException(msg, res.statusCode);
  }
  return body;
}
