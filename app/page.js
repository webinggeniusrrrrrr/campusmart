"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, MapPin, ShoppingBag, Heart, Menu, X, Plus, SlidersHorizontal, GraduationCap, ShieldCheck, MessageCircle, ChevronDown, Sparkles } from "lucide-react";
import { supabase } from "../lib/supabase";

const fallbackProducts = [
  { id:"demo-1", name:"Wireless headphones", price:18500, category:"Electronics", condition:"Like new", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1505356822725-08ad25f3ffe4?w=900", profiles:{full_name:"Daniel O."} },
  { id:"demo-2", name:"Everyday backpack", price:12500, category:"Fashion", condition:"Good", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900", profiles:{full_name:"Amaka E."} },
  { id:"demo-3", name:"Scientific calculator", price:9000, category:"Books & Study", condition:"Good", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=900", profiles:{full_name:"Precious I."} },
  { id:"demo-4", name:"Desk lamp", price:7500, category:"Hostel & Home", condition:"Like new", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900", profiles:{full_name:"Michael A."} },
  { id:"demo-5", name:"Canvas sneakers", price:16000, category:"Fashion", condition:"New", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900", profiles:{full_name:"Faith O."} },
  { id:"demo-6", name:"Study notes bundle", price:3500, category:"Books & Study", condition:"New", campus:"UNIBEN", image_url:"https://images.unsplash.com/photo-1455390582262-044cbers?auto=format&w=900", profiles:{full_name:"Tobi M."} }
];
const categories = ["All items","Electronics","Fashion","Books & Study","Hostel & Home","Food & Groceries","Beauty & Personal Care","Sports & Fitness","Services","Other"];
const money = n => new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(Number(n||0));

export default function Home() {
  const [products,setProducts] = useState(fallbackProducts);
  const [category,setCategory] = useState("All items");
  const [query,setQuery] = useState("");
  const [campus,setCampus] = useState("All campuses");
  const [loading,setLoading] = useState(true);
  const [user,setUser] = useState(null);
  const [authOpen,setAuthOpen] = useState(false);
  const [authMode,setAuthMode] = useState("signup");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [saved,setSaved] = useState([]);
  const [notice,setNotice] = useState("");
  const [authBusy,setAuthBusy] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({data}) => { if (alive) setUser(data.session?.user || null); });
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
    supabase.from("products").select("*, profiles(full_name)").eq("status","published").order("created_at",{ascending:false}).limit(48)
      .then(({data,error})=>{ if (alive && !error && data?.length) setProducts(data); setLoading(false); });
    return ()=>{ alive=false; listener.subscription.unsubscribe(); };
  },[]);

  const visible = useMemo(()=>products.filter(p=>{
    const name = (p.title || p.name || "").toLowerCase();
    const matchesText = !query || name.includes(query.toLowerCase()) || (p.description||"").toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category==="All items" || (p.category?.name||p.category||"").toLowerCase()===category.toLowerCase();
    const matchesCampus = campus==="All campuses" || (p.campus?.name||p.campus||"").toLowerCase().includes(campus.toLowerCase());
    return matchesText && matchesCategory && matchesCampus;
  }),[products,query,category,campus]);

  async function submitAuth(e) {
    e.preventDefault(); if (!supabase) { setNotice("Connect Supabase environment variables to enable accounts."); return; }
    setAuthBusy(true); setNotice("");
    const fd=new FormData(e.currentTarget), email=fd.get("email"), password=fd.get("password"), full_name=fd.get("name");
    const result=authMode==="signup"
      ? await supabase.auth.signUp({email,password,options:{data:{full_name}}})
      : await supabase.auth.signInWithPassword({email,password});
    setAuthBusy(false);
    if(result.error) setNotice(result.error.message);
    else if(authMode==="signup") setNotice("Account created. Check your email to verify your address.");
    else { setUser(result.data.user); setAuthOpen(false); }
  }

  async function toggleSave(id) {
    if (!user) { setAuthOpen(true); return; }
    if (!supabase || String(id).startsWith("demo-")) { setSaved(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]); return; }
    const exists=saved.includes(id);
    if(exists) await supabase.from("saved_products").delete().eq("product_id",id);
    else await supabase.from("saved_products").insert({product_id:id});
    setSaved(s=>exists?s.filter(x=>x!==id):[...s,id]);
  }

  async function signOut(){ await supabase?.auth.signOut(); setUser(null); }
  const productTitle = p => p.title || p.name || "Campus find";
  const productImage = p => p.image_url || p.images?.[0] || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900";

  return <main>
    <div className="announcement"><Sparkles size={14}/> The student marketplace is here <span>Discover finds around your campus</span></div>
    <header className="header">
      <a className="brand" href="#"><span className="brand-mark"><ShoppingBag size={19}/></span><span>campus<span className="brand-accent">mart</span><small>YOUR CAMPUS. YOUR MARKETPLACE.</small></span></a>
      <nav className={mobileOpen?"nav nav-open":"nav"}>
        <a className="nav-active" href="#market">Explore</a><a href="#how">How it works</a><a href="#safety">Campus safety</a>
        <button className="mobile-close" onClick={()=>setMobileOpen(false)}><X/></button>
      </nav>
      <div className="header-actions">
        {user ? <><span className="user-chip">{user.email?.split("@")[0]}</span><button className="btn btn-outline" onClick={signOut}>Sign out</button></> : <><button className="btn btn-quiet" onClick={()=>{setAuthMode("login");setAuthOpen(true)}}>Log in</button><button className="btn btn-dark" onClick={()=>{setAuthMode("signup");setAuthOpen(true)}}>Join CampusMart <ArrowRight size={15}/></button></>}
      </div>
      <button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button>
    </header>

    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="live-dot"/> MADE FOR STUDENT LIFE</div>
        <h1>Your campus is<br/>full of <em>great finds.</em></h1>
        <p>Buy what you need. Sell what you don’t. Discover a better way to trade with students around your campus.</p>
        <div className="hero-buttons"><a href="#market" className="btn btn-dark btn-large">Explore marketplace <ArrowRight size={17}/></a><button className="btn btn-white btn-large" onClick={()=>{setAuthMode("signup");setAuthOpen(true)}}><Plus size={17}/> Start selling</button></div>
        <div className="hero-proof"><div className="avatar-stack"><i>D</i><i>A</i><i>T</i><i>+</i></div><span>Made for students, by students</span></div>
      </div>
      <div className="hero-art">
        <div className="hero-photo"><img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1100" alt="Student lifestyle essentials"/><div className="photo-label"><span className="photo-dot"/> CAMPUS FINDS, ALL IN ONE PLACE</div></div>
        <div className="floating-card float-top"><span className="float-icon"><ShoppingBag size={17}/></span><div><b>Find your next favourite</b><small>Right around your campus</small></div></div>
        <div className="floating-card float-bottom"><span className="float-icon green"><ShieldCheck size={18}/></span><div><b>Student-first community</b><small>Trade with more confidence</small></div></div>
      </div>
      <div className="hero-bottom"><span>01 / DISCOVER</span><span>BUY · SELL · CONNECT</span><span>BUILT FOR CAMPUS LIFE ↘</span></div>
    </section>

    <section className="market section-wrap" id="market">
      <div className="section-heading"><div><div className="eyebrow">THE MARKETPLACE</div><h2>Find something <em>good.</em></h2><p>Fresh finds and useful things from your student community.</p></div><button className="btn btn-dark" onClick={()=>{setAuthMode("signup");setAuthOpen(true)}}><Plus size={16}/> List an item</button></div>
      <div className="search-row"><div className="search-box"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search for anything..."/><kbd>⌕</kbd></div><label className="select-wrap"><MapPin size={16}/><select value={campus} onChange={e=>setCampus(e.target.value)}><option>All campuses</option><option>UNIBEN</option></select><ChevronDown size={15}/></label><button className="filter-btn"><SlidersHorizontal size={17}/> Filters</button></div>
      <div className="category-row">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?"category active":"category"}>{c}</button>)}</div>
      <div className="results-line"><span>{visible.length} FINDS TO EXPLORE</span><span>Sort: <b>Recently added</b> <ChevronDown size={14}/></span></div>
      {loading?<div className="loading-state">Finding the latest campus listings...</div>:<div className="product-grid">{visible.map((p,i)=><article className="product-card" key={p.id}><div className="product-image"><img src={productImage(p)} alt={productTitle(p)} loading="lazy"/><span className="condition">{p.condition||"Campus find"}</span><button className={"save-btn "+(saved.includes(p.id)?"is-saved":"")} onClick={()=>toggleSave(p.id)} aria-label="Save item"><Heart size={17} fill={saved.includes(p.id)?"currentColor":"none"}/></button></div><div className="product-info"><div className="product-meta"><span>{p.category?.name||p.category||"STUDENT PICK"}</span><span><MapPin size={12}/>{p.campus?.name||p.campus||"UNIBEN"}</span></div><h3>{productTitle(p)}</h3><div className="product-bottom"><b>{money(p.price)}</b><span>{p.profiles?.full_name||"Campus seller"}</span></div></div></article>)}</div>}
      {!visible.length&&!loading&&<div className="empty-state"><ShoppingBag size={28}/><b>No items found</b><span>Try another search or category.</span></div>}
      <div className="market-footer"><span>SHOWING {visible.length} OF {products.length} LISTINGS</span><button className="text-link" onClick={()=>{setQuery("");setCategory("All items");setCampus("All campuses")}}>Clear filters <X size={14}/></button></div>
    </section>

    <section className="how-section" id="how"><div className="section-wrap"><div className="eyebrow">SIMPLE BY DESIGN</div><h2>Campus trading,<br/><em>made easy.</em></h2><div className="steps"><div><span>01</span><ShoppingBag/><h3>Discover</h3><p>Browse useful items, services and hidden gems shared by students.</p></div><div><span>02</span><MessageCircle/><h3>Connect</h3><p>Message sellers, ask questions and agree on the details.</p></div><div><span>03</span><GraduationCap/><h3>Meet on campus</h3><p>Arrange a sensible public campus meetup and complete your trade.</p></div></div></div></section>
    <section className="safety-section section-wrap" id="safety"><div className="safety-icon"><ShieldCheck size={27}/></div><div><div className="eyebrow">TRADE WITH CARE</div><h2>Your campus community<br/>comes first.</h2><p>Check items before paying, meet in busy public places, and never share your password or verification codes. CampusMart does not currently hold payments or guarantee transactions.</p></div><a href="mailto:erocoretechnologies@gmail.com" className="text-link">Contact support <ArrowRight size={15}/></a></section>
    <footer><a className="brand" href="#"><span className="brand-mark"><ShoppingBag size={18}/></span><span>campus<span className="brand-accent">mart</span><small>YOUR CAMPUS. YOUR MARKETPLACE.</small></span></a><span>© {new Date().getFullYear()} CampusMart · A student-first marketplace</span><a href="mailto:erocoretechnologies@gmail.com">Help & support ↗</a></footer>

    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="auth-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><div className="brand modal-brand"><span className="brand-mark"><ShoppingBag size={18}/></span><span>campus<span className="brand-accent">mart</span></span></div><div className="eyebrow">{authMode==="signup"?"JOIN THE COMMUNITY":"WELCOME BACK"}</div><h2>{authMode==="signup"?"Make campus life easier.":"Good to see you again."}</h2><p>{authMode==="signup"?"Create an account to save finds and connect with sellers.":"Log in to continue exploring your campus marketplace."}</p><form onSubmit={submitAuth}>{authMode==="signup"&&<label>Your name<input name="name" required placeholder="Full name"/></label>}<label>Email address<input name="email" type="email" required placeholder="you@example.com"/></label><label>Password<input name="password" type="password" minLength="6" required placeholder="At least 6 characters"/></label><button className="btn btn-dark auth-submit" disabled={authBusy}>{authBusy?"Please wait...":authMode==="signup"?"Create account":"Log in"} <ArrowRight size={16}/></button></form>{notice&&<div className="notice">{notice}</div>}<div className="switch-auth">{authMode==="signup"?"Already have an account?":"New to CampusMart?"} <button onClick={()=>{setAuthMode(authMode==="signup"?"login":"signup");setNotice("")}}>{authMode==="signup"?"Log in":"Create an account"}</button></div></div></div>}
  </main>;
}
