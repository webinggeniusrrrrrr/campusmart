"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Send,Search,MessageCircle,ArrowLeft,UserRound,Inbox as InboxIcon} from "lucide-react";

export default function Inbox(){
 const ADMIN_ID="fef4e33a-687a-4d56-b03d-abb700d89a0a";
 const [user,setUser]=useState(null),[chats,setChats]=useState([]),[active,setActive]=useState(null),[msgs,setMsgs]=useState([]),[sending,setSending]=useState(false),[loading,setLoading]=useState(false),[search,setSearch]=useState("");
 const inputRef=useRef(null),listRef=useRef(null);
 async function loadChats(uid){
  const {data,error}=await supabase.from("conversations").select("*").or("buyer_id.eq."+uid+",seller_id.eq."+uid).order("last_message_at",{ascending:false});
  if(error){console.error(error);return}
  let rows=data||[];
  const params=new URLSearchParams(window.location.search);
  if(params.get("support")==="1"&&uid!==ADMIN_ID){
   let support=rows.find(c=>c.buyer_id===uid&&c.seller_id===ADMIN_ID&&!c.product_id);
   if(!support){
    const {data:created,error:createError}=await supabase.from("conversations").insert({buyer_id:uid,seller_id:ADMIN_ID,product_id:null}).select("*").single();
    if(createError){console.error("Could not open CampusMart support chat:",createError);return}
    support=created;rows=[support,...rows];
   }
  }
  const ids=[...new Set(rows.map(c=>c.buyer_id===uid?c.seller_id:c.buyer_id))];let people={};
  if(ids.length){const {data:profiles}=await supabase.from("profiles").select("id,full_name").in("id",ids);(profiles||[]).forEach(p=>people[p.id]=p.full_name||"CampusMart user")}
  const enriched=rows.map(c=>({...c,other_name:(!c.product_id&&(c.buyer_id===ADMIN_ID||c.seller_id===ADMIN_ID))?"CampusMart Support":people[c.buyer_id===uid?c.seller_id:c.buyer_id]||"CampusMart user"}));
  setChats(enriched);const cid=new URLSearchParams(window.location.search).get("conversation");
  if(cid){const selected=enriched.find(x=>x.id===cid);if(selected)setActive(selected)}
 }
 async function loadMessages(id){setLoading(true);const {data,error}=await supabase.from("messages").select("*").eq("conversation_id",id).order("created_at",{ascending:true});if(!error)setMsgs(data||[]);setLoading(false)}
 useEffect(()=>{let alive=true;supabase.auth.getUser().then(async({data})=>{if(!data.user){location.href="/login";return}if(!alive)return;setUser(data.user);await loadChats(data.user.id)});return()=>{alive=false}},[]);
 useEffect(()=>{if(!active?.id)return;loadMessages(active.id);const channel=supabase.channel("inbox-"+active.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+active.id},payload=>{setMsgs(prev=>prev.some(m=>m.id===payload.new.id)?prev:[...prev.filter(m=>!m.optimistic),payload.new]);setChats(prev=>prev.map(c=>c.id===active.id?{...c,last_message_at:payload.new.created_at}:c).sort((a,b)=>new Date(b.last_message_at||0)-new Date(a.last_message_at||0)))}).subscribe();return()=>{supabase.removeChannel(channel)}},[active?.id]);
 useEffect(()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight},[msgs,active?.id]);
 async function send(e){e.preventDefault();const body=inputRef.current?.value.trim();if(!body||!active||!user||sending)return;const conversationId=active.id,optimistic={id:"temp-"+Date.now(),conversation_id:conversationId,sender_id:user.id,body,created_at:new Date().toISOString(),optimistic:true};setMsgs(prev=>[...prev,optimistic]);inputRef.current.value="";setSending(true);const {data,error}=await supabase.from("messages").insert({conversation_id:conversationId,sender_id:user.id,body}).select("*").single();if(error){setMsgs(prev=>prev.filter(m=>m.id!==optimistic.id));if(inputRef.current)inputRef.current.value=body;alert("Message couldn't be sent. Please try again.")}else{setMsgs(prev=>[...prev.filter(m=>m.id!==optimistic.id&&m.id!==data.id),data]);setChats(prev=>prev.map(c=>c.id===conversationId?{...c,last_message_at:data.created_at}:c).sort((a,b)=>new Date(b.last_message_at||0)-new Date(a.last_message_at||0)))}setSending(false)}
 const filtered=useMemo(()=>chats.filter(c=>c.other_name.toLowerCase().includes(search.toLowerCase())),[chats,search]);
 const initials=(name)=>name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();
 return <><SiteNav/><main className="standalone page-wide inbox-page">
  <div className="inbox-heading"><div><div className="eyebrow"><span className="live-dot"/> CAMPUSMART MESSAGES</div><h1>Your <em>inbox.</em></h1><p>Keep conversations with buyers and sellers in one place.</p></div><div className="inbox-heading-icon"><MessageCircle size={25}/></div></div>
  <section className="inbox-layout inbox-redesign">
   <aside className="conversation-sidebar">
    <div className="inbox-sidebar-title"><div><h2>Messages</h2><span>{chats.length} {chats.length===1?"conversation":"conversations"}</span></div><span className="inbox-count">{chats.length}</span></div>
    <label className="inbox-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search conversations"/></label>
    <div className="conversation-list">
     {filtered.map(c=><button className={"conversation-row inbox-conversation "+(active?.id===c.id?"active":"")} key={c.id} onClick={()=>setActive(c)}><span className="conversation-avatar">{initials(c.other_name)}</span><span className="conversation-copy"><b>{c.other_name}</b></span></button>)}
     {!filtered.length&&<div className="inbox-list-empty"><InboxIcon size={25}/><b>{chats.length?"No matches found":"No conversations yet"}</b><span>{chats.length?"Try another name.":"Open a listing and contact its seller to start chatting."}</span></div>}
    </div>
   </aside>
   <div className="chat-panel inbox-chat">
    {active?<><header className="chat-header"><div className="conversation-avatar large">{initials(active.other_name)}</div><div className="chat-person"><b>{active.other_name}</b><span><i/> CampusMart member</span></div><div className="chat-private"><span/> Private chat</div></header>
     <div className="message-list inbox-message-list" ref={listRef}>{loading&&!msgs.length&&<p className="chat-loading">Loading your messages…</p>}{!loading&&!msgs.length&&<div className="chat-start"><div><MessageCircle size={24}/></div><b>Start the conversation</b><span>Send a message to {active.other_name}.</span></div>}{msgs.map(m=><div className={"message inbox-message "+(m.sender_id===user?.id?"mine":"")} key={m.id}><p>{m.body}</p><small>{m.optimistic?"Sending…":new Date(m.created_at).toLocaleString([], {dateStyle:"medium",timeStyle:"short"})}</small></div>)}</div>
     <form className="send-form inbox-send-form" onSubmit={send}><input ref={inputRef} name="body" maxLength="3000" required placeholder={"Write a message to "+active.other_name+"…"} autoComplete="off"/><button className="btn btn-dark" disabled={sending} aria-label="Send message"><Send size={16}/><span>{sending?"Sending":"Send"}</span></button></form><p className="inbox-safety-note">Keep your conversations respectful and never share sensitive account details.</p>
    </>:<div className="inbox-welcome"><div className="inbox-welcome-art"><span className="inbox-art-bubble inbox-art-one"><MessageCircle size={20}/></span><span className="inbox-art-bubble inbox-art-two"><UserRound size={17}/></span><span className="inbox-art-spark">✦</span></div><span className="inbox-welcome-kicker">YOUR CAMPUS CONNECTIONS</span><h2>Your conversations, <em>all in one place.</em></h2><p>Select a conversation from the list to pick up where you left off, or visit a marketplace listing to start a new chat with its seller.</p></div>}
   </div>
  </section>
 </main></>
}