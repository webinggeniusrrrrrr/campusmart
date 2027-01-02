"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import {supabase} from "../../lib/supabase";
import {Menu,X,LayoutDashboard,Store,Plus,MessageCircle,Heart,Bell,User,LogOut,Package,LifeBuoy} from "lucide-react";

const links=[["Marketplace","/",Store],["Dashboard","/dashboard",LayoutDashboard],["My listings","/listings",Package],["Seller analytics","/seller-analytics",LayoutDashboard],["Inbox","/inbox",MessageCircle],["Saved items","/saved",Heart],["Recently viewed","/recently-viewed",Package],["Notifications","/notifications",Bell],["My profile","/profile",User],["Wanted listings","/wanted",Package],["Campus trends","/trends",LayoutDashboard],["AI Assistant","/assistant",MessageCircle],["Help centre","/help",LifeBuoy]];

export default function SiteNav(){
  const path=usePathname();
  const [user,U]=useState(null);
  const [open,O]=useState(false);
  const [unread,N]=useState(0);

  useEffect(()=>{
    if(!supabase)return;
    let channel=null;
    let alive=true;
    const refreshUnread=async(id)=>{
      const {count,error}=await supabase.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",id).is("read_at",null);
      if(alive&&!error)N(count||0);
    };
    const setup=async()=>{
      const {data}=await supabase.auth.getUser();
      if(!alive)return;
      const current=data.user||null;
      U(current);
      if(current){
        refreshUnread(current.id);
        channel=supabase.channel("site-nav-notifications-"+current.id)
          .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"user_id=eq."+current.id},()=>refreshUnread(current.id))
          .subscribe();
      }else N(0);
    };
    setup();
    const {data:auth}=supabase.auth.onAuthStateChange((_,session)=>{
      const current=session?.user||null;
      U(current);
      if(current)refreshUnread(current.id);else N(0);
    });
    return()=>{
      alive=false;
      auth.subscription.unsubscribe();
      if(channel)supabase.removeChannel(channel);
    };
  },[]);

  return <>
    <div className="announcement">CampusMart · Your campus, your marketplace</div>
    <header className="app-header">
      <Link className="brand" href="/">
        <img className="brand-mark" src="/campusmart-logo.svg" alt=""/>
        <span>campus<span className="brand-accent">mart</span><small>BUY · SELL · CONNECT</small></span>
      </Link>
      <button className="menu-btn" onClick={()=>O(!open)} aria-label="Toggle menu">{open?<X/>:<Menu/>}<span>Menu</span></button>
      <nav className="desktop-nav">{links.slice(0,5).map(([label,url])=><Link className={path===url?"nav-active":""} href={url} key={url}>{label}</Link>)}</nav>
      <div className="header-actions">
        {user?<Link className={"header-notification"+(unread>0?" has-unread":"")} href="/notifications" aria-label={unread>0?unread+" unread notifications":"Notifications"} title="Notifications">
          <Bell size={20}/>{unread>0&&<span className="notification-alert">{unread>9?"9+":unread}</span>}
        </Link>:<Link className="btn btn-dark" href="/login">Log in / Join</Link>}
      </div>
    </header>
    {open&&<>
      <button className="menu-backdrop" onClick={()=>O(false)} aria-label="Close menu"/>
      <nav className="mobile-menu">
        <div className="mobile-menu-head">MENU <button onClick={()=>O(false)}><X/></button></div>
        {links.map(([label,url,Icon])=><Link href={url} key={url} onClick={()=>O(false)}><Icon size={17}/>{label}{label==="Notifications"&&unread>0?<span className="menu-unread-count">{unread>9?"9+":unread}</span>:null}</Link>)}
        {!user&&<Link href="/login" onClick={()=>O(false)}>Log in / Create account</Link>}
        {user&&<div className="mobile-menu-footer"><button className="btn btn-outline menu-signout" onClick={async()=>{await supabase.auth.signOut();O(false);}}><LogOut size={15}/> Sign out</button></div>}
      </nav>
    </>}
  </>;
}
