// Tambayan starter app. Add your Supabase Project URL and anon/publishable key below.
const SUPABASE_URL = "PASTE_YOUR_SUPABASE_PROJECT_URL_HERE";
const SUPABASE_ANON_KEY = "PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY_HERE";
const $ = id => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
let db=null, currentUser=null, profile=null, channel=null;
function notice(s){$("notice").textContent=s;$("notice").style.display="block";setTimeout(()=>$("notice").style.display="none",4200)}
function configured(){return SUPABASE_URL.startsWith("https://")&&!SUPABASE_URL.includes("PASTE_")&&!SUPABASE_ANON_KEY.includes("PASTE_")}
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function time(s){return new Date(s).toLocaleString()}
async function init(){
 if(!configured()){notice("Setup needed: add your Supabase URL and public anon key in app.js.");return}
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 const {data:{session}}=await db.auth.getSession(); if(session) await signedIn(session.user);
 db.auth.onAuthStateChange(async(_event,session)=>{if(session) await signedIn(session.user);else signedOut()});
}
async function signedIn(user){
 currentUser=user;
 const {data}=await db.from("profiles").select("*").eq("id",user.id).maybeSingle();
 profile=data;
 $("welcome").classList.add("hidden");$("app").classList.remove("hidden");$("logout").classList.remove("hidden");
 $("who").textContent="Welcome, "+(profile?.display_name||user.email);
 $("myName").textContent=profile?.display_name||"Member";$("myEmail").textContent=user.email;$("myAvatar").textContent=(profile?.display_name||"T")[0].toUpperCase();
 if(profile?.role==="admin"){$("adminLink").classList.remove("hidden");$("admin").classList.remove("hidden");loadAdmin()}
 await Promise.all([loadPosts(),loadMessages(),loadFiles()]);
 subscribe();
}
function signedOut(){currentUser=null;profile=null;$("app").classList.add("hidden");$("welcome").classList.remove("hidden");$("logout").classList.add("hidden");if(channel)db.removeChannel(channel)}
$("signupForm").addEventListener("submit",async e=>{e.preventDefault();if(!db)return notice("First configure Supabase in app.js.");const {data,error}=await db.auth.signUp({email:$("signupEmail").value,password:$("signupPass").value,options:{data:{display_name:$("signupName").value.trim()}}});if(error)return notice(error.message);notice(data.session?"Account created!":"Check your email to confirm your account, then log in.")});
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!db)return notice("First configure Supabase in app.js.");const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value,password:$("loginPass").value});if(error)notice(error.message)});
$("logout").onclick=async()=>{await db.auth.signOut();notice("You are logged out.")};
$("postFile").onchange=()=>{$("fileName").textContent=$("postFile").files[0]?.name||""};
$("postForm").addEventListener("submit",async e=>{e.preventDefault();if(!currentUser)return;const body=$("postText").value.trim();if(!body)return;let file_path=null,file_name=null;
 const f=$("postFile").files[0];if(f){if(f.size>10*1024*1024)return notice("Please keep uploads under 10 MB.");const path=currentUser.id+"/"+Date.now()+"_"+f.name.replace(/[^a-zA-Z0-9._-]/g,"_");const up=await db.storage.from("community-files").upload(path,f,{upsert:false});if(up.error)return notice(up.error.message);file_path=path;file_name=f.name}
 const {error}=await db.from("posts").insert({user_id:currentUser.id,body,file_path,file_name});if(error)return notice(error.message);$("postText").value="";$("postFile").value="";$("fileName").textContent="";loadPosts();loadFiles();notice("Your post is live!")});
