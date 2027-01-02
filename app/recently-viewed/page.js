"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Clock3,ArrowLeft,Trash2} from "lucide-react";

const money=n=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(Number(n||0)/100);

export default function RecentlyViewedPage(){
 const [items,setItems]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const ids=JSON.parse(localStorage.getItem("cm_recent")||"[]");
    if(!Array.isArray(ids)||!ids.length){if(active){setItems([]);setLoading(false)}return}
    const uniqueIds=[...new Set(ids)].slice(0,80);
    const {data,error}=await supabase.from("products").select("id,title,price_kobo,image_urls,condition,status").in("id",uniqueIds).eq("status","published");
    if(error)throw error;
    if(active)setItems(uniqueIds.map(id=>data?.find(p=>p.id===id)).filter(Boolean));
   }catch(e){if(active)setError("Couldn't load your recently viewed listings. Please refresh and try again.");}
   finally{if(active)setLoading(false)}
  }
  load();
  return()=>{active=false};
 },[]);
 function clearHistory(){
  localStorage.removeItem("cm_recent");
  setItems([]);
 }
 return <><SiteNav/><main className="standalone page-wide">
  <div className="section-heading compact-heading">
   <div><div className="eyebrow"><Clock3 size={13} style={{display:"inline",verticalAlign:"-2px"}}/> YOUR BROWSING HISTORY</div><h1>Recently <em>viewed.</em></h1><p>Pick up where you left off and revisit listings you checked out.</p></div>
   {items.length>0&&<button className="btn btn-outline" onClick={clearHistory}><Trash2 size={14}/> Clear history</button>}
  </div>
  <div style={{margin:"0 0 18px"}}><Link href="/" className="text-link"><ArrowLeft size={14} style={{display:"inline",verticalAlign:"-2px"}}/> Back to marketplace</Link></div>
  {loading?<div className="empty-state">Loading your recently viewed listings…</div>:error?<div className="empty-state">{error}</div>:items.length===0?<div className="empty-state"><h3>No recently viewed listings yet</h3><p>Listings you open will appear here so you can find them again.</p><Link href="/" className="btn btn-dark">Explore marketplace</Link></div>:<><div className="results-line"><span>{items.length} RECENTLY VIEWED</span><span>NEWEST VISITS FIRST</span></div><div className="product-grid marketplace-grid">{items.map(p=><article className="product-card" key={p.id}><div className="product-image"><Link href={"/product/"+p.id} aria-label={"View "+p.title}><img src={p.image_urls?.[0]||"https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900"} alt={p.title}/></Link>{p.condition&&<span className="condition">{p.condition.replaceAll("_"," ")}</span>}</div><div className="product-info"><h3><Link href={"/product/"+p.id}>{p.title}</Link></h3><div className="product-bottom"><b>{money(p.price_kobo)}</b></div><div className="card-actions"><Link className="btn btn-dark" href={"/product/"+p.id}>View listing</Link></div></div></article>)}</div></>}
 </main></>;
}
