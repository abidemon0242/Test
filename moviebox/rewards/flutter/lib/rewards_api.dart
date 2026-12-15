import 'dart:convert';
import 'package:http/http.dart' as http;

class RewardsApi {
  RewardsApi({required this.baseUrl, required this.accessToken});
  final String baseUrl;
  final Future<String?> Function() accessToken;

  Future<Map<String, dynamic>> _request(String path, {String method = 'GET', Map<String, dynamic>? body}) async {
    final token = await accessToken();
    if (token == null || token.isEmpty) throw Exception('Please sign in to use rewards.');
    final uri = Uri.parse('${baseUrl.replaceFirst(RegExp(r'/+$'), '')}$path');
    final response = method == 'POST'
        ? await http.post(uri, headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'}, body: jsonEncode(body ?? {}))
        : await http.get(uri, headers: {'Authorization': 'Bearer $token'});
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(data['error'] ?? 'Rewards request failed.');
    }
    return data;
  }

  Future<Map<String, dynamic>> getRewards() => _request('/api/rewards/me');
  Future<Map<String, dynamic>> checkIn() => _request('/api/rewards/check-in', method: 'POST');
  Future<Map<String, dynamic>> redeem(String rewardId) =>
      _request('/api/rewards/redeem', method: 'POST', body: {'rewardId': rewardId});
}
