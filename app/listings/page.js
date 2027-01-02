"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Pencil,Trash2,Pause,Play,Plus} from "lucide-react";

export default function Listings(){
  const [rows,setRows]=useState([]);
  const [busy,setBusy]=useState("");
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(true);

  async function loadListings(){
    setLoading(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){window.location.href="/login";return}
    const {data,error}=await supabase.from("products").select("*,categories(name),campuses(name)").eq("seller_id",user.id).order("created_at",{ascending:false});
    if(error)setMsg(error.message);
    setRows(data||[]);
    setLoading(false);
  }
  useEffect(()=>{loadListings()},[]);

  async function toggle(p){
    setBusy(p.id);setMsg("");
    const status=p.status==="published"?"paused":"published";
    const {error}=await supabase.from("products").update({status}).eq("id",p.id);
    if(error)setMsg(error.message);
    else setRows(current=>current.map(item=>item.id===p.id?{...item,status}:item));
    setBusy("");
  }
  async function remove(p){
    if(!window.confirm("Delete this listing permanently? This cannot be undone."))return;
    setBusy(p.id);setMsg("");
    const {error}=await supabase.from("products").delete().eq("id",p.id).eq("seller_id",(await supabase.auth.getUser()).data.user?.id);
    if(error)setMsg(error.message);
    else setRows(current=>current.filter(item=>item.id!==p.id));
    setBusy("");
  }

  return <><SiteNav/><main className="standalone page-wide my-listings-page">
    <div className="my-listings-heading"><div><div className="eyebrow">SELLER SPACE</div><h2>My <em>listings.</em></h2><p>Manage your products, update details, or remove items that are no longer available.</p></div><Link href="/sell" className="btn btn-dark"><Plus size={15}/> New listing</Link></div>
    {msg&&<p className="form-message">{msg}</p>}
    {loading?<div className="empty-state">Loading your listings…</div>:rows.length===0?<div className="empty-state">You have no listings yet. <Link href="/sell">Create your first listing.</Link></div>:<div className="my-listings-grid">
      {rows.map(p=><article className="my-listing-card" key={p.id}>
        <div className="my-listing-photo"><img src={p.image_urls?.[0]||"https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400"} alt={p.title||"Product"} /></div>
        <div className="my-listing-content">
          <div className="my-listing-title"><h3>{p.title}</h3><span className={"status "+(p.status||"")}>{p.status||"draft"}</span></div>
          <p className="my-listing-meta">{p.categories?.name||"Uncategorised"} · {p.campuses?.name||"Campus not set"}</p>
          <strong className="my-listing-price">₦{(Number(p.price_kobo||0)/100).toLocaleString("en-NG")}</strong>
          <div className="my-listing-actions">
            <Link className="btn btn-dark" href={"/sell?edit="+encodeURIComponent(p.id)}><Pencil size={14}/> Edit listing</Link>
            <button className="btn btn-outline" disabled={busy===p.id} onClick={()=>toggle(p)}>{p.status==="published"?<Pause size={14}/>:<Play size={14}/>} {p.status==="published"?"Pause":"Republish"}</button>
            <button className="btn btn-outline listing-delete" disabled={busy===p.id} onClick={()=>remove(p)}><Trash2 size={14}/> Delete</button>
          </div>
        </div>
      </article>)}
    </div>}
  </main></>
}
