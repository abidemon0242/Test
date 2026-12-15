import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class RewardsApi {
  RewardsApi({required this.baseUrl});

  final String baseUrl;
  static const _installationKey = 'cineshelf_installation_id';
  static const _sessionKey = 'cineshelf_session_token';
  static const _expiryKey = 'cineshelf_session_expiry';

  String _newInstallationId() {
    final random = Random.secure();
    final bytes = List<int>.generate(16, (_) => random.nextInt(256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
    return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
  }

  Future<String> _sessionToken() async {
    final prefs = await SharedPreferences.getInstance();
    final savedToken = prefs.getString(_sessionKey);
    final savedExpiry = prefs.getInt(_expiryKey) ?? 0;
    final now = DateTime.now().millisecondsSinceEpoch ~/ 1000;
    if (savedToken != null && savedToken.isNotEmpty && savedExpiry > now + 60) {
      return savedToken;
    }

    final installationId = prefs.getString(_installationKey) ?? _newInstallationId();
    await prefs.setString(_installationKey, installationId);
    final uri = Uri.parse('${baseUrl.replaceFirst(RegExp(r'/+$'), '')}/api/anonymous/session');
    final response = await http
        .post(uri,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'installationId': installationId}))
        .timeout(const Duration(seconds: 20));
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(data['error'] ?? 'Could not start an anonymous rewards session.');
    }
    final token = data['token'] as String?;
    final expiresAt = data['expiresAt'] as int?;
    if (token == null || expiresAt == null) {
      throw Exception('Rewards service returned an invalid session.');
    }
    await prefs.setString(_sessionKey, token);
    await prefs.setInt(_expiryKey, expiresAt);
    return token;
  }

  Future<Map<String, dynamic>> _request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
  }) async {
    final token = await _sessionToken();
    final uri = Uri.parse('${baseUrl.replaceFirst(RegExp(r'/+$'), '')}$path');
    final response = method == 'POST'
        ? await http
            .post(uri,
                headers: {
                  'Authorization': 'Bearer $token',
                  'Content-Type': 'application/json',
                },
                body: jsonEncode(body ?? {}))
            .timeout(const Duration(seconds: 20))
        : await http
            .get(uri, headers: {'Authorization': 'Bearer $token'})
            .timeout(const Duration(seconds: 20));
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(data['error'] ?? 'Rewards request failed.');
    }
    return data;
  }

  Future<Map<String, dynamic>> getRewards() => _request('/api/rewards/me');
  Future<Map<String, dynamic>> checkIn() =>
      _request('/api/rewards/check-in', method: 'POST');
  Future<Map<String, dynamic>> redeem(String rewardId) =>
      _request('/api/rewards/redeem',
          method: 'POST', body: {'rewardId': rewardId});
}
