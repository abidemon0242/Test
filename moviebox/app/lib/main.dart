import 'dart:convert';
import 'dart:io';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:video_player/video_player.dart';
import 'rewards_api.dart';
import 'rewards_screen.dart';

const projectId = String.fromEnvironment('FIREBASE_PROJECT_ID');
const apiKey = String.fromEnvironment('FIREBASE_API_KEY');
const appId = String.fromEnvironment('FIREBASE_APP_ID');
const senderId = String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID');
const rewardsUrl = String.fromEnvironment('REWARDS_API_URL');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (projectId.isNotEmpty && apiKey.isNotEmpty && appId.isNotEmpty) {
    await Firebase.initializeApp(options: FirebaseOptions(apiKey: apiKey, appId: appId, messagingSenderId: senderId, projectId: projectId));
  }
  runApp(const MovieBoxApp());
}

class Film {
  Film(this.id, this.title, this.description, this.license);
  final String id, title, description, license;
  bool get allowed => license.contains('publicdomain') || license.contains('creativecommons.org');
  factory Film.fromJson(Map<String,dynamic> j) => Film(j['identifier'] ?? '', j['title'] ?? j['identifier'] ?? 'Untitled', j['description'] is String ? j['description'] : '', (j['licenseurl'] ?? '').toString().toLowerCase());
}

class Catalog {
  static Future<List<Film>> search(String term) async {
    final q = term.trim().isEmpty ? 'mediatype:movies' : 'mediatype:movies AND title:($term)';
    final uri = Uri.https('archive.org','/advancedsearch.php', {'q':q,'fl[]':['identifier','title','description','licenseurl'],'rows':'40','output':'json'});
    final r = await http.get(uri).timeout(const Duration(seconds:25));
    if (r.statusCode != 200) throw Exception('Catalogue request failed: ${r.statusCode}');
    final docs = (jsonDecode(r.body)['response']['docs'] as List).cast<Map<String,dynamic>>();
    return docs.map(Film.fromJson).where((f) => f.id.isNotEmpty && f.allowed).toList();
  }
  static Future<String> mediaUrl(Film film) async {
    final r = await http.get(Uri.https('archive.org','/metadata/${film.id}')).timeout(const Duration(seconds:25));
    if (r.statusCode != 200) throw Exception('Metadata unavailable.');
    final data = jsonDecode(r.body) as Map<String,dynamic>;
    final lic = (data['metadata']?['licenseurl'] ?? '').toString().toLowerCase();
    if (!(lic.contains('publicdomain') || lic.contains('creativecommons.org'))) throw Exception('Licence could not be verified.');
    final files = (data['files'] as List? ?? []).cast<Map<String,dynamic>>().where((f) => (f['name'] ?? '').toString().toLowerCase().endsWith('.mp4')).toList();
    if (files.isEmpty) throw Exception('No MP4 version is available.');
    return 'https://archive.org/download/${film.id}/${Uri.encodeComponent(files.first['name'].toString())}';
  }
}

class MovieBoxApp extends StatelessWidget {
  const MovieBoxApp({super.key});
  @override Widget build(BuildContext context) => MaterialApp(
    title:'MovieBox Personal', debugShowCheckedModeBanner:false,
    theme:ThemeData.dark(useMaterial3:true).copyWith(scaffoldBackgroundColor:const Color(0xFF090D18), colorScheme:ColorScheme.fromSeed(seedColor:const Color(0xFF8B7CFF),brightness:Brightness.dark)),
    home:const HomePage());
}

void _openRewards(BuildContext context) {
  if (rewardsUrl.isEmpty || Firebase.apps.isEmpty || FirebaseAuth.instance.currentUser == null) {
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Sign in and configure the rewards API first.')));
    return;
  }
  Navigator.push(context, MaterialPageRoute(builder: (_) => RewardsScreen(api: RewardsApi(
    baseUrl: rewardsUrl,
    accessToken: () => FirebaseAuth.instance.currentUser?.getIdToken(),
  ))));
}