async function loadPosts(){const {data,error}=await db.from("posts").select("id,user_id,body,file_path,file_name,created_at,profiles(display_name)").order("created_at",{ascending:false}).limit(50);if(error){$("posts").textContent=error.message;return}
 $("posts").innerHTML=data.length?data.map(p=>`<article class="post"><div class="post-head"><strong>${safe(p.profiles?.display_name||"Tambayan member")}</strong><small class="muted">${time(p.created_at)}</small></div><p>${safe(p.body).replace(/\n/g,"<br>")}</p>${p.file_path?`<div class="attachment" data-path="${safe(p.file_path)}"></div>`:""}<div class="post-actions"><button data-like="${p.id}">♡ Like</button>${p.user_id===currentUser.id||profile?.role==="admin"?`<button data-delete="${p.id}">Delete</button>`:""}</div></article>`).join('<div class="tiny muted"> </div>'):'<p class="muted">No posts yet. Start the conversation!</p>';
 for(const el of document.querySelectorAll(".attachment")){const {data}=await db.storage.from("community-files").createSignedUrl(el.dataset.path,3600);if(data?.signedUrl){const isImg=/\.(png|jpe?g|gif|webp)$/i.test(el.dataset.path);el.innerHTML=isImg?`<a href="${data.signedUrl}" target="_blank" rel="noopener"><img src="${data.signedUrl}" alt="Shared image"></a>`:`<a class="file-link" href="${data.signedUrl}" target="_blank" rel="noopener">⇩ Download attachment</a>`}}
 document.querySelectorAll("[data-like]").forEach(b=>b.onclick=async()=>{const {error}=await db.from("likes").insert({post_id:b.dataset.like,user_id:currentUser.id});notice(error?(error.code==="23505"?"You already liked this post.":error.message):"Liked!")});
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(!confirm("Delete this post?"))return;const {error}=await db.from("posts").delete().eq("id",b.dataset.delete);notice(error?.message||"Post deleted.");loadPosts()});
}
$("chatForm").addEventListener("submit",async e=>{e.preventDefault();const message=$("chatText").value.trim();if(!message)return;const {error}=await db.from("messages").insert({user_id:currentUser.id,body:message});if(error)return notice(error.message);$("chatText").value="";loadMessages()});
async function loadMessages(){const {data,error}=await db.from("messages").select("id,user_id,body,created_at,profiles(display_name)").order("created_at",{ascending:true}).limit(100);if(error){$("messages").textContent=error.message;return}$("messages").innerHTML=data.map(m=>`<div class="msg ${m.user_id===currentUser.id?"mine":""}"><strong>${safe(m.profiles?.display_name||"Member")}</strong><div>${safe(m.body)}</div><small>${time(m.created_at)}</small></div>`).join("");$("messages").scrollTop=$("messages").scrollHeight}
async function loadFiles(){const {data}=await db.from("posts").select("file_name,file_path,created_at").not("file_path","is",null).order("created_at",{ascending:false}).limit(40);$("fileList").innerHTML=(data||[]).map(f=>`<div class="post"><span>${safe(f.file_name||"Shared file")}</span> <button class="ghost" data-download="${safe(f.file_path)}">Get file</button></div>`).join("")||'<p class="muted">No shared files yet.</p>';document.querySelectorAll("[data-download]").forEach(b=>b.onclick=async()=>{const {data,error}=await db.storage.from("community-files").createSignedUrl(b.dataset.download,3600);if(error)return notice(error.message);window.open(data.signedUrl,"_blank","noopener")})}
async function loadAdmin(){const {data,error}=await db.from("profiles").select("id,display_name,role,created_at").order("created_at",{ascending:false}).limit(100);$("adminUsers").innerHTML=error?safe(error.message):(data||[]).map(u=>`<div class="post"><strong>${safe(u.display_name)}</strong> · ${safe(u.role)} <small class="muted">${u.id===currentUser.id?"(you)":""}</small></div>`).join("")}
function subscribe(){if(channel)db.removeChannel(channel);channel=db.channel("tambayan-live").on("postgres_changes",{event:"*",schema:"public",table:"messages"},()=>loadMessages()).on("postgres_changes",{event:"*",schema:"public",table:"posts"},()=>{loadPosts();loadFiles()}).subscribe()}
init();