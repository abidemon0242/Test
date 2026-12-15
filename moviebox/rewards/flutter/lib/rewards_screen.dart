import 'package:flutter/material.dart';
import 'rewards_api.dart';

class RewardsScreen extends StatefulWidget {
  const RewardsScreen({super.key, required this.api});
  final RewardsApi api;

  @override
  State<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends State<RewardsScreen> {
  Map<String, dynamic>? data;
  bool loading = true;
  bool busy = false;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { loading = true; error = null; });
    try {
      final result = await widget.api.getRewards();
      if (mounted) setState(() { data = result; loading = false; });
    } catch (e) {
      if (mounted) setState(() { error = e.toString().replaceFirst('Exception: ', ''); loading = false; });
    }
  }

  Future<void> _checkIn() async {
    setState(() { busy = true; error = null; });
    try {
      final result = await widget.api.checkIn();
      await _load();
      if (!mounted) return;
      final awarded = result['awarded'] ?? 0;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(result['claimed'] == true ? 'You earned $awarded points!' : 'You already checked in today.')),
      );
    } catch (e) {
      if (mounted) setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> _redeem(String id, String title) async {
    setState(() { busy = true; error = null; });
    try {
      await widget.api.redeem(id);
      await _load();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$title entitlement recorded. Premium-only features are not implemented in this MVP yet.')));
    } catch (e) {
      if (mounted) setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final balance = data?['balance'] ?? 0;
    final streak = data?['streak'] ?? 0;
    final checkedIn = data?['checkedInToday'] == true;
    final catalogue = (data?['catalogue'] as Map?)?.cast<String, dynamic>() ?? {};
    return Scaffold(
      backgroundColor: const Color(0xFF0B1020),
      appBar: AppBar(
        title: const Text('Rewards'),
        backgroundColor: const Color(0xFF0B1020),
        foregroundColor: Colors.white,
        actions: [IconButton(onPressed: loading ? null : _load, icon: const Icon(Icons.refresh))],
      ),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(18),
                children: [
                  Container(
                    padding: const EdgeInsets.all(22),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(22),
                      gradient: const LinearGradient(colors: [Color(0xFF253B78), Color(0xFF542B79)]),
                    ),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      const Text('YOUR POINTS BALANCE', style: TextStyle(color: Colors.white70, letterSpacing: 1.3, fontSize: 11)),
                      const SizedBox(height: 8),
                      Text('$balance', style: const TextStyle(color: Colors.white, fontSize: 38, fontWeight: FontWeight.bold)),
                      const Text('App reward points', style: TextStyle(color: Colors.white70)),
                      const SizedBox(height: 18),
                      Row(children: [
                        const Icon(Icons.local_fire_department, color: Color(0xFFFFC66D)),
                        const SizedBox(width: 8),
                        Text('$streak-day check-in streak', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                      ]),
                    ]),
                  ),
                  const SizedBox(height: 18),
                  if (error != null) ...[
                    Text(error!, style: const TextStyle(color: Color(0xFFFF8A8A))),
                    const SizedBox(height: 10),
                  ],
                  FilledButton.icon(
                    onPressed: busy || checkedIn ? null : _checkIn,
                    icon: Icon(checkedIn ? Icons.check_circle : Icons.calendar_today),
                    label: Text(checkedIn ? 'Daily reward collected' : 'Collect today’s 500 points'),
                    style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                  ),
                  const SizedBox(height: 10),
                  const Text('A 1,000-point bonus is added at every 7-day streak.', style: TextStyle(color: Colors.white70)),
                  const SizedBox(height: 26),
                  if (data?['premiumActive'] == true) ...[
                    Text('APP PREMIUM ACTIVE', style: TextStyle(color: Color(0xFFB8A5FF), fontWeight: FontWeight.bold)),
                    Text('Expires: ${data?['premiumExpiresAt'] ?? 'unknown'}', style: const TextStyle(color: Colors.white70)),
                    const SizedBox(height: 18),
                  ],
                  if (data?['premiumActive'] == true) ...[
                    const Text('APP PREMIUM PASS RECORDED',
                        style: TextStyle(color: Color(0xFFB8A5FF), fontWeight: FontWeight.bold)),
                    Text('Valid until: ${data?['premiumExpiresAt'] ?? 'unknown'}',
                        style: const TextStyle(color: Colors.white70)),
                    const SizedBox(height: 18),
                  ],
                  const Text('REDEEM REWARDS', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, letterSpacing: 1.2)),
                  const SizedBox(height: 12),
                  ...catalogue.entries.map((entry) {
                    final item = (entry.value as Map).cast<String, dynamic>();
                    final cost = item['cost'] as int;
                    final title = item['title'] as String;
                    return Card(
                      color: const Color(0xFF171F35),
                      margin: const EdgeInsets.only(bottom: 10),
                      child: ListTile(
                        title: Text(title, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                        subtitle: Text('$cost points', style: const TextStyle(color: Colors.white60)),
                        trailing: OutlinedButton(
                          onPressed: busy || balance < cost ? null : () => _redeem(entry.key, title),
                          child: const Text('Redeem'),
                        ),
                      ),
                    );
                  }),
                  const SizedBox(height: 12),
                  const Text(
                    'Points and Premium passes are app-only, not MovieBox membership. Premium-only app features are not implemented in this MVP yet.',
                    style: TextStyle(color: Colors.white54, fontSize: 12),
                  ),
                ],
              ),
            ),
    );
  }
}