class HomePage extends StatefulWidget { const HomePage({super.key}); @override State<HomePage> createState()=>_HomePageState(); }
class _HomePageState extends State<HomePage> {
  final search=TextEditingController(); List<Film> films=[]; bool loading=true; String? error; int tab=0;
  @override void initState(){super.initState(); _load();}
  Future<void> _load() async {setState(() { loading=true; error=null; }); try {final x=await Catalog.search(search.text); if(mounted)setState(()=>films=x);} catch(e){if(mounted)setState(()=>error=e.toString());} finally{if(mounted)setState(()=>loading=false);}}
  Future<List<File>> _saved() async {final d=await getApplicationDocumentsDirectory(); final dir=Directory('${d.path}/downloads'); if(!await dir.exists())return []; return dir.list().where((e)=>e is File && e.path.endsWith('.mp4')).cast<File>().toList();}
  @override Widget build(BuildContext context)=>Scaffold(
    appBar:AppBar(title:const Text('MOVIEBOX',style:TextStyle(fontWeight:FontWeight.w900,letterSpacing:2)),actions:[IconButton(onPressed:()=>showModalBottomSheet(context:context,isScrollControlled:true,builder:(_)=>const AccountSheet()),icon:const Icon(Icons.account_circle_outlined)),IconButton(onPressed:()=>_openRewards(context),icon:const Icon(Icons.stars_outlined))]),
    body:tab==1?FutureBuilder<List<File>>(future:_saved(),builder:(c,s)=>!s.hasData?const Center(child:CircularProgressIndicator()):s.data!.isEmpty?const Center(child:Text('No offline videos yet.')):ListView(children:s.data!.map((f)=>ListTile(leading:const Icon(Icons.movie),title:Text(f.uri.pathSegments.last),onTap:()=>Navigator.push(context,MaterialPageRoute(builder:(_)=>PlayerPage(title:f.uri.pathSegments.last,source:f.path,local:true)))).toList()))
    :Column(children:[Padding(padding:const EdgeInsets.all(14),child:TextField(controller:search,onSubmitted:(_)=>_load(),decoration:InputDecoration(hintText:'Search films',prefixIcon:const Icon(Icons.search),suffixIcon:IconButton(onPressed:_load,icon:const Icon(Icons.arrow_forward)),filled:true,border:OutlineInputBorder(borderRadius:BorderRadius.circular(16))))),
    Expanded(child:loading?const Center(child:CircularProgressIndicator()):error!=null?Center(child:Text(error!)):films.isEmpty?const Center(child:Text('No licensed results found.')):RefreshIndicator(onRefresh:_load,child:ListView.builder(itemCount:films.length,itemBuilder:(c,i){final f=films[i];return Card(child:ListTile(leading:const Icon(Icons.movie_creation_outlined),title:Text(f.title,maxLines:2,overflow:TextOverflow.ellipsis),subtitle:const Text('Licence metadata filter applied'),onTap:()=>Navigator.push(context,MaterialPageRoute(builder:(_)=>FilmPage(film:f))));})))])
    ,bottomNavigationBar:NavigationBar(selectedIndex:tab,onDestinationSelected:(v)=>setState(()=>tab=v),destinations:const[NavigationDestination(icon:Icon(Icons.explore),label:'Discover'),NavigationDestination(icon:Icon(Icons.download),label:'Downloads')]));
}

class FilmPage extends StatefulWidget {const FilmPage({super.key,required this.film}); final Film film; @override State<FilmPage> createState()=>_FilmPageState();}
class _FilmPageState extends State<FilmPage>{
  bool busy=false;
  Future<void> _act(bool download) async {setState(()=>busy=true); try{final url=await Catalog.mediaUrl(widget.film); if(download){final d=await getApplicationDocumentsDirectory();final dir=Directory('${d.path}/downloads');await dir.create(recursive:true);final file=File('${dir.path}/${widget.film.id.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'),'_')}.mp4');final client=http.Client();final res=await client.send(http.Request('GET',Uri.parse(url))).timeout(const Duration(minutes:4));if(res.statusCode!=200)throw Exception('Download failed: ${res.statusCode}');await res.stream.pipe(file.openWrite());client.close();if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('Saved for offline playback.')));}else if(mounted){Navigator.push(context,MaterialPageRoute(builder:(_)=>PlayerPage(title:widget.film.title,source:url)));}}catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.toString())));}finally{if(mounted)setState(()=>busy=false);}}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Film details')),body:Padding(padding:const EdgeInsets.all(20),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[const Icon(Icons.movie,size:80),const SizedBox(height:20),Text(widget.film.title,style:Theme.of(context).textTheme.headlineSmall),const SizedBox(height:12),Text(widget.film.description),const SizedBox(height:16),const Text('Declared licence: Public Domain / Creative Commons'),const Spacer(),FilledButton.icon(onPressed:busy?null:()=>_act(false),icon:const Icon(Icons.play_arrow),label:const Text('Play'),style:FilledButton.styleFrom(minimumSize:const Size.fromHeight(50))),const SizedBox(height:8),OutlinedButton.icon(onPressed:busy?null:()=>_act(true),icon:const Icon(Icons.download),label:const Text('Download'),style:OutlinedButton.styleFrom(minimumSize:const Size.fromHeight(50))),if(busy)const Center(child:CircularProgressIndicator())])));
}

