"use client";
import {useEffect,useRef,useState} from "react";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Send,RefreshCw} from "lucide-react";

export default function Inbox(){
  const [user,setUser]=useState(null),[chats,setChats]=useState([]),[active,setActive]=useState(null),[msgs,setMsgs]=useState([]),[sending,setSending]=useState(false),[loading,setLoading]=useState(false);
  const inputRef=useRef(null),listRef=useRef(null);
  async function loadChats(uid){
    const {data}=await supabase.from("conversations").select("*,products(title)").or("buyer_id.eq."+uid+",seller_id.eq."+uid).order("last_message_at",{ascending:false});
    setChats(data||[]);
    const cid=new URLSearchParams(window.location.search).get("conversation");
    if(cid){const selected=(data||[]).find(x=>x.id===cid);if(selected)setActive(selected)}
  }
  async function loadMessages(id){
    setLoading(true);
    const {data,error}=await supabase.from("messages").select("*").eq("conversation_id",id).order("created_at",{ascending:true});
    if(!error)setMsgs(data||[]);
    setLoading(false);
  }
  useEffect(()=>{
    let alive=true;
    supabase.auth.getUser().then(async({data})=>{
      if(!data.user){location.href="/login";return}
      if(!alive)return;
      setUser(data.user);await loadChats(data.user.id);
    });
    return()=>{alive=false};
  },[]);
  useEffect(()=>{
    if(!active?.id)return;
    loadMessages(active.id);
    const channel=supabase.channel("inbox-"+active.id)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+active.id},payload=>{
        setMsgs(prev=>prev.some(m=>m.id===payload.new.id)?prev:[...prev.filter(m=>!m.optimistic),payload.new]);
        setChats(prev=>prev.map(c=>c.id===active.id?{...c,last_message_at:payload.new.created_at}:c).sort((a,b)=>new Date(b.last_message_at||0)-new Date(a.last_message_at||0)));
      }).subscribe();
    return()=>{supabase.removeChannel(channel)};
  },[active?.id]);
  useEffect(()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight},[msgs,active?.id]);
  async function send(e){
    e.preventDefault();
    const body=inputRef.current?.value.trim();
    if(!body||!active||!user||sending)return;
    const conversationId=active.id;
    const optimistic={id:"temp-"+Date.now(),conversation_id:conversationId,sender_id:user.id,body,created_at:new Date().toISOString(),optimistic:true};
    setMsgs(prev=>[...prev,optimistic]);
    inputRef.current.value="";
    setSending(true);
    const {data,error}=await supabase.from("messages").insert({conversation_id:conversationId,sender_id:user.id,body}).select("*").single();
    if(error){
      setMsgs(prev=>prev.filter(m=>m.id!==optimistic.id));
      if(inputRef.current)inputRef.current.value=body;
      alert("Message couldn't be sent. Please try again.");
    }else{
      setMsgs(prev=>[...prev.filter(m=>m.id!==optimistic.id&&m.id!==data.id),data]);
      setChats(prev=>prev.map(c=>c.id===conversationId?{...c,last_message_at:data.created_at}:c).sort((a,b)=>new Date(b.last_message_at||0)-new Date(a.last_message_at||0)));
    }
    setSending(false);
  }
  return <><SiteNav/><main className="standalone page-wide"><div className="eyebrow">BUYER & SELLER MESSAGES</div><h1>Your <em>inbox.</em></h1><div className="inbox-layout"><aside>{chats.map(c=><button className={"conversation-row "+(active?.id===c.id?"active":"")} key={c.id} onClick={()=>setActive(c)}><b>{c.products?.title||"Campus conversation"}</b><span>{c.id===active?.id?"Selected":"Open chat"}</span></button>)}{!chats.length&&<p>No messages yet. Open a listing and contact its seller.</p>}</aside><div className="chat-panel">{active?<><b>{active.products?.title||"Conversation"}</b><div className="message-list" ref={listRef}>{loading&&!msgs.length&&<p>Loading messages…</p>}{msgs.map(m=><div className={m.sender_id===user?.id?"message mine":"message"} key={m.id}>{m.body}<small>{m.optimistic?"Sending…":new Date(m.created_at).toLocaleString()}</small></div>)}</div><form className="send-form" onSubmit={send}><input ref={inputRef} name="body" maxLength="3000" required placeholder="Write a message…" autoComplete="off"/><button className="btn btn-dark" disabled={sending} aria-label="Send message"><Send size={15}/></button></form></>:<div className="empty-state">Choose a conversation to view messages.</div>}</div></div></main></>
}