class PlayerPage extends StatefulWidget {const PlayerPage({super.key,required this.title,required this.source,this.local=false});final String title,source;final bool local;@override State<PlayerPage> createState()=>_PlayerPageState();}
class _PlayerPageState extends State<PlayerPage>{late final VideoPlayerController player;String? error;
  @override void initState(){super.initState();player=widget.local?VideoPlayerController.file(File(widget.source)):VideoPlayerController.networkUrl(Uri.parse(widget.source));_init();}
  Future<void> _init()async{try{await player.initialize();await player.play();if(mounted)setState((){});}catch(e){if(mounted)setState(()=>error=e.toString());}}
  @override void dispose(){player.dispose();super.dispose();}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:Text(widget.title)),body:Center(child:error!=null?Text(error!):player.value.isInitialized?AspectRatio(aspectRatio:player.value.aspectRatio,child:Stack(alignment:Alignment.bottomCenter,children:[VideoPlayer(player),VideoProgressIndicator(player,allowScrubbing:true),Center(child:IconButton(iconSize:64,onPressed:()=>setState(()=>player.value.isPlaying?player.pause():player.play()),icon:Icon(player.value.isPlaying?Icons.pause_circle:Icons.play_circle)))])):const CircularProgressIndicator()));
}

class AccountSheet extends StatefulWidget{const AccountSheet({super.key});@override State<AccountSheet> createState()=>_AccountSheetState();}
class _AccountSheetState extends State<AccountSheet>{final email=TextEditingController(),password=TextEditingController();String? message;bool busy=false;bool get ready=>Firebase.apps.isNotEmpty;
  Future<void> _auth(bool create)async{if(!ready){setState(()=>message='Firebase is not configured. Browse and playback still work.');return;}setState(()=>busy=true);try{if(create){await FirebaseAuth.instance.createUserWithEmailAndPassword(email:email.text.trim(),password:password.text);}else{await FirebaseAuth.instance.signInWithEmailAndPassword(email:email.text.trim(),password:password.text);}setState(()=>message='Signed in: ${FirebaseAuth.instance.currentUser?.email}');}on FirebaseAuthException catch(e){setState(()=>message=e.message??e.code);}finally{if(mounted)setState(()=>busy=false);}}
  @override Widget build(BuildContext context)=>Padding(padding:EdgeInsets.fromLTRB(20,20,20,MediaQuery.of(context).viewInsets.bottom+20),child:Column(mainAxisSize:MainAxisSize.min,children:[Text('Account',style:Theme.of(context).textTheme.headlineSmall),if(ready&&FirebaseAuth.instance.currentUser!=null)...[Text(FirebaseAuth.instance.currentUser!.email??'Signed in'),TextButton(onPressed:()=>FirebaseAuth.instance.signOut(),child:const Text('Sign out'))]else...[TextField(controller:email,decoration:const InputDecoration(labelText:'Email')),TextField(controller:password,obscureText:true,decoration:const InputDecoration(labelText:'Password')),Row(children:[Expanded(child:TextButton(onPressed:busy?null:()=>_auth(false),child:const Text('Sign in'))),Expanded(child:FilledButton(onPressed:busy?null:()=>_auth(true),child:const Text('Create account')))])],if(message!=null)Text(message!),const Text('Rewards require a deployed and authenticated rewards service.')]));
}
